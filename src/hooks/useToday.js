import { useEffect, useState } from 'react'
import { todayISO } from '../lib/chores'

// Today's date, kept right when the page stays open past midnight.
export function useToday() {
  const [today, setToday] = useState(todayISO)
  useEffect(() => {
    const check = () => setToday(todayISO())
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}
