import { useRef, useState } from 'react'
import { useHome } from '../hooks/useHome'
import { useSlidingList } from '../hooks/useSlidingList'
import { newId } from '../lib/id'
import { saveCost } from '../lib/money'
import CostForm from './CostForm'
import Notice from './Notice'

export default function Groceries({ today }) {
  const { me, byId, groceries, setGroceries, setRent } = useHome()
  const [name, setName] = useState('')
  const [splitting, setSplitting] = useState(null) // ids of the bought items being paid for
  const [notice, setNotice] = useState(null)
  const list = useRef(null)
  useSlidingList(list)

  const bought = groceries.filter((g) => g.boughtBy)
  const toBuy = groceries.filter((g) => !g.boughtBy)
  const who = (id) => (id === me ? 'You' : byId[id]?.name ?? 'Someone')

  function add(e) {
    e.preventDefault()
    if (!name.trim()) return
    const item = { id: newId(), name: name.trim(), by: me, boughtBy: null }
    setGroceries((all) => [...all, item])
    setName('')
  }
  const toggle = (item) => setGroceries((all) => all.map((g) => (g.id === item.id ? { ...g, boughtBy: item.boughtBy ? null : me } : g)))
  // Takes items off the list, keeping them so it can be undone.
  function remove(items, text) {
    const ids = items.map((g) => g.id)
    setGroceries((all) => all.filter((g) => !ids.includes(g.id)))
    setNotice({ text, run: () => setGroceries((all) => [...all, ...items]) })
  }
  function saveSplit(cost) {
    setRent((r) => saveCost(r, cost))
    setGroceries((all) => all.filter((g) => !splitting.includes(g.id)))
    setSplitting(null)
    setNotice({ text: 'Added to shared costs on the Rent page.' })
  }

  return (
    <>
      <section className="panel chore-sheet" aria-label="Groceries">
        <span className="pin" aria-hidden="true" />
        <h2>Groceries</h2>
        <p className="sub">{toBuy.length ? <><strong>{toBuy.length}</strong> to buy</> : 'Nothing to buy'}</p>
        <form className="quick-add" onSubmit={add}>
          <input aria-label="Add an item" placeholder="Add an item" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn" disabled={!name.trim()}>+ Add</button>
        </form>
        <ul className="chore-list" ref={list}>
          {[...bought, ...toBuy].map((g) => (
            <li key={g.id} data-row={g.id} className={`chore ${g.boughtBy ? 'is-done' : ''}`}>
              <span className="chore-info row-text">
                <strong>{g.name}</strong>
                <span className="chore-meta">{g.boughtBy ? `${who(g.boughtBy)} got it` : `${who(g.by)} added this`}</span>
              </span>
              {!g.boughtBy && <button className="link-btn quiet-x" onClick={() => remove([g], `Removed “${g.name}”.`)} aria-label={`Remove ${g.name}`}>×</button>}
              <button className="check" onClick={() => toggle(g)} aria-label={g.boughtBy ? `Put back: ${g.name}` : `Got it: ${g.name}`} title={g.boughtBy ? 'Put back' : 'Got it'}>✓</button>
            </li>
          ))}
        </ul>
        {bought.length > 0 && (
          <div className="sheet-foot">
            <button className="btn ghost small" onClick={() => setSplitting(bought.map((g) => g.id))}>Split the cost</button>
            <button className="link-btn" onClick={() => remove(bought, 'Cleared.')}>Clear bought</button>
          </div>
        )}
      </section>
      <Notice notice={notice} onClose={() => setNotice(null)} />
      {splitting && <CostForm cost={{ title: 'Groceries' }} today={today} onSave={saveSplit} onClose={() => setSplitting(null)} />}
    </>
  )
}
