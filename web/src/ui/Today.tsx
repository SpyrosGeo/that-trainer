import { useState } from 'react'
import { currentEnrollment, proposedWorkout } from '../domain/enrollment'
import { proposedSetCount } from '../domain/sets'
import type { Enrollment } from '../domain/types'
import { programComplete, programWeek } from '../domain/week'
import { deloadTriggers, exercises, programs } from '../program'
import { db, newId, remove, save } from '../store'
import { useLive } from './useLive'

/** Local date as `YYYY-MM-DD`. */
export const today = () => new Date().toLocaleDateString('en-CA')

const live = <T extends { deleted: boolean }>(rows: T[]) => rows.filter((r) => !r.deleted)

/** Week N, the proposed Workout, the Deload switch, and the way into a Session. */
export function Today({ user, onOpenSession }: { user: string; onOpenSession: (id: string) => void }) {
  const [picking, setPicking] = useState(false)
  const data = useLive(async () => {
    const enrollment = currentEnrollment(live(await db.enrollments.toArray()))
    const sessions = enrollment ? live(await db.sessions.where('enrollment').equals(enrollment.id).toArray()) : []
    return { enrollment, sessions, synced: !!(await db.meta.get('synced')) }
  }, [])

  if (!data) return null
  const { enrollment, sessions, synced } = data
  const program = programs.find((p) => p.id === enrollment?.programId)

  if (!enrollment || !program || picking) {
    // A new device shows nothing until the first sync, so it doesn't start a second Enrollment beside the server's.
    if (!enrollment && !synced) return <p>Loading your data…</p>
    return <ProgramPicker user={user} onDone={() => setPicking(false)} onCancel={enrollment && (() => setPicking(false))} />
  }

  const date = today()
  const week = programWeek(enrollment, date)
  const deload = enrollment.deloadWeeks.includes(week)
  const workout = proposedWorkout(program, enrollment, sessions)
  const inProgress = sessions.find((s) => s.status === 'in_progress')

  const toggleDeload = () =>
    save(
      db,
      'enrollments',
      {
        ...enrollment,
        deloadWeeks: deload ? enrollment.deloadWeeks.filter((w) => w !== week) : [...enrollment.deloadWeeks, week],
      },
      user,
    )

  const start = async () => {
    const id = newId()
    await save(db, 'sessions', { id, enrollment: enrollment.id, workoutId: workout.id, date, status: 'in_progress', deload }, user)
    onOpenSession(id)
  }

  const discard = async () => {
    if (!inProgress || !confirm('Discard this Session and the Sets logged in it?')) return
    const sets = await db.sets.where('session').equals(inProgress.id).toArray()
    for (const s of sets) await remove(db, 'sets', s.id)
    await remove(db, 'sessions', inProgress.id)
  }

  return (
    <section>
      <p>
        {program.name}: Week {week} of {program.weeks}
      </p>

      {programComplete(program, enrollment, date) && (
        <p role="status">
          Program complete. <button onClick={() => setPicking(true)}>Start a new Enrollment</button>
        </p>
      )}

      {inProgress && (
        <p role="status">
          {program.workouts.find((w) => w.id === inProgress.workoutId)?.name ?? 'A Session'} from {inProgress.date} is in
          progress. <button onClick={() => onOpenSession(inProgress.id)}>Resume</button>{' '}
          <button onClick={discard}>Discard</button>
        </p>
      )}

      <h2>
        {workout.name} <small>(suggested: {workout.suggestedWeekday})</small>
      </h2>
      <ul>
        {workout.prescriptions.map((p) => {
          const [min, max] = exercises[p.exercises[0]].repRange
          return (
            <li key={p.id}>
              {p.exercises.map((e) => exercises[e].name).join(' or ')}: {proposedSetCount(p, program.phases, week, deload)} ×{' '}
              {min}–{max}
              {p.superset && <small> ({p.superset})</small>}
            </li>
          )
        })}
      </ul>
      {!inProgress && <button onClick={start}>Start {workout.name}</button>}

      <p>
        <label>
          <input type="checkbox" checked={deload} onChange={toggleDeload} /> Deload this week
        </label>
      </p>
      <details>
        <summary>When to Deload</summary>
        <ul>
          {deloadTriggers.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </details>
    </section>
  )
}

/** Starts an Enrollment in the chosen Program. */
export function ProgramPicker({ user, onDone, onCancel }: { user: string; onDone: () => void; onCancel?: () => void }) {
  const [startDate, setStartDate] = useState(today)

  const pick = async (programId: string) => {
    const enrollment: Enrollment = { id: newId(), programId, startDate, deloadWeeks: [], createdAt: new Date().toISOString() }
    await save(db, 'enrollments', enrollment, user)
    onDone()
  }

  return (
    <section>
      <h2>Pick a Program</h2>
      <label>
        Start date <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
      </label>
      {programs.map((p) => (
        <article key={p.id}>
          <h3>{p.name}</h3>
          <p>{p.summary}</p>
          <button onClick={() => pick(p.id)} disabled={!startDate}>
            Start {p.name}
          </button>
        </article>
      ))}
      {onCancel && <button onClick={onCancel}>Cancel</button>}
    </section>
  )
}
