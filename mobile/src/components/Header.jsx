import { router, usePathname } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { dueNow } from '../../../src/lib/chores'
import { isUnread } from '../../../src/lib/notes'
import { ROOMMATES, byId, useStore } from '../lib/store'
import { C, SHADOW } from '../lib/theme'
import { Popup, Row, T, Who } from './ui'

const PAGES = [
  { path: '/', label: 'Chores' },
  { path: '/notes', label: 'Notes' },
]

// The freezer door: two sticky notes as the menu, and who you are.
export default function Header() {
  const { me, setMe, notes, chores, today } = useStore()
  const [choosing, setChoosing] = useState(false)
  const path = usePathname()
  const waiting = { '/': dueNow(chores.chores, me, today).length, '/notes': notes.filter((n) => isUnread(n, me)).length }

  return (
    <Row style={s.bar}>
      {PAGES.map((p) => (
        <Pressable key={p.path} accessibilityRole="tab" accessibilityState={{ selected: path === p.path }}
          accessibilityLabel={`${p.label}${waiting[p.path] ? `, ${waiting[p.path]} for you` : ''}`}
          onPress={() => path !== p.path && router.replace(p.path)} style={[s.note, path === p.path && s.current]}>
          <T font={path === p.path ? 'heavy' : 'bold'} size={15} color={path === p.path ? C.ink : C.soft}>{p.label}</T>
          {waiting[p.path] > 0 && <View style={s.count}><T font="heavy" size={12} color="#fff">{waiting[p.path]}</T></View>}
        </Pressable>
      ))}
      <Pressable style={{ marginLeft: 'auto' }} hitSlop={8} accessibilityRole="button" accessibilityLabel={`You're ${byId[me].name}. Switch roommate`} onPress={() => setChoosing(true)}>
        <View style={s.me}><T font="heavy" size={15} color="#fff">{byId[me].initial}</T></View>
      </Pressable>

      {choosing && (
        <Popup onClose={() => setChoosing(false)}>
          <T font="heavy" size={20}>Who are you?</T>
          {ROOMMATES.map((r) => (
            <Pressable key={r.id} accessibilityRole="button" onPress={() => { setMe(r.id); setChoosing(false) }}>
              <Row style={{ paddingVertical: 4 }}><Who person={r} /><T font={r.id === me ? 'heavy' : 'body'}>{r.name}</T></Row>
            </Pressable>
          ))}
        </Popup>
      )}
    </Row>
  )
}

const s = StyleSheet.create({
  bar: { paddingHorizontal: 22, paddingVertical: 14, gap: 14 },
  note: { width: 104, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 2, borderBottomRightRadius: 10, backgroundColor: '#ededf0' },
  current: { backgroundColor: C.note, boxShadow: SHADOW },
  me: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ink },
  count: { position: 'absolute', top: -8, right: -8, minWidth: 21, height: 21, paddingHorizontal: 5, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ink },
})
