import { deleteApp, initializeApp } from 'firebase/app'
import * as A from 'firebase/auth'
import * as F from 'firebase/firestore'
import { makeCloud } from '../src/lib/cloud.js'

// These tests talk to a local copy of Firebase, never the real one. `npm run test:security` starts it.
export const emulator = process.env.FIRESTORE_EMULATOR_HOST
const [host, port] = (emulator ?? '').split(':')
const run = crypto.randomUUID().slice(0, 8)
const apps = []

export async function until(check, what) {
  for (let i = 0; i < 120; i++) {
    if (check()) return
    await new Promise((done) => setTimeout(done, 60))
  }
  throw new Error(`Waited too long for: ${what}`)
}

// A person using the app: `cloud` is the app's own code, and `db` lets a test skip the app and attack the database directly.
export async function person(name, { signedIn = true } = {}) {
  F.setLogLevel('silent')
  const app = initializeApp({ apiKey: 'demo', projectId: 'demo-roomies' }, `${name}-${apps.length}`)
  apps.push(app)
  const auth = A.getAuth(app)
  A.connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099'}`, { disableWarnings: true })
  const db = F.initializeFirestore(app, { ignoreUndefinedProperties: true })
  F.connectFirestoreEmulator(db, host, Number(port))
  const cloud = makeCloud({ auth, A, db, F, randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)) })
  const p = { name, cloud, db, auth, state: null, errors: [], email: `${name}.${apps.length}.${run}@example.test` }
  p.stop = cloud.watch((s) => { p.state = s }, (e) => p.errors.push(e.code ?? e.message))
  p.change = (key, next) => cloud.change(key, next, (e) => p.errors.push(e.code ?? e.message))
  if (signedIn) {
    await cloud.signUp(p.email, 'password1')
    await until(() => p.state?.status === 'noHome', `${name} to sign in`)
    p.uid = p.state.user.uid
  }
  return p
}
export async function home(owner, ...others) {
  await owner.cloud.createHome(owner.state.user, owner.name)
  await until(() => owner.state.status === 'ready', 'the new home')
  for (const p of others) {
    await p.cloud.joinHome(p.state.user, p.name, owner.state.home.invite)
    await until(() => p.state.status === 'ready' && owner.state.home.members.includes(p.uid), `${p.name} to join`)
  }
  return owner.state.homeId
}
export async function closeAll() {
  await Promise.all(apps.map((app) => deleteApp(app)))
}
