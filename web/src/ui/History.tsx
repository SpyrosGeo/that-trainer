import { programs } from '../program'
import { db } from '../store'
import { useLive } from './useLive'

/** Every Session, newest date first. Opening one edits it, date included. */
export function History({ onOpenSession }: { onOpenSession: (id: string) => void }) {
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
  if (!data.sessions.length) return <p>No Sessions yet.</p>

  return (
    <ul>
      {data.sessions.map((s) => {
        const programId = data.enrollments.find((e) => e.id === s.enrollment)?.programId
        const workout = programs.find((p) => p.id === programId)?.workouts.find((w) => w.id === s.workoutId)
        return (
          <li key={s.id}>
            <button onClick={() => onOpenSession(s.id)}>
              {s.date}: {workout?.name ?? s.workoutId}, {data.setCounts.get(s.id) ?? 0} Sets
              {s.deload && ', Deload'}
              {s.status === 'in_progress' && ' (in progress)'}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
