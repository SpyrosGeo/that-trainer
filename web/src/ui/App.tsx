import { useEffect, useState, useSyncExternalStore } from 'react'
import { db, pb, unpushedCount } from '../store'
import { History } from './History'
import { Login } from './Login'
import { Session } from './Session'
import { Settings } from './Settings'
import { Today } from './Today'
import { useLive } from './useLive'

const subscribe = (fn: () => void) => pb.authStore.onChange(fn)
const authKey = () => pb.authStore.token

export function App() {
  useSyncExternalStore(subscribe, authKey)
  const user = pb.authStore.record
  // An expired token while offline must not lock the User out of logging; they sign in again once online.
  const signedIn = user && (pb.authStore.isValid || !navigator.onLine)
  return signedIn ? <Home user={user.id} email={user.email} /> : <Login />
}

const tabs = [
  ['today', 'Today'],
  ['history', 'History'],
  ['settings', 'Settings'],
] as const
type Tab = (typeof tabs)[number][0]

/** The screen lives in the hash (`#history`, `#session/<id>`), so the back gesture and a reload keep it. */
function Home({ user, email }: { user: string; email: string }) {
  const [hash, setHash] = useState(location.hash)
  const unsynced = useLive(() => unpushedCount(db), [])
  useEffect(() => {
    const onPop = () => setHash(location.hash)
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  const [name, id] = hash.slice(1).split('/')
  const sessionId = name === 'session' ? id : undefined
  const tab: Tab = tabs.some(([t]) => t === name) ? (name as Tab) : 'today'

  // Tabs replace the entry, so back from a Session lands on the tab it was opened from.
  const go = (to: string, push: boolean) => {
    if (push) history.pushState({ inApp: true }, '', to)
    else history.replaceState(history.state, '', to)
    setHash(to)
  }
  const openSession = (id: string) => go(`#session/${id}`, true)
  // A reload on a Session has nothing in the app to go back to, so it falls back to Today.
  const closeSession = () => (history.state?.inApp ? history.back() : go('#today', false))

  return (
    <div className={sessionId ? 'app app--session' : 'app'}>
      <header className="topbar">
        {sessionId ? (
          <button type="button" className="btn btn--ghost" onClick={closeSession}>
            Back
          </button>
        ) : (
          <>
            <img className="logo" src="/icon-192.png" alt="" width="36" height="36" />
            <p className="wordmark">Fat Trainer</p>
            {!!unsynced && <small className="unsynced">{unsynced} unsynced</small>}
          </>
        )}
      </header>
      <main>
        {sessionId ? (
          <Session user={user} sessionId={sessionId} onClose={closeSession} />
        ) : (
          <>
            {tab === 'today' && <Today user={user} onOpenSession={openSession} />}
            {tab === 'history' && <History onOpenSession={openSession} onToday={() => go('#today', false)} />}
            {tab === 'settings' && <Settings user={user} email={email} />}
          </>
        )}
      </main>
      {!sessionId && (
        <nav className="tabbar" aria-label="Screens">
          <div>
            {tabs.map(([id, label]) => (
              <button key={id} type="button" className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => go(`#${id}`, false)}>
                {label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
