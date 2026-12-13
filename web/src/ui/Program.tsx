import { useState } from 'react'
import { currentEnrollment } from '../domain/enrollment'
import { phaseFor } from '../domain/sets'
import { programWeek } from '../domain/week'
import { programs } from '../program'
import { db, live } from '../store'
import { formatDate, today } from './date'
import { Info } from './Info'
import { Plan } from './Plan'
import { useLive } from './useLive'

/** `YYYY-MM-DD` plus `days`, in local time like `today()`. */
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00`)
  d.setDate(d.getDate() + days)
  return today(d)
}

/** Every Program Week of the current Enrollment: its date, Workouts done, and Workouts as proposed that week. The current week opens. */
export function Program({ onToday }: { onToday: () => void }) {
  // Weeks opened at least once; a closed week renders only its summary.
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set())
  const data = useLive(async () => {
    const enrollment = currentEnrollment(live(await db.enrollments.toArray()))
    const sessions = enrollment ? live(await db.sessions.where('enrollment').equals(enrollment.id).toArray()) : []
    return { enrollment, sessions }
  }, [])
  if (!data) return null
  const { enrollment, sessions } = data
  const program = programs.find((p) => p.id === enrollment?.programId)
  if (!enrollment || !program)
    return (
      <section className="screen">
        <p className="muted">No Program yet. Pick one from Today.</p>
        <div className="actions">
          <button type="button" className="btn btn--primary" onClick={onToday}>
            Go to Today
          </button>
        </div>
      </section>
    )

  const current = programWeek(enrollment, today())
  const done = new Map<number, number>()
  for (const s of sessions) {
    if (s.status !== 'completed') continue
    const w = programWeek(enrollment, s.date)
    done.set(w, (done.get(w) ?? 0) + 1)
  }

  return (
    <section className="screen">
      <div className="week">
        <h1>{program.name}</h1>
        <p className="muted">
          <span className="measured">{program.weeks}</span> weeks from{' '}
          <span className="measured">{formatDate(enrollment.startDate)}</span>, RIR set by Phase <Info term="rir" />
        </p>
      </div>
      <ul className="rows">
        {Array.from({ length: program.weeks }, (_, i) => i + 1).map((week) => {
          const deload = enrollment.deloadWeeks.includes(week)
          const { rir } = phaseFor(program.phases, week)
          return (
            <li key={week}>
              <details
                open={week === current}
                onToggle={(e) => e.currentTarget.open && !seen.has(week) && setSeen(new Set(seen).add(week))}
              >
                <summary>
                  <span>
                    Week <span className="measured">{week}</span>
                    <br />
                    <small>
                      <span className="measured">from {formatDate(addDays(enrollment.startDate, (week - 1) * 7))}</span>
                      {week <= current && (
                        <>
                          , <span className="measured">{done.get(week) ?? 0}</span> of {program.workouts.length} done
                        </>
                      )}
                    </small>
                  </span>
                  <span className="chips">
                    {week === current && <span className="chip chip--person">This week</span>}
                    {deload && <span className="chip chip--deload">Deload</span>}
                  </span>
                </summary>
                {(seen.has(week) || week === current) && (
                  <div className="week-body">
                    <p className="muted">
                      RIR {rir.compound} on compounds, {rir.isolation} on isolation
                    </p>
                    {program.workouts.map((w) => (
                      <div key={w.id}>
                        <div className="status-line">
                          <h2>{w.name}</h2>
                          <small>{w.suggestedWeekday}</small>
                        </div>
                        <Plan workout={w} phases={program.phases} week={week} deload={deload} />
                      </div>
                    ))}
                  </div>
                )}
              </details>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
