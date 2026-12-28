import { useEffect, useState } from 'react'

// Keeps a piece of state in the browser's localStorage so notes survive a page refresh.
// This is a stand-in until Roomies has a real backend shared by everyone in the home.
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved !== null ? JSON.parse(saved) : initialValue
    } catch {
      return initialValue // private mode or blocked storage: just start fresh
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // storage unavailable: the board still works, it just won't remember
    }
  }, [key, value])

  return [value, setValue]
}
