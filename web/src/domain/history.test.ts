import { describe, expect, it } from 'vitest'
import { lastPerformance, progressionHint } from './history'
import type { Enrollment, LoggedSet, Session } from './types'

// Week 1 starts 2026-12-07; week 4 starts 2026-12-28.
const enrollments: Enrollment[] = [
  { id: 'e1', programId: 'recomp-3day', startDate: '2026-12-07', deloadWeeks: [], createdAt: '2026-12-06T10:00:00Z' },
]

let nextId = 0
const records = () => ({ enrollments, sessions: [] as Session[], sets: [] as LoggedSet[] })
type Records = ReturnType<typeof records>

/** Logs a Session with one Set per entry of `reps`. */
const log = (
  r: Records,
  date: string,
  workoutId: string,
  exerciseId: string,
  prescriptionId: string,
  reps: number[],
  extra: Partial<Session> = {},
) => {
  const session: Session = { id: `s${nextId++}`, enrollment: 'e1', workoutId, date, status: 'completed', deload: false, ...extra }
  r.sessions.push(session)
  reps.forEach((n, order) =>
    r.sets.push({ id: `x${nextId++}`, session: session.id, exerciseId, prescriptionId, order, load: 40, reps: n, rir: null }),
  )
  return session
}

describe('lastPerformance', () => {
  it('returns the Sets from the most recent Completed Session with that Exercise, from any Workout', () => {
    const r = records()
    log(r, '2026-12-09', 'b', 'seated-leg-curl', 'b.seated-leg-curl', [12, 11, 10])
    const c = log(r, '2026-12-11', 'c', 'seated-leg-curl', 'c.seated-leg-curl', [13, 12])
    log(r, '2026-12-14', 'a', 'seated-leg-curl', 'a.seated-leg-curl', [15], { status: 'in_progress' })

    const last = lastPerformance('seated-leg-curl', r)
    expect(last?.session.id).toBe(c.id)
    expect(last?.sets.map((s) => s.reps)).toEqual([13, 12])
  })

  it('keeps one Prescription’s Sets when the Exercise sat under two in that Session', () => {
    const r = records()
    const s = log(r, '2026-12-11', 'd', 'leg-press', 'd.hack-squat', [10, 10])
    r.sets.push({ id: 'y1', session: s.id, exerciseId: 'leg-press', prescriptionId: 'd.leg-press', order: 5, load: 80, reps: 12, rir: null })
    expect(lastPerformance('leg-press', r, 'd.leg-press')?.sets.map((x) => x.reps)).toEqual([12])
    expect(lastPerformance('leg-press', r, 'd.hack-squat')?.sets.map((x) => x.reps)).toEqual([10, 10])
    // Done under another Prescription than asked: the first logged group stands in.
    expect(lastPerformance('leg-press', r, 'b.other')?.sets.map((x) => x.reps)).toEqual([10, 10])
  })

  it('is undefined for an Exercise never done', () => {
    expect(lastPerformance('leg-extension', records())).toBeUndefined()
  })
})

describe('progressionHint', () => {
  it('fires when every proposed Set reached the top of the Rep Range', () => {
    const r = records()
    log(r, '2026-12-30', 'b', 'seated-leg-curl', 'b.seated-leg-curl', [15, 15, 15])
    expect(progressionHint('seated-leg-curl', r)).toBe(true)
  })

  it('does not fire when one Set fell short of the top', () => {
    const r = records()
    log(r, '2026-12-30', 'b', 'seated-leg-curl', 'b.seated-leg-curl', [15, 15, 14])
    expect(progressionHint('seated-leg-curl', r)).toBe(false)
  })

  it('does not fire when fewer Sets were done than proposed', () => {
    const r = records()
    log(r, '2026-12-30', 'b', 'seated-leg-curl', 'b.seated-leg-curl', [15, 15])
    expect(progressionHint('seated-leg-curl', r)).toBe(false)
  })

  it('counts 2 Sets as complete in weeks 1–2', () => {
    const r = records()
    log(r, '2026-12-09', 'b', 'seated-leg-curl', 'b.seated-leg-curl', [15, 15])
    expect(progressionHint('seated-leg-curl', r)).toBe(true)
  })

  it('compares against the proposed count of the Workout where the Exercise was last done', () => {
    const r = records()
    log(r, '2026-12-30', 'b', 'seated-leg-curl', 'b.seated-leg-curl', [12, 12, 12])
    log(r, '2027-01-01', 'c', 'seated-leg-curl', 'c.seated-leg-curl', [15, 15])
    expect(progressionHint('seated-leg-curl', r)).toBe(true)
  })

  it('ignores Deload Sessions', () => {
    const r = records()
    log(r, '2026-12-30', 'b', 'seated-leg-curl', 'b.seated-leg-curl', [15, 15, 15])
    log(r, '2027-01-01', 'c', 'seated-leg-curl', 'c.seated-leg-curl', [10], { deload: true })
    expect(progressionHint('seated-leg-curl', r)).toBe(true)
  })

  it('uses the Rep Range of the alternative Exercise that was done', () => {
    const r = records()
    log(r, '2026-12-28', 'a', 'pull-ups', 'a.lat-pulldown', [10, 10, 10])
    expect(progressionHint('pull-ups', r)).toBe(true)
  })

  it('does not fire for ad hoc Sets or Custom Exercises', () => {
    const r = records()
    log(r, '2026-12-30', 'b', 'leg-extension', '', [15, 15, 15])
    log(r, '2026-12-30', 'b', 'custom-abc123', '', [20, 20, 20])
    expect(progressionHint('leg-extension', r)).toBe(false)
    expect(progressionHint('custom-abc123', r)).toBe(false)
  })
})
