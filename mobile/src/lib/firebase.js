import AsyncStorage from '@react-native-async-storage/async-storage'
import { getRandomValues } from 'expo-crypto'
import { initializeApp } from 'firebase/app'
import {
  EmailAuthProvider, createUserWithEmailAndPassword, deleteUser, getAuth, getReactNativePersistence, initializeAuth, linkWithCredential,
  onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from 'firebase/auth'
import { arrayRemove, arrayUnion, deleteField, doc, getDoc, initializeFirestore, onSnapshot, runTransaction, updateDoc, writeBatch } from 'firebase/firestore'
import { Platform } from 'react-native'
import { firebaseConfig } from '../../../src/data/firebase'
import { makeCloud } from '../../../src/lib/cloud'

const app = initializeApp(firebaseConfig)
// Keeps you signed in after closing the app.
const auth = Platform.OS === 'web' ? getAuth(app) : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
const db = initializeFirestore(app, { ignoreUndefinedProperties: true })

export const cloud = makeCloud({
  auth,
  A: {
    EmailAuthProvider, createUserWithEmailAndPassword, deleteUser, linkWithCredential, onAuthStateChanged, reauthenticateWithCredential,
    sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
  },
  db,
  F: { arrayRemove, arrayUnion, deleteField, doc, getDoc, onSnapshot, runTransaction, updateDoc, writeBatch },
  randomBytes: (n) => getRandomValues(new Uint8Array(n)),
})
