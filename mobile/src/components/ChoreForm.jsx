import { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { REPEATS, addDays, dueLabel, fromISO, nextAfter, turnOrder, withTurnOrder } from '../../../src/lib/chores'
import { newId } from '../../../src/lib/id'
import { monthOf } from '../lib/calendar'
import { ROOMMATES, byId } from '../lib/store'
import { C, F } from '../lib/theme'
import MonthGrid from './MonthGrid'
import { Button, Chip, Link, Popup, Row, T } from './ui'

const Chips = (props) => <Row style={{ flexWrap: 'wrap', gap: 7 }} {...props} />

// Pop-up for adding a chore, or editing one when `chore` already has an id.
export default function ChoreForm({ chore, today, onSave, onDelete, onClose }) {
  const [title, setTitle] = useState(chore.title ?? '')
  const [assignee, setAssignee] = useState(chore.assignee ?? null)
  const [turns, setTurns] = useState(Boolean(chore.rotation))
  const [order, setOrder] = useState(() => (chore.rotation ? turnOrder(chore) : ROOMMATES.map((r) => r.id)))
  const [due, setDue] = useState(chore.due ?? null)
  const [repeat, setRepeat] = useState(chore.repeat ?? 'none')
  const [month, setMonth] = useState(null) // the month shown while picking a date

  function pickRepeat(value) {
    setRepeat(value)
    if (value !== 'none' && !due) setDue(today) // a repeating chore needs a first date
  }
  function takeTurns() {
    setTurns(true)
    if (repeat === 'none') pickRepeat('weekly')
  }
  function move(i) {
    const next = [...order]
    ;[next[i - 1], next[i]] = [next[i], next[i - 1]]
    setOrder(next)
  }

  const schedule = { due, start: chore.id && due === chore.due && repeat === chore.repeat ? chore.start : due, repeat }
  const turnDates = [] // the first date each person in the turn order is up
  if (turns) order.forEach((_, i) => turnDates.push(i ? nextAfter(schedule, turnDates[i - 1]) : due))

  function submit() {
    const saved = { id: chore.id ?? newId(), title: title.trim(), assignee, ...schedule }
    onSave(turns ? withTurnOrder(saved, order) : saved)
  }

  const tomorrow = addDays(today, 1)
  const otherDate = due && due !== today && due !== tomorrow
  return (
    <Popup onClose={onClose}>
      <T font="heavy" size={20}>{chore.id ? 'Edit chore' : 'Add a chore'}</T>
      <TextInput value={title} onChangeText={setTitle} autoFocus={!chore.id} maxLength={60} placeholder="What needs doing?" placeholderTextColor={C.soft} accessibilityLabel="What needs doing?" style={s.input} />

      <T font="bold">Who</T>
      <Chips>
        <Chip title="Anyone" on={!turns && !assignee} onPress={() => { setTurns(false); setAssignee(null) }} />
        {ROOMMATES.map((r) => <Chip key={r.id} title={r.name} on={!turns && assignee === r.id} onPress={() => { setTurns(false); setAssignee(r.id) }} />)}
        <Chip title="Take turns" on={turns} onPress={takeTurns} />
      </Chips>
      {turns && (
        <View style={s.turns}>
          {order.map((id, i) => (
            <Row key={id} style={{ minHeight: 40 }}>
              <T font="bold" style={{ flex: 1 }}>{i + 1}. {byId[id].name}</T>
              <T size={14} color={C.soft}>{fromISO(turnDates[i]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</T>
              <Pressable hitSlop={4} disabled={i === 0} style={[s.small, i === 0 && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel={`Move ${byId[id].name} up`} onPress={() => move(i)}><T>↑</T></Pressable>
              <Pressable hitSlop={4} disabled={order.length <= 2} style={[s.small, order.length <= 2 && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel={`Leave ${byId[id].name} out`} onPress={() => setOrder(order.filter((o) => o !== id))}><T>×</T></Pressable>
            </Row>
          ))}
          {ROOMMATES.filter((r) => !order.includes(r.id)).map((r) => <Link key={r.id} title={`+ Add ${r.name}`} onPress={() => setOrder([...order, r.id])} />)}
        </View>
      )}

      <T font="bold">{repeat === 'none' ? 'When' : 'Next due'}</T>
      <Chips>
        {repeat === 'none' && <Chip title="Any time" on={!due} onPress={() => { setDue(null); setMonth(null) }} />}
        <Chip title="Today" on={due === today} onPress={() => { setDue(today); setMonth(null) }} />
        <Chip title="Tomorrow" on={due === tomorrow} onPress={() => { setDue(tomorrow); setMonth(null) }} />
        <Chip title={otherDate ? dueLabel(due, today) : 'Pick a date'} on={Boolean(otherDate)} onPress={() => setMonth(month ? null : monthOf(due ?? today))} />
      </Chips>
      {month && <MonthGrid month={month} onMonth={setMonth} selected={due} today={today} min={chore.due && chore.due < today ? chore.due : today} onSelect={(d) => { setDue(d); setMonth(null) }} />}

      <T font="bold">Repeats</T>
      <Chips>
        {Object.entries(REPEATS).filter(([id]) => !(turns && id === 'none')).map(([id, label]) => <Chip key={id} title={label} on={repeat === id} onPress={() => pickRepeat(id)} />)}
      </Chips>

      <Row style={{ marginTop: 4 }}>
        {chore.id && <Link title="Delete" onPress={onDelete} />}
        <View style={{ flex: 1 }} />
        <Button quiet title="Cancel" onPress={onClose} />
        <Button title={chore.id ? 'Save' : 'Add chore'} disabled={!title.trim()} onPress={submit} />
      </Row>
    </Popup>
  )
}

const s = StyleSheet.create({
  input: { padding: 13, borderRadius: 12, backgroundColor: C.field, fontFamily: F.body, fontSize: 17, color: C.ink },
  turns: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: C.field },
  small: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
})
