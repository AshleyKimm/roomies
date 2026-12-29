import { Fragment, useEffect, useEffectEvent, useRef, useState } from 'react'
import { AppState, ScrollView, StyleSheet, View } from 'react-native'
import { newId } from '../../../src/lib/id'
import { isUnread } from '../../../src/lib/notes'
import NoteForm from '../components/NoteForm'
import StickyNote from '../components/StickyNote'
import { Button, Chip, Link, Notice, Row, T } from '../components/ui'
import { useStore } from '../lib/store'
import { C } from '../lib/theme'

const ARRANGE = { newest: 'Newest', oldest: 'Oldest', person: 'By person' }
const READ_AFTER = 2000 // a note counts as read once it's been on screen this long

const Options = ({ label, options, value, onPick }) => (
  <Row style={{ flexWrap: 'wrap', gap: 6 }}>
    <T font="bold" size={14} color={C.soft} style={{ width: 58 }}>{label}</T>
    {Object.entries(options).map(([id, name]) => <Chip key={id} title={name} on={value === id} onPress={() => onPick(id)} />)}
  </Row>
)

export default function Notes() {
  const { me, people, notes, setNotes, arrange, setArrange, layout, setLayout } = useStore()
  const [filter, setFilter] = useState('all')
  const [from, setFrom] = useState('all')
  const [justRead, setJustRead] = useState([]) // keeps notes in the Unread view while you're still reading them
  const [showOptions, setShowOptions] = useState(false)
  const [writing, setWriting] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [notice, setNotice] = useState(null)
  const [board, setBoard] = useState(null)
  const [scrollY, setScrollY] = useState(0)
  const [height, setHeight] = useState(0)
  const boxes = useRef({}) // where each note is on the door

  const unread = notes.filter((n) => isUnread(n, me)).length
  const filtered = filter !== 'all' || from !== 'all'
  const shown = notes
    .filter((n) => from === 'all' || n.from === from)
    .filter((n) => filter === 'all' || isUnread(n, me) || justRead.includes(`${me}:${n.id}`))
    .sort((a, b) => (new Date(b.createdAt) - new Date(a.createdAt)) * (arrange === 'oldest' ? -1 : 1))
  const groups = arrange === 'person'
    ? people.map((r) => ({ person: r, list: shown.filter((n) => n.from === r.id) })).filter((g) => g.list.length)
    : [{ person: null, list: shown }]
  const free = layout === 'free'
  const draggable = free && arrange !== 'person'
  const placed = draggable ? shown.filter((n) => n.pos) : []
  const lowest = Math.max(0, ...placed.map((n) => n.pos.y + n.pos.h))
  // The most recently written or moved note sits on top.
  const touched = (n) => Math.max(new Date(n.createdAt), n.movedAt ?? 0)
  const layers = [...shown].sort((a, b) => touched(a) - touched(b)).map((n) => n.id)

  // Reading is one-way: once you've read a note, it stays read.
  function markRead(ids) {
    setNotes((all) => all.map((n) => (ids.includes(n.id) && isUnread(n, me) ? { ...n, readBy: [...n.readBy, me] } : n)))
    setJustRead((all) => [...all, ...ids.map((id) => `${me}:${id}`)])
  }
  const readVisible = useEffectEvent(() => {
    if (AppState.currentState === 'background') return
    const ids = shown.filter((n) => {
      const box = boxes.current[n.id]
      if (!box || !isUnread(n, me)) return false
      const middle = board.y + box.y + box.height / 2 - scrollY
      return middle > 0 && middle < height
    }).map((n) => n.id)
    if (ids.length) markRead(ids)
  })
  useEffect(() => {
    if (writing || !board || !unread) return
    const timer = setTimeout(() => readVisible(), READ_AFTER)
    return () => clearTimeout(timer)
  }, [writing, board, unread, scrollY, height, me, filter, from, arrange])

  function react(id, emoji) {
    markRead([id])
    setNotes((all) => all.map((n) => {
      if (n.id !== id) return n
      const reactions = { ...n.reactions }
      if (emoji) reactions[me] = emoji
      else delete reactions[me]
      return { ...n, reactions }
    }))
  }
  function clearFilters() {
    setFilter('all')
    setFrom('all')
    setJustRead([])
  }
  function post(text) {
    setNotes((all) => [{ id: newId(), text, from: me, createdAt: new Date().toISOString(), readBy: [], reactions: {} }, ...all])
    setWriting(false)
    clearFilters()
  }
  function remove(note) {
    setNotes((all) => all.filter((n) => n.id !== note.id))
    setNotice({ text: 'Note taken down', run: () => setNotes((all) => [note, ...all]) })
  }
  const move = (id, pos) => setNotes((all) => all.map((n) => (n.id === id ? { ...n, pos, movedAt: Date.now() } : n)))

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <ScrollView scrollEnabled={!dragging} contentContainerStyle={s.page} scrollEventThrottle={100} onScroll={(e) => setScrollY(e.nativeEvent.contentOffset.y)}>
        <Row style={{ marginBottom: 6 }}>
          <View style={{ flex: 1 }}>
            <T font="title" size={34} accessibilityRole="header" style={{ letterSpacing: -1 }}>Notes</T>
            <T size={15} color={C.soft}>{unread ? `${unread} new for you` : 'You’re all caught up'}</T>
          </View>
          <Link title={filtered ? 'Filter (on)' : 'Filter'} onPress={() => setShowOptions(!showOptions)} />
          <Button title="+ Add" onPress={() => setWriting(true)} />
        </Row>
        {showOptions && (
          <View style={s.options}>
            <Options label="Show" options={{ all: 'All', unread: 'Unread' }} value={filter} onPick={(v) => { setFilter(v); setJustRead([]) }} />
            <Options label="From" options={{ all: 'Everyone', ...Object.fromEntries(people.map((r) => [r.id, r.name])) }} value={from} onPick={setFrom} />
            <Options label="Order" options={ARRANGE} value={arrange} onPick={setArrange} />
            <Options label="Layout" options={{ free: 'Free', aligned: 'Aligned' }} value={layout} onPick={setLayout} />
            <Row style={{ gap: 18 }}>
              {filtered && <Link title="Clear filters" onPress={clearFilters} />}
              {placed.length > 0 && <Link title="Reset positions" onPress={() => setNotes((all) => all.map((n) => ({ ...n, pos: null })))} />}
            </Row>
          </View>
        )}

        <View style={[s.board, { minHeight: Math.max(height - 150, lowest + 30) }]} onLayout={(e) => setBoard(e.nativeEvent.layout)}>
          {board && groups.map(({ person, list }) => (
            <Fragment key={person?.id ?? 'all'}>
              {person && <T font="heavy">{person.name}</T>}
              {list.map((n) => (
                <StickyNote key={n.id} note={n} me={me} free={free} draggable={draggable} layer={layers.indexOf(n.id) + 1} board={board}
                  onLayout={(id, box) => { boxes.current[id] = box }} onDragging={setDragging} onRead={markRead} onMove={move} onReact={react} onDelete={remove} />
              ))}
            </Fragment>
          ))}
          {shown.length === 0 && <T color={C.soft} style={{ textAlign: 'center', marginTop: 40 }}>{filtered ? 'No notes here.' : 'No notes yet. Put up the first one!'}</T>}
        </View>
      </ScrollView>

      <Notice notice={notice} onClose={() => setNotice(null)} />
      {writing && <NoteForm onPost={post} onClose={() => setWriting(false)} />}
    </View>
  )
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 90 },
  options: { gap: 9, padding: 16, borderRadius: 20, backgroundColor: C.card },
  board: { gap: 26, paddingTop: 18 },
})
