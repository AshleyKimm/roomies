import { useState } from 'react'
import { View } from 'react-native'
import { assigneeOn, dueDates, fromISO } from '../../../src/lib/chores'
import { monthDays, monthOf } from '../lib/calendar'
import { useStore } from '../lib/store'
import { C } from '../lib/theme'
import MonthGrid from './MonthGrid'
import { Group, Link, Row, T } from './ui'

const MAX_DOTS = 3

// Filled dots are finished chores, open ones are still to do.
export default function ChoreCalendar({ data, today, onUndo }) {
  const { byId } = useStore()
  const [month, setMonth] = useState(monthOf(today))
  const [selected, setSelected] = useState(today)
  const days = monthDays(month)
  const items = Object.fromEntries(days.map((d) => [d, []]))
  for (const e of data.log) items[e.date]?.push({ key: e.id, title: e.title, who: byId[e.by], done: true })
  for (const c of data.chores) for (const d of dueDates(c, days[0], days.at(-1))) items[d].push({ key: `${c.id}-${d}`, title: c.title, who: byId[assigneeOn(c, d)] })
  const picked = items[selected] ?? []

  function goTo(next) {
    setMonth(next)
    setSelected(monthOf(today) === next ? today : next)
  }

  return (
    <>
      <Group style={{ padding: 14 }}>
        <MonthGrid month={month} onMonth={goTo} selected={selected} onSelect={setSelected} today={today}
          renderDay={(d) => (
            <View style={{ alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', gap: 3, paddingVertical: 4 }}>
                {items[d].slice(0, MAX_DOTS).map((i) => <View key={i.key} style={{ width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: i.done ? C.ink : C.faint, backgroundColor: i.done ? C.ink : 'transparent' }} />)}
              </View>
              {items[d].length > MAX_DOTS && <T size={10} color={C.soft}>+{items[d].length - MAX_DOTS}</T>}
            </View>
          )} />
      </Group>
      <Group style={{ padding: 18, gap: 12 }}>
        <T font="heavy">{fromISO(selected).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</T>
        {picked.length === 0 && <T color={C.soft}>No chores on this day.</T>}
        {picked.map((i) => (
          <Row key={i.key}>
            <T style={{ flex: 1 }}>{i.title} <T size={14} color={C.soft}>· {i.who?.name ?? 'Anyone'}{i.done ? ' ✓' : ''}</T></T>
            {i.done && <Link title="Undo" accessibilityLabel={`Undo ${i.title}`} onPress={() => onUndo(i.key)} />}
          </Row>
        ))}
      </Group>
    </>
  )
}
