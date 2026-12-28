import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { errorText } from '../../../src/lib/cloud'
import { C } from '../lib/theme'
import { Button, Field, Row, T } from './ui'

// Double-checks something that can't easily be undone, asking for your password when it matters most.
export default function Confirm({ text, button, needsPassword, run, onCancel, onDone, onError }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true)
    onError(null)
    try {
      await run(password)
      onDone()
    } catch (e) {
      onError(errorText(e))
      setBusy(false)
    }
  }
  return (
    <View style={s.box}>
      <T size={15}>{text}</T>
      {needsPassword && <Field label="Your password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" />}
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button quiet title="Cancel" onPress={onCancel} />
        <Button title={button} disabled={busy || (needsPassword && !password)} onPress={submit} />
      </Row>
    </View>
  )
}

const s = StyleSheet.create({ box: { gap: 12, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: C.line } })
