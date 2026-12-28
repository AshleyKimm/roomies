// Adds the letter shown in someone's icon.
// The first whole character, so emoji and accents aren't cut in half.
const firstLetter = (name) => (typeof Intl.Segmenter === 'function' ? new Intl.Segmenter().segment(name)[Symbol.iterator]().next().value?.segment : [...name][0])
export const withInitial = (p) => ({ ...p, initial: firstLetter((p.name ?? '').trim())?.toUpperCase() ?? '?' })
