import { useState } from 'react'
import Board from './components/Board'
import Chores from './components/Chores'
import Groceries from './components/Groceries'
import HomeSetup from './components/HomeSetup'
import Login from './components/Login'
import Menu from './components/Menu'
import Notice from './components/Notice'
import Oops from './components/Oops'
import Nudges from './components/Nudges'
import Profile from './components/Profile'
import Rent from './components/Rent'
import Who from './components/Who'
import { HomeProvider, useHome } from './hooks/useHome'
import { useToday } from './hooks/useToday'
import { dueNow } from './lib/chores'
import { owesRent } from './lib/money'
import { isUnread } from './lib/notes'

function Pages() {
  const { me, people, byId, notes, chores, rent, problem, clearProblem, places, homeId } = useHome()
  const [section, setSection] = useState('chores')
  const [showProfile, setShowProfile] = useState(false)
  const today = useToday()

  const waiting = {
    chores: dueNow(chores.chores, me, today).length,
    board: notes.filter((n) => isUnread(n, me)).length,
    rent: owesRent(rent, people.map((p) => p.id), me, today) ? 1 : 0,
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
        <button className="profile" onClick={() => setShowProfile(true)} aria-label={`Your profile, ${byId[me].name}`} title="Your profile">
          <Who person={byId[me]} />
        </button>
      </header>

      <main key={homeId} className={`page page-${section}`}>
        {places.length > 1 && <button className="where" onClick={() => setShowProfile(true)} title="Switch places">{places.find((p) => p.id === homeId)?.name}</button>}
        <Nudges />
        {section === 'chores' && <Chores today={today} />}
        {section === 'board' && <Board />}
        {section === 'groceries' && <Groceries today={today} />}
        {section === 'rent' && <Rent today={today} />}
      </main>
      {showProfile && <Profile onClose={() => setShowProfile(false)} />}
      {problem && <Notice notice={{ text: problem }} onClose={clearProblem} />}
    </div>
  )
}

function Screen() {
  const { status } = useHome()
  if (status === 'loading') return <div className="splash">Roomies.</div>
  if (status === 'signedOut') return <Login />
  if (status === 'noHome') return <HomeSetup />
  return <Pages />
}

export default function App() {
  return <Oops><HomeProvider><Screen /></HomeProvider></Oops>
}
