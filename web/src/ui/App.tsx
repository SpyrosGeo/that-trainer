import { useState, useSyncExternalStore } from 'react'
import { db, logout, pb, unpushedCount } from '../store'
import { Login } from './Login'
import { Session } from './Session'
import { Today } from './Today'

const subscribe = (fn: () => void) => pb.authStore.onChange(fn)
const authKey = () => pb.authStore.token

export function App() {
  useSyncExternalStore(subscribe, authKey)
  const user = pb.authStore.record
  // An expired token while offline must not lock the User out of logging; they sign in again once online.
  const signedIn = user && (pb.authStore.isValid || !navigator.onLine)
  return signedIn ? <Home user={user.id} email={user.email} /> : <Login />
}

function Home({ user, email }: { user: string; email: string }) {
  const [sessionId, setSessionId] = useState<string>()

  const onLogout = async () => {
    const unpushed = await unpushedCount(db)
    if (unpushed && !confirm(`${unpushed} changes haven't synced yet and will be lost. Log out anyway?`)) return
    await logout(pb, db)
  }

  return (
    <main style={{ fontFamily: 'system-ui', padding: 16, maxWidth: 480, margin: '0 auto' }}>
      <h1>Fat Trainer</h1>
      <p>
        {email} <button onClick={onLogout}>Log out</button>
      </p>
      {sessionId ? (
        <Session user={user} sessionId={sessionId} onClose={() => setSessionId(undefined)} />
      ) : (
        <Today user={user} onOpenSession={setSessionId} />
      )}
    </main>
  )
}
