import { useState } from 'react'
import { ROOMMATES } from '../data/seed'
import { addDays, assigneeOn, dueDates, fromISO, toISO } from '../lib/chores'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MAX_CHIPS = 3
const byId = Object.fromEntries(ROOMMATES.map((r) => [r.id, r]))
const format = (iso, options) => fromISO(iso).toLocaleDateString(undefined, options)

// Month view: solid chips are finished chores, dashed chips are still to do.
export default function ChoreCalendar({ data, today, onUndo }) {
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`)
  const [selected, setSelected] = useState(today)

  const first = fromISO(month)
  const gridStart = addDays(month, -first.getDay())
  const lastDay = toISO(new Date(first.getFullYear(), first.getMonth() + 1, 0))
  const cells = Math.ceil((first.getDay() + fromISO(lastDay).getDate()) / 7) * 7
  const days = Array.from({ length: cells }, (_, i) => addDays(gridStart, i))

  const items = Object.fromEntries(days.map((d) => [d, []]))
  for (const e of data.log) items[e.date]?.push({ key: e.id, title: e.title, who: byId[e.by], done: true, entryId: e.id })
  for (const c of data.chores) {
    for (const d of dueDates(c, days[0], days.at(-1))) items[d].push({ key: `${c.id}-${d}`, title: c.title, who: byId[assigneeOn(c, d)], done: false })
  }

  function goTo(iso) {
    const target = `${iso.slice(0, 7)}-01`
    setMonth(target)
    setSelected(target.slice(0, 7) === today.slice(0, 7) ? today : target)
  }
  const shift = (n) => goTo(toISO(new Date(first.getFullYear(), first.getMonth() + n, 1)))
  const picked = items[selected] ?? []

  return (
    <section className="panel" aria-label="Chore calendar">
      <div className="panel-head">
        <h3 aria-live="polite">{format(month, { month: 'long', year: 'numeric' })}</h3>
        <div className="cal-nav">
          <button className="btn ghost small" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          <button className="btn ghost small" onClick={() => goTo(today)}>Today</button>
          <button className="btn ghost small" onClick={() => shift(1)} aria-label="Next month">›</button>
        </div>
      </div>
      <p className="legend"><span className="chip done" data-color="mint">✓ done</span> <span className="chip">to do</span></p>

      <div className="cal">
        {WEEKDAYS.map((w) => <span key={w} className="weekday" aria-hidden="true">{w}</span>)}
        {days.map((d) => {
          const list = items[d]
          const doneCount = list.filter((i) => i.done).length
          return (
            <button
              key={d}
              className={`day ${d === today ? 'is-today' : ''} ${d.slice(0, 7) === month.slice(0, 7) ? '' : 'is-outside'}`}
              aria-pressed={d === selected}
              aria-label={`${format(d, { weekday: 'long', month: 'long', day: 'numeric' })}: ${doneCount} done, ${list.length - doneCount} to do`}
              onClick={() => setSelected(d)}
            >
              <span className="day-num">{fromISO(d).getDate()}</span>
              {list.slice(0, MAX_CHIPS).map((i) => (
                <span key={i.key} className={`chip ${i.done ? 'done' : ''}`} data-color={i.who?.color}>
                  <span>{i.who?.emoji ?? '?'}</span><span className="chip-title">{i.title}</span>
                </span>
              ))}
              {list.length > MAX_CHIPS && <span className="more">+{list.length - MAX_CHIPS}</span>}
            </button>
          )
        })}
      </div>

      <div className="day-detail" aria-live="polite">
        <h4>{format(selected, { weekday: 'long', month: 'long', day: 'numeric' })}</h4>
        {picked.length === 0 && <p className="sub">No chores on this day.</p>}
        <ul>
          {picked.map((i) => (
            <li key={i.key}>
              <span>
                <span aria-hidden="true">{i.who?.emoji ?? '?'}</span>{' '}
                {i.done ? <><strong>{i.who?.name ?? 'Someone'}</strong> did “{i.title}” ✓</> : <>“{i.title}” to do: <strong>{i.who?.name ?? 'anyone'}</strong></>}
              </span>
              {i.done && <button className="link-btn" onClick={() => onUndo(i.entryId)} aria-label={`Undo ${i.title}`}>Undo</button>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
