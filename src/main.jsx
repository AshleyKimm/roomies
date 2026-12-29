import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import './App.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Show the loading page (in index.html) long enough to be seen, then fade it out.
const SPLASH_MS = 800
const splash = document.getElementById('splash')
setTimeout(() => {
  splash?.classList.add('is-done')
  setTimeout(() => splash?.remove(), 300)
}, Math.max(0, SPLASH_MS - performance.now()))
