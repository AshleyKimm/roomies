import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { completeChore, dueDates, turnOrder, undoEntry, withTurnOrder } from '../src/lib/chores.js'
import { EMPTY_RENT, markPaid, markUnpaid, owesRent, firstMonth, rentDue, rentRows, sharesAddUp, shiftMonth, splitEvenly, toCents, whoOwesWhom } from '../src/lib/money.js'
import { EMPTY, cleanCode, randomCode } from '../src/lib/cloud.js'
import { withInitial } from '../src/lib/people.js'
import { addPlace, dropPlace, openPlace, placeList, placeName } from '../src/lib/places.js'
import { addReminder, openReminders, remindedToday, reminderText } from '../src/lib/reminders.js'
import { fits, repair } from '../src/lib/saved.js'

const ids = ['a', 'b', 'c']
const chore = { id: 'x', title: 'Mop', assignee: 'b', due: '2026-12-25', start: '2026-12-25', repeat: 'weekly' }

test('amounts are read as cents', () => {
  for (const [text, cents] of [['12', 1200], ['$1,234.5', 123450], ['.99', 99], ['19.99', 1999], ['', null], ['-5', null], ['1.234', null], ['abc', null]]) assert.equal(toCents(text), cents, text)
})

test('splits always add up', () => {
  assert.deepEqual(splitEvenly(1000, ids), { a: 334, b: 333, c: 333 })
  for (let total = 0; total < 50; total++) assert.equal(Object.values(splitEvenly(total, ids)).reduce((x, y) => x + y), total)
})

test('rent is due on a real day, and paying can be undone', () => {
  assert.equal(rentDue({ day: 31 }, '2027-02'), '2027-02-28')
  assert.equal(shiftMonth('2026-12', 1), '2027-01')
  const rent = { ...EMPTY_RENT, total: 90000, day: 5 }
  assert.equal(firstMonth(rent, '2026-12-12'), '2026-12')
  assert.equal(firstMonth(rent, '2026-12-27'), '2027-01')
  assert.equal(owesRent({ ...rent, since: '2027-01' }, ids, 'a', '2026-12-27'), false)
  assert.equal(owesRent(rent, ids, 'a', '2026-12-01'), false)
  assert.equal(owesRent(rent, ids, 'a', '2026-12-02'), true)
  const paid = markPaid(rent, { month: '2026-12', id: 'a', amount: 30000, date: '2026-12-03' })
  assert.equal(owesRent(paid, ids, 'a', '2026-12-30'), false)
  assert.equal(rentRows({ ...paid, total: 120000 }, ids, '2026-12')[0].amount, 30000) // raising the rent doesn't change what was paid
  assert.equal(owesRent(markUnpaid(paid, { month: '2026-12', id: 'a' }), ids, 'a', '2026-12-30'), true)
})

test('who owes whom, until it is paid back', () => {
  const costs = [{ amount: 3000, paidBy: 'a', split: ids }, { amount: 600, paidBy: 'b', split: ['a', 'b'] }]
  const owed = whoOwesWhom(costs)
  assert.deepEqual(owed, [{ from: 'c', to: 'a', amount: 1000 }, { from: 'b', to: 'a', amount: 700 }])
  assert.deepEqual(whoOwesWhom([...costs, ...owed.map((o) => ({ amount: o.amount, paidBy: o.from, split: [o.to] }))]), [])
})

test('a reminder shows until the chore is done or dismissed', () => {
  const r = { id: 'r', to: 'b', from: 'a', kind: 'chore', ref: 'x', due: chore.due, date: '2026-12-27' }
  const base = { reminders: addReminder([], r), chores: { chores: [chore], log: [] }, rent: EMPTY_RENT, me: 'b', ids }
  assert.equal(openReminders(base)[0].what, 'Mop')
  assert.equal(openReminders({ ...base, me: 'c' }).length, 0)
  assert.equal(openReminders({ ...base, reminders: [{ ...r, seen: true }] }).length, 0)
  const done = completeChore(base.chores, { choreId: 'x', entryId: 'e', by: 'b', date: '2026-12-27' })
  assert.equal(openReminders({ ...base, chores: done }).length, 0)
  assert.equal(openReminders({ ...base, chores: undoEntry(done, 'e') }).length, 1)
  assert.equal(remindedToday(base.reminders, r, '2026-12-27'), true)
  assert.equal(remindedToday(base.reminders, r, '2026-12-28'), false)
  assert.equal(addReminder(base.reminders, { ...r, id: 'r2' }).length, 1)
  assert.equal(reminderText({ name: 'Mina', what: 'Mop', due: '2026-12-25', today: '2026-12-27' }), 'Hi Mina! Friendly reminder: Mop (2 days late).')
})

test('repeating chores handle short months, leap years and clock changes', () => {
  const on = (due, repeat) => ({ id: 'x', title: 'x', assignee: null, due, start: due, repeat })
  assert.deepEqual(dueDates(on('2027-01-31', 'monthly'), '2027-01-01', '2027-04-30'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  assert.deepEqual(dueDates(on('2028-02-28', 'daily'), '2028-02-28', '2028-03-01'), ['2028-02-28', '2028-02-29', '2028-03-01'])
  assert.equal(dueDates(on('2027-03-01', 'daily'), '2027-03-01', '2027-03-31').length, 31)
})
test('turns start with whoever is up next', () => {
  const c = withTurnOrder({ ...chore, start: '2026-12-11' }, ['c', 'a', 'b'])
  assert.deepEqual(turnOrder(c), ['c', 'a', 'b'])
})
test('doing a chore that is already gone, or undoing twice, changes nothing', () => {
  const data = { chores: [{ ...chore, repeat: 'none' }], log: [] }
  const done = completeChore(data, { choreId: 'x', entryId: 'e', by: 'b', date: '2026-12-27' })
  assert.equal(completeChore(done, { choreId: 'x', entryId: 'e2', by: 'a', date: '2026-12-27' }), done)
  const undone = undoEntry(done, 'e')
  assert.deepEqual(undone, data)
  assert.equal(undoEntry(undone, 'e'), undone)
})
test('the chore history can’t outgrow the database', () => {
  let data = { chores: [{ ...chore, repeat: 'daily', title: 'x'.repeat(60), rotation: Array(20).fill('u'.repeat(28)) }], log: [] }
  for (let i = 0; i < 1100; i++) data = completeChore(data, { choreId: 'x', entryId: 'i'.repeat(36), by: 'u'.repeat(28), date: '2026-12-27' })
  assert.equal(data.log.length, 1000)
})
test('custom shares are flagged when someone moves in or out', () => {
  const rent = { ...EMPTY_RENT, total: 300, shares: { a: 100, b: 100, c: 100 } }
  assert.equal(sharesAddUp(rent, ids), true)
  assert.equal(sharesAddUp(rent, ['a', 'b']), false)
  assert.equal(sharesAddUp({ ...rent, shares: null }, ['a']), true)
})
test('icons keep whole emoji and accents', () => {
  for (const [name, letter] of [['ashley', 'A'], ['👩‍👩‍👧 family', '👩‍👩‍👧'], ['e\u0301lise', 'E\u0301'], ['  ', '?'], [undefined, '?']]) assert.equal(withInitial({ name }).initial, letter)
})
test('invite codes are random, readable and typo-friendly', () => {
  const bytes = (n) => crypto.getRandomValues(new Uint8Array(n))
  const codes = new Set(Array.from({ length: 2000 }, () => randomCode(10, bytes)))
  assert.equal(codes.size, 2000)
  for (const c of codes) assert.match(c, /^[A-HJKMNP-Z2-9]{10}$/)
  assert.equal(cleanCode(' ab-cd 2 '), 'ABCD2')
})
test('damaged saved data falls back instead of breaking the app', () => {
  assert.equal(fits(null, []), false)
  assert.equal(fits([null], [{ id: 1 }]), false)
  assert.equal(fits({ chores: [] }, { chores: [], log: [] }), false)
  assert.equal(fits({ costs: [] }, EMPTY_RENT), false)
  assert.equal(fits({ ...EMPTY_RENT, paid: [] }, EMPTY_RENT), false)
  assert.equal(fits(EMPTY_RENT, EMPTY_RENT), true)
  assert.equal(fits({ chores: [], log: [] }, { chores: [], log: [], samples: true }), true) // saved before samples existed
  assert.equal(fits('ashley', 'mina'), true)
  assert.deepEqual(repair({ a: 'nope', b: 'kept' }, { a: [], b: '' }), { a: [], b: 'kept' })
  assert.deepEqual(repair(null, { a: 1 }), { a: 1 })
})

describe('places in the demo account', () => {
  const lists = (who) => ({ me: 'a', people: [{ id: 'a', name: 'A' }, { id: who, name: who }], ...EMPTY })
  const start = { current: 'one', homes: { one: { name: 'One', added: 2 }, two: { name: 'Two', added: 1 } }, parked: { two: lists('t') } }

  test('switching there and back changes nothing', () => {
    const there = openPlace(start, lists('o'), 'two')
    assert.equal(there.lists.people[1].id, 't')
    assert.deepEqual(openPlace(there.places, there.lists, 'one'), { places: { ...start, parked: { two: lists('t') } }, lists: lists('o') })
    assert.deepEqual(openPlace(start, lists('o'), 'missing').places, start)
  })
  test('a new place starts empty, with just you', () => {
    const { places, lists: fresh } = addPlace(start, lists('o'), '  ', 'three')
    assert.equal(places.homes.three.name, 'My place')
    assert.deepEqual(fresh.people.map((p) => p.id), ['a'])
    assert.deepEqual(fresh.chores.chores, [])
    assert.equal(placeName('', places.homes), 'My place 2')
  })
  test('removing a place, open or not, but never the last one', () => {
    const open = dropPlace(start, lists('o'), 'one')
    assert.equal(open.places.current, 'two')
    assert.deepEqual(open.places.parked, {})
    assert.equal(open.lists.people[1].id, 't')
    assert.equal(dropPlace(open.places, open.lists, 'two').places.current, 'two')
    assert.equal(dropPlace(start, lists('o'), 'two').places.current, 'one')
  })
  test('a damaged place opens empty instead of crashing', () => {
    const { lists: opened } = openPlace({ ...start, parked: { two: { notes: 7, people: null } } }, lists('o'), 'two')
    assert.deepEqual(opened.notes, [])
    assert.equal(opened.people[0].id, 'a')
    assert.deepEqual(placeList({ x: null, y: { name: 3 }, z: { name: 'Z' } }), [{ id: 'z', name: 'Z', added: 0 }])
  })
})
