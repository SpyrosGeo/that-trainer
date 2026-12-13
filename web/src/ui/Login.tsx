import { useState, type FormEvent } from 'react'
import { ClientResponseError } from 'pocketbase'
import { BotCheckError, pb } from '../store'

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
        err instanceof ClientResponseError && err.originalError instanceof BotCheckError
          ? 'Passing the browser check. If the page does not reload, reload it and sign in again.'
          : status === 400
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
    <main className="login">
      <h1>
        <img className="login-logo" src="/icon-192.png" alt="Fat Trainer" width="160" height="160" />
      </h1>
      <form onSubmit={signIn}>
        <label className="field">
          Email
          <input
            className="input"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          Password
          <input
            className="input"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
      </form>
    </main>
  )
}
