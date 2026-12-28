import { useEffect, useRef } from 'react'

// A pop-up. Escape or clicking outside closes it.
export default function Dialog({ title, onClose, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog ref={dialog} className="chore-dialog" aria-label={title} onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}>
      {children}
    </dialog>
  )
}
