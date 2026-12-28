import { Component } from 'react'

// Shown instead of a blank page if something breaks.
function startFresh() {
  if (!confirm('This clears everything Roomies saved in this browser. Homes you share with an account aren’t affected.')) return
  Object.keys(localStorage).filter((key) => key.startsWith('roomies.')).forEach((key) => localStorage.removeItem(key))
  location.reload()
}

export default class Oops extends Component {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="welcome">
        <h1>Oops.</h1>
        <p className="sub">Something went wrong. Reloading usually fixes it.</p>
        <button className="btn wide" onClick={() => location.reload()}>Reload</button>
        <button className="link-btn" onClick={startFresh}>Still broken? Start fresh</button>
      </main>
    )
  }
}
