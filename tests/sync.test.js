import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { completeChore, saveChore } from '../src/lib/chores.js'
import { saveCost } from '../src/lib/money.js'
import { doc, setDoc } from 'firebase/firestore'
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
    await until(() => cat.state.status === 'ready', 'Cat’s home')
    assert.equal(cat.state.places.length, 1)
    await cat.cloud.removePlace(cat.state.user, ann.state.homeId)
    await until(() => cat.state.status === 'noHome' && ann.state.home.members.length === 2, 'Cat to leave')
    assert.equal(ann.state.home.people[cat.uid].name, 'Cat') // old notes keep their author
    assert.deepEqual(cat.errors, [])
  })
  test('moving between places keeps each one separate', async () => {
    const dee = await person('Dee')
    const { cloud, state } = dee
    await cloud.createHome(state.user, 'Dee', 'Spring sublet')
    await until(() => dee.state.status === 'ready', 'the first place')
    const spring = dee.state.homeId
    dee.change('groceries', [{ id: 'old' }])
    await cloud.joinHome(state.user, 'Dee', ann.state.home.invite, 'King Street')
    await until(() => dee.state.status === 'ready' && dee.state.homeId !== spring, 'the second place')
    assert.deepEqual(dee.state.places.map((p) => p.name), ['King Street', 'Spring sublet']) // newest first
    assert.equal(dee.state.data.groceries.some((g) => g.id === 'old'), false)
    assert.deepEqual((await cloud.lookAt(state.user, dee.state.homeId)).names.sort(), ['Ann', 'Bo'])

    await cloud.switchPlace(state.user, spring)
    await until(() => dee.state.status === 'ready' && dee.state.homeId === spring, 'going back')
    assert.deepEqual(dee.state.data.groceries, [{ id: 'old' }])
    await cloud.renamePlace(state.user, spring, ' Old place ')
    await until(() => dee.state.places.some((p) => p.name === 'Old place'), 'the new name')

    const { invite } = dee.state.home
    await cloud.removePlace(state.user, spring) // the last one out, so everything in it goes
    await until(() => dee.state.status === 'ready' && dee.state.homeId !== spring, 'the other place to open')
    assert.deepEqual(dee.state.places.map((p) => p.name), ['King Street'])
    await assert.rejects(bo.cloud.joinHome(bo.state.user, 'Bo', invite), { friendly: /No home has/ })
    await cloud.removePlace(state.user, dee.state.homeId)
    await until(() => dee.state.status === 'noHome' && ann.state.home.members.length === 2, 'moving out')
    assert.deepEqual(dee.errors, [])
  })
  test('accounts from before there were places keep their home when adding another', async () => {
    const old = await person('Old')
    await old.cloud.createHome(old.state.user, 'Old')
    await until(() => old.state.status === 'ready', 'a home')
    const first = old.state.homeId
    await setDoc(doc(old.db, 'users', old.uid), { homeId: first }) // how it used to be saved
    await until(() => old.state.places[0]?.added === 0, 'the older version')
    await old.cloud.createHome(old.state.user, 'Old', 'New flat')
    await until(() => old.state.status === 'ready' && old.state.places.length === 2, 'both')
    assert.deepEqual(old.state.places.map((p) => p.name), ['New flat', 'My place'])
  })
  test('being removed from one place still leaves you your others', async () => {
    const fay = await person('Fay')
    await fay.cloud.createHome(fay.state.user, 'Fay', 'Mine')
    await until(() => fay.state.status === 'ready', 'a home')
    const own = fay.state.homeId
    await fay.cloud.joinHome(fay.state.user, 'Fay', ann.state.home.invite, 'Theirs')
    await until(() => fay.state.status === 'ready' && fay.state.homeId !== own && ann.state.home.members.includes(fay.uid), 'Fay to join')
    await ann.cloud.removeRoommate(ann.state.homeId, ann.state.home, fay.uid)
    await until(() => fay.state.status === 'noHome', 'Fay to be moved out')
    assert.equal(fay.state.places.length, 2)
    await fay.cloud.removePlace(fay.state.user, ann.state.homeId)
    await until(() => fay.state.status === 'ready' && fay.state.homeId === own, 'her own place to open')
  })
})
