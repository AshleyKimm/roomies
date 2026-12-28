import { useState } from 'react'
import { flushSync } from 'react-dom'
import Board from './components/Board'
import Chores from './components/Chores'
import Menu from './components/Menu'
import { useLocalStorage } from './hooks/useLocalStorage'
import { ROOMMATES, SEED_CHORES, SEED_NOTES } from './data/seed'
import { dueNow, todayISO } from './lib/chores'
import { isUnread } from './lib/notes'

export default function App() {
  const [me, setMe] = useLocalStorage('roomies.me', ROOMMATES[0].id)
  const [notes, setNotes] = useLocalStorage('roomies.notes', SEED_NOTES)
  const [chores, setChores] = useLocalStorage('roomies.chores', SEED_CHORES)
  const [section, setSection] = useState('board')

  const unread = notes.filter((n) => isUnread(n, me)).length
  const due = dueNow(chores.chores, me, todayISO()).length
  const status = {
    board: unread ? `${unread} new` : 'all read',
    chores: due ? `${due} for you today` : 'none due today',
  }

  function goHome() {
    setSection('board')
    window.scrollTo(0, 0)
  }
  function open(id) {
    flushSync(() => setSection(id)) // the page has to exist before we can scroll to it
    if (id === 'board') document.getElementById('notes').scrollIntoView()
    else window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1 className="logo"><button onClick={goHome}>Roomies<span aria-hidden="true">✿</span></button></h1>
        <label className="me">
          <span>I'm</span>
          <select value={me} onChange={(e) => setMe(e.target.value)}>
            {ROOMMATES.map((r) => <option key={r.id} value={r.id}>{r.emoji} {r.name}</option>)}
          </select>
        </label>
      </header>

      <Menu section={section} status={status} onOpen={open} />

      <main className={`page page-${section}`}>
        {section === 'board' && <Board me={me} notes={notes} setNotes={setNotes} />}
        {section === 'chores' && <Chores me={me} data={chores} setData={setChores} />}
      </main>
    </div>
  )
}
