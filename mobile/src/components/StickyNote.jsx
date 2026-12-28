import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import { useStore } from '../lib/store'
import { C, F, SHADOW } from '../lib/theme'
import { Magnet, Row, T } from './ui'

const REACTIONS = { '❤️': 'love', '👍': 'thumbs up', '😂': 'funny', '😮': 'wow', '😢': 'sad', '🙏': 'thank you' }

// A stable "random" number from 0 to 1 per note, so notes don't jump around between renders.
function noteRandom(id, salt) {
  let h = 2166136261
  for (const ch of salt + id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32
}

function timeAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso)) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days}d ago`
}

const clamp = (n, max) => Math.min(Math.max(n, 0), Math.max(max, 0))

// Press and hold to pick a note up, then drag it anywhere on the door.
export default function StickyNote({ note, me, free, draggable, layer, board, onLayout, onDragging, onRead, onMove, onReact, onDelete }) {
  const { byId } = useStore()
  const [box, setBox] = useState(null) // where the note sits on the door
  const [drag, setDrag] = useState(null) // how far it's been dragged, or null
  const [picking, setPicking] = useState(false)
  const mine = note.from === me
  const unread = !mine && !note.readBy.includes(me)
  const readers = note.readBy.filter((id) => id !== note.from && byId[id]).map((id) => byId[id])
  const placed = draggable && note.pos
  const width = free ? board.width * 0.8 : board.width
  const room = board.width - width

  const pan = usePanGesture({
    enabled: draggable && Boolean(box),
    activateAfterLongPress: 250,
    runOnJS: true,
    onActivate: () => { setDrag({ x: 0, y: 0 }); onDragging(true) },
    onUpdate: (e) => setDrag({ x: e.translationX, y: e.translationY }),
    onDeactivate: (e) => {
      const x = clamp(box.x + e.translationX, room)
      onMove(note.id, { x: room ? x / room : 0, y: clamp(box.y + e.translationY, board.height - box.height), h: box.height })
    },
    onFinalize: () => { setDrag(null); onDragging(false) },
  })

  const place = placed ? { position: 'absolute', left: note.pos.x * room, top: note.pos.y } : { marginLeft: free ? noteRandom(note.id, 'x') * room : 0 }

  return (
    <>
      {placed && <View style={{ height: note.pos.h }} />}
      {/* The detector adds its own layer, so the outer View is the one that's placed and measured. */}
      <View
        onLayout={(e) => { const l = e.nativeEvent.layout; setBox(l); onLayout(note.id, l) }}
        style={[{ width, zIndex: drag ? 1000 : layer }, place, { transform: [{ translateX: drag?.x ?? 0 }, { translateY: drag?.y ?? 0 }, { scale: drag ? 1.04 : 1 }] }]}>
        <GestureDetector gesture={pan}>
          <View style={s.note}>
            <Magnet />
            {unread && <View style={s.dot} accessibilityLabel="New" />}
            <Pressable onPress={() => unread && onRead([note.id])} style={{ flexGrow: 1, justifyContent: 'center' }}>
              <Text style={s.text}>{note.text}</Text>
            </Pressable>
            {picking ? (
              <Row style={s.foot}>
                {Object.entries(REACTIONS).map(([emoji, label]) => (
                  <Pressable key={emoji} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: note.reactions?.[me] === emoji }}
                    onPress={() => { onReact(note.id, note.reactions?.[me] === emoji ? null : emoji); setPicking(false) }}
                    style={[s.emoji, note.reactions?.[me] === emoji && { backgroundColor: '#fff' }]}>
                    <Text style={{ fontSize: 20 }}>{emoji}</Text>
                  </Pressable>
                ))}
              </Row>
            ) : (
              <Row style={s.foot}>
                <T size={13} color={C.soft} style={{ flex: 1 }}>{mine ? 'You' : byId[note.from]?.name ?? 'Someone'} · {timeAgo(note.createdAt)}</T>
                {readers.map((r) => (
                  <View key={r.id} accessible accessibilityLabel={`${r.id === me ? 'You' : r.name} read this${note.reactions?.[r.id] ? `, reacted ${note.reactions[r.id]}` : ''}`}>
                    <View style={s.reader}><T font="heavy" size={10}>{r.initial}</T></View>
                    {note.reactions?.[r.id] && <Text style={s.reaction}>{note.reactions[r.id]}</Text>}
                  </View>
                ))}
                <Pressable hitSlop={8} style={s.round} accessibilityRole="button" accessibilityLabel={mine ? 'Take this note down' : 'React'} onPress={() => (mine ? onDelete(note) : setPicking(true))}>
                  <T>{mine ? '×' : note.reactions?.[me] ?? '☺'}</T>
                </Pressable>
              </Row>
            )}
          </View>
        </GestureDetector>
      </View>
    </>
  )
}

const s = StyleSheet.create({
  note: { minHeight: 118, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 8, borderRadius: 3, borderBottomRightRadius: 12, backgroundColor: C.note, boxShadow: SHADOW },
  dot: { position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: 5, backgroundColor: C.ink },
  text: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink },
  foot: { minHeight: 38, gap: 8 },
  reader: { width: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(24, 24, 27, 0.09)' },
  reaction: { position: 'absolute', right: -6, bottom: -5, fontSize: 11 },
  round: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 255, 255, 0.6)' },
  emoji: { flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
})
