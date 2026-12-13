import { currentEnrollment } from '../domain/enrollment'
import { phaseFor } from '../domain/sets'
import { programComplete, programWeek } from '../domain/week'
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
export function Program() {
  const data = useLive(async () => {
    const enrollment = currentEnrollment(live(await db.enrollments.toArray()))
    const sessions = enrollment ? live(await db.sessions.where('enrollment').equals(enrollment.id).toArray()) : []
    return { enrollment, sessions }
  }, [])
  if (!data) return null
  const { enrollment, sessions } = data
  const program = programs.find((p) => p.id === enrollment?.programId)
  if (!enrollment || !program) return <p className="muted">Pick a Program from Today first.</p>

  const date = today()
  const current = programWeek(enrollment, date)
  const done = new Map<number, number>()
  for (const s of sessions) {
    if (s.status !== 'completed') continue
    const w = programWeek(enrollment, s.date)
    done.set(w, (done.get(w) ?? 0) + 1)
  }
  return (
    <section className="screen">
      <div className="week">
        <small>{program.weeks}-week plan</small>
        <h1>{program.name}</h1>
      </div>
      {programComplete(program, enrollment, date) && (
        <p role="status" className="card card--notice">
          Program complete. Start a new Enrollment from Today or Settings.
        </p>
      )}
      {Array.from({ length: program.weeks }, (_, i) => i + 1).map((week) => {
        const deload = enrollment.deloadWeeks.includes(week)
        const { rir } = phaseFor(program.phases, week)
        return (
          <details key={week} className="card" open={week === current}>
            <summary className="status-line">
              <span>
                Week <span className="measured">{week}</span>
                <br />
                <small>
                  <span className="measured">from {formatDate(addDays(enrollment.startDate, (week - 1) * 7))}</span>,{' '}
                  <span className="measured">{done.get(week) ?? 0}</span> of {program.workouts.length} done
                </small>
              </span>
              <span className="chips">
                {week === current && <span className="chip chip--person">This week</span>}
                {deload && <span className="chip chip--deload">Deload</span>}
              </span>
            </summary>
            <p className="muted">
              RIR {rir.compound} on compounds, {rir.isolation} on isolation <Info term="rir" />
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
          </details>
        )
      })}
    </section>
  )
}
