import { useState } from 'react'
import { useHome } from '../hooks/useHome'
import { useRemind } from '../hooks/useRemind'
import { dueLabel, fromISO } from '../lib/chores'
import { newId } from '../lib/id'
import { firstMonth, markPaid, markUnpaid, money, monthOf, removeCost, rentDue, rentRows, saveCost, sharesAddUp, shiftMonth, whoOwesWhom } from '../lib/money'
import CostForm from './CostForm'
import Notice from './Notice'
import RentForm from './RentForm'
import Who from './Who'

const shortDate = (iso) => fromISO(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export default function Rent({ today }) {
  const { me, people, byId, rent, setRent } = useHome()
  const [view, setView] = useState('rent')
  const [month, setMonth] = useState(() => (rent.since > monthOf(today) ? rent.since : monthOf(today)))
  const [editing, setEditing] = useState(null) // 'rent', or the shared cost being added or edited
  const [notice, setNotice] = useState(null)
  const { remind, reminded } = useRemind(today, setNotice)
  const name = (id) => (id === me ? 'You' : byId[id]?.name ?? 'Someone')

  const due = rentDue(rent, month)
  const rows = rentRows(rent, people.map((p) => p.id), month)
  const payments = whoOwesWhom(rent.costs)

  function saveRent(changes) {
    const since = rent.since ?? firstMonth(changes, today)
    setRent((r) => ({ ...r, ...changes, since }))
    if (month < since) setMonth(since)
    setEditing(null)
  }
  function toggle(row) {
    const { id, amount } = row
    setRent((r) => (row.paidOn ? markUnpaid(r, { month, id }) : markPaid(r, { month, id, amount, date: today })))
  }
  function addCost(cost) {
    setRent((r) => saveCost(r, cost))
    setEditing(null)
  }
  function deleteCost(cost) {
    setRent((r) => removeCost(r, cost.id))
    setEditing(null)
    setNotice({ text: `Removed “${cost.title}”.`, run: () => setRent((r) => saveCost(r, cost)) })
  }
  // Paying someone back is saved as a cost you paid that was only for them.
  function payBack({ from, to, amount }) {
    const cost = { id: newId(), title: 'Paid back', amount, paidBy: from, split: [to], date: today, settle: true }
    setRent((r) => saveCost(r, cost))
    setNotice({ text: `${name(from)} paid ${to === me ? 'you' : name(to)} back ${money(amount)}.`, run: () => setRent((r) => removeCost(r, cost.id)) })
  }

  return (
    <>
      <section className="panel chore-sheet" aria-label="Rent">
        <span className="pin" aria-hidden="true" />
        <div className="board-bar">
          <div>
            <h2>Rent</h2>
            <p className="sub">{rent.total ? `${money(rent.total)} a month` : 'Not set up yet'}</p>
          </div>
          {view === 'rent'
            ? <button className={`btn ${rent.total ? 'ghost' : ''}`} onClick={() => setEditing('rent')}>{rent.total ? 'Edit' : 'Set up'}</button>
            : <button className="btn" onClick={() => setEditing({})}>+ Add</button>}
        </div>
        <div className="views" role="group" aria-label="View">
          <button aria-pressed={view === 'rent'} onClick={() => setView('rent')}>Rent</button>
          <button aria-pressed={view === 'costs'} onClick={() => setView('costs')}>Shared costs</button>
        </div>

        {view === 'rent' && (rent.total ? (
          <>
            <div className="panel-head">
              <h3 aria-live="polite">{fromISO(`${month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}<small> due {shortDate(due)}</small></h3>
              <div className="cal-nav">
                <button className="btn ghost small" disabled={month <= (rent.since ?? month)} onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>
                <button className="btn ghost small" disabled={month > monthOf(today)} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month">›</button>
              </div>
            </div>
            {!sharesAddUp(rent, people.map((p) => p.id)) && <p className="sub">The shares don’t add up to the rent any more. Choose Edit to fix them.</p>}
            <ul className="chore-list">
              {rows.map((row) => {
                const target = { to: row.id, kind: 'rent', ref: month, due }
                const late = !row.paidOn && row.amount > 0 && due < today
                return (
                  <li key={row.id} className="chore pay-row">
                    <Who person={byId[row.id]} />
                    <span className="chore-info row-text">
                      <strong>{name(row.id)}</strong>
                      <span className={`chore-meta ${late ? 'late' : ''}`}>{row.paidOn ? `Paid ${shortDate(row.paidOn)}` : row.amount ? late ? dueLabel(due, today) : 'Not paid yet' : 'Nothing to pay'}</span>
                    </span>
                    {row.id !== me && !row.paidOn && row.amount > 0 && due <= today && (
                      <button className="link-btn" disabled={reminded(target)} onClick={() => remind(target, `rent of ${money(row.amount)}`)}>{reminded(target) ? 'Reminded' : 'Remind'}</button>
                    )}
                    <span className="amount">{money(row.amount)}</span>
                    {row.id === me && row.amount > 0
                      ? <button className={`check ${row.paidOn ? 'is-on' : ''}`} onClick={() => toggle(row)} aria-pressed={Boolean(row.paidOn)} aria-label="I paid my rent" title={row.paidOn ? 'Undo' : 'I paid'}>✓</button>
                      : <span className="check-space">{row.paidOn && '✓'}</span>}
                  </li>
                )
              })}
            </ul>
          </>
        ) : <p className="sub">Add the monthly total to see everyone’s share.</p>)}

        {view === 'costs' && (
          <>
            {payments.length === 0 && <p className="sub">Everyone’s even.</p>}
            <ul className="chore-list owed">
              {payments.map((p) => (
                <li key={`${p.from}-${p.to}`} className="chore pay-row">
                  <span className="row-text">{name(p.from)} {p.from === me ? 'owe' : 'owes'} {p.to === me ? 'you' : name(p.to)} <strong>{money(p.amount)}</strong></span>
                  {(p.from === me || p.to === me) && <button className="btn ghost small" onClick={() => payBack(p)}>Paid back</button>}
                </li>
              ))}
            </ul>
            {rent.costs.length > 0 && <h3 className="list-title">History</h3>}
            <ul className="chore-list">
              {[...rent.costs].sort((a, b) => b.date.localeCompare(a.date)).map((c) => (
                <li key={c.id} className="chore">
                  {c.settle ? (
                    <>
                      <span className="chore-info row-text"><span className="chore-meta">{name(c.paidBy)} paid {c.split[0] === me ? 'you' : name(c.split[0])} back · {shortDate(c.date)}</span></span>
                      <span className="amount chore-meta">{money(c.amount)}</span>
                      <button className="link-btn quiet-x" onClick={() => deleteCost(c)} aria-label="Remove this payment">×</button>
                    </>
                  ) : (
                    <button className="chore-open" onClick={() => setEditing(c)} title="Edit">
                      <span className="chore-info row-text">
                        <strong>{c.title}</strong>
                        <span className="chore-meta">{name(c.paidBy)} paid · {shortDate(c.date)}</span>
                      </span>
                      <span className="amount">{money(c.amount)}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <Notice notice={notice} onClose={() => setNotice(null)} />
      {editing === 'rent' && <RentForm rent={rent} onSave={saveRent} onClose={() => setEditing(null)} />}
      {editing && editing !== 'rent' && <CostForm cost={editing} today={today} onSave={addCost} onDelete={() => deleteCost(editing)} onClose={() => setEditing(null)} />}
    </>
  )
}
