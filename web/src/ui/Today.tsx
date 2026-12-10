import { useState } from 'react'
import { currentEnrollment, proposedWorkout } from '../domain/enrollment'
import { proposedSetCount } from '../domain/sets'
import type { Enrollment } from '../domain/types'
import { isDeload, programComplete, programWeek } from '../domain/week'
import { deloadTriggers, exercises, programs } from '../program'
import { db, newId, remove, save } from '../store'
import { Info } from './Info'
import { useLive } from './useLive'

/** Local date as `YYYY-MM-DD`. */
export const today = () => new Date().toLocaleDateString('en-CA')

/** `YYYY-MM-DD` as "Thu 10 Dec", with the year only when it is not this year. Fixed `en-GB`, as the app's copy is English. */
export const formatDate = (iso: string) => {
  const d = new Date(`${iso}T00:00`)
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }
  if (d.getFullYear() !== new Date().getFullYear()) options.year = 'numeric'
  return d.toLocaleDateString('en-GB', options)
}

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
    if (!enrollment && !synced) return <p className="muted">Loading your data…</p>
    return <ProgramPicker user={user} onDone={() => setPicking(false)} onCancel={enrollment && (() => setPicking(false))} />
  }

  const date = today()
  const week = programWeek(enrollment, date)
  const deload = isDeload(enrollment, date)
  const workout = proposedWorkout(program, enrollment, sessions)
  const inProgress = sessions.find((s) => s.status === 'in_progress')

  const toggleDeload = async () => {
    const deloadWeeks = deload ? enrollment.deloadWeeks.filter((w) => w !== week) : [...enrollment.deloadWeeks, week]
    await save(db, 'enrollments', { ...enrollment, deloadWeeks }, user)
    // The Session in progress this week follows the switch; Completed ones keep the flag they were done under.
    if (inProgress && programWeek(enrollment, inProgress.date) === week) await save(db, 'sessions', { ...inProgress, deload: !deload }, user)
  }

  const start = async () => {
    const id = newId()
    await save(db, 'sessions', { id, enrollment: enrollment.id, workoutId: workout.id, date, status: 'in_progress', deload }, user)
    onOpenSession(id)
  }

  const discard = async () => {
    if (!inProgress || !confirm('Discard this Session and the Sets logged in it?')) return
    // One transaction, so closing the app midway never leaves a half-discarded Session.
    await db.transaction('rw', db.sets, db.sessions, async () => {
      const sets = await db.sets.where('session').equals(inProgress.id).toArray()
      for (const s of sets) await remove(db, 'sets', s.id)
      await remove(db, 'sessions', inProgress.id)
    })
  }

  return (
    <section className="screen">
      <div className="week">
        <small>{program.name}</small>
        <p className="status-line">
          <span className="week-line">
            Week <span className="reading">{week}</span>
          </span>
          <span className="muted">of {program.weeks}</span>
          <Info term="week" />
        </p>
      </div>

      {programComplete(program, enrollment, date) && (
        <div role="status" className="card card--notice">
          <p>Program complete.</p>
          {inProgress ? (
            // A new Enrollment would hide this Session from Today, and with it Resume and Discard.
            <p className="muted">Finish or discard the Session in progress first.</p>
          ) : (
            <div className="actions">
              <button type="button" className="btn" onClick={() => setPicking(true)}>
                Start a new Enrollment
              </button>
            </div>
          )}
        </div>
      )}

      {inProgress && (
        <div role="status" className="card card--notice">
          <p>
            {program.workouts.find((w) => w.id === inProgress.workoutId)?.name ?? 'A Session'} from{' '}
            <span className="measured">{formatDate(inProgress.date)}</span> is in progress.
          </p>
          <div className="actions">
            <button type="button" className="btn btn--primary" onClick={() => onOpenSession(inProgress.id)}>
              Resume
            </button>
            <button type="button" className="btn btn--ghost btn--danger" onClick={discard}>
              Discard
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="status-line">
          <h2>{workout.name}</h2>
          <small>Suggested {workout.suggestedWeekday}</small>
        </div>
        <ul className="plan">
          {workout.prescriptions.map((p, i) => {
            // Alternatives can differ ("6-8 or 8-12"); equal ranges show once.
            const ranges = [...new Set(p.exercises.map((e) => exercises[e].repRange.join('-')))].join(' or ')
            // The second member of a Superset sits under the first without a rule between them.
            const paired = !!p.superset && workout.prescriptions[i - 1]?.superset === p.superset
            return (
              <li key={p.id} className={paired ? 'paired' : undefined}>
                <span className="name">
                  {p.exercises.map((e) => exercises[e].name).join(' or ')}
                  {p.superset && !paired && <span className="chip">Superset {p.superset}</span>}
                </span>
                <span className="measured target">
                  {proposedSetCount(p, program.phases, week, deload)} × {ranges}
                </span>
              </li>
            )
          })}
        </ul>
        {!inProgress && (
          <button type="button" className="btn btn--primary btn--block" onClick={start}>
            Start {workout.name}
          </button>
        )}
      </div>

      <div className="card">
        <div className="check-row">
          <label className="check check--deload">
            <input type="checkbox" checked={deload} onChange={toggleDeload} /> Deload this week
          </label>
          <Info term="deload" />
        </div>
        <details>
          <summary>When to Deload</summary>
          <ul>
            {deloadTriggers.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </details>
      </div>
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
    <section className="screen">
      <h1>Pick a Program</h1>
      <label className="field">
        Start date
        <input className="input" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
      </label>
      <div className="programs">
        {programs.map((p) => (
          <article key={p.id} className="card">
            <h2>{p.name}</h2>
            <p>{p.summary}</p>
            <button type="button" className="btn btn--block" onClick={() => pick(p.id)} disabled={!startDate}>
              Start {p.name}
            </button>
          </article>
        ))}
      </div>
      {onCancel && (
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
      )}
    </section>
  )
}
