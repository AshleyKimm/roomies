import { useState } from 'react'
import ChoreForm from './ChoreForm'
import ChoreCalendar from './ChoreCalendar'
import ChoreTotals from './ChoreTotals'
import { ROOMMATES } from '../data/seed'
import { REPEATS, assigneeOn, completeChore, daysBetween, dueNow, fromISO, removeChore, saveChore, todayISO, turnOrder, undoEntry } from '../lib/chores'

const byId = Object.fromEntries(ROOMMATES.map((r) => [r.id, r]))

function dueLabel(due, today) {
  if (!due) return 'any time'
  const days = daysBetween(today, due)
  if (days < 0) return days === -1 ? '1 day late' : `${-days} days late`
  if (days === 0) return 'due today'
  if (days === 1) return 'due tomorrow'
  return `due ${fromISO(due).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`
}

export default function Chores({ me, data, setData }) {
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null) // null = closed, {} = new chore, or the chore being edited
  const [notice, setNotice] = useState(null) // { text, undo }
  const today = todayISO()

  const isLate = (c) => c.due && c.due < today
  const myDueCount = dueNow(data.chores, me, today).length
  const shown = data.chores
    .filter((c) => filter === 'all' || assigneeOn(c, c.due) === me)
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'))

  function markDone(chore) {
    const entryId = crypto.randomUUID()
    setData((d) => completeChore(d, { choreId: chore.id, entryId, by: me, date: today }))
    setNotice({ text: `${byId[me].emoji} ${byId[me].name} did “${chore.title}”. It’s on the calendar!`, undo: () => setData((d) => undoEntry(d, entryId)) })
  }
  function remove(chore) {
    setData((d) => removeChore(d, chore.id))
    setNotice({ text: `Removed “${chore.title}”.`, undo: () => setData((d) => saveChore(d, chore)) })
  }
  function save(chore) {
    setData((d) => saveChore(d, chore))
    setEditing(null)
    setNotice(null)
    setFilter('all')
  }
  function undoFromCalendar(entryId) {
    setData((d) => undoEntry(d, entryId))
    setNotice(null)
  }

  return (
    <>
      <div className="panel board-bar">
        <div>
          <h2>Chores</h2>
          <p className="sub">
            {myDueCount ? <><strong>{myDueCount}</strong> {myDueCount === 1 ? 'chore' : 'chores'} for you today</> : 'Nothing due for you today ✨'}
          </p>
        </div>
        <div className="board-actions">
          <div className="segmented" role="group" aria-label="Show">
            <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Everyone</button>
            <button aria-pressed={filter === 'mine'} onClick={() => setFilter('mine')}>Mine</button>
          </div>
          <button className="btn" onClick={() => setEditing({})}>+ Add chore</button>
        </div>
      </div>

      <div role="status">
        {notice && (
          <p className="notice">
            <span>{notice.text}</span>
            <button className="link-btn" onClick={() => { notice.undo(); setNotice(null) }}>Undo</button>
          </p>
        )}
      </div>

      <section className="panel" aria-label="Chores to do">
        <h3>To do</h3>
        {shown.length === 0 && <p className="sub">{filter === 'mine' ? 'Nothing is assigned to you.' : 'No chores yet. Add the first one!'}</p>}
        <ul className="chore-list">
          {shown.map((c) => {
            const who = byId[assigneeOn(c, c.due)]
            return (
              <li key={c.id} className="chore">
                <span className={`who ${who ? '' : 'anyone'}`} data-color={who?.color} aria-hidden="true">{who?.emoji ?? '?'}</span>
                <div className="chore-info">
                  <strong>{c.title}</strong>
                  <span className="chore-meta">
                    {who ? (who.id === me ? 'You' : who.name) : 'Anyone'} · <span className={isLate(c) ? 'late' : ''}>{dueLabel(c.due, today)}</span>
                    {c.repeat !== 'none' && ` · ${REPEATS[c.repeat].toLowerCase()}`}
                    {c.rotation && ` · 🔄 next up: ${byId[turnOrder(c)[1]]?.name}`}
                  </span>
                </div>
                <div className="chore-actions">
                  <button className="btn small" onClick={() => markDone(c)} aria-label={`I did it: ${c.title}`}>I did it ✓</button>
                  <button className="link-btn" onClick={() => setEditing(c)} aria-label={`Edit ${c.title}`}>Edit</button>
                  <button className="link-btn" onClick={() => remove(c)} aria-label={`Delete ${c.title}`}>Delete</button>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <ChoreCalendar data={data} today={today} onUndo={undoFromCalendar} />
      <ChoreTotals log={data.log} today={today} />

      {editing && <ChoreForm chore={editing} today={today} onSave={save} onClose={() => setEditing(null)} />}
    </>
  )
}
