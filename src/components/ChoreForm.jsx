import { useEffect, useRef, useState } from 'react'
import { ROOMMATES } from '../data/seed'
import { newId } from '../lib/id'
import { REPEATS, fromISO, nextAfter, turnOrder, withTurnOrder } from '../lib/chores'

const byId = Object.fromEntries(ROOMMATES.map((r) => [r.id, r]))
const PEOPLE = [{ id: null, name: 'Anyone' }, ...ROOMMATES]

// Pop-up for adding a chore, or editing one when `chore` already has an id.
export default function ChoreForm({ chore, today, onSave, onDelete, onClose }) {
  const [title, setTitle] = useState(chore.title ?? '')
  const [assignee, setAssignee] = useState(chore.assignee ?? null)
  const [turns, setTurns] = useState(Boolean(chore.rotation))
  const [order, setOrder] = useState(() => (chore.rotation ? turnOrder(chore) : ROOMMATES.map((r) => r.id)))
  const [due, setDue] = useState(chore.due ?? '')
  const [repeat, setRepeat] = useState(chore.repeat ?? 'none')
  const dialog = useRef(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  function pickRepeat(value) {
    setRepeat(value)
    if (value !== 'none' && !due) setDue(today) // a repeating chore needs a first date
  }

  function takeTurns() {
    setTurns(true)
    if (repeat === 'none') pickRepeat('weekly')
  }
  function move(i, by) {
    const next = [...order]
    ;[next[i], next[i + by]] = [next[i + by], next[i]]
    setOrder(next)
  }

  const sameSchedule = chore.id && due === chore.due && repeat === chore.repeat
  const schedule = { due: due || null, start: sameSchedule ? chore.start : due || null, repeat }
  // The first date each person in the turn order is up.
  const turnDates = []
  if (turns && due) order.forEach((_, i) => turnDates.push(i ? nextAfter(schedule, turnDates[i - 1]) : due))

  function submit(e) {
    e.preventDefault()
    if (!title.trim()) return
    const saved = { id: chore.id ?? newId(), title: title.trim(), assignee, ...schedule }
    onSave(turns ? withTurnOrder(saved, order) : saved)
  }

  return (
    <dialog ref={dialog} className="chore-dialog" aria-labelledby="chore-form-title" onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      <form className="chore-form" onSubmit={submit}>
        <h3 id="chore-form-title">{chore.id ? 'Edit chore' : 'Add a chore'}</h3>
        <label>
          What needs doing?
          <input autoFocus required maxLength={60} placeholder="Vacuum the living room" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <fieldset>
          <legend>Who’s doing it?</legend>
          <div className="people">
            {PEOPLE.map((p) => (
              <label key={p.name} className="person">
                <input type="radio" name="assignee" className="sr-only" checked={!turns && assignee === p.id} onChange={() => { setTurns(false); setAssignee(p.id) }} />
                <span>{p.name}</span>
              </label>
            ))}
            <label className="person">
              <input type="radio" name="assignee" className="sr-only" checked={turns} onChange={takeTurns} />
              <span>Take turns</span>
            </label>
          </div>
          {turns && (
            <>
              <ol className="turns">
                {order.map((id, i) => {
                  const { name } = byId[id]
                  return (
                    <li key={id}>
                      <span className="turn-name">{i + 1}. {name}</span>
                      <span className="turn-date">{turnDates[i] && fromISO(turnDates[i]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${name} earlier`}>↑</button>
                      <button type="button" disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${name} later`}>↓</button>
                      <button type="button" disabled={order.length <= 2} onClick={() => setOrder(order.filter((o) => o !== id))} aria-label={`Leave ${name} out`}>×</button>
                    </li>
                  )
                })}
              </ol>
              {ROOMMATES.filter((r) => !order.includes(r.id)).map((r) => (
                <button key={r.id} type="button" className="link-btn" onClick={() => setOrder([...order, r.id])}>+ Add {r.name}</button>
              ))}
            </>
          )}
        </fieldset>
        <div className="form-row">
          <label>
            {repeat === 'none' ? 'Due (optional)' : 'Next due'}
            <input type="date" value={due} required={repeat !== 'none'} min={chore.due && chore.due < today ? chore.due : today} onChange={(e) => setDue(e.target.value)} />
          </label>
          <label>
            Repeats
            <select value={repeat} onChange={(e) => pickRepeat(e.target.value)}>
              {Object.entries(REPEATS).map(([id, label]) => <option key={id} value={id} disabled={turns && id === 'none'}>{label}</option>)}
            </select>
          </label>
        </div>
        <div className="draft-actions">
          {chore.id && <button type="button" className="link-btn delete-chore" onClick={onDelete}>Delete</button>}
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={!title.trim()}>{chore.id ? 'Save' : 'Add chore'}</button>
        </div>
      </form>
    </dialog>
  )
}
