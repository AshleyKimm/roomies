import { addDays, fromISO, toISO } from './chores.js'

// Pure rent and shared cost logic. Amounts are whole cents, so nothing is lost to rounding.
// rent = { total, day, shares, since, paid, costs }
//   shares: null for an equal split, or { personId: cents }
//   paid:   { 'YYYY-MM': { personId: { date, amount } } }
//   costs:  [{ id, title, amount, paidBy, split: [personId], date, settle }]
export const EMPTY_RENT = { total: 0, day: 1, shares: null, since: null, paid: {}, costs: [] }

// '1,234.5' -> 123450, or null if it isn't an amount.
export function toCents(text) {
  const clean = String(text).replace(/[$,\s]/g, '')
  return /^(\d{1,7}(\.\d{0,2})?|\.\d{1,2})$/.test(clean) ? Math.round(parseFloat(clean) * 100) : null
}
export const fromCents = (cents) => (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100))
export const money = (cents) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 ? 2 : 0 })

// Splits an amount so the parts always add up. The first people pay the leftover cents.
export function splitEvenly(total, ids) {
  const base = Math.floor(total / ids.length)
  const extra = total - base * ids.length
  return Object.fromEntries(ids.map((id, i) => [id, base + (i < extra ? 1 : 0)]))
}

export const monthOf = (iso) => iso.slice(0, 7)
export function shiftMonth(month, n) {
  const d = fromISO(`${month}-01`)
  return monthOf(toISO(new Date(d.getFullYear(), d.getMonth() + n, 1)))
}
// Rent due on the 31st is due on the last day of shorter months.
export function rentDue(rent, month) {
  const d = fromISO(`${month}-01`)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return `${month}-${String(Math.min(rent.day, last)).padStart(2, '0')}`
}

// Each roommate's share for a month: { id, amount, paidOn }. A paid share keeps the amount that was paid.
export function rentRows(rent, ids, month) {
  const shares = rent.shares ?? splitEvenly(rent.total, ids)
  return ids.map((id) => {
    const paid = rent.paid[month]?.[id]
    return { id, amount: paid?.amount ?? shares[id] ?? 0, paidOn: paid?.date ?? null }
  })
}
// False when custom shares stopped matching the total, such as after someone moved in or out.
export const sharesAddUp = (rent, ids) => !rent.shares || ids.reduce((sum, id) => sum + (rent.shares[id] ?? 0), 0) === rent.total
export function markPaid(rent, { month, id, amount, date }) {
  return { ...rent, paid: { ...rent.paid, [month]: { ...rent.paid[month], [id]: { amount, date } } } }
}
export function markUnpaid(rent, { month, id }) {
  const { [id]: _, ...others } = rent.paid[month] ?? {}
  return { ...rent, paid: { ...rent.paid, [month]: others } }
}
// The first month to track: this one, unless rent was due more than a week ago when it was set up.
export function firstMonth(rent, today) {
  const month = monthOf(today)
  return rentDue(rent, month) < addDays(today, -7) ? shiftMonth(month, 1) : month
}
// True from 3 days before rent is due until you've paid it.
export function owesRent(rent, ids, me, today) {
  if (!rent.total) return false
  const month = monthOf(today)
  if (rent.since && month < rent.since) return false
  const mine = rentRows(rent, ids, month).find((r) => r.id === me)
  return Boolean(mine?.amount && !mine.paidOn && addDays(rentDue(rent, month), -3) <= today)
}

export function saveCost(rent, cost) {
  const exists = rent.costs.some((c) => c.id === cost.id)
  return { ...rent, costs: exists ? rent.costs.map((c) => (c.id === cost.id ? cost : c)) : [cost, ...rent.costs] }
}
export const removeCost = (rent, id) => ({ ...rent, costs: rent.costs.filter((c) => c.id !== id) })

// The fewest simple payments that make everyone even: [{ from, to, amount }].
export function whoOwesWhom(costs) {
  const net = {}
  for (const { amount, paidBy, split } of costs) {
    net[paidBy] = (net[paidBy] ?? 0) + amount
    for (const [id, share] of Object.entries(splitEvenly(amount, split))) net[id] = (net[id] ?? 0) - share
  }
  const sorted = Object.entries(net).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const owed = sorted.filter(([, n]) => n > 0)
  const owing = sorted.filter(([, n]) => n < 0).reverse()
  const payments = []
  while (owed.length && owing.length) {
    const amount = Math.min(owed[0][1], -owing[0][1])
    payments.push({ from: owing[0][0], to: owed[0][0], amount })
    owed[0][1] -= amount
    owing[0][1] += amount
    if (!owed[0][1]) owed.shift()
    if (!owing[0][1]) owing.shift()
  }
  return payments
}
