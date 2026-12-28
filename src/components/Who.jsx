// A roommate's icon: their photo, their initial, or ? for anyone.
export default function Who({ person, className = '' }) {
  return (
    <span className={`who ${person ? '' : 'anyone'} ${className}`} aria-hidden="true">
      {person?.photo ? <img src={person.photo} alt="" referrerPolicy="no-referrer" /> : person?.initial ?? '?'}
    </span>
  )
}
