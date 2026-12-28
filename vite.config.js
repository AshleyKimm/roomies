import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Only this app's own code may run, and it may only talk to Google and Firebase. firebase.json has the same
// rules for Firebase Hosting. This copy covers hosts that can't send headers, like GitHub Pages.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: https://*.googleusercontent.com",
  "connect-src 'self' https://*.googleapis.com",
  'frame-src https://*.firebaseapp.com https://*.web.app',
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ')

const contentSecurityPolicy = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
}

// https://vite.dev/config/
export default defineConfig({
  base: './', // so the built site works from any folder, like /roomies/
  plugins: [react(), contentSecurityPolicy],
})
