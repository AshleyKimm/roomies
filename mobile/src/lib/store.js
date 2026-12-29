import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { firebaseConfig } from '../../../src/data/firebase'
import { ROOMMATES, SEED_HOME, SEED_PLACES, addSamples } from '../../../src/data/seed'
import { todayISO } from '../../../src/lib/chores'
import { errorText, peopleIn } from '../../../src/lib/cloud'
import { newId } from '../../../src/lib/id'
import { withInitial } from '../../../src/lib/people'
import { addPlace, demoInfo, dropPlace, openPlace, placeList, renamed } from '../../../src/lib/places'
import { repair } from '../../../src/lib/saved'

// Firebase only loads once it has been set up.
const cloud = firebaseConfig ? require('./firebase').cloud : null

// What this phone remembers: your layout choices, and the demo account: a home full of sample data.
const START = {
  onDevice: false, arrange: 'newest', layout: 'free',
  ...SEED_HOME, places: SEED_PLACES,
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
  const { user, places, homeId } = account
  const placeActions = user && {
    user, places, homeId,
    lookAt: (id) => cloud.lookAt(user, id),
    switchPlace: (id) => cloud.switchPlace(user, id),
    addPlace: ({ name, code }) => {
      const yourName = account.home?.people[user.uid]?.name ?? user.name ?? 'Roommate'
      return code.trim() ? cloud.joinHome(user, yourName, code, name) : cloud.createHome(user, yourName, name)
    },
    renamePlace: (id, name) => cloud.renamePlace(user, id, name),
    removePlace: (id) => cloud.removePlace(user, id),
    deleteAccount: (password) => cloud.deleteAccount(user, password),
    signOut: cloud.signOut,
  }
  let value
  if (!data || account.status === 'loading') value = { ...shared, status: 'loading' }
  else if (account.status === 'ready') {
    const { home } = account
    const change = (key) => (next) => cloud.change(key, next, onError)
    value = {
      ...shared, ...placeActions, ...account.data, ...peopleIn(home, withInitial), status: 'ready', code: home.invite, me: user.uid,
      setNotes: change('notes'), setChores: change('chores'), setGroceries: change('groceries'), setRent: change('rent'), setReminders: change('reminders'),
      rename: (name) => cloud.rename(user, homeId, name),
      newCode: () => cloud.newCode(homeId, home),
      removeRoommate: (id) => cloud.removeRoommate(homeId, home, id),
    }
  } else if (account.status === 'noHome') value = { ...shared, ...placeActions, status: 'noHome' }
  else if (!data.onDevice) value = { ...shared, status: 'signedOut', startOnDevice: () => setter('onDevice')(true) }
  else {
    const people = (data.people.length ? data.people : ROOMMATES).map(withInitial)
    const me = people.some((p) => p.id === data.me) ? data.me : people[0].id
    const { notes, chores, groceries, rent, reminders } = data
    const lists = { me: data.me, people: data.people, notes, chores, groceries, rent, reminders }
    const open = (next) => setData((d) => ({ ...d, ...next.lists, places: next.places }))
    value = {
      ...shared, status: 'ready', user: null, people, byId: Object.fromEntries(people.map((p) => [p.id, p])),
      me, notes, chores, groceries, rent, reminders,
      setMe: setter('me'), setNotes: setter('notes'), setChores: setter('chores'), setGroceries: setter('groceries'), setRent: setter('rent'), setReminders: setter('reminders'),
      rename: async (name) => setter('people')((all) => all.map((p) => (p.id === me ? { ...p, name: name.trim() } : p))),
      places: placeList(data.places.homes), homeId: data.places.current,
      lookAt: async (id) => demoInfo(data.places, lists, id),
      switchPlace: async (id) => open(openPlace(data.places, lists, id)),
      addPlace: async ({ name }) => open(addPlace(data.places, lists, name, newId())),
      renamePlace: async (id, name) => setter('places')((all) => renamed(all, id, name)),
      removePlace: async (id) => open(dropPlace(data.places, lists, id)),
      resetDemo: async () => setData((d) => ({ ...START, onDevice: true, arrange: d.arrange, layout: d.layout })),
      signOut: async () => setter('onDevice')(false),
    }
  }
  return <Store.Provider value={value}>{children}</Store.Provider>
}
