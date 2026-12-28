import { useState } from 'react'
import { errorText } from '../lib/cloud'

// Double-checks something that can't easily be undone, asking for your password when it matters most.
export default function Confirm({ text, button, needsPassword, run, onCancel, onDone, onError }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    onError(null)
    try {
      await run(password)
      onDone()
    } catch (err) {
      onError(errorText(err))
      setBusy(false)
    }
  }
  return (
    <form className="confirm" onSubmit={submit}>
      <p>{text}</p>
      {needsPassword && <label>Your password<input type="password" required autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
      <div className="draft-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn" disabled={busy}>{button}</button>
      </div>
    </form>
  )
}
