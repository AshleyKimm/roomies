import { Pressable, StyleSheet, View } from 'react-native'
import { markSeen, openReminders } from '../../../src/lib/reminders'
import { useStore } from '../lib/store'
import { C, SHADOW } from '../lib/theme'
import { Row, T } from './ui'

// Reminders your roommates sent you, one quiet line each, until you do the thing or dismiss it.
export default function Nudges() {
  const { me, byId, people, reminders, setReminders, chores, rent } = useStore()
  const open = openReminders({ reminders, chores, rent, me, ids: people.map((p) => p.id) })
  if (!open.length) return null
  return (
    <View style={s.list}>
      {open.map((r) => (
        <Row key={r.id} style={s.nudge} accessibilityLiveRegion="polite">
          <T size={15} style={{ flex: 1 }}>{byId[r.from]?.name ?? 'A roommate'} reminded you: <T font="heavy" size={15}>{r.what}</T></T>
          <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={`Dismiss reminder: ${r.what}`} onPress={() => setReminders((all) => markSeen(all, [r.id]))}><T size={18} color={C.soft}>×</T></Pressable>
        </Row>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  list: { width: '100%', maxWidth: 600, alignSelf: 'center', gap: 8, paddingHorizontal: 20, paddingTop: 14 },
  nudge: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 3, borderBottomRightRadius: 10, backgroundColor: C.note, boxShadow: SHADOW },
})
