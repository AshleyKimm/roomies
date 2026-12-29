import { useState } from 'react'
import { useHome } from '../hooks/useHome'
import { usePlaceInfo } from '../hooks/usePlaces'
import { errorText } from '../lib/cloud'
import { livesThere, removeText } from '../lib/places'
import Confirm from './Confirm'

// Every place you live, or used to: open one, add one, rename it or take it off the list.
export default function Places({ onOpened }) {
  const { user, places, homeId, lookAt, switchPlace, addPlace, renamePlace, removePlace } = useHome()
  const info = usePlaceInfo(places, lookAt)
  const [editing, setEditing] = useState(null) // the id of the place being changed, or 'new'
  const [removing, setRemoving] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  function edit(place) {
    setEditing(editing === (place?.id ?? 'new') ? null : place?.id ?? 'new')
    setRemoving(false)
    setName(place?.name ?? '')
    setCode('')
    setMessage(null)
  }
  async function run(action) {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      setEditing(null)
    } catch (e) {
      setMessage(errorText(e))
    }
    setBusy(false)
  }
  const open = (action) => run(async () => {
    await action()
    onOpened?.()
  })

  return (
    <div className="places">
      <div className="places-head">
        <p className="label">Your places</p>
        <button type="button" className="link-btn" aria-expanded={editing === 'new'} onClick={() => edit(null)}>Add a place</button>
      </div>
      {editing === 'new' && (
        <form className="place-form" onSubmit={(e) => { e.preventDefault(); open(() => addPlace({ name, code })) }}>
          <label>Place name<input maxLength={30} placeholder="King Street, winter term" value={name} onChange={(e) => setName(e.target.value)} /></label>
          {user && <label>Invite code<input maxLength={14} autoCapitalize="characters" autoComplete="off" placeholder="Leave empty to start a new home" value={code} onChange={(e) => setCode(e.target.value)} /></label>}
          <button className="btn" disabled={busy}>{code.trim() ? 'Join' : 'Add'}</button>
        </form>
      )}
      <ul className="place-list">
        {places.map((p) => (
          <li key={p.id}>
            <div className="place">
              <button type="button" className="place-open" disabled={busy || p.id === homeId || info[p.id] === null} aria-current={p.id === homeId || undefined} onClick={() => open(() => switchPlace(p.id))}>
                <span className="place-dot" aria-hidden="true">{p.id === homeId && '✓'}</span>
                <span className="chore-info">
                  <strong>{p.name}</strong>
                  <span className="chore-meta">{livesThere(info[p.id])}</span>
                </span>
              </button>
              <button type="button" className="link-btn" aria-expanded={editing === p.id} aria-label={`Edit ${p.name}`} onClick={() => edit(p)}>Edit</button>
            </div>
            {editing === p.id && (removing
              ? <Confirm text={removeText(p.name, info[p.id])} button={info[p.id]?.last ? 'Delete' : info[p.id] === null ? 'Remove' : 'Move out'} run={() => removePlace(p.id)} onCancel={() => setRemoving(false)} onDone={() => setEditing(null)} onError={setMessage} />
              : (
                <form className="place-form" onSubmit={(e) => { e.preventDefault(); run(() => renamePlace(p.id, name)) }}>
                  <label>Place name<input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></label>
                  <div className="place-actions">
                    {(user || places.length > 1) && <button type="button" className="btn ghost" disabled={info[p.id] === undefined} onClick={() => setRemoving(true)}>Remove place</button>}
                    <button className="btn" disabled={busy || !name.trim() || name.trim() === p.name}>Save</button>
                  </div>
                </form>
              ))}
          </li>
        ))}
      </ul>
      <p role="status" className="form-message">{message}</p>
    </div>
  )
}
