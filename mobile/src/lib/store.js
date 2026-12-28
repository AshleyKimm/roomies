import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { firebaseConfig } from '../../../src/data/firebase'
import { ROOMMATES, SEED_CHORES, SEED_GROCERIES, SEED_NOTES, SEED_RENT, addSamples } from '../../../src/data/seed'
import { todayISO } from '../../../src/lib/chores'
import { errorText, peopleIn } from '../../../src/lib/cloud'
import { withInitial } from '../../../src/lib/people'
import { repair } from '../../../src/lib/saved'

// Firebase only loads once it has been set up.
const cloud = firebaseConfig ? require('./firebase').cloud : null

// What this phone remembers: your layout choices, and the demo account: a home full of sample data.
const START = {
  onDevice: false, arrange: 'newest', layout: 'free',
  me: ROOMMATES[0].id, people: ROOMMATES, notes: SEED_NOTES, chores: SEED_CHORES, groceries: SEED_GROCERIES, rent: SEED_RENT, reminders: [],
}
const KEY = 'roomies.v1'
export const forgetSaved = () => AsyncStorage.removeItem(KEY)
const Store = createContext(null)
// Everything the pages need: who lives here, who you are, and the shared lists.
export const useStore = () => useContext(Store)

export function StoreProvider({ children }) {
  const [data, setData] = useState(null) // null until the saved copy has loaded
  const [account, setAccount] = useState({ status: cloud ? 'loading' : 'off' })
  const [problem, setProblem] = useState(null)
  const [today, setToday] = useState(todayISO)
  const onError = useCallback((e) => setProblem(errorText(e)), [])

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        const all = repair(saved ? JSON.parse(saved) : null, START)
        setData({ ...all, chores: addSamples(all.chores) })
      })
      .catch(() => setData(START))
  }, [])
  useEffect(() => {
    if (data) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {}) // storage full or blocked: keep working
  }, [data])
  useEffect(() => cloud?.watch(setAccount, onError), [onError])
  useEffect(() => {
    // The app can stay open overnight, so check the date whenever it comes back.
    const sub = AppState.addEventListener('change', (state) => state === 'active' && setToday(todayISO()))
    return () => sub.remove()
  }, [])

  const setter = (key) => (next) => setData((d) => ({ ...d, [key]: typeof next === 'function' ? next(d[key]) : next }))
  const shared = {
    cloud, onError, problem, clearProblem: () => setProblem(null), today,
    arrange: data?.arrange, setArrange: setter('arrange'), layout: data?.layout, setLayout: setter('layout'),
  }
  let value
  if (!data || account.status === 'loading') value = { ...shared, status: 'loading' }
  else if (account.status === 'ready') {
    const { user, homeId, home } = account
    const change = (key) => (next) => cloud.change(key, next, onError)
    value = {
      ...shared, ...account.data, ...peopleIn(home, withInitial), status: 'ready', user, code: home.invite, me: user.uid,
      setNotes: change('notes'), setChores: change('chores'), setGroceries: change('groceries'), setRent: change('rent'), setReminders: change('reminders'),
      rename: (name) => cloud.rename(user, homeId, name),
      newCode: () => cloud.newCode(homeId, home),
      removeRoommate: (id) => cloud.removeRoommate(homeId, home, id),
      leave: () => cloud.leaveHome(user, homeId, home),
      deleteAccount: (password) => cloud.deleteAccount(user, homeId, home, password),
      signOut: cloud.signOut,
    }
  } else if (account.status === 'noHome') value = { ...shared, status: 'noHome', user: account.user, signOut: cloud.signOut, deleteAccount: (password) => cloud.deleteAccount(account.user, null, null, password) }
  else if (!data.onDevice) value = { ...shared, status: 'signedOut', startOnDevice: () => setter('onDevice')(true) }
  else {
    const people = (data.people.length ? data.people : ROOMMATES).map(withInitial)
    const me = people.some((p) => p.id === data.me) ? data.me : people[0].id
    const { notes, chores, groceries, rent, reminders } = data
    value = {
      ...shared, status: 'ready', user: null, people, byId: Object.fromEntries(people.map((p) => [p.id, p])),
      me, notes, chores, groceries, rent, reminders,
      setMe: setter('me'), setNotes: setter('notes'), setChores: setter('chores'), setGroceries: setter('groceries'), setRent: setter('rent'), setReminders: setter('reminders'),
      rename: async (name) => setter('people')((all) => all.map((p) => (p.id === me ? { ...p, name: name.trim() } : p))),
      resetDemo: async () => setData((d) => ({ ...START, onDevice: true, arrange: d.arrange, layout: d.layout })),
      signOut: async () => setter('onDevice')(false),
    }
  }
  return <Store.Provider value={value}>{children}</Store.Provider>
}
