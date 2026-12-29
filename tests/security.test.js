import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { arrayRemove, arrayUnion, collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { EMPTY } from '../src/lib/cloud.js'
import { closeAll, emulator, home, person, until } from './helpers.js'

const blocked = (attempt) => assert.rejects(attempt, { code: 'permission-denied' })

describe('who can see and change what', { skip: !emulator && 'run with: npm run test:security' }, () => {
  let ann, bo, eve, guest, id, invite
  const at = (p, ...path) => doc(p.db, ...path)
  before(async () => {
    ;[ann, bo, eve, guest] = await Promise.all([person('Ann'), person('Bo'), person('Eve'), person('Guest', { signedIn: false })])
    id = await home(ann, bo)
    invite = ann.state.home.invite
  })
  after(closeAll)

  test('people who aren’t signed in can’t reach anything', async () => {
    for (const path of [['homes', id], ['homes', id, 'data', 'rent'], ['invites', invite], ['users', ann.uid]]) {
      await blocked(getDoc(at(guest, ...path)))
      await blocked(setDoc(at(guest, ...path), { value: 1 }))
      await blocked(deleteDoc(at(guest, ...path)))
    }
  })
  test('strangers can’t read a home, its lists, or anyone’s account', async () => {
    await blocked(getDoc(at(eve, 'homes', id)))
    for (const key of Object.keys(EMPTY)) await blocked(getDoc(at(eve, 'homes', id, 'data', key)))
    await blocked(getDoc(at(eve, 'users', ann.uid)))
    await blocked(getDoc(at(bo, 'users', ann.uid))) // not even roommates
  })
  test('nothing can be listed or searched', async () => {
    for (const p of [ann, eve]) {
      for (const name of ['homes', 'invites', 'users']) await blocked(getDocs(collection(p.db, name)))
      await blocked(getDocs(collectionGroup(p.db, 'data')))
    }
  })
  test('strangers can’t write to a home', async () => {
    for (const [key, value] of Object.entries(EMPTY)) await blocked(setDoc(at(eve, 'homes', id, 'data', key), { value }))
    await blocked(deleteDoc(at(eve, 'homes', id)))
    await blocked(deleteDoc(at(eve, 'homes', id, 'data', 'notes')))
    await blocked(deleteDoc(at(eve, 'invites', invite)))
  })
  test('joining needs the current invite code', async () => {
    const join = (entry, extra) => updateDoc(at(eve, 'homes', id), { members: arrayUnion(eve.uid), [`people.${eve.uid}`]: entry, ...extra })
    await blocked(join({ name: 'Eve', photo: null }))
    await blocked(join({ name: 'Eve', photo: null, code: 'AAAAAAAAAA' }))
    // Even with the code, joining can't touch anyone else.
    await blocked(join({ name: 'Eve', photo: null, code: invite }, { [`people.${ann.uid}.name`]: 'Hacked' }))
    await blocked(updateDoc(at(eve, 'homes', id), { members: [eve.uid], [`people.${eve.uid}`]: { name: 'Eve', photo: null, code: invite } }))
    await blocked(updateDoc(at(eve, 'homes', id), { members: arrayUnion(eve.uid, 'someone-else'), [`people.${eve.uid}`]: { name: 'Eve', photo: null, code: invite } }))
    await assert.rejects(eve.cloud.joinHome(eve.state.user, 'Eve', 'AAAAAAAAAA'), { friendly: /No home has/ })
  })
  test('invite codes can’t be made for someone else’s home', async () => {
    await blocked(setDoc(at(eve, 'invites', 'EVEEVEEVE2'), { homeId: id }))
    await blocked(setDoc(at(eve, 'invites', invite), { homeId: 'X'.repeat(20) }))
    await blocked(setDoc(at(bo, 'invites', 'BOBOBOBOB2'), { homeId: id })) // a roommate has to switch the home to it too
    await blocked(deleteDoc(at(bo, 'invites', invite))) // the code in use can't just disappear
  })
  test('roommates can only change their own name and photo', async () => {
    const mine = (value) => updateDoc(at(bo, 'homes', id), { [`people.${bo.uid}`]: value })
    await blocked(updateDoc(at(bo, 'homes', id), { [`people.${ann.uid}.name`]: 'Hacked' }))
    await blocked(mine({ name: '', photo: null }))
    await blocked(mine({ name: 'x'.repeat(31), photo: null }))
    await blocked(mine({ name: 42, photo: null }))
    await blocked(mine({ name: 'Bo', photo: null, admin: true }))
    for (const photo of ['javascript:alert(1)', 'https://evil.example/track.png', 'http://lh3.googleusercontent.com/a', 'https://evil.example/.googleusercontent.com/a', 'data:text/html,x']) await blocked(mine({ name: 'Bo', photo }))
    await mine({ name: 'Bo', photo: 'https://lh3.googleusercontent.com/a/photo=s96-c' })
    await blocked(updateDoc(at(bo, 'homes', id), { owner: bo.uid }))
  })
  test('lists have to keep their shape', async () => {
    const save = (key, value, more) => setDoc(at(bo, 'homes', id, 'data', key), { value, ...more })
    await blocked(save('notes', 'not a list'))
    await blocked(save('notes', Array(2001).fill({})))
    await blocked(save('chores', []))
    await blocked(save('chores', { chores: [] }))
    await blocked(save('rent', { ...EMPTY.rent, total: -1 }))
    await blocked(save('rent', { ...EMPTY.rent, total: 1.5 }))
    await blocked(save('secrets', []))
    await blocked(save('notes', [], { extra: 1 }))
  })
  test('a home can’t be made with other people in it, or without a working code', async () => {
    const make = (homeId, value) => setDoc(at(eve, 'homes', homeId), value)
    const eves = { [eve.uid]: { name: 'Eve', photo: null } }
    await blocked(make('H'.repeat(20), { members: [eve.uid, ann.uid], people: eves, invite: 'EVEEVEEVE2' }))
    await blocked(make('H'.repeat(20), { members: [eve.uid], people: eves, invite: 'EVEEVEEVE2' }))
    await blocked(make('H'.repeat(20), { members: [eve.uid], people: eves, invite })) // someone else's code
    await blocked(make('short', { members: [eve.uid], people: eves, invite }))
  })
  test('pointing your account at a home doesn’t let you in', async () => {
    await setDoc(at(eve, 'users', eve.uid), { homeId: id })
    await until(() => eve.errors.includes('permission-denied') && eve.state.status === 'noHome', 'Eve to be turned away')
    await blocked(setDoc(at(eve, 'users', ann.uid), { homeId: null }))
    await blocked(setDoc(at(eve, 'users', eve.uid), { homeId: null, admin: true }))
    await setDoc(at(eve, 'users', eve.uid), { homeId: null })
  })
  test('changing the invite code turns the old one off', async () => {
    await ann.cloud.newCode(id, ann.state.home)
    await until(() => ann.state.home.invite !== invite, 'the new code')
    await assert.rejects(eve.cloud.joinHome(eve.state.user, 'Eve', invite), { friendly: /No home has/ })
    await blocked(updateDoc(at(eve, 'homes', id), { members: arrayUnion(eve.uid), [`people.${eve.uid}`]: { name: 'Eve', photo: null, code: invite } }))
  })
  test('someone who was removed loses access and can’t come back with the old code', async () => {
    const old = ann.state.home.invite
    await blocked(updateDoc(at(bo, 'homes', id), { members: arrayRemove(ann.uid) })) // only together with a new code
    await until(() => ann.state.home.people[bo.uid].photo, 'the latest home')
    await ann.cloud.removeRoommate(id, ann.state.home, bo.uid)
    await until(() => bo.state.status === 'noHome', 'Bo to be moved out')
    await blocked(getDoc(at(bo, 'homes', id)))
    await blocked(getDoc(at(bo, 'homes', id, 'data', 'notes')))
    await assert.rejects(bo.cloud.joinHome(bo.state.user, 'Bo', old), { friendly: /No home has/ })
    await bo.cloud.joinHome(bo.state.user, 'Bo', ann.state.home.invite)
    await until(() => bo.state.status === 'ready' || ann.state.home.members.length === 2, 'Bo to be invited back')
  })
  test('a home with people in it can’t be deleted', async () => {
    await blocked(deleteDoc(at(ann, 'homes', id)))
    await blocked(deleteDoc(at(ann, 'homes', id, 'data', 'notes')))
    const batch = writeBatch(bo.db)
    batch.delete(at(bo, 'homes', id))
    batch.delete(at(bo, 'invites', ann.state.home.invite))
    await blocked(batch.commit())
  })
  test('deleting an account needs the password, then removes everything about you', async () => {
    const zed = await person('Zed')
    await home(zed)
    const { invite: code } = zed.state.home
    zed.change('notes', [{ id: 'n' }])
    await until(() => zed.state.data.notes.length === 1, 'a note')
    const forget = (password) => zed.cloud.deleteAccount(zed.state.user, password)
    await assert.rejects(forget('wrong-password'))
    assert.equal(zed.state.status, 'ready')
    await forget('password1')
    await until(() => zed.state.status === 'signedOut', 'Zed to be signed out')
    await assert.rejects(zed.cloud.signIn(zed.email, 'password1'))
    await assert.rejects(eve.cloud.joinHome(eve.state.user, 'Eve', code), { friendly: /No home has/ }) // the empty home went too
  })
  test('deleting an account in a shared home leaves the home, without your name', async () => {
    const yan = await person('Yan')
    await yan.cloud.joinHome(yan.state.user, 'Yan', ann.state.home.invite)
    await until(() => yan.state.status === 'ready' && ann.state.home.members.includes(yan.uid), 'Yan to join')
    const code = ann.state.home.invite
    await yan.cloud.createHome(yan.state.user, 'Yan', 'Second place') // every place is cleaned up, not just the open one
    await until(() => yan.state.places?.length === 2 && yan.state.status === 'ready', 'a second place')
    const second = yan.state.home.invite
    await yan.cloud.deleteAccount(yan.state.user, 'password1')
    await until(() => ann.state.home.people[yan.uid].name === 'Former roommate', 'Yan’s name to go')
    assert.equal(ann.state.home.members.includes(yan.uid), false)
    assert.notEqual(code, second)
    await assert.rejects(eve.cloud.joinHome(eve.state.user, 'Eve', second), { friendly: /No home has/ })
  })
  test('listing a home as one of your places doesn’t let you in', async () => {
    const spy = await person('Spy')
    await setDoc(at(spy, 'users', spy.uid), { homeId: null, homes: { [id]: { name: 'Mine now', added: 1 } } })
    await blocked(getDoc(at(spy, 'homes', id)))
    assert.equal(await spy.cloud.lookAt(spy.state.user, id), null)
    await blocked(getDoc(at(eve, 'users', spy.uid))) // where you've lived is private
    await blocked(setDoc(at(spy, 'users', spy.uid), { homeId: null, homes: 'all' }))
    await blocked(setDoc(at(spy, 'users', spy.uid), { homeId: null, homes: Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`h${i}`, {}])) }))
    await spy.cloud.removePlace(spy.state.user, id) // it can still be taken off the list
    await until(() => spy.state.places.length === 0, 'an empty list')
  })
  test('sign-in is refused with the wrong password, and passwords can’t be guessed from the error', async () => {
    const wrong = await eve.cloud.signIn(ann.email, 'password2').catch((e) => e.code)
    assert.match(wrong, /invalid-credential|wrong-password/)
    await assert.rejects(reauthenticateWithCredential(eve.auth.currentUser, EmailAuthProvider.credential(ann.email, 'password1')))
  })
})
