import { useState } from 'react'
import { useHome } from '../hooks/useHome'
import { errorText } from '../lib/cloud'
import { PRIVACY_URL } from '../data/links'
import Confirm from './Confirm'
import Dialog from './Dialog'
import Who from './Who'

export default function Profile({ onClose }) {
  const { cloud, user, code, me, setMe, people, byId, rename, newCode, removeRoommate, leave, deleteAccount, signOut, resetDemo } = useHome()
  const [name, setName] = useState(byId[me].name)
  const [password, setPassword] = useState('')
  const [hasPassword, setHasPassword] = useState(user?.hasPassword)
  const [asking, setAsking] = useState(null) // what we're double-checking: { text, button, needsPassword, run }
  const [message, setMessage] = useState(null)

  async function run(action, success) {
    setMessage(null)
    try {
      await action()
      setMessage(success)
      return true
    } catch (e) {
      setMessage(errorText(e))
    }
  }
  async function savePassword(e) {
    e.preventDefault()
    if (await run(() => cloud.addPassword(password), 'Done. Use it with your email in the phone app.')) setHasPassword(true)
  }
  function switchTo(p) {
    setMe(p.id)
    setName(p.name)
    setMessage(null)
  }

  return (
    <Dialog title="Your profile" onClose={onClose}>
      <div className="chore-form profile-form">
        <div className="profile-top">
          <Who person={byId[me]} className="big" />
          <div>
            <h3>{byId[me].name}</h3>
            <p className="sub">{user ? user.email : 'Demo account · saved in this browser only'}</p>
          </div>
        </div>

        <form className="inline-form" onSubmit={(e) => { e.preventDefault(); run(() => rename(name), 'Name saved.') }}>
          <label>Display name<input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <button className="btn" disabled={!name.trim() || name.trim() === byId[me].name}>Save</button>
        </form>

        {user ? (
          <>
            <div>
              <p className="label">Roommates</p>
              <ul className="roommates">
                {people.map((p) => (
                  <li key={p.id}>
                    <span>{p.id === me ? 'You' : p.name}</span>
                    {p.id !== me && <button className="link-btn" onClick={() => setAsking({ text: `Remove ${p.name}? They’ll lose access, and the invite code will change.`, button: 'Remove', run: () => removeRoommate(p.id) })} aria-label={`Remove ${p.name}`}>Remove</button>}
                  </li>
                ))}
              </ul>
            </div>
            <div className="invite">
              <div>
                <p className="label">Invite code</p>
                <p className="code">{code}</p>
              </div>
              <div className="invite-actions">
                <button className="link-btn" onClick={() => run(newCode, 'New code made. The old one no longer works.')}>New code</button>
                <button className="btn ghost" onClick={() => run(() => navigator.clipboard.writeText(code), 'Code copied. Send it to your roommates.')}>Copy</button>
              </div>
            </div>
            {!hasPassword && (
              <form className="inline-form" onSubmit={savePassword}>
                <label>Password for the phone app<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
                <button className="btn ghost">Set</button>
              </form>
            )}
          </>
        ) : (
          <fieldset>
            <legend>View as</legend>
            <div className="people">
              {people.map((p) => (
                <label key={p.id} className="person">
                  <input type="radio" name="me" className="sr-only" checked={p.id === me} onChange={() => switchTo(p)} />
                  <span>{p.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <p role="status" className="form-message">{message}</p>
        {asking ? <Confirm {...asking} onCancel={() => setAsking(null)} onError={setMessage} onDone={() => setAsking(null)} /> : (
          <div className="draft-actions">
            <button className="link-btn" onClick={signOut}>{user ? 'Sign out' : 'Leave demo'}</button>
            {!user && <button className="link-btn" onClick={() => setAsking({ text: 'Reset the demo? Your changes go, and the sample data comes back.', button: 'Reset', run: async () => { await resetDemo(); onClose() } })}>Reset demo</button>}
            {user && <button className="link-btn" onClick={() => setAsking({ text: people.length > 1 ? 'Leave this home? You’ll need a new invite to come back.' : 'You’re the last one here, so leaving deletes this home and everything in it.', button: 'Leave', run: leave })}>Leave home</button>}
            {user && <button className="link-btn" onClick={() => setAsking({ text: 'Delete your account? This can’t be undone.', button: 'Delete', needsPassword: hasPassword, run: deleteAccount })}>Delete account</button>}
            <button className="btn delete-chore-gap" onClick={onClose}>Done</button>
          </div>
        )}
        <a className="link-btn privacy" href={PRIVACY_URL} target="_blank" rel="noreferrer">Privacy</a>
      </div>
    </Dialog>
  )
}
