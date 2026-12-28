import { useEffect, useRef, useState } from 'react'

const MAX = 180

// The "write a note" pop-up looks like a blank sticky note you're about to pin.
export default function NewNote({ onPost, onClose }) {
  const [text, setText] = useState('')
  const dialog = useRef(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  function submit(e) {
    e.preventDefault()
    if (!text.trim()) return
    onPost(text.trim())
  }

  return (
    <dialog ref={dialog} className="new-note-dialog" onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      <form className="note draft" onSubmit={submit}>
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
        <div className="draft-actions">
          <span className="count">{MAX - text.length}</span>
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={!text.trim()}>Add note</button>
        </div>
      </form>
    </dialog>
  )
}
