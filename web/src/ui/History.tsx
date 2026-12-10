import { programs } from '../program'
import { db } from '../store'
import { formatDate } from './Today'
import { useLive } from './useLive'

/** Every Session, newest date first. Opening one edits it, date included. */
export function History({ onOpenSession, onToday }: { onOpenSession: (id: string) => void; onToday: () => void }) {
  const data = useLive(async () => {
    const [enrollments, sessions, sets] = await Promise.all([
      db.enrollments.toArray(),
      db.sessions.orderBy('date').reverse().toArray(),
      db.sets.toArray(),
    ])
    const setCounts = new Map<string, number>()
    for (const s of sets) if (!s.deleted) setCounts.set(s.session, (setCounts.get(s.session) ?? 0) + 1)
    return { enrollments, sessions: sessions.filter((s) => !s.deleted), setCounts }
  }, [])

  if (!data) return null
  if (!data.sessions.length)
    return (
      <section className="screen">
        <p className="muted">No Sessions yet. Start one from Today.</p>
        <div className="actions">
          <button type="button" className="btn btn--primary" onClick={onToday}>
            Go to Today
          </button>
        </div>
      </section>
    )

  return (
    <section className="screen">
      <h1>History</h1>
      <ul className="rows">
        {data.sessions.map((s) => {
          const programId = data.enrollments.find((e) => e.id === s.enrollment)?.programId
          const workout = programs.find((p) => p.id === programId)?.workouts.find((w) => w.id === s.workoutId)
          const count = data.setCounts.get(s.id) ?? 0
          return (
            <li key={s.id}>
              <button type="button" className="row-btn" onClick={() => onOpenSession(s.id)}>
                <span>
                  {workout?.name ?? s.workoutId}
                  <br />
                  <small>
                    <span className="measured">{formatDate(s.date)}</span>, {count} {count === 1 ? 'Set' : 'Sets'}
                  </small>
                </span>
                <span className="chips">
                  {s.deload && <span className="chip chip--deload">Deload</span>}
                  {s.status === 'in_progress' && <span className="chip chip--person">In progress</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
