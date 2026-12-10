import { useEffect, useState, useSyncExternalStore } from 'react'
import { programs } from '../program'
import { db, logout, pb, unpushedCount } from '../store'
import { Login } from './Login'

const subscribe = (fn: () => void) => pb.authStore.onChange(fn)
const authKey = () => pb.authStore.token

export function App() {
  useSyncExternalStore(subscribe, authKey)
  const user = pb.authStore.record
  // An expired token while offline must not lock the User out of logging; they sign in again once online.
  const signedIn = user && (pb.authStore.isValid || !navigator.onLine)
  return signedIn ? <Home email={user.email} /> : <Login />
}

/** Placeholder until Milestone 6. */
function Home({ email }: { email: string }) {
  const [server, setServer] = useState('checking…')

  useEffect(() => {
    fetch('/api/health')
      .then((r) => setServer(r.ok ? 'PocketBase reachable' : `PocketBase error ${r.status}`))
      .catch(() => setServer('PocketBase unreachable (offline?)'))
  }, [])

  const onLogout = async () => {
    const unpushed = await unpushedCount(db)
    if (unpushed && !confirm(`${unpushed} changes haven't synced yet and will be lost. Log out anyway?`)) return
    await logout(pb, db)
  }

  return (
    <main style={{ fontFamily: 'system-ui', padding: 16 }}>
      <h1>That Trainer</h1>
      <p>
        {email} <button onClick={onLogout}>Log out</button>
      </p>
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
