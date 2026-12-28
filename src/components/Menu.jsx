const SECTIONS = [
  { id: 'chores', label: 'Chores' },
  { id: 'board', label: 'Notes' },
  { id: 'groceries', label: 'Groceries' },
  { id: 'rent', label: 'Rent' },
]

// The main menu: small sticky notes along the top of the board. `waiting` is how many things need you.
export default function Menu({ section, waiting, onOpen }) {
  return (
    <nav className="menu" aria-label="Sections">
      {SECTIONS.map(({ id, label }) => {
        return (
          <button
            key={id}
            className="menu-note"
            aria-current={id === section ? 'page' : undefined}
            onClick={() => onOpen(id)}
          >
            <span className="menu-label">{label}</span>
            {waiting[id] > 0 && <span className="menu-count">{waiting[id]}<span className="sr-only"> for you</span></span>}
          </button>
        )
      })}
    </nav>
  )
}
