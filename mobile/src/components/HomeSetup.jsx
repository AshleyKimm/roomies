import { useEffect, useState } from 'react'
import { errorText } from '../../../src/lib/cloud'
import { useStore } from '../lib/store'
import Confirm from './Confirm'
import Places from './Places'
import { Button, Field, Link, Row } from './ui'
import Welcome from './Welcome'

// When you're not in a home: pick your name, then start one or join your roommates'. Your other places are listed too.
export default function HomeSetup() {
  const { cloud, user, signOut, deleteAccount, problem, clearProblem, places } = useStore()
  const [name, setName] = useState(user.name ?? '')
  const [code, setCode] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lost] = useState(problem) // why you're not in a home any more, if you were
  const [message, setMessage] = useState(lost)
  // It's shown here, so it doesn't need to pop up again in your next home.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => clearProblem(), [])

  const shown = message === lost && !places.length ? null : message

  async function submit() {
    setBusy(true)
    setMessage(null)
    try {
      await (code.trim() ? cloud.joinHome(user, name, code) : cloud.createHome(user, name))
    } catch (e) {
      setMessage(errorText(e))
      setBusy(false)
    }
  }
  return (
    <Welcome title="Welcome." message={shown}>
      {places.length > 0 ? <Places white /> : <>
      <Field white label="Your name" value={name} onChangeText={setName} maxLength={30} autoComplete="given-name" />
      <Field white label="Invite code" value={code} onChangeText={setCode} maxLength={14} autoCapitalize="characters" autoCorrect={false} placeholder="Empty starts a new home" />
      <Button title={code.trim() ? 'Join home' : 'Start a new home'} disabled={busy || !name.trim()} onPress={submit} />
      </>}
      {deleting
        ? <Confirm text="Delete your account? This can’t be undone." button="Delete" needsPassword run={deleteAccount} onCancel={() => setDeleting(false)} onDone={() => {}} onError={setMessage} />
        : <Row style={{ justifyContent: 'center', gap: 20, marginTop: 10 }}><Link title="Sign out" onPress={signOut} /><Link title="Delete account" onPress={() => setDeleting(true)} /></Row>}
    </Welcome>
  )
}
