import { useEffect, useEffectEvent } from 'react'

// Calls onSeen once most of the element has stayed on screen, in an open tab, long enough to read.
export function useSeen(ref, { enabled, onSeen, delay = 2000 }) {
  const seen = useEffectEvent(onSeen)

  useEffect(() => {
    if (!enabled) return
    let timer
    let onScreen = false
    const update = () => {
      clearTimeout(timer)
      if (onScreen && !document.hidden) timer = setTimeout(() => seen(), delay)
    }
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries.at(-1).isIntersecting
      update()
    }, { threshold: 0.6 })
    observer.observe(ref.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [ref, enabled, delay])
}
