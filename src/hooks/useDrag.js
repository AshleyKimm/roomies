import { useEffect, useRef, useState } from 'react'

const HOLD_MS = 250 // touch: press and hold to pick a note up, so a quick swipe still scrolls the page

const clamp = (n, max) => Math.min(Math.max(n, 0), Math.max(max, 0))

// Where the element appears inside its board right now, including its scattered offset.
function locate(el) {
  const [dx, dy] = getComputedStyle(el).translate.split(' ').map(parseFloat)
  return { x: el.offsetLeft + (dx || 0), y: el.offsetTop + (dy || 0) }
}

// Drag an element around its offsetParent. `drag` is the live { x, y } in pixels, or null.
// onDrop gets { x, y, h }: x is 0..1 across the free width so it survives resizing; y and h are pixels.
export function useDrag(ref, { enabled, ignore, onDrop }) {
  const [drag, setDrag] = useState(null)
  const dragging = useRef(false)
  const justDragged = useRef(false)
  const stop = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!enabled) return
    // Once a note is picked up, stop the page from scrolling or opening a long-press menu.
    const block = (e) => dragging.current && e.preventDefault()
    el.addEventListener('touchmove', block, { passive: false })
    el.addEventListener('contextmenu', block)
    return () => {
      stop.current?.()
      el.removeEventListener('touchmove', block)
      el.removeEventListener('contextmenu', block)
    }
  }, [ref, enabled])

  function keepInside({ x, y }) {
    const el = ref.current
    const board = el.offsetParent
    return { x: clamp(x, board.clientWidth - el.offsetWidth), y: clamp(y, board.clientHeight - el.offsetHeight) }
  }
  function drop({ x, y }) {
    const el = ref.current
    const room = el.offsetParent.clientWidth - el.offsetWidth
    onDrop({ x: room > 0 ? x / room : 0, y, h: el.offsetHeight })
  }

  function onPointerDown(e) {
    if (!enabled || e.button !== 0 || !e.isPrimary || e.target.closest(ignore)) return
    const touch = e.pointerType === 'touch'
    const { pointerId, pageX, pageY } = e
    const listeners = new AbortController()
    let base = null
    let at = null
    let timer

    const begin = () => {
      dragging.current = true
      base = locate(ref.current)
      at = keepInside(base)
      setDrag(at)
    }
    const end = () => {
      clearTimeout(timer)
      listeners.abort()
      dragging.current = false
      stop.current = null
      setDrag(null)
    }
    const on = (type, handler) =>
      window.addEventListener(type, (ev) => ev.pointerId === pointerId && handler(ev), { signal: listeners.signal })

    on('pointermove', (ev) => {
      const dx = ev.pageX - pageX
      const dy = ev.pageY - pageY
      if (!base) {
        const distance = Math.hypot(dx, dy)
        if (touch && distance > 10) return end()
        if (touch || distance < 5) return
        begin()
      }
      at = keepInside({ x: base.x + dx, y: base.y + dy })
      setDrag(at)
    })
    on('pointerup', () => {
      if (at) {
        drop(at)
        justDragged.current = true
        setTimeout(() => { justDragged.current = false }, 50)
      }
      end()
    })
    on('pointercancel', end)
    if (touch) timer = setTimeout(begin, HOLD_MS)
    stop.current = end
  }

  // Letting go after a drag shouldn't also count as clicking the note.
  function onClickCapture(e) {
    if (!justDragged.current) return
    e.preventDefault()
    e.stopPropagation()
  }

  function nudge(dx, dy) {
    const { x, y } = locate(ref.current)
    drop(keepInside({ x: x + dx, y: y + dy }))
  }

  return { drag, nudge, dragHandlers: { onPointerDown, onClickCapture } }
}
