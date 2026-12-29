import { useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { LinearTransition } from 'react-native-reanimated'
import { assigneeOn, completeChore, dueLabel, dueNow, removeChore, saveChore, todayList, undoEntry } from '../../../src/lib/chores'
import { newId } from '../../../src/lib/id'
import ChoreCalendar from '../components/ChoreCalendar'
import ChoreForm from '../components/ChoreForm'
import { Button, Check, Group, Link, Notice, Sheet, T, Tabs, Title, Who } from '../components/ui'
import { useStore } from '../lib/store'
import { C } from '../lib/theme'
import { useRemind } from '../lib/useRemind'

const VIEWS = { todo: 'To do', calendar: 'Calendar' }

export default function Chores() {
  const { me, people, byId, today, chores: data, setChores } = useStore()
  const [view, setView] = useState('todo')
  const [editing, setEditing] = useState(null) // null = closed, {} = new chore, or the chore being edited
  const [notice, setNotice] = useState(null) // { text, label, run }
  const page = useRef(null)
  const { remind, reminded } = useRemind(setNotice)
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
    setNotice({ text: `Removed “${chore.title}”`, run: () => setChores((d) => saveChore(d, chore)) })
  }

  // The same key before and after it's done lets a row slide to its new spot.
  const seen = new Set()
  const rows = [
    ...done.map(({ entry, chore }) => ({ id: entry.choreId, title: entry.title, who: byId[entry.by], note: `${name(entry.by)} · done`, chore, entry })),
    ...todo.map((chore) => {
      const who = byId[assigneeOn(chore, chore.due)]
      const remind = who && who.id !== me && people.includes(who) && chore.due && chore.due <= today ? { to: who.id, kind: 'chore', ref: chore.id, due: chore.due } : null
      return { id: chore.id, title: chore.title, who, note: `${name(who?.id)} · `, due: dueLabel(chore.due, today), late: chore.due && chore.due < today, chore, remind }
    }),
  ].map((row) => {
    const key = seen.has(row.id) ? row.entry?.id ?? `${row.id}-next` : row.id
    seen.add(row.id)
    return { ...row, key }
  })

  return (
    <View style={{ flex: 1 }}>
      <Sheet scrollRef={page}>
        <Title title="Chores" note={mine ? `${mine} for you today` : 'Nothing for you today'}>
          <Button title="+ Add" onPress={() => setEditing({})} />
        </Title>
        <Tabs tabs={VIEWS} value={view} onPick={setView} />

        {view === 'todo' && <Group>
          {rows.length === 0 && <T color={C.soft} style={{ paddingVertical: 18 }}>No chores yet. Add the first one!</T>}
          {rows.map((r, i) => (
            <Animated.View key={r.key} layout={LinearTransition.duration(450)} style={[s.chore, i > 0 && s.divider, r.entry && s.doneRow]}>
              <Pressable style={s.open} disabled={!r.chore} accessibilityRole="button" accessibilityHint="Opens the chore to edit it" onPress={() => setEditing(r.chore)}>
                <Who person={r.who} faded={Boolean(r.entry)} />
                <View style={{ flex: 1 }}>
                  <T font={r.entry ? 'bold' : 'heavy'} color={r.entry ? C.soft : C.ink} style={r.entry && { textDecorationLine: 'line-through' }}>{r.title}</T>
                  <T size={14} color={r.entry ? C.soft : C.soft}>{r.note}<T size={14} font={r.late ? 'heavy' : 'body'} color={r.late ? C.alert : C.soft}>{r.due}</T></T>
                </View>
              </Pressable>
              {r.remind && <Link pill title={reminded(r.remind) ? 'Reminded' : 'Remind'} accessibilityLabel={`${reminded(r.remind) ? 'Reminded' : 'Remind'} ${r.who.name}: ${r.title}`} disabled={reminded(r.remind)} onPress={() => remind(r.remind, r.title)} />}
              <Check look={r.entry ? 'done' : 'todo'} label={r.entry ? `Undo ${r.title}` : `I did it: ${r.title}`} onPress={() => (r.entry ? undoDone(r.entry.id) : markDone(r.chore))} />
            </Animated.View>
          ))}
        </Group>}
        {view === 'calendar' && <ChoreCalendar data={data} today={today} onUndo={undoDone} />}
      </Sheet>

      <Notice notice={notice} onClose={() => setNotice(null)} />
      {editing && <ChoreForm chore={editing} today={today} onSave={save} onDelete={() => remove(editing)} onClose={() => setEditing(null)} />}
    </View>
  )
}

const s = StyleSheet.create({
  chore: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card },
  doneRow: { zIndex: 1 },
  divider: { borderTopWidth: 1, borderColor: C.line },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 14 },
})
