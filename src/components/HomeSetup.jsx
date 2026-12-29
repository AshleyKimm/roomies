import { useEffect, useState } from 'react'
import { useHome } from '../hooks/useHome'
import { errorText } from '../lib/cloud'
import Confirm from './Confirm'
import Places from './Places'

// When you're not in a home: pick your name, then start one or join your roommates'. Your other places are listed too.
export default function HomeSetup() {
  const { cloud, user, signOut, deleteAccount, problem, clearProblem, places } = useHome()
  const [name, setName] = useState(user.name ?? '')
  const [code, setCode] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lost] = useState(problem) // why you're not in a home any more, if you were
  const [message, setMessage] = useState(lost)
  // It's shown here, so it doesn't need to pop up again in your next home.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => clearProblem(), [])

  const shown = message === lost && !places.length ? null : message

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      await (code.trim() ? cloud.joinHome(user, name, code) : cloud.createHome(user, name))
    } catch (err) {
      setMessage(errorText(err))
      setBusy(false)
    }
  }

  return (
    <main className="welcome">
      <h1>Welcome.</h1>
      {places.length > 0 ? <Places /> : (
      <form className="chore-form" onSubmit={submit}>
        <label>Your name<input required maxLength={30} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Invite code<input maxLength={14} autoCapitalize="characters" autoComplete="off" placeholder="Leave empty to start a new home" value={code} onChange={(e) => setCode(e.target.value)} /></label>
        <button className="btn wide" disabled={busy || !name.trim()}>{code.trim() ? 'Join home' : 'Start a new home'}</button>
      </form>
      )}
      <p role="status" className="form-message">{shown}</p>
      {deleting
        ? <Confirm text="Delete your account? This can’t be undone." button="Delete" needsPassword={user.hasPassword} run={deleteAccount} onCancel={() => setDeleting(false)} onDone={() => {}} onError={setMessage} />
        : (
          <div className="welcome-links">
            <button className="link-btn" onClick={signOut}>Sign out</button>
            <button className="link-btn" onClick={() => setDeleting(true)}>Delete account</button>
          </div>
        )}
    </main>
  )
}
