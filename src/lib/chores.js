// Pure chore logic: dates are local 'YYYY-MM-DD' strings, which also sort correctly as text.
// data = { chores: [...], log: [...] }. The log is the permanent record of who did what.

export const REPEATS = {
  none: 'Just once',
  daily: 'Every day',
  weekly: 'Every week',
  biweekly: 'Every 2 weeks',
  monthly: 'Every month',
}
const STEP_DAYS = { daily: 1, weekly: 7, biweekly: 14 }

const pad = (n) => String(n).padStart(2, '0')
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayISO = () => toISO(new Date())
export function fromISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function addDays(iso, n) {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}
// Rounding absorbs the 23- and 25-hour days when clocks change.
export const daysBetween = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 86_400_000)

// The nth date in a repeating schedule. Monthly chores on the 31st use the last day of shorter months.
function occurrence({ start, repeat }, n) {
  if (repeat !== 'monthly') return addDays(start, n * STEP_DAYS[repeat])
  const s = fromISO(start)
  const lastDay = new Date(s.getFullYear(), s.getMonth() + n + 1, 0).getDate()
  return toISO(new Date(s.getFullYear(), s.getMonth() + n, Math.min(s.getDate(), lastDay)))
}

export function nextAfter(chore, iso) {
  const step = chore.repeat === 'monthly' ? 31 : STEP_DAYS[chore.repeat]
  let n = Math.max(0, Math.floor(daysBetween(chore.start, iso) / step))
  while (occurrence(chore, n) <= iso) n++
  return occurrence(chore, n)
}

// How many repeats after the first date a scheduled date falls.
function occurrenceIndex({ start, repeat }, iso) {
  if (repeat !== 'monthly') return Math.round(daysBetween(start, iso) / STEP_DAYS[repeat])
  const a = fromISO(start)
  const b = fromISO(iso)
  return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth()
}

// Who a chore belongs to on one of its due dates. Turns follow the schedule, so a missed
// or swapped turn doesn't shift everyone else's.
export function assigneeOn(chore, iso) {
  if (!chore.rotation) return chore.assignee
  return chore.rotation[occurrenceIndex(chore, iso) % chore.rotation.length]
}

// The turn order starting from whoever is up on the chore's current due date...
export function turnOrder(chore) {
  const k = occurrenceIndex(chore, chore.due) % chore.rotation.length
  return [...chore.rotation.slice(k), ...chore.rotation.slice(0, k)]
}
// ...and back: a chore whose turn order begins with order[0] on its current due date.
export function withTurnOrder(chore, order) {
  const k = occurrenceIndex(chore, chore.due) % order.length
  return { ...chore, assignee: null, rotation: order.map((_, i) => order[(i - k + order.length) % order.length]) }
}

// A roommate's chores that are due today or already late.
export const dueNow = (chores, who, today) => chores.filter((c) => c.due && c.due <= today && assigneeOn(c, c.due) === who)

// Dates a chore is still due between two days (inclusive), including future repeats.
export function dueDates(chore, from, to) {
  if (!chore.due) return []
  if (chore.repeat === 'none') return chore.due >= from && chore.due <= to ? [chore.due] : []
  const dates = []
  let d = chore.due >= from ? chore.due : nextAfter(chore, addDays(from, -1))
  while (d <= to) {
    dates.push(d)
    d = nextAfter(chore, d)
  }
  return dates
}

export function saveChore(data, chore) {
  const exists = data.chores.some((c) => c.id === chore.id)
  return { ...data, chores: exists ? data.chores.map((c) => (c.id === chore.id ? chore : c)) : [...data.chores, chore] }
}

export const removeChore = (data, id) => ({ ...data, chores: data.chores.filter((c) => c.id !== id) })

// Logs the chore, then moves a repeating chore to its next date or takes a one-time chore off the list.
export function completeChore(data, { choreId, entryId, by, date }) {
  const chore = data.chores.find((c) => c.id === choreId)
  if (!chore) return data
  const nextDue = chore.repeat === 'none' ? null : nextAfter(chore, chore.due > date ? chore.due : date)
  const entry = { id: entryId, choreId, title: chore.title, by, date, chore, nextDue }
  return {
    ...data,
    chores: nextDue ? data.chores.map((c) => (c.id === choreId ? { ...c, due: nextDue } : c)) : data.chores.filter((c) => c.id !== choreId),
    log: [...data.log, entry],
  }
}

// Removes a log entry and puts the chore back as it was, unless it has been changed or done again since.
export function undoEntry(data, entryId) {
  const entry = data.log.find((e) => e.id === entryId)
  if (!entry) return data
  const log = data.log.filter((e) => e.id !== entryId)
  if (!entry.nextDue) return { ...saveChore(data, entry.chore), log }
  const latest = data.log.findLast((e) => e.choreId === entry.choreId) === entry
  const chores = data.chores.map((c) =>
    c.id === entry.choreId && latest && c.due === entry.nextDue && c.start === entry.chore.start && c.repeat === entry.chore.repeat
      ? { ...c, due: entry.chore.due } : c)
  return { ...data, chores, log }
}

// Today's to-do list. Chores done today stay on it until tomorrow, and a repeating chore's next
// date waits until then too, so it isn't listed twice. A deleted repeating chore drops off.
export function todayList(data, today) {
  const choreById = Object.fromEntries(data.chores.map((c) => [c.id, c]))
  const done = data.log
    .filter((e) => e.date === today && (!e.nextDue || choreById[e.choreId]))
    .map((entry) => ({ entry, chore: choreById[entry.choreId] }))
    .reverse()
  const doneIds = new Set(done.map((d) => d.entry.choreId))
  const todo = data.chores
    .filter((c) => !(doneIds.has(c.id) && c.due > today))
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'))
  return { done, todo }
}

export function dueLabel(due, today) {
  if (!due) return 'any time'
  const days = daysBetween(today, due)
  if (days < 0) return days === -1 ? '1 day late' : `${-days} days late`
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return fromISO(due).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

// One row per chore name: { title, counts: { roommateId: n }, total }, most-done first.
export function tally(log) {
  const rows = new Map()
  for (const e of log) {
    const key = e.title.trim().toLowerCase()
    const row = rows.get(key) ?? { title: e.title, counts: {}, total: 0 }
    row.counts[e.by] = (row.counts[e.by] ?? 0) + 1
    row.total++
    rows.set(key, row)
  }
  return [...rows.values()].sort((a, b) => b.total - a.total || a.title.localeCompare(b.title))
}
