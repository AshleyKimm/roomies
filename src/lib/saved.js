// Saved data can be damaged, or left over from an older version. Anything with the wrong shape falls back to the
// starting value, so it can never stop the app from opening.
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

export function fits(value, like) {
  if (Array.isArray(like)) return Array.isArray(value) && value.every((v) => v !== null && typeof v === typeof (like[0] ?? {}))
  if (!isObject(like)) return typeof value === typeof like
  return isObject(value) && Object.keys(like).every((k) => {
    if (Array.isArray(like[k])) return fits(value[k], like[k])
    if (isObject(like[k])) return isObject(value[k])
    return typeof like[k] !== 'number' || typeof value[k] === 'number'
  })
}

export const repair = (saved, start) => Object.fromEntries(Object.keys(start).map((k) => [k, fits(saved?.[k], start[k]) ? saved[k] : start[k]]))
