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

  const tabs = [
    ['today', 'Today'],
    ['history', 'History'],
    ['settings', 'Settings'],
  ] as const

  return (
    <div className={sessionId ? 'app app--session' : 'app'}>
      <header className="topbar">
        <img className="logo" src="/icon-192.png" alt="" width="36" height="36" />
        <p className="wordmark">Fat Trainer</p>
      </header>
      <main>
        {sessionId ? (
          <Session user={user} sessionId={sessionId} onClose={() => setSessionId(undefined)} />
        ) : (
          <>
            {tab === 'today' && <Today user={user} onOpenSession={setSessionId} />}
            {tab === 'history' && <History onOpenSession={setSessionId} />}
            {tab === 'settings' && <Settings user={user} email={email} />}
          </>
        )}
      </main>
      {!sessionId && (
        <nav className="tabbar" aria-label="Screens">
          <div>
            {tabs.map(([id, label]) => (
              <button key={id} type="button" className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
