import { useState } from 'react'
import { Linking, Share, View } from 'react-native'
import { PRIVACY_URL } from '../../../src/data/links'
import { errorText } from '../../../src/lib/cloud'
import { useStore } from '../lib/store'
import { C } from '../lib/theme'
import Confirm from './Confirm'
import { Button, Chip, Chips, Field, Link, Popup, Row, T, Who } from './ui'

export default function Profile({ onClose }) {
  const { user, code, me, setMe, people, byId, rename, newCode, removeRoommate, leave, deleteAccount, signOut, resetDemo } = useStore()
  const [name, setName] = useState(byId[me].name)
  const [asking, setAsking] = useState(null) // what we're double-checking: { text, button, needsPassword, run }
  const [message, setMessage] = useState(null)

  async function run(action, success) {
    setMessage(null)
    try {
      await action()
      setMessage(success)
    } catch (e) {
      setMessage(errorText(e))
    }
  }
  function switchTo(p) {
    setMe(p.id)
    setName(p.name)
    setMessage(null)
  }

  return (
    <Popup onClose={onClose}>
      <Row style={{ gap: 14 }}>
        <Who person={byId[me]} size={50} dark />
        <View style={{ flex: 1 }}>
          <T font="heavy" size={20}>{byId[me].name}</T>
          <T size={14} color={C.soft}>{user ? user.email : 'Demo account · saved on this phone only'}</T>
        </View>
      </Row>
      <Row style={{ alignItems: 'flex-end' }}>
        <Field label="Display name" value={name} onChangeText={setName} maxLength={30} style={{ flex: 1 }} />
        <Button title="Save" disabled={!name.trim() || name.trim() === byId[me].name} onPress={() => run(() => rename(name), 'Name saved.')} />
      </Row>
      {user ? (
        <>
          <View>
            <T font="bold" size={15}>Roommates</T>
            {people.map((p) => (
              <Row key={p.id} style={{ minHeight: 34 }}>
                <T size={15} color={C.soft} style={{ flex: 1 }}>{p.id === me ? 'You' : p.name}</T>
                {p.id !== me && <Link title="Remove" accessibilityLabel={`Remove ${p.name}`} onPress={() => setAsking({ text: `Remove ${p.name}? They’ll lose access, and the invite code will change.`, button: 'Remove', run: () => removeRoommate(p.id) })} />}
              </Row>
            ))}
          </View>
          <Row>
            <View style={{ flex: 1 }}>
              <T font="bold" size={15}>Invite code</T>
              <T font="bold" size={18} selectable style={{ letterSpacing: 1.5 }}>{code}</T>
            </View>
            <Link title="New code" onPress={() => run(newCode, 'New code made. The old one no longer works.')} />
            <Button quiet title="Share" onPress={() => Share.share({ message: `Join our home on Roomies with this code: ${code}` }).catch(() => {})} />
          </Row>
        </>
      ) : (
        <View style={{ gap: 8 }}>
          <T font="bold" size={15}>View as</T>
          <Chips>{people.map((p) => <Chip key={p.id} title={p.name} on={p.id === me} onPress={() => switchTo(p)} />)}</Chips>
        </View>
      )}
      {message && <T size={15} accessibilityLiveRegion="polite">{message}</T>}
      {asking ? <Confirm {...asking} onCancel={() => setAsking(null)} onError={setMessage} onDone={() => setAsking(null)} /> : (
        <Row style={{ gap: 16, flexWrap: 'wrap' }}>
          <Link title={user ? 'Sign out' : 'Leave demo'} onPress={signOut} />
          {!user && <Link title="Reset demo" onPress={() => setAsking({ text: 'Reset the demo? Your changes go, and the sample data comes back.', button: 'Reset', run: async () => { await resetDemo(); onClose() } })} />}
          {user && <Link title="Leave home" onPress={() => setAsking({ text: people.length > 1 ? 'Leave this home? You’ll need a new invite to come back.' : 'You’re the last one here, so leaving deletes this home and everything in it.', button: 'Leave', run: leave })} />}
          {user && <Link title="Delete account" onPress={() => setAsking({ text: 'Delete your account? This can’t be undone.', button: 'Delete', needsPassword: true, run: deleteAccount })} />}
          <Link title="Privacy" onPress={() => Linking.openURL(PRIVACY_URL)} />
          <View style={{ flexGrow: 1, alignItems: 'flex-end' }}><Button title="Done" onPress={onClose} /></View>
        </Row>
      )}
    </Popup>
  )
}
