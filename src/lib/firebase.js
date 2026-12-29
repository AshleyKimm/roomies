import { initializeApp } from 'firebase/app'
import {
  EmailAuthProvider, GoogleAuthProvider, createUserWithEmailAndPassword, deleteUser, getAuth, linkWithCredential, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut,
} from 'firebase/auth'
import { arrayRemove, arrayUnion, deleteField, doc, getDoc, initializeFirestore, onSnapshot, runTransaction, updateDoc, writeBatch } from 'firebase/firestore'
import { firebaseConfig } from '../data/firebase'
import { makeCloud } from './cloud'

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = initializeFirestore(app, { ignoreUndefinedProperties: true })

export const cloud = makeCloud({
  auth,
  A: {
    EmailAuthProvider, GoogleAuthProvider, createUserWithEmailAndPassword, deleteUser, linkWithCredential, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup,
    sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut,
  },
  db,
  F: { arrayRemove, arrayUnion, deleteField, doc, getDoc, onSnapshot, runTransaction, updateDoc, writeBatch },
  randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)),
})
