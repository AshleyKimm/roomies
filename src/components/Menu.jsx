import { COLORS } from '../data/seed'

const SECTIONS = [
  { id: 'board', label: 'Notes', icon: '📌', color: 'butter' },
  { id: 'chores', label: 'Chores', icon: '🧽', color: 'mint' },
  { id: 'groceries', label: 'Groceries', icon: '🛒', color: 'blush', soon: true },
  { id: 'rent', label: 'Rent', icon: '🏠', color: 'sky', soon: true },
]

// The main menu is a row of sticky notes: big on the board itself, small on other pages.
export default function Menu({ section, status, onOpen }) {
  return (
    <nav className={`menu ${section === 'board' ? '' : 'is-compact'}`} aria-label="Sections">
      {SECTIONS.map(({ id, label, icon, color, soon }) => {
        const { paper, edge, ink } = COLORS[color]
        return (
          <button
            key={id}
            className="menu-note"
            style={{ '--paper': paper, '--edge': edge, '--ink': ink }}
            disabled={soon}
            aria-current={id === section ? 'page' : undefined}
            onClick={() => onOpen(id)}
          >
            <span className="pin" aria-hidden="true" />
            <span className="menu-icon" aria-hidden="true">{icon}</span>
            <span className="menu-label">{label}</span>
            <span className="menu-status">{soon ? 'coming soon' : status[id]}</span>
          </button>
        )
      })}
    </nav>
  )
}
