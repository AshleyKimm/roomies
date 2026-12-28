import { useRef, useState } from 'react'
import ReactButton from './ReactButton'
import { useDrag } from '../hooks/useDrag'
import { useSeen } from '../hooks/useSeen'
import { ROOMMATES } from '../data/seed'

// A stable "random" number from -1 to 1 per note, so notes don't jump around between renders.
function noteRandom(id, salt) {
  let h = 2166136261
  for (const ch of salt + id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 31 - 1
}

function timeAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso)) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days}d ago`
}

const ARROWS = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }
const byId = Object.fromEntries(ROOMMATES.map((r) => [r.id, r]))

export default function StickyNote({ note, me, draggable, layer, paused, onMarkRead, onMove, onReact, onDelete }) {
  const ref = useRef(null)
  const [picking, setPicking] = useState(false)
  const author = byId[note.from]
  const mine = note.from === me
  const read = mine || note.readBy.includes(me)
  const readers = ROOMMATES.filter((r) => r.id !== note.from && note.readBy.includes(r.id))
  const reactions = note.reactions ?? {}

  useSeen(ref, { enabled: !read && !paused, onSeen: () => onMarkRead(note.id) })

  const { drag, nudge, dragHandlers } = useDrag(ref, {
    enabled: draggable, ignore: '.react, .note-delete', onDrop: (pos) => onMove(note.id, pos),
  })
  const placed = Boolean(drag || (draggable && note.pos))

  function handleKey(e) {
    if (!draggable || !ARROWS[e.key]) return
    e.preventDefault()
    nudge(...ARROWS[e.key])
  }

  const style = {
    // How far a free note sits from its grid spot. Unused when aligned.
    '--dx': noteRandom(note.id, 'x').toFixed(2),
    '--dy': noteRandom(note.id, 'y').toFixed(2),
    '--layer': layer,
    ...(drag ? { left: drag.x, top: drag.y } : placed && { left: `calc(${note.pos.x} * (100% - var(--note-w)))`, top: note.pos.y }),
  }

  return (
    <>
      {placed && <div className="empty-spot" aria-hidden="true" />}
      <article
        ref={ref}
        className={`note ${mine ? 'is-mine' : read ? 'is-read' : 'is-unread'} ${picking ? 'is-picking' : ''} ${draggable ? 'is-draggable' : ''} ${placed ? 'is-placed' : ''} ${drag ? 'is-dragging' : ''}`}
        style={style}
        {...dragHandlers}
      >
        <span className="pin" aria-hidden="true" />
        {!read && <span className="new-dot" aria-label="Unread" />}

        <button
          className="note-body"
          onClick={() => !read && onMarkRead(note.id)}
          onKeyDown={handleKey}
          aria-disabled={read}
          title={mine ? 'You wrote this note' : read ? 'You\u2019ve read this note' : 'Mark as read'}
        >
          <p className="note-text">{note.text}</p>
        </button>

        <footer className="note-foot">
          <span className="note-from">{mine ? 'You' : author?.name ?? 'Someone'} · {timeAgo(note.createdAt)}</span>
          <ul className="note-readers" aria-label="Read by">
            {readers.map((r) => {
              const reaction = reactions[r.id]
              const label = `${r.id === me ? 'You' : r.name} read this${reaction ? ` and reacted ${reaction}` : ''}`
              return (
                <li key={r.id} className="reader" title={label}>
                  <span className="reader-initial" aria-hidden="true">{r.initial}</span>
                  {reaction && <span className="reaction" aria-hidden="true">{reaction}</span>}
                  <span className="sr-only">{label}</span>
                </li>
              )
            })}
          </ul>
          {!mine && (
            <ReactButton value={reactions[me]} open={picking} onOpenChange={setPicking} onReact={(emoji) => onReact(note.id, emoji)} />
          )}
        </footer>

        {mine && (
          <button className="note-delete" onClick={() => onDelete(note.id)} aria-label="Take this note down">
            ×
          </button>
        )}
      </article>
    </>
  )
}
