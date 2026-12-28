import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { tally } from '../../../src/lib/chores'
import { ROOMMATES } from '../lib/store'
import { C } from '../lib/theme'
import { Chip, Row, T } from './ui'

export default function ChoreTotals({ log, today }) {
  const [range, setRange] = useState('all')
  const entries = range === 'all' ? log : log.filter((e) => e.date.slice(0, 7) === today.slice(0, 7))
  const rows = tally(entries)

  return (
    <View style={{ paddingTop: 8 }}>
      <Row style={{ marginBottom: 12 }}>
        <Chip title="All time" on={range === 'all'} onPress={() => setRange('all')} />
        <Chip title="This month" on={range === 'month'} onPress={() => setRange('month')} />
      </Row>
      <Row style={s.row}>
        <View style={s.name} />
        {ROOMMATES.map((r) => <View key={r.id} style={s.cell}><T font="bold" size={14}>{r.name}</T></View>)}
      </Row>
      <Row style={[s.row, s.total]}>
        <T font="heavy" style={s.name}>Total</T>
        {ROOMMATES.map((r) => <T key={r.id} font="heavy" size={18} style={s.cell}>{entries.filter((e) => e.by === r.id).length}</T>)}
      </Row>
      {rows.map((row) => (
        <Row key={row.title} style={s.row}>
          <T style={s.name}>{row.title}</T>
          {ROOMMATES.map((r) => <T key={r.id} color={row.counts[r.id] ? C.ink : C.faint} style={s.cell}>{row.counts[r.id] ?? 0}</T>)}
        </Row>
      ))}
      {rows.length === 0 && <T color={C.soft} style={{ paddingTop: 12 }}>Tick off a chore and it’ll count here.</T>}
    </View>
  )
}

const s = StyleSheet.create({
  row: { paddingVertical: 9, paddingHorizontal: 8, gap: 4 },
  total: { backgroundColor: C.field, borderRadius: 8 },
  name: { flex: 1 },
  cell: { width: 56, alignItems: 'center', textAlign: 'center' },
})
