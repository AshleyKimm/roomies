import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { dueLabel, fromISO } from '../../../src/lib/chores'
import { newId } from '../../../src/lib/id'
import { firstMonth, markPaid, markUnpaid, money, monthOf, removeCost, rentDue, rentRows, saveCost, sharesAddUp, shiftMonth, whoOwesWhom } from '../../../src/lib/money'
import CostForm from '../components/CostForm'
import RentForm from '../components/RentForm'
import { Button, Check, Group, Link, Notice, Row, Sheet, T, Tabs, Title, Who } from '../components/ui'
import { useStore } from '../lib/store'
import { C } from '../lib/theme'
import { useRemind } from '../lib/useRemind'

const shortDate = (iso) => fromISO(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

const Arrow = ({ title, label, disabled, onPress }) => (
  <Pressable hitSlop={6} disabled={disabled} style={[s.arrow, disabled && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}><T size={20}>{title}</T></Pressable>
)

export default function Rent() {
  const { me, people, byId, rent, setRent, today } = useStore()
  const [view, setView] = useState('rent')
  const [month, setMonth] = useState(() => (rent.since > monthOf(today) ? rent.since : monthOf(today)))
  const [editing, setEditing] = useState(null) // 'rent', or the shared cost being added or edited
  const [notice, setNotice] = useState(null)
  const { remind, reminded } = useRemind(setNotice)
  const name = (id) => (id === me ? 'You' : byId[id]?.name ?? 'Someone')
  const due = rentDue(rent, month)
  const rows = rentRows(rent, people.map((p) => p.id), month)
  const payments = whoOwesWhom(rent.costs)

  function saveRent(changes) {
    const since = rent.since ?? firstMonth(changes, today)
    setRent((r) => ({ ...r, ...changes, since }))
    if (month < since) setMonth(since)
    setEditing(null)
  }
  function toggle(row) {
    const { id, amount } = row
    setRent((r) => (row.paidOn ? markUnpaid(r, { month, id }) : markPaid(r, { month, id, amount, date: today })))
  }
  function addCost(cost) {
    setRent((r) => saveCost(r, cost))
    setEditing(null)
  }
  function deleteCost(cost) {
    setRent((r) => removeCost(r, cost.id))
    setEditing(null)
    setNotice({ text: `Removed “${cost.title}”`, run: () => setRent((r) => saveCost(r, cost)) })
  }
  // Paying someone back is saved as a cost you paid that was only for them.
  function payBack({ from, to, amount }) {
    const cost = { id: newId(), title: 'Paid back', amount, paidBy: from, split: [to], date: today, settle: true }
    setRent((r) => saveCost(r, cost))
    setNotice({ text: `Paid back ${money(amount)}`, run: () => setRent((r) => removeCost(r, cost.id)) })
  }

  return (
    <View style={{ flex: 1 }}>
      <Sheet>
        <Title title="Rent" note={rent.total ? `${money(rent.total)} a month` : 'Not set up yet'}>
          {view === 'rent'
            ? <Button quiet={Boolean(rent.total)} title={rent.total ? 'Edit' : 'Set up'} onPress={() => setEditing('rent')} />
            : <Button title="+ Add" onPress={() => setEditing({})} />}
        </Title>
        <Tabs tabs={{ rent: 'Rent', costs: 'Shared costs' }} value={view} onPick={setView} />

        {view === 'rent' && !rent.total && <T color={C.soft} style={{ paddingVertical: 12 }}>Add the monthly total to see everyone’s share.</T>}
        {view === 'rent' && rent.total > 0 && (
          <>
            <Row style={{ marginTop: 18 }}>
              <View style={{ flex: 1 }}>
                <T font="heavy" size={17}>{fromISO(`${month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</T>
                <T size={14} color={C.soft}>Due {shortDate(due)}</T>
              </View>
              <Arrow title="‹" label="Previous month" disabled={month <= (rent.since ?? month)} onPress={() => setMonth(shiftMonth(month, -1))} />
              <Arrow title="›" label="Next month" disabled={month > monthOf(today)} onPress={() => setMonth(shiftMonth(month, 1))} />
            </Row>
            {!sharesAddUp(rent, people.map((p) => p.id)) && <T size={15} color={C.soft} style={{ paddingTop: 10 }}>The shares don’t add up to the rent any more. Choose Edit to fix them.</T>}
            <Group>
              {rows.map((row, i) => {
                const target = { to: row.id, kind: 'rent', ref: month, due }
                const late = !row.paidOn && row.amount > 0 && due < today
                return (
                  <Row key={row.id} style={[s.item, i > 0 && s.divider]}>
                    <Who person={byId[row.id]} />
                    <View style={{ flex: 1 }}>
                      <T font="heavy">{name(row.id)}</T>
                      <T size={14} font={late ? 'heavy' : 'body'} color={late ? C.alert : C.soft}>{row.paidOn ? `Paid ${shortDate(row.paidOn)} ✓` : row.amount ? late ? dueLabel(due, today) : 'Not paid yet' : 'Nothing to pay'}</T>
                    </View>
                    {row.id !== me && !row.paidOn && row.amount > 0 && due <= today && <Link pill title={reminded(target) ? 'Reminded' : 'Remind'} disabled={reminded(target)} onPress={() => remind(target, `rent of ${money(row.amount)}`)} />}
                    <T font="bold">{money(row.amount)}</T>
                    {row.id === me && row.amount > 0 && <Check look={row.paidOn ? 'on' : 'todo'} label="I paid my rent" onPress={() => toggle(row)} />}
                  </Row>
                )
              })}
            </Group>
          </>
        )}

        {view === 'costs' && (
          <>
            {payments.length === 0 && <T color={C.soft} style={{ paddingVertical: 12 }}>Everyone’s even.</T>}
            {payments.length > 0 && <Group>
              {payments.map((p, i) => (
                <Row key={`${p.from}-${p.to}`} style={[s.item, i > 0 && s.divider]}>
                  <T style={{ flex: 1 }}>{name(p.from)} {p.from === me ? 'owe' : 'owes'} {p.to === me ? 'you' : name(p.to)} <T font="heavy">{money(p.amount)}</T></T>
                  {(p.from === me || p.to === me) && <Button quiet title="Paid back" onPress={() => payBack(p)} />}
                </Row>
              ))}
            </Group>}
            {rent.costs.length > 0 && <T font="heavy" size={17} style={{ marginTop: 24 }}>History</T>}
            {rent.costs.length > 0 && <Group>
              {[...rent.costs].sort((a, b) => b.date.localeCompare(a.date)).map((c, i) => (c.settle ? (
                <Row key={c.id} style={[s.item, i > 0 && s.divider]}>
                  <T size={14} color={C.soft} style={{ flex: 1 }}>{name(c.paidBy)} paid {c.split[0] === me ? 'you' : name(c.split[0])} back · {shortDate(c.date)}</T>
                  <T size={14} color={C.soft}>{money(c.amount)}</T>
                  <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel="Remove this payment" onPress={() => deleteCost(c)}><T size={18} color={C.soft}>×</T></Pressable>
                </Row>
              ) : (
                <Pressable key={c.id} accessibilityRole="button" accessibilityHint="Opens the cost to edit it" onPress={() => setEditing(c)}>
                  <Row style={[s.item, i > 0 && s.divider]}>
                    <View style={{ flex: 1 }}>
                      <T font="heavy">{c.title}</T>
                      <T size={14} color={C.soft}>{name(c.paidBy)} paid · {shortDate(c.date)}</T>
                    </View>
                    <T font="bold">{money(c.amount)}</T>
                  </Row>
                </Pressable>
              )))}
            </Group>}
          </>
        )}
      </Sheet>
      <Notice notice={notice} onClose={() => setNotice(null)} />
      {editing === 'rent' && <RentForm rent={rent} onSave={saveRent} onClose={() => setEditing(null)} />}
      {editing && editing !== 'rent' && <CostForm cost={editing} onSave={addCost} onDelete={() => deleteCost(editing)} onClose={() => setEditing(null)} />}
    </View>
  )
}

const s = StyleSheet.create({
  arrow: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.fill },
  item: { minHeight: 64, paddingVertical: 11 },
  divider: { borderTopWidth: 1, borderColor: C.line },
})
