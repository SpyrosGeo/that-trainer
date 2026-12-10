import { useState, type FormEvent } from 'react'
import { ClientResponseError } from 'pocketbase'
import { pb } from '../store'

/** Email and password. Sign-up is off: the admin creates Users and sets their passwords. */
export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const signIn = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await pb.collection('users').authWithPassword(email, password)
    } catch (err) {
      console.warn(err)
      const status = err instanceof ClientResponseError ? err.status : 0
      setError(
        status === 400
          ? 'Wrong email or password.'
          : status === 429
            ? 'Too many attempts. Wait a minute and try again.'
            : 'Cannot reach the server. Check your connection.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui', padding: 16, maxWidth: 360, margin: '0 auto' }}>
      <h1>That Trainer</h1>
      <form onSubmit={signIn}>
        <p>
          <label>
            Email
            <br />
            <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        </p>
        <p>
          <label>
            Password
            <br />
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </p>
        <button disabled={busy}>Sign in</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
