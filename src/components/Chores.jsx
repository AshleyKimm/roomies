import { useRef, useState } from 'react'
import ChoreForm from './ChoreForm'
import ChoreCalendar from './ChoreCalendar'
import Notice from './Notice'
import Who from './Who'
import { useHome } from '../hooks/useHome'
import { useRemind } from '../hooks/useRemind'
import { reducedMotion, useSlidingList } from '../hooks/useSlidingList'
import { newId } from '../lib/id'
import { assigneeOn, completeChore, dueLabel, dueNow, removeChore, saveChore, todayList, undoEntry } from '../lib/chores'

const VIEWS = { todo: 'To do', calendar: 'Calendar' }

export default function Chores({ today }) {
  const { me, people, byId, chores: data, setChores: setData } = useHome()
  const [view, setView] = useState('todo')
  const [editing, setEditing] = useState(null) // null = closed, {} = new chore, or the chore being edited
  const [notice, setNotice] = useState(null) // { text, label, run }
  const list = useRef(null)
  useSlidingList(list)
  const { remind, reminded } = useRemind(today, setNotice)

  const isLate = (c) => c.due && c.due < today
  const myDueCount = dueNow(data.chores, me, today).length
  const { done, todo } = todayList(data, today)

  function markDone(chore) {
    const entryId = newId()
    setData((d) => completeChore(d, { choreId: chore.id, entryId, by: me, date: today }))
    setNotice(null)
    // It moves to the top of the list, so make sure the top is on screen.
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }
  function remove(chore) {
    setData((d) => removeChore(d, chore.id))
    setEditing(null)
    setNotice({ text: `Removed “${chore.title}”.`, run: () => setData((d) => saveChore(d, chore)) })
  }
  function save(chore) {
    setData((d) => saveChore(d, chore))
    setEditing(null)
    setNotice(null)
    setView('todo')
  }
  function undoDone(entryId) {
    setData((d) => undoEntry(d, entryId))
    setNotice(null)
  }

  return (
    <>
      <section className={`panel chore-sheet is-${view}`} aria-label="Chores">
        <span className="pin" aria-hidden="true" />
        <div className="board-bar">
          <div>
            <h2>Chores</h2>
            <p className="sub">{myDueCount ? <><strong>{myDueCount}</strong> for you today</> : 'Nothing for you today'}</p>
          </div>
          <button className="btn" onClick={() => setEditing({})}>+ Add</button>
        </div>
        <div className="views" role="group" aria-label="View">
          {Object.entries(VIEWS).map(([id, label]) => (
            <button key={id} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>
          ))}
        </div>

        {view === 'todo' && (
          <ul className="chore-list" ref={list}>
            {todo.length + done.length === 0 && <li className="sub">No chores yet. Add the first one!</li>}
            {done.map(({ entry: e, chore }) => {
              const who = byId[e.by]
              return (
                <li key={e.id} data-row={e.choreId} className="chore is-done">
                  <button className="chore-open" disabled={!chore} onClick={() => setEditing(chore)} title={chore && 'Edit'}>
                    <Who person={who} />
                    <span className="chore-info">
                      <strong>{e.title}</strong>
                      <span className="chore-meta">{e.by === me ? 'You' : who?.name} · done</span>
                    </span>
                  </button>
                  <button className="check" onClick={() => undoDone(e.id)} aria-label={`Undo: ${e.title}`} title="Undo">✓</button>
                </li>
              )
            })}
            {todo.map((c) => {
              const who = byId[assigneeOn(c, c.due)]
              const target = { to: who?.id, kind: 'chore', ref: c.id, due: c.due }
              return (
                <li key={c.id} data-row={c.id} className="chore">
                  <button className="chore-open" onClick={() => setEditing(c)} title="Edit">
                    <Who person={who} />
                    <span className="chore-info">
                      <strong>{c.title}</strong>
                      <span className="chore-meta">
                        {who ? (who.id === me ? 'You' : who.name) : 'Anyone'} · <span className={isLate(c) ? 'late' : ''}>{dueLabel(c.due, today)}</span>
                      </span>
                    </span>
                  </button>
                  {who && who.id !== me && people.includes(who) && c.due && c.due <= today && (
                    <button className="link-btn" disabled={reminded(target)} onClick={() => remind(target, c.title)} aria-label={`${reminded(target) ? 'Reminded' : 'Remind'} ${who.name}: ${c.title}`}>{reminded(target) ? 'Reminded' : 'Remind'}</button>
                  )}
                  <button className="check" onClick={() => markDone(c)} aria-label={`I did it: ${c.title}`} title="I did it">✓</button>
                </li>
              )
            })}
          </ul>
        )}
        {view === 'calendar' && <ChoreCalendar data={data} today={today} onUndo={undoDone} />}
      </section>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {editing && (
        <ChoreForm chore={editing} today={today} onSave={save} onDelete={() => remove(editing)} onClose={() => setEditing(null)} />
      )}
    </>
  )
}
