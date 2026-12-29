import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { firebaseConfig } from '../data/firebase'
import { ROOMMATES, SEED_CHORES, SEED_GROCERIES, SEED_NOTES, SEED_RENT, SEED_HOME, SEED_PLACES, addSamples } from '../data/seed'
import { errorText, peopleIn } from '../lib/cloud'
import { newId } from '../lib/id'
import { withInitial } from '../lib/people'
import { addPlace, demoInfo, dropPlace, openPlace, placeList, renamed } from '../lib/places'
import { useLocalStorage } from './useLocalStorage'

const Home = createContext(null)
// Everything the pages need: who lives here, who you are, and the shared lists.
// eslint-disable-next-line react/only-export-components
export const useHome = () => useContext(Home)

// The demo account: a home full of sample data, saved only in this browser so every visitor gets their own.
function useDeviceHome() {
  const [me, setMe] = useLocalStorage('roomies.me', ROOMMATES[0].id)
  const [saved, setPeople] = useLocalStorage('roomies.people', ROOMMATES)
  const [notes, setNotes] = useLocalStorage('roomies.notes', SEED_NOTES)
  const [chores, setChores] = useLocalStorage('roomies.chores', SEED_CHORES, addSamples)
  const [groceries, setGroceries] = useLocalStorage('roomies.groceries', SEED_GROCERIES)
  const [rent, setRent] = useLocalStorage('roomies.rent', SEED_RENT)
  const [reminders, setReminders] = useLocalStorage('roomies.reminders', [])
  const [places, setPlaces] = useLocalStorage('roomies.places', SEED_PLACES)
  const lists = { me, people: saved, notes, chores, groceries, rent, reminders }
  function open(next) {
    setPlaces(next.places)
    setMe(next.lists.me)
    setPeople(next.lists.people)
    setNotes(next.lists.notes)
    setChores(next.lists.chores)
    setGroceries(next.lists.groceries)
    setRent(next.lists.rent)
    setReminders(next.lists.reminders)
  }
  const people = (saved.length ? saved : ROOMMATES).map(withInitial)
  return {
    me: people.some((p) => p.id === me) ? me : people[0].id,
    setMe, people, byId: Object.fromEntries(people.map((p) => [p.id, p])),
    notes, setNotes, chores, setChores, groceries, setGroceries, rent, setRent, reminders, setReminders,
    rename: async (name) => setPeople((all) => all.map((p) => (p.id === me ? { ...p, name: name.trim() } : p))),
    resetDemo: async () => open({ places: SEED_PLACES, lists: SEED_HOME }),
    places: placeList(places.homes), homeId: places.current,
    lookAt: async (id) => demoInfo(places, lists, id),
    switchPlace: async (id) => open(openPlace(places, lists, id)),
    addPlace: async ({ name }) => open(addPlace(places, lists, name, newId())),
    renamePlace: async (id, name) => setPlaces((all) => renamed(all, id, name)),
    removePlace: async (id) => open(dropPlace(places, lists, id)),
  }
}

// Follows the signed-in account. Firebase is only downloaded once it has been set up.
function useCloud(onError) {
  const [cloud, setCloud] = useState(null)
  const [state, setState] = useState({ status: firebaseConfig ? 'loading' : 'off' })
  useEffect(() => {
    if (!firebaseConfig) return
    let stop = () => {}
    let left = false
    import('../lib/firebase').then((m) => {
      if (left) return
      setCloud(m.cloud)
      stop = m.cloud.watch(setState, onError)
    }, onError)
    return () => {
      left = true
      stop()
    }
  }, [onError])
  return { cloud, state }
}

export function HomeProvider({ children }) {
  const [problem, setProblem] = useState(null)
  const onError = useCallback((e) => setProblem(errorText(e)), [])
  const [onDevice, setOnDevice] = useLocalStorage('roomies.device', false)
  const device = useDeviceHome()
  const { cloud, state } = useCloud(onError)

  const { user, places, homeId } = state
  const placeActions = user && cloud && {
    places, homeId,
    lookAt: (id) => cloud.lookAt(user, id),
    switchPlace: (id) => cloud.switchPlace(user, id),
    addPlace: ({ name, code }) => {
      const yourName = state.home?.people[user.uid]?.name ?? user.name ?? 'Roommate'
      return code.trim() ? cloud.joinHome(user, yourName, code, name) : cloud.createHome(user, yourName, name)
    },
    renamePlace: (id, name) => cloud.renamePlace(user, id, name),
    removePlace: (id) => cloud.removePlace(user, id),
    deleteAccount: (password) => cloud.deleteAccount(user, password),
    signOut: cloud.signOut,
  }
  const shared = { cloud, onError, problem, clearProblem: () => setProblem(null), hasAccounts: Boolean(firebaseConfig) }
  let home
  if (state.status === 'ready') {
    const { data } = state
    const set = (key) => (next) => cloud.change(key, next, onError)
    home = {
      ...shared, ...placeActions, status: 'ready', user, code: state.home.invite, me: user.uid, ...peopleIn(state.home, withInitial), ...data,
      setNotes: set('notes'), setChores: set('chores'), setGroceries: set('groceries'), setRent: set('rent'), setReminders: set('reminders'),
      rename: (name) => cloud.rename(user, homeId, name),
      newCode: () => cloud.newCode(homeId, state.home),
      removeRoommate: (id) => cloud.removeRoommate(homeId, state.home, id),
    }
  } else if (state.status === 'loading' || state.status === 'noHome') {
    home = { ...shared, ...placeActions, status: state.status, user }
  } else {
    home = onDevice
      ? { ...shared, ...device, status: 'ready', user: null, signOut: async () => setOnDevice(false) }
      : { ...shared, status: 'signedOut', useDevice: () => setOnDevice(true) }
  }
  return <Home.Provider value={home}>{children}</Home.Provider>
}
