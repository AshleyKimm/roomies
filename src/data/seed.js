import { addDays, todayISO } from '../lib/chores'

// Starting data so the pages aren't empty the first time you open them.
export const ROOMMATES = [
  { id: 'ashley', name: 'Ashley', emoji: '🐦', color: 'blush' },
  { id: 'jordan', name: 'Jordan', emoji: '🌻', color: 'butter' },
  { id: 'mina', name: 'Mina', emoji: '🍵', color: 'mint' },
]

export const COLORS = {
  butter: { paper: '#fff3b0', edge: '#f2dd7a', ink: '#5b4a12' },
  blush: { paper: '#ffd6e0', edge: '#f4aec0', ink: '#6b2a3c' },
  mint: { paper: '#cdf2dc', edge: '#9fdcb8', ink: '#1f5136' },
  sky: { paper: '#d4e8ff', edge: '#a9cdf5', ink: '#1e3f66' },
  lilac: { paper: '#e6dcff', edge: '#c7b6f5', ink: '#3d2a6b' },
  peach: { paper: '#ffe0c7', edge: '#f7bf95', ink: '#6b3b15' },
}

const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString()

export const SEED_NOTES = [
  { id: 'n1', text: 'Took the last of the oat milk 🥲 will grab more after class!', from: 'jordan', color: 'butter', createdAt: hoursAgo(2), readBy: [] },
  { id: 'n2', text: 'Landlord is coming Thursday at 10am to fix the sink.', from: 'mina', color: 'sky', createdAt: hoursAgo(5), readBy: ['jordan'] },
  { id: 'n3', text: 'Movie night Friday?? I\u2019ll make popcorn 🍿', from: 'ashley', color: 'blush', createdAt: hoursAgo(20), readBy: ['mina'] },
  { id: 'n4', text: 'Please don\u2019t feed Mochi any more seeds today, he had plenty 🐦', from: 'ashley', color: 'mint', createdAt: hoursAgo(26), readBy: [] },
  { id: 'n5', text: 'Recycling goes out Wednesday night!', from: 'jordan', color: 'lilac', createdAt: hoursAgo(50), readBy: ['ashley', 'mina'] },
]

const today = todayISO()
const chore = (id, title, assignee, due, repeat) => ({ id, title, assignee, due, start: due, repeat })

// assignee null = anyone can do it, unless there's a rotation: roommates who take turns, in order. The log starts empty so the totals only count real chores.
export const SEED_CHORES = {
  chores: [
    chore('c1', 'Wash the dishes', 'ashley', today, 'daily'),
    chore('c2', 'Take out recycling', 'jordan', addDays(today, 2), 'weekly'),
    { ...chore('c3', 'Clean the bathroom', null, addDays(today, 4), 'weekly'), rotation: ['mina', 'ashley', 'jordan'] },
    chore('c4', 'Wipe down the fridge', null, null, 'none'),
  ],
  log: [],
}
