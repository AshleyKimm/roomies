import { addDays, completeChore, todayISO } from '../lib/chores'
import { EMPTY } from '../lib/cloud'
import { monthOf, shiftMonth } from '../lib/money'

// Starting data so the pages aren't empty the first time you open them.
export const ROOMMATES = [
  { id: 'ashley', name: 'Ashley' },
  { id: 'jordan', name: 'Jordan' },
  { id: 'mina', name: 'Mina' },
]

const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString()

export const SEED_NOTES = [
  { id: 'n1', text: 'Took the last of the oat milk 🥲 will grab more after class!', from: 'jordan', createdAt: hoursAgo(2), readBy: [] },
  { id: 'n2', text: 'Landlord is coming Thursday at 10am to fix the sink.', from: 'mina', createdAt: hoursAgo(5), readBy: ['jordan'] },
  { id: 'n3', text: 'Movie night Friday?? I\u2019ll make popcorn 🍿', from: 'ashley', createdAt: hoursAgo(20), readBy: ['mina'] },
  { id: 'n4', text: 'Please don\u2019t feed Mochi any more seeds today, he had plenty 🐦', from: 'ashley', createdAt: hoursAgo(26), readBy: [] },
  { id: 'n5', text: 'Recycling goes out Wednesday night!', from: 'jordan', createdAt: hoursAgo(50), readBy: ['ashley', 'mina'] },
]

const today = todayISO()
const day = (n) => addDays(today, n)
const chore = (id, title, assignee, start, repeat) => ({ id, title, assignee, due: start, start, repeat })

// assignee null = anyone can do it, unless there's a rotation: roommates who take turns, in order.
// Each chore starts a few weeks back so the calendar has some history to show.
const CHORES = [
  chore('c1', 'Wash the dishes', 'ashley', day(-14), 'daily'),
  chore('c2', 'Take out recycling', 'jordan', day(-19), 'weekly'),
  { ...chore('c3', 'Clean the bathroom', null, day(-17), 'weekly'), rotation: ['mina', 'ashley', 'jordan'] },
  chore('c4', 'Wipe down the fridge', null, null, 'none'),
  chore('c5', 'Vacuum the living room', 'jordan', day(-18), 'weekly'),
  chore('c6', 'Water the plants', 'mina', day(-2), 'none'),
]

// [chore, who did it, how many days ago]. The vacuuming due 4 days ago and the plants due 2 days ago were never done.
const DONE = [
  ...['ashley', 'ashley', 'mina', 'ashley', 'ashley', 'jordan', 'ashley', 'ashley', 'mina', 'ashley', 'ashley', 'ashley', 'jordan', 'ashley']
    .map((by, i) => ['c1', by, 14 - i]),
  ['c2', 'jordan', 19], ['c2', 'jordan', 11], ['c2', 'mina', 5],
  ['c3', 'mina', 17], ['c3', 'ashley', 10], ['c3', 'jordan', 3],
  ['c5', 'jordan', 18], ['c5', 'jordan', 11],
].sort((a, b) => b[2] - a[2])

export const SEED_CHORES = DONE.reduce(
  (data, [choreId, by, ago]) => completeChore(data, { choreId, entryId: `sample-${choreId}-${ago}`, by, date: day(-ago) }),
  { chores: CHORES, log: [], samples: true },
)

// Adds the sample history, once, to chores saved before it existed. Nothing already saved is changed.
export function addSamples(saved) {
  if (saved.samples) return saved
  const logged = new Set(saved.log.map((e) => `${e.choreId} ${e.date}`))
  return {
    ...saved,
    samples: true,
    chores: [...saved.chores, ...SEED_CHORES.chores.filter((c) => ['c5', 'c6'].includes(c.id))],
    log: [...SEED_CHORES.log.filter((e) => !logged.has(`${e.choreId} ${e.date}`)), ...saved.log],
  }
}

export const SEED_GROCERIES = [
  { id: 'g1', name: 'Oat milk', by: 'jordan', boughtBy: null },
  { id: 'g2', name: 'Eggs', by: 'mina', boughtBy: null },
  { id: 'g3', name: 'Dish soap', by: 'ashley', boughtBy: null },
  { id: 'g4', name: 'Paper towels', by: 'mina', boughtBy: 'ashley' },
]

const month = monthOf(today)
const lastMonth = shiftMonth(month, -1)
const paid = (m, ids) => Object.fromEntries(ids.map((id) => [id, { amount: 80000, date: `${m}-01` }]))
export const SEED_RENT = {
  total: 240000,
  day: 1,
  shares: null,
  since: lastMonth,
  paid: { [lastMonth]: paid(lastMonth, ['ashley', 'jordan', 'mina']), [month]: paid(month, ['ashley', 'mina']) },
  costs: [
    { id: 'b1', title: 'Groceries', amount: 6420, paidBy: 'ashley', split: ['ashley', 'jordan', 'mina'], date: day(-3) },
    { id: 'b2', title: 'Internet', amount: 5500, paidBy: 'mina', split: ['ashley', 'jordan', 'mina'], date: day(-9) },
  ],
}

// The demo's other place: last term's sublet, put away until you switch to it.
export const SEED_PLACES = {
  current: 'king',
  homes: { king: { name: 'King Street', added: 2 }, sublet: { name: 'Summer sublet', added: 1 } },
  parked: {
    sublet: {
      ...EMPTY,
      me: 'ashley',
      people: [{ id: 'ashley', name: 'Ashley' }, { id: 'sam', name: 'Sam' }, { id: 'priya', name: 'Priya' }],
      notes: [{ id: 's1', text: 'Leaving my desk lamp for whoever wants it!', from: 'sam', createdAt: hoursAgo(70), readBy: ['ashley'] }],
      chores: { ...EMPTY.chores, chores: [chore('s2', 'Hand in the keys', 'ashley', day(3), 'none'), chore('s3', 'Empty the freezer', 'priya', day(1), 'none')] },
      groceries: [{ id: 's4', name: 'Moving boxes', by: 'priya', boughtBy: null }],
    },
  },
}
export const SEED_HOME = { me: ROOMMATES[0].id, people: ROOMMATES, notes: SEED_NOTES, chores: SEED_CHORES, groceries: SEED_GROCERIES, rent: SEED_RENT, reminders: [] }
