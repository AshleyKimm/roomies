import { useEffect, useRef, useState } from 'react'
import { COLORS } from '../data/seed'

const MAX = 180

// The "write a note" pop-up looks like a blank sticky note you're about to pin.
export default function NewNote({ onPost, onClose }) {
  const [text, setText] = useState('')
  const [color, setColor] = useState('butter')
  const dialog = useRef(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  function submit(e) {
    e.preventDefault()
    if (!text.trim()) return
    onPost({ text: text.trim(), color })
  }

  const c = COLORS[color]
  return (
    <dialog ref={dialog} className="new-note-dialog" onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      <form className="note draft" style={{ '--paper': c.paper, '--edge': c.edge, '--ink': c.ink }} onSubmit={submit}>
        <span className="pin" aria-hidden="true" />
        <label htmlFor="note-text" className="sr-only">Your note</label>
        <textarea
          id="note-text"
          autoFocus
          maxLength={MAX}
          placeholder="Leave a note for your roomies…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e) }}
        />
        <div className="draft-row">
          <div className="swatches" role="radiogroup" aria-label="Note colour">
            {Object.entries(COLORS).map(([name, col]) => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={color === name}
                aria-label={name}
                className="swatch"
                style={{ background: col.paper, borderColor: col.edge }}
                onClick={() => setColor(name)}
              />
            ))}
          </div>
          <span className="count">{MAX - text.length}</span>
        </div>
        <div className="draft-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={!text.trim()}>Pin it 📌</button>
        </div>
      </form>
    </dialog>
  )
}
