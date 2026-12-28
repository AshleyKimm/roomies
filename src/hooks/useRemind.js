import { newId } from '../lib/id'
import { addReminder, remindedToday, reminderText } from '../lib/reminders'
import { useHome } from './useHome'

// Reminds a roommate inside Roomies, then offers the same words to send as a message.
// target = { to, kind, ref, due }, what = 'Water the plants'
export function useRemind(today, setNotice) {
  const { me, byId, reminders, setReminders } = useHome()

  async function send(text) {
    try {
      if (navigator.share) return await navigator.share({ text })
      await navigator.clipboard.writeText(text)
      setNotice({ text: 'Copied. Paste it into a message.' })
    } catch (e) {
      if (e.name !== 'AbortError') setNotice({ text }) // sharing is blocked, so show the words to copy by hand
    }
  }
  function remind(target, what) {
    const reminder = { id: newId(), from: me, date: today, ...target }
    setReminders((all) => addReminder(all, reminder))
    const { name } = byId[target.to]
    const text = reminderText({ name, what, due: target.due, today })
    setNotice({ text: `${name} will see your reminder in Roomies.`, label: navigator.share ? 'Text it too' : 'Copy as a text', run: () => send(text) })
  }
  return { remind, reminded: (target) => remindedToday(reminders, target, today) }
}
