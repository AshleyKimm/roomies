import { useState } from 'react'
import { TextInput } from 'react-native'
import { C, F } from '../lib/theme'
import { Button, Popup, Row, T } from './ui'

const MAX = 180

export default function NoteForm({ onPost, onClose }) {
  const [text, setText] = useState('')
  return (
    <Popup onClose={onClose} cardStyle={{ backgroundColor: C.note, borderRadius: 4 }}>
      <TextInput autoFocus multiline maxLength={MAX} value={text} onChangeText={setText} placeholder="Leave a note for your roomies…" placeholderTextColor={C.soft} accessibilityLabel="Your note"
        style={{ minHeight: 110, textAlignVertical: 'top', fontFamily: F.body, fontSize: 18, lineHeight: 26, color: C.ink }} />
      <Row>
        <T size={13} color={C.soft} style={{ flex: 1 }}>{MAX - text.length}</T>
        <Button quiet title="Cancel" onPress={onClose} />
        <Button title="Add note" disabled={!text.trim()} onPress={() => onPost(text.trim())} />
      </Row>
    </Popup>
  )
}
