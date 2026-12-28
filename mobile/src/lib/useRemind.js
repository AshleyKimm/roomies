import { Share } from 'react-native'
import { newId } from '../../../src/lib/id'
import { addReminder, remindedToday, reminderText } from '../../../src/lib/reminders'
import { useStore } from './store'

// Reminds a roommate inside Roomies, then offers to send the same words as a message.
// target = { to, kind, ref, due }, what = 'Water the plants'
export function useRemind(setNotice) {
  const { me, byId, reminders, setReminders, today } = useStore()

  function remind(target, what) {
    const reminder = { id: newId(), from: me, date: today, ...target }
    setReminders((all) => addReminder(all, reminder))
    const { name } = byId[target.to]
    const message = reminderText({ name, what, due: target.due, today })
    setNotice({ text: `${name} will see it in Roomies.`, label: 'Text it too', run: () => Share.share({ message }).catch(() => setNotice({ text: message })) })
  }
  return { remind, reminded: (target) => remindedToday(reminders, target, today) }
}
