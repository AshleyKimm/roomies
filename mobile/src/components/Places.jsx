import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { errorText } from '../../../src/lib/cloud'
import { livesThere, removeText } from '../../../src/lib/places'
import { useStore } from '../lib/store'
import { C } from '../lib/theme'
import { usePlaceInfo } from '../lib/usePlaces'
import Confirm from './Confirm'
import { Button, Field, Link, Row, T } from './ui'

// Every place you live, or used to: open one, add one, rename it or take it off the list.
export default function Places({ onOpened, white }) {
  const { user, places, homeId, lookAt, switchPlace, addPlace, renamePlace, removePlace } = useStore()
  const info = usePlaceInfo(places, lookAt)
  const [editing, setEditing] = useState(null) // the id of the place being changed, or 'new'
  const [removing, setRemoving] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  function edit(place) {
    setEditing(editing === (place?.id ?? 'new') ? null : place?.id ?? 'new')
    setRemoving(false)
    setName(place?.name ?? '')
    setCode('')
    setMessage(null)
  }
  async function run(action) {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      setEditing(null)
    } catch (e) {
      setMessage(errorText(e))
    }
    setBusy(false)
  }
  const open = (action) => run(async () => {
    await action()
    onOpened?.()
  })

  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T font="bold" size={15}>Your places</T>
        <Link title="Add a place" onPress={() => edit(null)} />
      </Row>
      {editing === 'new' && (
        <View style={s.form}>
          <Field white={white} label="Place name" value={name} onChangeText={setName} maxLength={30} placeholder="King Street, winter term" />
          {user && <Field white={white} label="Invite code" value={code} onChangeText={setCode} maxLength={14} autoCapitalize="characters" autoCorrect={false} placeholder="Empty starts a new home" />}
          <Button title={code.trim() ? 'Join' : 'Add'} disabled={busy} onPress={() => open(() => addPlace({ name, code }))} />
        </View>
      )}
      {places.map((p) => {
        const here = p.id === homeId
        return (
          <View key={p.id} style={{ gap: 10 }}>
            <Row style={{ minHeight: 46 }}>
              <Pressable style={s.open} disabled={busy || here || info[p.id] === null} accessibilityRole="button" accessibilityState={{ selected: here }} accessibilityLabel={`Open ${p.name}`} onPress={() => open(() => switchPlace(p.id))}>
                <View style={[s.dot, here && s.here]}>{here && <T font="heavy" size={12} color="#fff">✓</T>}</View>
                <View style={{ flex: 1 }}>
                  <T font="heavy">{p.name}</T>
                  <T size={14} color={C.soft}>{livesThere(info[p.id])}</T>
                </View>
              </Pressable>
              <Link title="Edit" accessibilityLabel={`Edit ${p.name}`} onPress={() => edit(p)} />
            </Row>
            {editing === p.id && (removing
              ? <Confirm text={removeText(p.name, info[p.id])} button={info[p.id]?.last ? 'Delete' : info[p.id] === null ? 'Remove' : 'Move out'} run={() => removePlace(p.id)} onCancel={() => setRemoving(false)} onDone={() => setEditing(null)} onError={setMessage} />
              : (
                <View style={s.form}>
                  <Field white={white} label="Place name" value={name} onChangeText={setName} maxLength={30} />
                  <Row style={{ justifyContent: 'flex-end' }}>
                    {(user || places.length > 1) && <Button quiet title="Remove place" disabled={info[p.id] === undefined} onPress={() => setRemoving(true)} />}
                    <Button title="Save" disabled={busy || !name.trim() || name.trim() === p.name} onPress={() => run(() => renamePlace(p.id, name))} />
                  </Row>
                </View>
              ))}
          </View>
        )
      })}
      {message && <T size={15} accessibilityLiveRegion="polite">{message}</T>}
    </View>
  )
}

const s = StyleSheet.create({
  form: { gap: 12, paddingTop: 6, paddingBottom: 8 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: C.ring, alignItems: 'center', justifyContent: 'center' },
  here: { backgroundColor: C.ink, borderColor: C.ink },
})
