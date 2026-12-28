import { useState } from 'react'
import Board from './components/Board'
import Chores from './components/Chores'
import Menu from './components/Menu'
import { useLocalStorage } from './hooks/useLocalStorage'
import { ROOMMATES, SEED_CHORES, SEED_NOTES, addSamples } from './data/seed'
import { dueNow, todayISO } from './lib/chores'
import { isUnread } from './lib/notes'

export default function App() {
  const [me, setMe] = useLocalStorage('roomies.me', ROOMMATES[0].id)
  const [notes, setNotes] = useLocalStorage('roomies.notes', SEED_NOTES)
  const [chores, setChores] = useLocalStorage('roomies.chores', SEED_CHORES, addSamples)
  const [section, setSection] = useState('chores')

  const person = ROOMMATES.find((r) => r.id === me) ?? ROOMMATES[0]
  const waiting = {
    chores: dueNow(chores.chores, me, todayISO()).length,
    board: notes.filter((n) => isUnread(n, me)).length,
  }

  function open(id) {
    setSection(id)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <h1 className="sr-only">Roomies</h1>
      <header className="topbar">
        <Menu section={section} waiting={waiting} onOpen={open} />
        {/* The icon is a normal dropdown with an invisible select on top. Google sign-in will replace it. */}
        <label className="profile" title={`You\u2019re ${person.name}`}>
          <span aria-hidden="true">{person.initial}</span>
          <select aria-label="Who you are" value={me} onChange={(e) => setMe(e.target.value)}>
            {ROOMMATES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
      </header>

      <main className={`page page-${section}`}>
        {section === 'board' && <Board me={me} notes={notes} setNotes={setNotes} />}
        {section === 'chores' && <Chores me={me} data={chores} setData={setChores} />}
      </main>
    </div>
  )
}
