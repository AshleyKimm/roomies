import { useHome } from '../hooks/useHome'
import { markSeen, openReminders } from '../lib/reminders'

// Reminders your roommates sent you, one quiet line each, until you do the thing or dismiss it.
export default function Nudges() {
  const { me, byId, people, reminders, setReminders, chores, rent } = useHome()
  const open = openReminders({ reminders, chores, rent, me, ids: people.map((p) => p.id) })
  if (!open.length) return null
  return (
    <ul className="nudges" aria-label="Reminders for you">
      {open.map((r) => (
        <li key={r.id}>
          <span>{byId[r.from]?.name ?? 'A roommate'} reminded you: <strong>{r.what}</strong></span>
          <button className="link-btn" onClick={() => setReminders((all) => markSeen(all, [r.id]))} aria-label={`Dismiss reminder: ${r.what}`}>×</button>
        </li>
      ))}
    </ul>
  )
}
