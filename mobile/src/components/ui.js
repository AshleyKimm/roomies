import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { C, F, SHADOW } from '../lib/theme'

export function T({ font = 'body', size = 16, color = C.ink, style, ...props }) {
  return <Text style={[{ fontFamily: F[font], fontSize: size, color }, style]} {...props} />
}

export function Button({ title, onPress, quiet, onPage, disabled }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, quiet && s.quiet, onPage && { backgroundColor: C.line }, { opacity: disabled ? 0.4 : pressed ? 0.75 : 1 }]}>
      <T font="bold" color={quiet ? C.ink : '#fff'}>{title}</T>
    </Pressable>
  )
}

export function Link({ title, onPress, color = C.soft, disabled, ...props }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={10} disabled={disabled} onPress={onPress} {...props}>
      <T font="bold" size={15} color={color} style={!disabled && s.link}>{title}</T>
    </Pressable>
  )
}

export function Chip({ title, on, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <T font="bold" size={15} color={on ? '#fff' : C.ink}>{title}</T>
    </Pressable>
  )
}

export const Row = ({ style, ...props }) => <View style={[s.row, style]} {...props} />

// A small round fridge magnet.
export const Magnet = () => <View pointerEvents="none" style={s.magnet} />

export function Who({ person, size = 36, faded, dark }) {
  if (person?.photo) return <Image source={{ uri: person.photo }} style={{ width: size, height: size, borderRadius: size / 2, opacity: faded ? 0.4 : 1 }} />
  return (
    <View style={[s.who, { width: size, height: size, borderRadius: size / 2 }, !person && s.anyone, dark && { backgroundColor: C.ink }, faded && { opacity: 0.4 }]}>
      <T font="heavy" size={size * 0.38} color={dark ? '#fff' : person ? C.ink : C.soft}>{person?.initial ?? '?'}</T>
    </View>
  )
}

// A labelled text box.
export function Field({ label, style, ...props }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <T font="bold" size={15}>{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor={C.soft} style={s.input} {...props} />
    </View>
  )
}

export const Chips = (props) => <Row style={{ flexWrap: 'wrap', gap: 7 }} {...props} />

// The white sheet each page sits on, with room to scroll.
export function Sheet({ scrollRef, children }) {
  return (
    <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
      <View style={s.sheet}>
        <Magnet />
        {children}
      </View>
    </ScrollView>
  )
}

export function Title({ title, note, children }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <View style={{ flexShrink: 1 }}>
        <T font="heavy" size={26} accessibilityRole="header">{title}</T>
        <T size={15} color={C.soft}>{note}</T>
      </View>
      {children}
    </Row>
  )
}

export function Tabs({ tabs, value, onPick }) {
  return (
    <Row style={s.tabs}>
      {Object.entries(tabs).map(([id, label]) => (
        <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: value === id }} onPress={() => onPick(id)} style={[s.tab, value === id && s.tabOn]}>
          <T font="bold" size={15} color={value === id ? C.ink : C.soft}>{label}</T>
        </Pressable>
      ))}
    </Row>
  )
}

// The round ✓ button: 'todo' is an outline, 'done' is grey, 'on' is black.
export function Check({ look = 'todo', label, onPress }) {
  return (
    <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [s.check, look === 'done' && s.checkDone, look === 'on' && s.checkOn, pressed && { opacity: 0.6 }]}>
      <T font="heavy" color={{ todo: C.faint, done: C.soft, on: '#fff' }[look]}>✓</T>
    </Pressable>
  )
}

// Pop-up card that stays above the keyboard. Tapping outside closes it.
export function Popup({ onClose, cardStyle, children }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.popup} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[s.card, cardStyle]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 14 }}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

// A short message at the bottom of the screen: { text, label, run }. The button is optional.
export function Notice({ notice, onClose }) {
  if (!notice) return null
  return (
    <Row style={s.notice} accessibilityLiveRegion="polite">
      <T font="bold" size={15} color="#fff" style={{ flexShrink: 1 }}>{notice.text}</T>
      {notice.run && <Link title={notice.label ?? 'Undo'} color="#fff" onPress={() => { onClose(); notice.run() }} />}
      <Pressable hitSlop={10} onPress={onClose} accessibilityRole="button" accessibilityLabel="Dismiss"><T color="#fff" size={18}>×</T></Pressable>
    </Row>
  )
}

const s = StyleSheet.create({
  button: { alignItems: 'center', backgroundColor: C.ink, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18 },
  quiet: { backgroundColor: C.field },
  link: { textDecorationLine: 'underline' },
  chip: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 10, backgroundColor: C.field },
  chipOn: { backgroundColor: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  magnet: { position: 'absolute', top: -6, alignSelf: 'center', width: 12, height: 12, borderRadius: 6, backgroundColor: C.magnet, boxShadow: '0px 1px 3px rgba(24, 24, 27, 0.35)' },
  who: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.field },
  anyone: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.faint, borderStyle: 'dashed' },
  input: { padding: 12, borderRadius: 12, backgroundColor: C.field, borderWidth: 1, borderColor: C.line, fontFamily: F.body, fontSize: 17, color: C.ink },
  page: { paddingHorizontal: 20, paddingTop: 26, paddingBottom: 90 },
  sheet: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 20, paddingTop: 22, borderRadius: 16, backgroundColor: C.card, boxShadow: SHADOW },
  tabs: { gap: 20, marginTop: 14, marginBottom: 6 },
  tab: { paddingVertical: 6, borderBottomWidth: 2, borderColor: 'transparent' },
  tabOn: { borderColor: C.ink },
  check: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: C.handle, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: C.line, borderColor: C.line },
  checkOn: { backgroundColor: C.ink, borderColor: C.ink },
  popup: { flex: 1, justifyContent: 'center', padding: 18, backgroundColor: 'rgba(24, 24, 27, 0.35)' },
  card: { maxHeight: '88%', width: '100%', maxWidth: 440, alignSelf: 'center', borderRadius: 16, backgroundColor: C.card },
  notice: { position: 'absolute', bottom: 18, alignSelf: 'center', maxWidth: '92%', gap: 14, paddingVertical: 11, paddingHorizontal: 18, borderRadius: 14, backgroundColor: C.ink, boxShadow: SHADOW },
})
