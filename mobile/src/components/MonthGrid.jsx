import { Pressable, StyleSheet, View } from 'react-native'
import { fromISO, toISO } from '../../../src/lib/chores'
import { monthDays } from '../lib/calendar'
import { C } from '../lib/theme'
import { Row, T } from './ui'

// A month of tappable days. Days before `min` can't be picked.
export default function MonthGrid({ month, onMonth, selected, onSelect, today, min, renderDay }) {
  const days = monthDays(month)
  const weeks = Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7))
  const first = fromISO(month)
  const shift = (n) => onMonth(toISO(new Date(first.getFullYear(), first.getMonth() + n, 1)))

  return (
    <View style={{ gap: 3 }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <T font="heavy" size={17}>{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</T>
        <Row>
          <Pressable hitSlop={6} style={s.arrow} accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => shift(-1)}><T size={20}>‹</T></Pressable>
          <Pressable hitSlop={6} style={s.arrow} accessibilityRole="button" accessibilityLabel="Next month" onPress={() => shift(1)}><T size={20}>›</T></Pressable>
        </Row>
      </Row>
      <Row style={s.week}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <T key={i} font="bold" size={12} color={C.soft} style={s.weekday}>{d}</T>)}</Row>
      {weeks.map((week) => (
        <Row key={week[0]} style={s.week}>
          {week.map((d) => {
            const off = (min && d < min) || d.slice(0, 7) !== month.slice(0, 7)
            return (
              <Pressable key={d} disabled={Boolean(min && d < min)} accessibilityRole="button" accessibilityState={{ selected: d === selected }}
                accessibilityLabel={fromISO(d).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                onPress={() => onSelect(d)} style={[s.day, renderDay && s.tall, d === selected && s.selected, off && { opacity: 0.4 }]}>
                <T font={d === today ? 'heavy' : 'body'} size={14} color={d === today ? C.ink : C.soft}>{fromISO(d).getDate()}</T>
                {renderDay?.(d)}
              </Pressable>
            )
          })}
        </Row>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  arrow: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.field },
  week: { gap: 3 },
  weekday: { flex: 1, textAlign: 'center' },
  day: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: C.field },
  tall: { minHeight: 52, justifyContent: 'flex-start', paddingTop: 4 },
  selected: { borderColor: C.ink, backgroundColor: C.card },
})
