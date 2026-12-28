import { useState } from 'react'
import { useHome } from '../hooks/useHome'
import { errorText } from '../lib/cloud'
import { PRIVACY_URL } from '../data/links'

export default function Login() {
  const { cloud, hasAccounts, useDevice: startOnDevice } = useHome()
  const [joining, setJoining] = useState(false) // making a new account, rather than signing in
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  async function run(action, success) {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      if (success) setMessage(success)
    } catch (e) {
      setMessage(errorText(e))
    }
    setBusy(false)
  }
  function submit(e) {
    e.preventDefault()
    run(() => (joining ? cloud.signUp(email, password) : cloud.signIn(email, password)))
  }
  function forgot() {
    if (!email.trim()) return setMessage('Type your email first, then choose “Forgot password?”.')
    run(() => cloud.resetPassword(email), 'If that email has an account, a reset link is on its way.')
  }

  return (
    <main className="welcome">
      <h1>Roomies.</h1>
      <p className="sub">Chores, notes, groceries and rent, all in one place.</p>
      {hasAccounts && <button className="btn wide" disabled={busy} onClick={() => run(cloud.signInWithGoogle)}>Continue with Google</button>}
      {hasAccounts ? (
        <form className="chore-form" onSubmit={submit}>
          <label>Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label>Password<input type="password" required minLength={joining ? 8 : undefined} autoComplete={joining ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <button className="btn ghost wide" disabled={busy}>{joining ? 'Create account' : 'Sign in'}</button>
          <div className="welcome-links">
            <button type="button" className="link-btn" onClick={() => { setJoining(!joining); setMessage(null) }}>{joining ? 'I have an account' : 'Create an account'}</button>
            {!joining && <button type="button" className="link-btn" onClick={forgot}>Forgot password?</button>}
          </div>
        </form>
      ) : (
        <>
          <button className="btn wide" onClick={startOnDevice}>Open the demo account</button>
          <button className="btn ghost wide" disabled>Continue with Google</button>
          <p className="sub small-print">Google sign-in turns on once Firebase is connected. The README has the steps.</p>
        </>
      )}
      <p role="status" className="form-message">{message}</p>
      {hasAccounts && (
        <div className="welcome-demo">
          <button className="btn ghost wide" onClick={startOnDevice}>Open the demo account</button>
          <p className="sub small-print">Sample roommates and data. No sign-in needed.</p>
        </div>
      )}
      <a className="link-btn" href={PRIVACY_URL} target="_blank" rel="noreferrer">Privacy</a>
    </main>
  )
}
