import { addDays, fromISO } from '../../../src/lib/chores'

export const monthOf = (iso) => `${iso.slice(0, 7)}-01`

// Every day shown for a month, padded to whole weeks.
export function monthDays(month) {
  const first = fromISO(month)
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = Math.ceil((first.getDay() + length) / 7) * 7
  return Array.from({ length: cells }, (_, i) => addDays(month, i - first.getDay()))
}
