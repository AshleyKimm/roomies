import { addDays, assigneeOn, dueLabel } from './chores.js'
import { money, rentRows } from './money.js'

// A reminder = { id, to, from, kind: 'chore' | 'rent', ref, due, date, seen }.
// ref is the chore's id, or the month for rent.
const sameThing = (a, b) => a.kind === b.kind && a.ref === b.ref && a.due === b.due && a.to === b.to

// One reminder a day for each thing is plenty.
export const remindedToday = (reminders, target, today) => reminders.some((r) => sameThing(r, target) && r.date === today)

// Adds a reminder, replacing an earlier one about the same thing and dropping very old ones.
export const addReminder = (reminders, reminder) =>
  [...reminders.filter((r) => !sameThing(r, reminder) && r.date >= addDays(reminder.date, -30)), reminder]

export const markSeen = (reminders, ids) => reminders.map((r) => (ids.includes(r.id) ? { ...r, seen: true } : r))

// Reminders you haven't dismissed, about things that still aren't done. Adds the words to show.
export function openReminders({ reminders, chores, rent, me, ids }) {
  return reminders.filter((r) => r.to === me && !r.seen).flatMap((r) => {
    if (r.kind === 'rent') {
      const mine = rentRows(rent, ids, r.ref).find((row) => row.id === me)
      return mine?.amount && !mine.paidOn ? [{ ...r, what: `Pay rent (${money(mine.amount)})` }] : []
    }
    const chore = chores.chores.find((c) => c.id === r.ref && c.due === r.due && assigneeOn(c, c.due) === me)
    return chore ? [{ ...r, what: chore.title }] : []
  })
}

// The same reminder as a text message.
export function reminderText({ name, what, due, today }) {
  const label = dueLabel(due, today)
  return `Hi ${name}! Friendly reminder: ${what} (${/late|today|tomorrow/.test(label) ? label : `due ${label}`}).`
}
