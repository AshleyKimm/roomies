import { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import Animated, { LinearTransition } from 'react-native-reanimated'
import { newId } from '../../../src/lib/id'
import { saveCost } from '../../../src/lib/money'
import CostForm from '../components/CostForm'
import { Button, Check, Group, Link, Notice, Row, Sheet, T, Title } from '../components/ui'
import { useStore } from '../lib/store'
import { C, F } from '../lib/theme'

export default function Groceries() {
  const { me, byId, groceries, setGroceries, setRent } = useStore()
  const [name, setName] = useState('')
  const [splitting, setSplitting] = useState(null) // ids of the bought items being paid for
  const [notice, setNotice] = useState(null)
  const bought = groceries.filter((g) => g.boughtBy)
  const toBuy = groceries.filter((g) => !g.boughtBy)
  const who = (id) => (id === me ? 'You' : byId[id]?.name ?? 'Someone')

  function add() {
    if (!name.trim()) return
    const item = { id: newId(), name: name.trim(), by: me, boughtBy: null }
    setGroceries((all) => [...all, item])
    setName('')
  }
  const toggle = (item) => setGroceries((all) => all.map((g) => (g.id === item.id ? { ...g, boughtBy: item.boughtBy ? null : me } : g)))
  // Takes items off the list, keeping them so it can be undone.
  function remove(items, text) {
    const ids = items.map((g) => g.id)
    setGroceries((all) => all.filter((g) => !ids.includes(g.id)))
    setNotice({ text, run: () => setGroceries((all) => [...all, ...items]) })
  }
  function saveSplit(cost) {
    setRent((r) => saveCost(r, cost))
    setGroceries((all) => all.filter((g) => !splitting.includes(g.id)))
    setSplitting(null)
    setNotice({ text: 'Added to shared costs under Rent.' })
  }

  return (
    <View style={{ flex: 1 }}>
      <Sheet>
        <Title title="Groceries" note={toBuy.length ? `${toBuy.length} to buy` : 'Nothing to buy'} />
        <Row style={{ marginVertical: 14, gap: 8 }}>
          <TextInput value={name} onChangeText={setName} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" maxLength={60} placeholder="Add an item" placeholderTextColor={C.soft} accessibilityLabel="Add an item" style={s.input} />
          <Button title="+ Add" disabled={!name.trim()} onPress={add} />
        </Row>
        {groceries.length > 0 && <Group style={{ marginTop: 0 }}>
          {[...bought, ...toBuy].map((g, i) => (
            <Animated.View key={g.id} layout={LinearTransition.duration(450)} style={[s.item, i > 0 && s.divider, g.boughtBy && { zIndex: 1 }]}>
              <View style={{ flex: 1 }}>
                <T font={g.boughtBy ? 'bold' : 'heavy'} color={g.boughtBy ? C.soft : C.ink} style={g.boughtBy && { textDecorationLine: 'line-through' }}>{g.name}</T>
                <T size={14} color={C.soft}>{g.boughtBy ? `${who(g.boughtBy)} got it` : `${who(g.by)} added this`}</T>
              </View>
              {!g.boughtBy && <Pressable hitSlop={8} style={{ padding: 6 }} accessibilityRole="button" accessibilityLabel={`Remove ${g.name}`} onPress={() => remove([g], `Removed “${g.name}”`)}><T size={18} color={C.soft}>×</T></Pressable>}
              <Check look={g.boughtBy ? 'done' : 'todo'} label={g.boughtBy ? `Put back: ${g.name}` : `Got it: ${g.name}`} onPress={() => toggle(g)} />
            </Animated.View>
          ))}
        </Group>}
        {bought.length > 0 && (
          <Row style={{ gap: 18, marginTop: 16 }}>
            <Button quiet title="Split the cost" onPress={() => setSplitting(bought.map((g) => g.id))} />
            <Link title="Clear bought" onPress={() => remove(bought, 'Cleared')} />
          </Row>
        )}
      </Sheet>
      <Notice notice={notice} onClose={() => setNotice(null)} />
      {splitting && <CostForm cost={{ title: 'Groceries' }} onSave={saveSplit} onClose={() => setSplitting(null)} />}
    </View>
  )
}

const s = StyleSheet.create({
  input: { flex: 1, minWidth: 0, paddingVertical: 11, paddingHorizontal: 17, borderRadius: 999, backgroundColor: C.card, fontFamily: F.body, fontSize: 16, color: C.ink },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, backgroundColor: C.card },
  divider: { borderTopWidth: 1, borderColor: C.line },
})
