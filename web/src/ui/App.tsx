import { useEffect, useState } from 'react'
import { programs } from '../program'

/** Placeholder until Milestone 6: proves the build, the Program data and the PocketBase proxy. */
export function App() {
  const [server, setServer] = useState('checking…')

  useEffect(() => {
    fetch('/api/health')
      .then((r) => setServer(r.ok ? 'PocketBase reachable' : `PocketBase error ${r.status}`))
      .catch(() => setServer('PocketBase unreachable (offline?)'))
  }, [])

  return (
    <main style={{ fontFamily: 'system-ui', padding: 16 }}>
      <h1>That Trainer</h1>
      <p>{server}</p>
      <ul>
        {programs.map((p) => (
          <li key={p.id}>
            {p.name}: {p.workouts.length} Workouts
          </li>
        ))}
      </ul>
    </main>
  )
}
