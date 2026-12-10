import { useState, useSyncExternalStore } from 'react'
import { pb } from '../store'
import { History } from './History'
import { Login } from './Login'
import { Session } from './Session'
import { Settings } from './Settings'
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
  const [tab, setTab] = useState<'today' | 'history' | 'settings'>('today')

  return (
    <main style={{ fontFamily: 'system-ui', padding: 16, maxWidth: 480, margin: '0 auto' }}>
      <h1>Fat Trainer</h1>
      {sessionId ? (
        <Session user={user} sessionId={sessionId} onClose={() => setSessionId(undefined)} />
      ) : (
        <>
          <nav>
            <button aria-pressed={tab === 'today'} onClick={() => setTab('today')}>
              Today
            </button>{' '}
            <button aria-pressed={tab === 'history'} onClick={() => setTab('history')}>
              History
            </button>{' '}
            <button aria-pressed={tab === 'settings'} onClick={() => setTab('settings')}>
              Settings
            </button>
          </nav>
          {tab === 'today' && <Today user={user} onOpenSession={setSessionId} />}
          {tab === 'history' && <History onOpenSession={setSessionId} />}
          {tab === 'settings' && <Settings user={user} email={email} />}
        </>
      )}
    </main>
  )
}
