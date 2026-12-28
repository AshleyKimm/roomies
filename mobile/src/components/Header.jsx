import { router, usePathname } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { dueNow } from '../../../src/lib/chores'
import { owesRent } from '../../../src/lib/money'
import { isUnread } from '../../../src/lib/notes'
import { useStore } from '../lib/store'
import { C, SHADOW } from '../lib/theme'
import Profile from './Profile'
import { Row, T, Who } from './ui'

const PAGES = [
  { path: '/', label: 'Chores' },
  { path: '/notes', label: 'Notes' },
  { path: '/groceries', label: 'Groceries' },
  { path: '/rent', label: 'Rent' },
]

// The freezer door: small sticky notes as the menu, and your profile.
export default function Header() {
  const { me, people, byId, notes, chores, rent, today } = useStore()
  const [showProfile, setShowProfile] = useState(false)
  const path = usePathname()
  const waiting = {
    '/': dueNow(chores.chores, me, today).length,
    '/notes': notes.filter((n) => isUnread(n, me)).length,
    '/rent': owesRent(rent, people.map((p) => p.id), me, today) ? 1 : 0,
  }

  return (
    <Row style={s.bar}>
      {PAGES.map((p) => (
        <Pressable key={p.path} accessibilityRole="tab" accessibilityState={{ selected: path === p.path }}
          accessibilityLabel={`${p.label}${waiting[p.path] ? `, ${waiting[p.path]} for you` : ''}`}
          onPress={() => path !== p.path && router.replace(p.path)} style={[s.note, path === p.path && s.current]}>
          <T font={path === p.path ? 'heavy' : 'bold'} size={13.5} numberOfLines={1} maxFontSizeMultiplier={1.15} color={path === p.path ? C.ink : C.soft}>{p.label}</T>
          {waiting[p.path] > 0 && <View style={s.count}><T font="heavy" size={11} maxFontSizeMultiplier={1.15} color="#fff">{waiting[p.path]}</T></View>}
        </Pressable>
      ))}
      <Pressable style={{ marginLeft: 'auto' }} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Your profile, ${byId[me].name}`} onPress={() => setShowProfile(true)}>
        <Who person={byId[me]} size={38} dark />
      </Pressable>
      {showProfile && <Profile onClose={() => setShowProfile(false)} />}
    </Row>
  )
}

const s = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingVertical: 14, gap: 8 },
  note: { flexGrow: 1, maxWidth: 110, height: 40, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 2, borderBottomRightRadius: 10, backgroundColor: '#ededf0' },
  current: { backgroundColor: C.note, boxShadow: SHADOW },
  count: { position: 'absolute', top: -8, right: -5, minWidth: 19, height: 19, paddingHorizontal: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ink },
})
