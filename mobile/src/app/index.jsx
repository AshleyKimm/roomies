import { useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Animated, { LinearTransition } from 'react-native-reanimated'
import { assigneeOn, completeChore, dueLabel, dueNow, removeChore, saveChore, todayList, undoEntry } from '../../../src/lib/chores'
import { newId } from '../../../src/lib/id'
import ChoreCalendar from '../components/ChoreCalendar'
import ChoreForm from '../components/ChoreForm'
import ChoreTotals from '../components/ChoreTotals'
import { Button, Magnet, Notice, Row, T, Who } from '../components/ui'
import { byId, useStore } from '../lib/store'
import { C, SHADOW } from '../lib/theme'

const VIEWS = { todo: 'To do', calendar: 'Calendar', totals: 'Who did what' }

export default function Chores() {
  const { me, today, chores: data, setChores } = useStore()
  const [view, setView] = useState('todo')
  const [editing, setEditing] = useState(null) // null = closed, {} = new chore, or the chore being edited
  const [notice, setNotice] = useState(null) // { text, undo }
  const page = useRef(null)
  const { done, todo } = todayList(data, today)
  const mine = dueNow(data.chores, me, today).length
  const name = (id) => (id === me ? 'You' : byId[id]?.name ?? 'Anyone')

  function markDone(chore) {
    const entryId = newId()
    setChores((d) => completeChore(d, { choreId: chore.id, entryId, by: me, date: today }))
    setNotice(null)
    page.current?.scrollTo({ y: 0, animated: true }) // it slides to the top of the list
  }
  const undoDone = (entryId) => setChores((d) => undoEntry(d, entryId))
  function save(chore) {
    setChores((d) => saveChore(d, chore))
    setEditing(null)
    setView('todo')
  }
  function remove(chore) {
    setChores((d) => removeChore(d, chore.id))
    setEditing(null)
    setNotice({ text: `Removed “${chore.title}”`, undo: () => setChores((d) => saveChore(d, chore)) })
  }

  // The same key before and after it's done lets a row slide to its new spot.
  const seen = new Set()
  const rows = [
    ...done.map(({ entry, chore }) => ({ id: entry.choreId, title: entry.title, who: byId[entry.by], note: `${name(entry.by)} · done`, chore, entry })),
    ...todo.map((chore) => {
      const who = byId[assigneeOn(chore, chore.due)]
      return { id: chore.id, title: chore.title, who, note: `${name(who?.id)} · `, due: dueLabel(chore.due, today), late: chore.due && chore.due < today, chore }
    }),
  ].map((row) => {
    const key = seen.has(row.id) ? row.entry?.id ?? `${row.id}-next` : row.id
    seen.add(row.id)
    return { ...row, key }
  })

  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={page} contentContainerStyle={s.page}>
        <View style={s.sheet}>
          <Magnet />
          <Row style={{ justifyContent: 'space-between' }}>
            <View>
              <T font="heavy" size={26} accessibilityRole="header">Chores</T>
              <T size={15} color={C.soft}>{mine ? `${mine} for you today` : 'Nothing for you today'}</T>
            </View>
            <Button title="+ Add" onPress={() => setEditing({})} />
          </Row>
          <Row style={s.views}>
            {Object.entries(VIEWS).map(([id, label]) => (
              <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: view === id }} onPress={() => setView(id)} style={[s.view, view === id && s.viewOn]}>
                <T font="bold" size={15} color={view === id ? C.ink : C.soft}>{label}</T>
              </Pressable>
            ))}
          </Row>

          {view === 'todo' && rows.length === 0 && <T color={C.soft} style={{ paddingVertical: 16 }}>No chores yet. Add the first one!</T>}
          {view === 'todo' && rows.map((r, i) => (
            <Animated.View key={r.key} layout={LinearTransition.duration(450)} style={[s.chore, i > 0 && s.divider, r.entry && s.doneRow]}>
              <Pressable style={s.open} disabled={!r.chore} accessibilityRole="button" accessibilityHint="Opens the chore to edit it" onPress={() => setEditing(r.chore)}>
                <Who person={r.who} faded={Boolean(r.entry)} />
                <View style={{ flex: 1 }}>
                  <T font={r.entry ? 'bold' : 'heavy'} color={r.entry ? C.soft : C.ink} style={r.entry && { textDecorationLine: 'line-through' }}>{r.title}</T>
                  <T size={14} color={r.entry ? C.soft : C.soft}>{r.note}<T size={14} font={r.late ? 'heavy' : 'body'} color={r.late ? C.alert : C.soft}>{r.due}</T></T>
                </View>
              </Pressable>
              <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={r.entry ? `Undo ${r.title}` : `I did it: ${r.title}`}
                onPress={() => (r.entry ? undoDone(r.entry.id) : markDone(r.chore))}
                style={({ pressed }) => [s.check, r.entry && s.checked, pressed && { opacity: 0.6 }]}>
                <T font="heavy" color={r.entry ? C.soft : C.faint}>✓</T>
              </Pressable>
            </Animated.View>
          ))}
          {view === 'calendar' && <ChoreCalendar data={data} today={today} onUndo={undoDone} />}
          {view === 'totals' && <ChoreTotals log={data.log} today={today} />}
        </View>
      </ScrollView>

      <Notice notice={notice} onClose={() => setNotice(null)} />
      {editing && <ChoreForm chore={editing} today={today} onSave={save} onDelete={() => remove(editing)} onClose={() => setEditing(null)} />}
    </View>
  )
}

const s = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 26, paddingBottom: 90 },
  sheet: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 20, paddingTop: 22, borderRadius: 16, backgroundColor: C.card, boxShadow: SHADOW },
  views: { gap: 20, marginTop: 14, marginBottom: 6 },
  view: { paddingVertical: 6, borderBottomWidth: 2, borderColor: 'transparent' },
  viewOn: { borderColor: C.ink },
  chore: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card },
  doneRow: { zIndex: 1 },
  divider: { borderTopWidth: 1, borderColor: C.line },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 14 },
  check: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: C.handle, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: C.line, borderColor: C.line },
})
