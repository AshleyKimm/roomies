import { useRef, useState } from 'react'
import ReactButton from './ReactButton'
import { useDrag } from '../hooks/useDrag'
import { useSeen } from '../hooks/useSeen'
import { COLORS, ROOMMATES } from '../data/seed'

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

export default function StickyNote({ note, me, aligned, draggable, layer, paused, onMarkRead, onMove, onReact, onDelete }) {
  const ref = useRef(null)
  const [tilt, setTilt] = useState({ x: 0, y: 0, active: false })
  const [picking, setPicking] = useState(false)
  const color = COLORS[note.color] ?? COLORS.butter
  const author = byId[note.from]
  const mine = note.from === me
  const read = mine || note.readBy.includes(me)
  const readers = ROOMMATES.filter((r) => r.id !== note.from)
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

  // Tilt toward the pointer: the note leans like paper pinned at the top.
  function handleMove(e) {
    if (picking || drag) return // hold still while choosing a reaction or being dragged
    const box = ref.current.getBoundingClientRect()
    const px = (e.clientX - box.left) / box.width - 0.5   // -0.5 .. 0.5
    const py = (e.clientY - box.top) / box.height - 0.5
    setTilt({ x: -py * 14, y: px * 16, active: true })
  }
  const reset = () => setTilt({ x: 0, y: 0, active: false })

  const rest = aligned ? 0 : noteRandom(note.id, 'tilt') * 4 // degrees
  const style = {
    '--paper': color.paper,
    '--edge': color.edge,
    '--ink': color.ink,
    // How far a free note sits from its grid spot. Unused when aligned.
    '--dx': noteRandom(note.id, 'x').toFixed(2),
    '--dy': noteRandom(note.id, 'y').toFixed(2),
    '--layer': layer,
    ...(drag ? { left: drag.x, top: drag.y } : placed && { left: `calc(${note.pos.x} * (100% - var(--note-w)))`, top: note.pos.y }),
    transform: drag ? `rotate(${rest}deg) scale(1.05)` : tilt.active
      ? `perspective(700px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) rotate(${rest * -0.6}deg) translateY(-6px) scale(1.04)`
      : `rotate(${rest}deg)`,
  }

  return (
    <>
      {placed && <div className="empty-spot" aria-hidden="true" />}
      <article
        ref={ref}
        className={`note ${mine ? 'is-mine' : read ? 'is-read' : 'is-unread'} ${tilt.active ? 'is-lifted' : ''} ${picking ? 'is-picking' : ''} ${draggable ? 'is-draggable' : ''} ${placed ? 'is-placed' : ''} ${drag ? 'is-dragging' : ''}`}
        style={style}
        onPointerMove={handleMove}
        onPointerLeave={reset}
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

        <div className="note-readers">
          <span>Read by</span>
          <ul>
            {readers.map((r) => {
              const hasRead = note.readBy.includes(r.id)
              const reaction = reactions[r.id]
              const label = `${r.id === me ? 'You' : r.name}: ${hasRead ? 'read' : 'not read yet'}${reaction ? `, reacted ${reaction}` : ''}`
              return (
                <li key={r.id} className={`reader ${hasRead ? 'has-read' : ''}`} title={label}>
                  <span className="reader-icon" aria-hidden="true">{r.emoji}</span>
                  {hasRead && <span className={reaction ? 'badge reaction' : 'badge'} aria-hidden="true">{reaction ?? '✓'}</span>}
                  <span className="sr-only">{label}</span>
                </li>
              )
            })}
          </ul>
        </div>

        <footer className="note-foot">
          <span className="note-from">
            {author?.emoji} {mine ? 'you' : author?.name ?? 'someone'} · {timeAgo(note.createdAt)}
          </span>
        </footer>

        {!mine && (
          <ReactButton value={reactions[me]} open={picking} onOpenChange={setPicking} onReact={(emoji) => onReact(note.id, emoji)} />
        )}
        {mine && (
          <button className="note-delete" onClick={() => onDelete(note.id)} aria-label="Take this note down">
            ×
          </button>
        )}
      </article>
    </>
  )
}
