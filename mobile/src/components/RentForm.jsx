import { useState } from 'react'
import { TextInput, View } from 'react-native'
import { fromCents, money, splitEvenly, toCents } from '../../../src/lib/money'
import { useStore } from '../lib/store'
import { C, F } from '../lib/theme'
import { Button, Chip, Chips, Field, Popup, Row, T } from './ui'

export default function RentForm({ rent, onSave, onClose }) {
  const { me, people } = useStore()
  const [total, setTotal] = useState(rent.total ? fromCents(rent.total) : '')
  const [day, setDay] = useState(String(rent.day))
  const [custom, setCustom] = useState(Boolean(rent.shares))
  const [shares, setShares] = useState(() => Object.fromEntries(people.map((p) => [p.id, rent.shares ? fromCents(rent.shares[p.id] ?? 0) : ''])))
  const cents = toCents(total)
  const parts = Object.fromEntries(people.map((p) => [p.id, toCents(shares[p.id] || '0')]))
  const left = custom && cents ? cents - Object.values(parts).reduce((a, b) => a + (b ?? NaN), 0) : 0
  const dayOk = /^\d+$/.test(day) && Number(day) >= 1 && Number(day) <= 31

  function pickCustom() {
    setCustom(true)
    if (!cents) return
    const even = splitEvenly(cents, people.map((p) => p.id))
    setShares(Object.fromEntries(people.map((p) => [p.id, fromCents(even[p.id])])))
  }
  return (
    <Popup onClose={onClose}>
      <T font="heavy" size={20}>Rent</T>
      <Row style={{ alignItems: 'flex-end' }}>
        <Field label="Total each month ($)" value={total} onChangeText={setTotal} keyboardType="decimal-pad" placeholder="2400" style={{ flex: 2 }} />
        <Field label="Due on day" value={day} onChangeText={setDay} keyboardType="number-pad" maxLength={2} style={{ flex: 1 }} />
      </Row>
      <T font="bold" size={15}>Split</T>
      <Chips>
        <Chip title="Equally" on={!custom} onPress={() => setCustom(false)} />
        <Chip title="Different amounts" on={custom} onPress={pickCustom} />
      </Chips>
      {custom && people.map((p) => (
        <Row key={p.id}>
          <T style={{ flex: 1 }}>{p.id === me ? 'You' : p.name}</T>
          <TextInput accessibilityLabel={`${p.name}’s share`} value={shares[p.id]} onChangeText={(v) => setShares({ ...shares, [p.id]: v })} keyboardType="decimal-pad"
            style={{ width: 120, padding: 10, borderRadius: 12, textAlign: 'right', backgroundColor: C.field, fontFamily: F.body, fontSize: 17, color: C.ink }} />
        </Row>
      ))}
      {custom && cents > 0 && left !== 0 && <T size={15} color={C.soft}>{Number.isNaN(left) ? 'Type amounts like 800 or 812.50.' : left > 0 ? `${money(left)} still to split` : `${money(-left)} too much`}</T>}
      <Row>
        <View style={{ flex: 1 }} />
        <Button quiet title="Cancel" onPress={onClose} />
        <Button title="Save" disabled={!(cents > 0 && left === 0 && dayOk)} onPress={() => onSave({ total: cents, day: Number(day), shares: custom ? parts : null })} />
      </Row>
    </Popup>
  )
}
