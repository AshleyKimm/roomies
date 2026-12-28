import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { completeChore, saveChore } from '../src/lib/chores.js'
import { saveCost } from '../src/lib/money.js'
import { closeAll, emulator, home, person, until } from './helpers.js'

describe('sharing a home', { skip: !emulator && 'run with: npm run test:security' }, () => {
  let ann, bo
  before(async () => {
    ;[ann, bo] = await Promise.all([person('Ann'), person('Bo')])
    await home(ann, bo)
  })
  after(closeAll)

  test('two people changing the same list at once both keep their changes', async () => {
    for (let i = 0; i < 8; i++) {
      ann.change('groceries', (all) => [...all, { id: `a${i}` }])
      bo.change('groceries', (all) => [...all, { id: `b${i}` }])
    }
    assert.equal(ann.state.data.groceries.length, 8) // your own changes show straight away
    await until(() => ann.state.data.groceries.length === 16 && bo.state.data.groceries.length === 16, 'both lists')
    assert.deepEqual(ann.state.data.groceries, bo.state.data.groceries)
    assert.deepEqual([...ann.errors, ...bo.errors], [])
  })
  test('both ticking off the same one-time chore only counts once', async () => {
    ann.change('chores', (d) => saveChore(d, { id: 'c', title: 'Mop', assignee: null, due: null, start: null, repeat: 'none' }))
    await until(() => bo.state.data.chores.chores.length === 1, 'the chore')
    for (const p of [ann, bo]) p.change('chores', (d) => completeChore(d, { choreId: 'c', entryId: p.name, by: p.uid, date: '2026-12-27' }))
    const winner = (p) => p.state.data.chores.log[0]?.id
    await until(() => winner(ann) && winner(ann) === winner(bo), 'both to agree who did it') // whoever saved second gives way
    assert.deepEqual(ann.state.data.chores, bo.state.data.chores)
    assert.equal(ann.state.data.chores.log.length, 1)
  })
  test('odd text is stored exactly as typed', async () => {
    const title = '<img src=x onerror=alert(1)> 👩‍👩‍👧 “quotes” \u202Eעברית'
    bo.change('rent', (r) => saveCost(r, { id: 'x', title, amount: 1, paidBy: bo.uid, split: [ann.uid, bo.uid], date: '2026-12-27' }))
    await until(() => ann.state.data.rent.costs.length === 1, 'the cost')
    assert.equal(ann.state.data.rent.costs[0].title, title)
  })
  test('something too big is refused, and the list goes back to how it was', async () => {
    ann.change('notes', [{ id: 'ok' }])
    await until(() => bo.state.data.notes.length === 1, 'a normal note')
    ann.change('notes', (all) => [...all, { id: 'big', text: 'x'.repeat(1_100_000) }])
    await until(() => ann.errors.length, 'an error')
    await until(() => ann.state.data.notes.length === 1, 'the list to go back')
  })
  test('codes work with spaces and small letters, and joining twice is harmless', async () => {
    const cat = await person('Cat')
    const code = ann.state.home.invite
    for (const typed of [`${code.slice(0, 5)} ${code.slice(5)}`.toLowerCase(), code]) await cat.cloud.joinHome(cat.state.user, 'Cat', typed)
    await until(() => ann.state.home.members.length === 3, 'Cat to join')
    await cat.cloud.leaveHome(cat.state.user, ann.state.homeId, ann.state.home)
    await until(() => cat.state.status === 'noHome' && ann.state.home.members.length === 2, 'Cat to leave')
    assert.equal(ann.state.home.people[cat.uid].name, 'Cat') // old notes keep their author
  })
})
