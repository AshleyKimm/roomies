import { useState } from 'react'
import { ROOMMATES } from '../data/seed'
import { tally } from '../lib/chores'

export default function ChoreTotals({ log, today }) {
  const [range, setRange] = useState('all')
  const entries = range === 'all' ? log : log.filter((e) => e.date.slice(0, 7) === today.slice(0, 7))
  const rows = tally(entries)

  return (
    <section className="panel" aria-label="Who did what">
      <div className="panel-head">
        <h3>Who did what</h3>
        <div className="segmented" role="group" aria-label="Time range">
          <button aria-pressed={range === 'all'} onClick={() => setRange('all')}>All time</button>
          <button aria-pressed={range === 'month'} onClick={() => setRange('month')}>This month</button>
        </div>
      </div>
      <div className="table-wrap">
        <table className="totals">
          <thead>
            <tr>
              <th scope="col">Chore</th>
              {ROOMMATES.map((r) => <th key={r.id} scope="col"><span className="who" data-color={r.color} aria-hidden="true">{r.emoji}</span>{r.name}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr className="grand">
              <th scope="row">Total</th>
              {ROOMMATES.map((r) => <td key={r.id}>{entries.filter((e) => e.by === r.id).length}</td>)}
            </tr>
            {rows.map((row) => (
              <tr key={row.title}>
                <th scope="row">{row.title}</th>
                {ROOMMATES.map((r) => <td key={r.id} className={row.counts[r.id] ? '' : 'zero'}>{row.counts[r.id] ?? 0}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="sub">Nothing logged yet. Press “I did it” on a chore and it’ll count here.</p>}
    </section>
  )
}
