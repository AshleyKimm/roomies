import { useEffect, useState } from 'react'

// Who lives in each of your places: { placeId: { names, last } }, null once you've been removed, or missing while we find out.
// `lookAt` is how to ask about one place.
export function usePlaceInfo(places, lookAt) {
  const [info, setInfo] = useState({})
  const ids = places.map((p) => p.id).join()
  useEffect(() => {
    let left = false
    for (const id of ids ? ids.split(',') : []) lookAt(id).then((found) => !left && setInfo((all) => ({ ...all, [id]: found })), () => {})
    return () => { left = true }
    // Only when the list itself changes: `lookAt` is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids])
  return info
}
