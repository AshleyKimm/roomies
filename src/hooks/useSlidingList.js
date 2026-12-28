import { useLayoutEffect, useRef } from 'react'

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// When rows change order, slides each one from where it was to where it is now.
// Rows are the list's children, matched between renders by their data-row value.
export function useSlidingList(listRef) {
  const tops = useRef(new Map())

  useLayoutEffect(() => {
    const next = new Map()
    for (const row of listRef.current?.children ?? []) {
      const id = row.dataset.row
      if (!id || next.has(id)) continue
      next.set(id, row.offsetTop)
      const moved = tops.current.has(id) ? tops.current.get(id) - row.offsetTop : 0
      if (moved && !reducedMotion()) {
        row.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.3,.8,.3,1)' })
      }
    }
    tops.current = next
  })
}
