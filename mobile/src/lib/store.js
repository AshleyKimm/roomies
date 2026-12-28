import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useContext, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { ROOMMATES, SEED_CHORES, SEED_NOTES, addSamples } from '../../../src/data/seed'
import { todayISO } from '../../../src/lib/chores'
import Loading from '../components/Loading'

export const byId = Object.fromEntries(ROOMMATES.map((r) => [r.id, r]))
export { ROOMMATES }

const START = { me: ROOMMATES[0].id, notes: SEED_NOTES, chores: SEED_CHORES, arrange: 'newest', layout: 'free' }
const KEY = 'roomies.v1'
const Store = createContext(null)
export const useStore = () => useContext(Store)

// Everything is saved on this phone. A shared home with Google sign-in will replace this.
export function StoreProvider({ children }) {
  const [data, setData] = useState(null) // null until the saved copy has loaded
  const [today, setToday] = useState(todayISO)

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        const all = { ...START, ...(saved ? JSON.parse(saved) : null) }
        setData({ ...all, chores: addSamples(all.chores) })
      })
      .catch(() => setData(START))
  }, [])
  useEffect(() => {
    if (data) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {}) // storage full or blocked: keep working
  }, [data])
  useEffect(() => {
    // The app can stay open overnight, so check the date whenever it comes back.
    const sub = AppState.addEventListener('change', (state) => state === 'active' && setToday(todayISO()))
    return () => sub.remove()
  }, [])

  if (!data) return <Loading />
  const setter = (key) => (next) => setData((d) => ({ ...d, [key]: typeof next === 'function' ? next(d[key]) : next }))
  const value = {
    ...data,
    today,
    setMe: setter('me'),
    setNotes: setter('notes'),
    setChores: setter('chores'),
    setArrange: setter('arrange'),
    setLayout: setter('layout'),
  }
  return <Store.Provider value={value}>{children}</Store.Provider>
}
