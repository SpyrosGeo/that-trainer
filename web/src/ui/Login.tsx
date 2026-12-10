import { useEffect, useState, type FormEvent } from 'react'
import { pb } from '../store'

const users = () => pb.collection('users')

/** Google OAuth (when configured in the admin) and email one-time codes. Sign-up is off: the admin creates Users. */
export function Login() {
  const [google, setGoogle] = useState(false)
  const [email, setEmail] = useState('')
  const [otpId, setOtpId] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    users()
      .listAuthMethods()
      .then((m) => setGoogle(m.oauth2.providers.some((p) => p.name === 'google')))
      .catch(() => setError('Cannot reach the server. Check your connection.'))
  }, [])

  const attempt = async (action: () => Promise<unknown>, failure: string) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      console.warn(e)
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  const sendCode = (e: FormEvent) => {
    e.preventDefault()
    // PocketBase answers the same for unknown emails, so this doesn't reveal who has an account.
    attempt(async () => setOtpId((await users().requestOTP(email)).otpId), 'Could not send the code. Try again.')
  }

  const checkCode = (e: FormEvent) => {
    e.preventDefault()
    attempt(() => users().authWithOTP(otpId, code.trim()), 'Wrong or expired code.')
  }

  const withGoogle = () =>
    attempt(() => users().authWithOAuth2({ provider: 'google' }), 'Google sign-in failed. Is this account invited?')

  return (
    <main style={{ fontFamily: 'system-ui', padding: 16, maxWidth: 360, margin: '0 auto' }}>
      <h1>That Trainer</h1>
      {google && (
        <p>
          <button type="button" onClick={withGoogle} disabled={busy}>
            Sign in with Google
          </button>
        </p>
      )}
      {!otpId ? (
        <form onSubmit={sendCode}>
          <label>
            Email
            <br />
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>{' '}
          <button disabled={busy}>Email me a code</button>
        </form>
      ) : (
        <form onSubmit={checkCode}>
          <p>If {email} has an account, a code is on its way.</p>
          <label>
            Code
            <br />
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>{' '}
          <button disabled={busy}>Sign in</button>{' '}
          <button type="button" onClick={() => setOtpId('')} disabled={busy}>
            Use another email
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
