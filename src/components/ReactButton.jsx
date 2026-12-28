import { useEffect, useRef } from 'react'

const REACTIONS = { '❤️': 'love', '👍': 'thumbs up', '😂': 'funny', '😮': 'wow', '😢': 'sad', '🙏': 'thank you' }

// One reaction per person: picking another swaps it, picking the same one removes it.
export default function ReactButton({ value, open, onOpenChange, onReact }) {
  const box = useRef(null)
  const button = useRef(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (e) => !box.current.contains(e.target) && onOpenChange(false)
    const closeOnEscape = (e) => {
      if (e.key !== 'Escape') return
      onOpenChange(false)
      button.current.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open, onOpenChange])

  function pick(emoji) {
    onReact(emoji === value ? null : emoji)
    onOpenChange(false)
    button.current.focus()
  }

  return (
    <div className="react" ref={box}>
      {open && (
        <div className="react-menu" role="group" aria-label="Pick a reaction">
          {Object.entries(REACTIONS).map(([emoji, name]) => (
            <button key={emoji} aria-label={name} title={name} aria-pressed={emoji === value} onClick={() => pick(emoji)}>{emoji}</button>
          ))}
        </div>
      )}
      <button ref={button} className="react-btn" aria-expanded={open} onClick={() => onOpenChange(!open)}
        aria-label={value ? `Your reaction: ${REACTIONS[value] ?? value}. Change it` : 'React to this note'}>
        {value ?? <><span aria-hidden="true">☺</span><span className="react-word">React</span></>}
      </button>
    </div>
  )
}
