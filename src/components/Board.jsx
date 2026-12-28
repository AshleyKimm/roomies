import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import StickyNote from './StickyNote'
import NewNote from './NewNote'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useHome } from '../hooks/useHome'
import { isUnread } from '../lib/notes'
import { newId } from '../lib/id'

export default function Board() {
  const { me, people, notes, setNotes } = useHome()
  const [arrange, setArrange] = useLocalStorage('roomies.arrange', 'newest') // newest | oldest | person
  const [layout, setLayout] = useLocalStorage('roomies.layout', 'free') // free | aligned
  const [filter, setFilter] = useState('all')
  const [from, setFrom] = useState('all')
  const [justRead, setJustRead] = useState([]) // keeps notes in the Unread view while you're still reading them
  const [showOptions, setShowOptions] = useState(false)
  const [writing, setWriting] = useState(false)
  const board = useRef(null)
  const [noteWidth, setNoteWidth] = useState(0)

  // Notes you've placed by hand leave the grid, so tell them how wide a grid column is.
  useLayoutEffect(() => {
    const measure = () => setNoteWidth(parseFloat(getComputedStyle(board.current).gridTemplateColumns) || 0)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(board.current)
    return () => observer.disconnect()
  }, [])

  const unreadCount = notes.filter((n) => isUnread(n, me)).length
  const filtered = filter !== 'all' || from !== 'all'
  const shown = notes
    .filter((n) => from === 'all' || n.from === from)
    .filter((n) => filter === 'all' || isUnread(n, me) || justRead.includes(`${me}:${n.id}`))
    .sort((a, b) => (new Date(b.createdAt) - new Date(a.createdAt)) * (arrange === 'oldest' ? -1 : 1))
  const groups = arrange === 'person'
    ? people.map((r) => ({ person: r, notes: shown.filter((n) => n.from === r.id) })).filter((g) => g.notes.length)
    : [{ person: null, notes: shown }]

  // Notes can be dragged anywhere, except where the layout decides: aligned or grouped by person.
  const draggable = layout !== 'aligned' && arrange !== 'person'
  const placed = draggable ? shown.filter((n) => n.pos) : []
  const lowest = Math.max(0, ...placed.map((n) => n.pos.y + n.pos.h))
  // The most recently written or moved note sits on top.
  const touched = (n) => Math.max(new Date(n.createdAt), n.movedAt ?? 0)
  const layers = [...shown].sort((a, b) => touched(a) - touched(b)).map((n) => n.id)

  function showFilter(value) {
    setFilter(value)
    setJustRead([])
  }
  function clearFilters() {
    showFilter('all')
    setFrom('all')
  }
  // Reading is one-way: once you've read a note, it stays read.
  function markRead(id) {
    setNotes((all) => all.map((n) => n.id === id && isUnread(n, me) ? { ...n, readBy: [...n.readBy, me] } : n))
    setJustRead((all) => [...all, `${me}:${id}`])
  }
  function react(id, emoji) {
    markRead(id)
    setNotes((all) => all.map((n) => {
      if (n.id !== id) return n
      const reactions = { ...n.reactions }
      if (emoji) reactions[me] = emoji
      else delete reactions[me]
      return { ...n, reactions }
    }))
  }
  function post(text) {
    const note = { id: newId(), text, from: me, createdAt: new Date().toISOString(), readBy: [], reactions: {} }
    setNotes((all) => [note, ...all])
    setWriting(false)
    clearFilters()
  }
  function move(id, pos) {
    const movedAt = Date.now()
    setNotes((all) => all.map((n) => (n.id === id ? { ...n, pos, movedAt } : n)))
  }
  function resetPositions() {
    setNotes((all) => all.map((n) => ({ ...n, pos: null })))
  }
  function remove(id) {
    setNotes((all) => all.filter((n) => n.id !== id))
  }

  return (
    <>
      <div className="notes-head">
        <div className="board-bar">
          <div>
            <h2>Notes</h2>
            <p className="sub">
              {unreadCount ? <><strong>{unreadCount}</strong> new {unreadCount === 1 ? 'note' : 'notes'} for you</> : 'You\u2019re all caught up'}
            </p>
          </div>
          <div className="board-actions">
            <button className="link-btn" aria-expanded={showOptions} onClick={() => setShowOptions(!showOptions)}>
              {filtered ? 'Filter (on)' : 'Filter'}
            </button>
            <button className="btn" onClick={() => setWriting(true)}>+ Add</button>
          </div>
        </div>

        {showOptions && (
          <div className="filters panel">
            <div className="segmented" role="group" aria-label="Show">
              <button aria-pressed={filter === 'all'} onClick={() => showFilter('all')}>All</button>
              <button aria-pressed={filter === 'unread'} onClick={() => showFilter('unread')}>Unread</button>
            </div>
            <label>
              From
              <select value={from} onChange={(e) => setFrom(e.target.value)}>
                <option value="all">Everyone</option>
                {people.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </label>
            <label>
              Arrange
              <select value={arrange} onChange={(e) => setArrange(e.target.value)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="person">Grouped by person</option>
              </select>
            </label>
            <div className="segmented" role="group" aria-label="Layout">
              <button aria-pressed={layout !== 'aligned'} onClick={() => setLayout('free')}>Free</button>
              <button aria-pressed={layout === 'aligned'} onClick={() => setLayout('aligned')}>Aligned</button>
            </div>
            {placed.length > 0 && <button className="link-btn" onClick={resetPositions}>Reset positions</button>}
            {filtered && <button className="link-btn" onClick={clearFilters}>Clear filters</button>}
          </div>
        )}
      </div>

      <section ref={board} className={`board ${layout === 'aligned' ? 'is-aligned' : 'is-free'}`} style={{ '--note-w': `${noteWidth}px`, '--lowest': `${lowest}px` }} aria-label="Notes">
        {groups.map(({ person, notes: list }) => (
          <Fragment key={person?.id ?? 'all'}>
            {person && (
              <h3 className="group-label">
                {person.name} <small>{list.length} {list.length === 1 ? 'note' : 'notes'}</small>
              </h3>
            )}
            {list.map((n) => (
              <StickyNote
                key={n.id}
                note={n}
                me={me}
                draggable={draggable}
                layer={layers.indexOf(n.id) + 1}
                paused={writing}
                onMarkRead={markRead}
                onMove={move}
                onReact={react}
                onDelete={remove}
              />
            ))}
          </Fragment>
        ))}
        {shown.length === 0 && (
          <p className="empty">
            {!filtered ? 'The board is empty. Pin the first note!' : filter === 'unread' ? 'No unread notes. Nice!' : 'No notes from them yet.'}
          </p>
        )}
      </section>

      {writing && <NewNote onPost={post} onClose={() => setWriting(false)} />}
    </>
  )
}
