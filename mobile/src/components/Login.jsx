import { useState } from 'react'
import { Linking, View } from 'react-native'
import { PRIVACY_URL } from '../../../src/data/links'
import { errorText } from '../../../src/lib/cloud'
import { useStore } from '../lib/store'
import { C } from '../lib/theme'
import { Button, Field, Link, Row, T } from './ui'
import Welcome from './Welcome'

// Google's sign-in window can't open inside Expo Go, so the phone app uses email and password.
export default function Login() {
  const { cloud, startOnDevice } = useStore()
  const [joining, setJoining] = useState(false) // making a new account, rather than signing in
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const tooShort = joining && password.length < 8

  async function run(action, success) {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      if (success) setMessage(success)
    } catch (e) {
      setMessage(errorText(e))
    }
    setBusy(false)
  }
  function forgot() {
    if (!email.trim()) return setMessage('Type your email first, then choose “Forgot password?”.')
    run(() => cloud.resetPassword(email), 'If that email has an account, a reset link is on its way.')
  }

  return (
    <Welcome title="Roomies." note="Chores, notes, groceries and rent, all in one place." message={message}>
      {cloud ? (
        <>
          <Field white label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" />
          <Field white label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={joining ? 'new-password' : 'current-password'} />
          <Button title={joining ? 'Create account' : 'Sign in'} disabled={busy || !email.trim() || !password || tooShort} onPress={() => run(() => (joining ? cloud.signUp(email, password) : cloud.signIn(email, password)))} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Link title={joining ? 'I have an account' : 'Create an account'} onPress={() => { setJoining(!joining); setMessage(null) }} />
            {!joining && <Link title="Forgot password?" onPress={forgot} />}
          </Row>
          {joining && <T size={14} color={C.soft}>Use at least 8 characters for your password.</T>}
          {!joining && <T size={14} color={C.soft}>Use Google on the website? Set a password in your profile there, then sign in here with the same email.</T>}
          <View style={{ gap: 8, marginTop: 6, paddingTop: 18, borderTopWidth: 1, borderColor: C.line }}>
            <Button quiet title="Open the demo account" onPress={startOnDevice} />
            <T size={14} color={C.soft} style={{ textAlign: 'center' }}>Sample roommates and data. No sign-in needed.</T>
          </View>
        </>
      ) : (
        <>
          <Button title="Open the demo account" onPress={startOnDevice} />
          <T size={14} color={C.soft} style={{ textAlign: 'center' }}>Accounts turn on once Firebase is connected. The README has the steps.</T>
        </>
      )}
      <View style={{ alignItems: 'center' }}><Link title="Privacy" onPress={() => Linking.openURL(PRIVACY_URL)} /></View>
    </Welcome>
  )
}
