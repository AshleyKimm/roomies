import { EMPTY } from './cloud.js'
import { repair } from './saved.js'

// The places you live, or used to. `homes` looks like { id: { name, added } }, and the names are only yours.
export const DEFAULT_NAME = 'My place'
export const MAX_PLACES = 20

// Newest first.
export const placeList = (homes) => Object.entries(homes ?? {})
  .filter(([, v]) => typeof v?.name === 'string')
  .map(([id, v]) => ({ id, name: v.name, added: Number(v.added) || 0 }))
  .sort((a, b) => b.added - a.added)

// The name you typed, or "My place", "My place 2"... if you left it empty.
export function placeName(typed, homes) {
  if (typed?.trim()) return typed.trim()
  const taken = new Set(placeList(homes).map((p) => p.name))
  let name = DEFAULT_NAME
  for (let i = 2; taken.has(name); i++) name = `${DEFAULT_NAME} ${i}`
  return name
}

// One line about who lives somewhere. `info` is missing while we find out, and null if you've been removed.
export const livesThere = (info) => (info === undefined ? '' : info === null ? 'You no longer live here' : info.names.length ? `With ${info.names.join(', ')}` : 'Just you')

// The text shown before removing a place. `info` is who else lives there, or null if you've already been removed.
export function removeText(name, info) {
  if (info === null) return `You no longer live at ${name}. Take it off your list?`
  if (info?.last) return `You’re the only one at ${name}, so this deletes its chores, notes, groceries and rent for good.`
  return `Move out of ${name}? It leaves your list, and you’d need a new invite to come back. Your roommates keep everything.`
}

// ---- The demo account keeps one place open and the others put away in `parked`. ----

const blank = (lists) => ({ me: lists.me, people: lists.people.filter((p) => p.id === lists.me), ...EMPTY })

export function openPlace(places, lists, id) {
  if (id === places.current || !places.homes[id]) return { places, lists }
  const { [id]: next, ...parked } = places.parked
  return { places: { ...places, current: id, parked: { ...parked, [places.current]: lists } }, lists: repair(next, blank(lists)) }
}
export function demoInfo(places, lists, id) {
  const { me, people } = id === places.current ? lists : repair(places.parked[id], blank(lists))
  return { names: people.filter((p) => p.id !== me).map((p) => p.name), last: people.length === 1 }
}
export function addPlace(places, lists, name, id) {
  const homes = { ...places.homes, [id]: { name: placeName(name, places.homes), added: Date.now() } }
  return openPlace({ ...places, homes }, lists, id)
}
export function dropPlace(places, lists, id) {
  const next = placeList(places.homes).find((p) => p.id !== id)
  if (!next) return { places, lists }
  const now = id === places.current ? openPlace(places, lists, next.id) : { places, lists }
  const without = (map) => Object.fromEntries(Object.entries(map).filter(([key]) => key !== id))
  return { places: { ...now.places, homes: without(now.places.homes), parked: without(now.places.parked) }, lists: now.lists }
}
export const renamed = (places, id, name) => ({ ...places, homes: { ...places.homes, [id]: { ...places.homes[id], name: name.trim() } } })
