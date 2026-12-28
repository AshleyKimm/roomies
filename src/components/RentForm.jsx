import { useState } from 'react'
import { useHome } from '../hooks/useHome'
import { fromCents, money, splitEvenly, toCents } from '../lib/money'
import Dialog from './Dialog'

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

export default function RentForm({ rent, onSave, onClose }) {
  const { me, people } = useHome()
  const [total, setTotal] = useState(rent.total ? fromCents(rent.total) : '')
  const [day, setDay] = useState(rent.day)
  const [custom, setCustom] = useState(Boolean(rent.shares))
  const [shares, setShares] = useState(() => Object.fromEntries(people.map((p) => [p.id, rent.shares ? fromCents(rent.shares[p.id] ?? 0) : ''])))
  const cents = toCents(total)
  const parts = Object.fromEntries(people.map((p) => [p.id, toCents(shares[p.id] || '0')]))
  const left = custom && cents ? cents - Object.values(parts).reduce((a, b) => a + (b ?? NaN), 0) : 0
  const ready = cents > 0 && left === 0

  function pickCustom() {
    setCustom(true)
    if (!cents) return
    const even = splitEvenly(cents, people.map((p) => p.id))
    setShares(Object.fromEntries(people.map((p) => [p.id, fromCents(even[p.id])])))
  }
  function submit(e) {
    e.preventDefault()
    if (ready) onSave({ total: cents, day, shares: custom ? parts : null })
  }
  return (
    <Dialog title="Rent" onClose={onClose}>
      <form className="chore-form" onSubmit={submit}>
        <h3>Rent</h3>
        <div className="form-row">
          <label>Total each month ($)<input required autoFocus inputMode="decimal" placeholder="2400" value={total} onChange={(e) => setTotal(e.target.value)} /></label>
          <label>Due on day<select value={day} onChange={(e) => setDay(Number(e.target.value))}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select></label>
        </div>
        <fieldset>
          <legend>Split</legend>
          <div className="people">
            <label className="person"><input type="radio" name="split" className="sr-only" checked={!custom} onChange={() => setCustom(false)} /><span>Equally</span></label>
            <label className="person"><input type="radio" name="split" className="sr-only" checked={custom} onChange={pickCustom} /><span>Different amounts</span></label>
          </div>
        </fieldset>
        {custom && people.map((p) => (
          <label key={p.id} className="share-row">
            {p.id === me ? 'You' : p.name}
            <input inputMode="decimal" value={shares[p.id]} onChange={(e) => setShares({ ...shares, [p.id]: e.target.value })} />
          </label>
        ))}
        {custom && cents > 0 && left !== 0 && (
          <p className="sub">{Number.isNaN(left) ? 'Type amounts like 800 or 812.50.' : left > 0 ? `${money(left)} still to split` : `${money(-left)} too much`}</p>
        )}
        <div className="draft-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={!ready}>Save</button>
        </div>
      </form>
    </Dialog>
  )
}
