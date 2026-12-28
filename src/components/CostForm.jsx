import { useState } from 'react'
import { useHome } from '../hooks/useHome'
import { newId } from '../lib/id'
import { fromCents, money, splitEvenly, toCents } from '../lib/money'
import Dialog from './Dialog'

// Adds a shared cost, or edits one when `cost` already has an id.
export default function CostForm({ cost, today, onSave, onDelete, onClose }) {
  const { me, people, byId } = useHome()
  const [title, setTitle] = useState(cost.title ?? '')
  const [amount, setAmount] = useState(cost.amount ? fromCents(cost.amount) : '')
  const [paidBy, setPaidBy] = useState(cost.paidBy ?? me)
  const [split, setSplit] = useState(cost.split ?? people.map((p) => p.id))
  const cents = toCents(amount)
  const ready = title.trim() && cents > 0 && split.length > 0
  // Someone who has moved out still shows on costs they were part of.
  const shown = [...new Set([...people.map((p) => p.id), ...split, paidBy])].map((id) => byId[id]).filter(Boolean)
  const label = (p) => (p.id === me ? 'You' : p.name)

  function submit(e) {
    e.preventDefault()
    if (ready) onSave({ id: cost.id ?? newId(), title: title.trim(), amount: cents, paidBy, split, date: cost.date ?? today })
  }
  return (
    <Dialog title={cost.id ? 'Edit cost' : 'Add a shared cost'} onClose={onClose}>
      <form className="chore-form" onSubmit={submit}>
        <h3>{cost.id ? 'Edit cost' : 'Add a shared cost'}</h3>
        <div className="form-row">
          <label>What for?<input required maxLength={40} placeholder="Internet" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label>Amount ($)<input required autoFocus inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        </div>
        <fieldset>
          <legend>Who paid?</legend>
          <div className="people">
            {shown.map((p) => (
              <label key={p.id} className="person">
                <input type="radio" name="paidBy" className="sr-only" checked={paidBy === p.id} onChange={() => setPaidBy(p.id)} />
                <span>{label(p)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Split between</legend>
          <div className="people">
            {shown.map((p) => (
              <label key={p.id} className="person">
                <input type="checkbox" className="sr-only" checked={split.includes(p.id)} onChange={() => setSplit(split.includes(p.id) ? split.filter((id) => id !== p.id) : [...split, p.id])} />
                <span>{label(p)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="sub">{ready ? `${money(Object.values(splitEvenly(cents, split))[0])} each` : amount && !cents ? 'Type an amount like 24.50.' : '\u00a0'}</p>
        <div className="draft-actions">
          {cost.id && <button type="button" className="link-btn delete-chore" onClick={onDelete}>Delete</button>}
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={!ready}>{cost.id ? 'Save' : 'Add cost'}</button>
        </div>
      </form>
    </Dialog>
  )
}
