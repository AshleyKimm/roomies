import { EMPTY_RENT } from './money.js'

// Accounts and syncing, shared by the website and the phone app. Each app passes in its own copy of the
// Firebase functions: `A` for sign-in and `F` for the database.
//
//   users/{uid}               { homeId }
//   invites/{code}            { homeId }   what an invite code opens
//   homes/{id}                { members: [uid], people: { uid: { name, photo, code } }, invite }
//   homes/{id}/data/{key}     { value }   one document for each key in EMPTY
// firestore.rules is what actually keeps other people out. Nothing here is trusted by the database.
export const EMPTY = { notes: [], chores: { chores: [], log: [], samples: true }, groceries: [], rent: EMPTY_RENT, reminders: [] }
const KEYS = Object.keys(EMPTY)

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O or 1/I/L, which look alike
const CODE_LENGTH = 10
const HOME_ID_LENGTH = 20
export function randomCode(length, randomBytes) {
  let code = ''
  // Skipping the highest bytes keeps every letter equally likely.
  while (code.length < length) for (const b of randomBytes(16)) if (b < 248 && code.length < length) code += LETTERS[b % 31]
  return code
}
export const cleanCode = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '')

const MESSAGES = {
  'auth/invalid-credential': 'That email and password don’t match an account.',
  'auth/wrong-password': 'That email and password don’t match an account.',
  'auth/user-not-found': 'That email and password don’t match an account.',
  'auth/invalid-email': 'That doesn’t look like an email address.',
  'auth/email-already-in-use': 'There’s already an account with that email. Try signing in.',
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/network-request-failed': 'You seem to be offline. Check your connection and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'auth/unauthorized-domain': 'This web address isn’t on Firebase’s list of authorized domains yet.',
  'auth/operation-not-allowed': 'This way of signing in isn’t turned on in Firebase yet.',
  'auth/user-disabled': 'This account has been turned off.',
  'auth/missing-password': 'Type your password.',
  'auth/requires-recent-login': 'Sign out, sign back in, and try again.',
  'resource-exhausted': 'That’s too much to save. Try removing some old items.',
  'invalid-argument': 'That’s too much to save. Try removing some old items.',
  'unavailable': 'You seem to be offline. Check your connection and try again.',
  'permission-denied': 'That didn’t work because you’re not in this home any more, or the invite code changed.',
}
const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']
// What to tell the person, or null when they simply closed the window.
export const errorText = (e) => (CANCELLED.includes(e.code) ? null : MESSAGES[e.code] ?? e.friendly ?? 'Something went wrong. Please try again.')
const friendly = (text) => Object.assign(new Error(text), { friendly: text })

export function makeCloud({ auth, A, db, F, randomBytes }) {
  const userRef = (uid) => F.doc(db, 'users', uid)
  const homeRef = (id) => F.doc(db, 'homes', id)
  const inviteRef = (code) => F.doc(db, 'invites', code)
  const dataRef = (id, key) => F.doc(db, 'homes', id, 'data', key)
  let session = null // the open home: { homeId, slots, show }

  // Calls onState with { status: 'loading' | 'signedOut' | 'noHome' | 'ready', ... } whenever anything changes.
  function watch(onState, onError) {
    let stopUser = () => {}
    let stopHome = () => {}

    function openHome(user, homeId) {
      const slots = Object.fromEntries(KEYS.map((key) => [key, { loaded: false, pending: 0, queue: Promise.resolve() }]))
      let home = null
      const show = () => {
        if (session?.slots !== slots || !home || !KEYS.every((key) => slots[key].loaded)) return
        onState({ status: 'ready', user, homeId, home, data: Object.fromEntries(KEYS.map((key) => [key, slots[key].shown])) })
      }
      session = { homeId, slots, show }
      const failed = (e) => {
        if (session?.slots !== slots) return
        stopHome()
        onError(e)
        onState({ status: 'noHome', user })
      }
      // A missing document only counts once the server says so. Offline, we just haven't seen it yet.
      const listen = (ref, onValue) => F.onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
        if (snap.metadata.hasPendingWrites || (!snap.exists() && snap.metadata.fromCache)) return
        onValue(snap.data())
        show()
      }, failed)
      const stops = [
        listen(homeRef(homeId), (value) => { home = value }),
        ...KEYS.map((key) => listen(dataRef(homeId, key), (value) => {
          const slot = slots[key]
          slot.server = value?.value ?? EMPTY[key]
          slot.loaded = true
          if (!slot.pending) slot.shown = slot.server
        })),
      ]
      stopHome = () => {
        stops.forEach((stop) => stop())
        if (session?.slots === slots) session = null
        stopHome = () => {}
      }
    }

    const stopAuth = A.onAuthStateChanged(auth, (account) => {
      stopUser()
      stopHome()
      if (!account) return onState({ status: 'signedOut' })
      const user = { uid: account.uid, email: account.email, name: account.displayName, photo: account.photoURL, hasPassword: account.providerData.some((p) => p.providerId === 'password') }
      let current // the home we're showing; undefined until we know
      onState({ status: 'loading' })
      stopUser = F.onSnapshot(userRef(user.uid), { includeMetadataChanges: true }, (snap) => {
        if (snap.metadata.hasPendingWrites || (!snap.exists() && snap.metadata.fromCache)) return
        const homeId = snap.data()?.homeId ?? null
        if (homeId === current) return
        current = homeId
        stopHome()
        if (homeId) openHome(user, homeId)
        else onState({ status: 'noHome', user })
      }, onError)
    })
    return () => {
      stopAuth()
      stopUser()
      stopHome()
    }
  }

  // Shows the change right away, then applies it to the latest saved copy, so two roommates
  // changing the same list at once both keep their changes.
  function change(key, next, onError) {
    if (!session) return
    const { homeId, slots, show } = session
    const slot = slots[key]
    const update = typeof next === 'function' ? next : () => next
    slot.shown = update(slot.shown)
    slot.pending++
    show()
    slot.queue = slot.queue
      .then(() => F.runTransaction(db, async (tx) => {
        const snap = await tx.get(dataRef(homeId, key))
        const value = update(snap.data()?.value ?? EMPTY[key])
        tx.set(dataRef(homeId, key), { value })
        return value
      }))
      .then((value) => { slot.server = value }, onError)
      .then(() => {
        if (--slot.pending) return
        slot.shown = slot.server
        show()
      })
  }

  const entry = (user, name, code) => ({ name: name.trim(), photo: user.photo ?? null, code })

  // Adds a new invite code to a batch and switches the old one off.
  function swapCode(batch, homeId, home, changes) {
    const code = randomCode(CODE_LENGTH, randomBytes)
    batch.update(homeRef(homeId), { invite: code, ...changes })
    batch.set(inviteRef(code), { homeId })
    batch.delete(inviteRef(home.invite))
  }
  // Adds moving out to a batch. The last person to leave takes the home and everything in it with them.
  function moveOut(batch, user, homeId, home, changes) {
    if (home.members.length > 1) return batch.update(homeRef(homeId), { members: F.arrayRemove(user.uid), ...changes })
    KEYS.forEach((key) => batch.delete(dataRef(homeId, key)))
    batch.delete(inviteRef(home.invite))
    batch.delete(homeRef(homeId))
  }

  return {
    watch,
    change,
    async signInWithGoogle() {
      await A.signInWithPopup(auth, new A.GoogleAuthProvider())
    },
    signIn: (email, password) => A.signInWithEmailAndPassword(auth, email.trim(), password),
    signUp: (email, password) => A.createUserWithEmailAndPassword(auth, email.trim(), password),
    resetPassword: (email) => A.sendPasswordResetEmail(auth, email.trim()),
    signOut: () => A.signOut(auth),
    // Lets someone who joined with Google sign in on the phone app too.
    addPassword: (password) => A.linkWithCredential(auth.currentUser, A.EmailAuthProvider.credential(auth.currentUser.email, password)),

    async createHome(user, name) {
      const code = randomCode(CODE_LENGTH, randomBytes)
      const homeId = randomCode(HOME_ID_LENGTH, randomBytes)
      const batch = F.writeBatch(db)
      batch.set(homeRef(homeId), { members: [user.uid], people: { [user.uid]: entry(user, name, code) }, invite: code })
      batch.set(inviteRef(code), { homeId })
      batch.set(userRef(user.uid), { homeId })
      await batch.commit()
    },
    async joinHome(user, name, typed) {
      const code = cleanCode(typed)
      if (code.length !== CODE_LENGTH) throw friendly(`Invite codes have ${CODE_LENGTH} letters and numbers.`)
      const invite = (await F.getDoc(inviteRef(code))).data()
      if (!invite) throw friendly('No home has that invite code. Check it with your roommate.')
      const batch = F.writeBatch(db)
      batch.update(homeRef(invite.homeId), { members: F.arrayUnion(user.uid), [`people.${user.uid}`]: entry(user, name, code) })
      batch.set(userRef(user.uid), { homeId: invite.homeId })
      await batch.commit()
    },
    rename: (user, homeId, name) => F.updateDoc(homeRef(homeId), { [`people.${user.uid}.name`]: name.trim() }),
    async newCode(homeId, home) {
      const batch = F.writeBatch(db)
      swapCode(batch, homeId, home)
      await batch.commit()
    },
    // Also changes the invite code, so they can't come straight back.
    async removeRoommate(homeId, home, id) {
      const batch = F.writeBatch(db)
      swapCode(batch, homeId, home, { members: F.arrayRemove(id) })
      await batch.commit()
    },
    async leaveHome(user, homeId, home) {
      const batch = F.writeBatch(db)
      moveOut(batch, user, homeId, home)
      batch.set(userRef(user.uid), { homeId: null })
      await batch.commit()
    },
    // Signs in again first, because Firebase only deletes accounts that signed in recently.
    async deleteAccount(user, homeId, home, password) {
      const account = auth.currentUser
      if (user.hasPassword) await A.reauthenticateWithCredential(account, A.EmailAuthProvider.credential(account.email, password))
      else await A.reauthenticateWithPopup(account, new A.GoogleAuthProvider())
      const batch = F.writeBatch(db)
      if (home) moveOut(batch, user, homeId, home, { [`people.${user.uid}`]: { name: 'Former roommate', photo: null } })
      batch.delete(userRef(user.uid))
      await batch.commit()
      await A.deleteUser(account)
    },
  }
}

// Roommates who live here now, plus everyone who ever did, so old notes keep their names.
export function peopleIn(home, withInitial) {
  const everyone = Object.entries(home.people).map(([id, p]) => withInitial({ id, ...p }))
  const byId = Object.fromEntries(everyone.map((p) => [p.id, p]))
  return { people: home.members.map((id) => byId[id]).filter(Boolean), byId }
}
