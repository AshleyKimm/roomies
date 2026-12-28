import { useState } from 'react'
import { View } from 'react-native'
import { newId } from '../../../src/lib/id'
import { fromCents, money, splitEvenly, toCents } from '../../../src/lib/money'
import { useStore } from '../lib/store'
import { C } from '../lib/theme'
import { Button, Chip, Chips, Field, Link, Popup, Row, T } from './ui'

// Adds a shared cost, or edits one when `cost` already has an id.
export default function CostForm({ cost, onSave, onDelete, onClose }) {
  const { me, people, byId, today } = useStore()
  const [title, setTitle] = useState(cost.title ?? '')
  const [amount, setAmount] = useState(cost.amount ? fromCents(cost.amount) : '')
  const [paidBy, setPaidBy] = useState(cost.paidBy ?? me)
  const [split, setSplit] = useState(cost.split ?? people.map((p) => p.id))
  const cents = toCents(amount)
  const ready = Boolean(title.trim() && cents > 0 && split.length)
  // Someone who has moved out still shows on costs they were part of.
  const shown = [...new Set([...people.map((p) => p.id), ...split, paidBy])].map((id) => byId[id]).filter(Boolean)
  const label = (p) => (p.id === me ? 'You' : p.name)
  const toggle = (id) => setSplit(split.includes(id) ? split.filter((x) => x !== id) : [...split, id])

  return (
    <Popup onClose={onClose}>
      <T font="heavy" size={20}>{cost.id ? 'Edit cost' : 'Add a shared cost'}</T>
      <Field label="What for?" value={title} onChangeText={setTitle} maxLength={40} placeholder="Internet" />
      <Field label="Amount ($)" value={amount} onChangeText={setAmount} autoFocus={!cost.id} keyboardType="decimal-pad" placeholder="0.00" />
      <T font="bold" size={15}>Who paid?</T>
      <Chips>{shown.map((p) => <Chip key={p.id} title={label(p)} on={paidBy === p.id} onPress={() => setPaidBy(p.id)} />)}</Chips>
      <T font="bold" size={15}>Split between</T>
      <Chips>{shown.map((p) => <Chip key={p.id} title={label(p)} on={split.includes(p.id)} onPress={() => toggle(p.id)} />)}</Chips>
      <T size={15} color={C.soft}>{ready ? `${money(Object.values(splitEvenly(cents, split))[0])} each` : amount && !cents ? 'Type an amount like 24.50.' : ' '}</T>
      <Row>
        {cost.id && <Link title="Delete" onPress={onDelete} />}
        <View style={{ flex: 1 }} />
        <Button quiet title="Cancel" onPress={onClose} />
        <Button title={cost.id ? 'Save' : 'Add cost'} disabled={!ready} onPress={() => onSave({ id: cost.id ?? newId(), title: title.trim(), amount: cents, paidBy, split, date: cost.date ?? today })} />
      </Row>
    </Popup>
  )
}
