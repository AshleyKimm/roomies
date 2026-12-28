// A short message at the bottom of the screen: { text, label, run }. The button is optional.
export default function Notice({ notice, onClose }) {
  return (
    <div role="status">
      {notice && (
        <p className="notice">
          <span>{notice.text}</span>
          {notice.run && <button className="link-btn" onClick={() => { onClose(); notice.run() }}>{notice.label ?? 'Undo'}</button>}
          <button className="link-btn" onClick={onClose} aria-label="Dismiss">×</button>
        </p>
      )}
    </div>
  )
}
