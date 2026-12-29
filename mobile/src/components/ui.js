import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import Animated, { Easing, SlideInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { C, F, SHADOW } from '../lib/theme'

export function T({ font = 'body', size = 16, color = C.ink, style, ...props }) {
  return <Text style={[{ fontFamily: F[font], fontSize: size, color }, style]} {...props} />
}

export function Button({ title, onPress, quiet, disabled }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, quiet && s.quiet, { opacity: disabled ? 0.4 : pressed ? 0.75 : 1 }]}>
      <T font="heavy" size={15.5} color={quiet ? C.ink : '#fff'}>{title}</T>
    </Pressable>
  )
}

// `pill` puts a soft shape behind it, for use inside lists.
export function Link({ title, onPress, color = C.soft, pill, disabled, ...props }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={10} disabled={disabled} onPress={onPress} style={({ pressed }) => [pill && !disabled && s.pill, pressed && { opacity: 0.5 }]} {...props}>
      <T font="bold" size={pill ? 14 : 15} color={pill && !disabled ? C.ink : color}>{title}</T>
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

// A white rounded group of rows.
export const Group = ({ style, ...props }) => <View style={[s.group, style]} {...props} />

export function Who({ person, size = 36, faded, dark }) {
  if (person?.photo) return <Image source={{ uri: person.photo }} style={{ width: size, height: size, borderRadius: size / 2, opacity: faded ? 0.4 : 1 }} />
  return (
    <View style={[s.who, { width: size, height: size, borderRadius: size / 2 }, !person && s.anyone, dark && { backgroundColor: C.ink }, faded && { opacity: 0.4 }]}>
      <T font="heavy" size={size * 0.38} color={dark ? '#fff' : person ? C.ink : C.soft}>{person?.initial ?? '?'}</T>
    </View>
  )
}

// A labelled text box. `white` is for pages without a card behind it.
export function Field({ label, white, style, ...props }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <T font="bold" size={15}>{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor={C.soft} style={[s.input, white && { backgroundColor: C.card }]} {...props} />
    </View>
  )
}

export const Chips = (props) => <Row style={{ flexWrap: 'wrap', gap: 7 }} {...props} />

// A page with room to scroll.
export function Sheet({ scrollRef, children }) {
  return (
    <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
      <View style={s.sheet}>
        {children}
      </View>
    </ScrollView>
  )
}

export function Title({ title, note, children }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <View style={{ flexShrink: 1 }}>
        <T font="title" size={34} accessibilityRole="header" style={{ letterSpacing: -1 }}>{title}</T>
        <T size={15} color={C.soft}>{note}</T>
      </View>
      {children}
    </Row>
  )
}

// An iPhone-style switch between views.
export function Tabs({ tabs, value, onPick }) {
  return (
    <Row style={s.tabs}>
      {Object.entries(tabs).map(([id, label]) => (
        <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: value === id }} onPress={() => onPick(id)} style={[s.tab, value === id && s.tabOn]}>
          <T font={value === id ? 'heavy' : 'bold'} size={14.5}>{label}</T>
        </Pressable>
      ))}
    </Row>
  )
}

// The round ✓ button: 'todo' is an empty circle, 'done' is grey, 'on' is black.
export function Check({ look = 'todo', label, onPress }) {
  return (
    <Pressable hitSlop={9} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [s.check, look === 'done' && s.checkDone, look === 'on' && s.checkOn, pressed && { opacity: 0.6 }]}>
      {look !== 'todo' && <T font="heavy" size={14} color="#fff">✓</T>}
    </Pressable>
  )
}

// A sheet that slides up from the bottom and stays above the keyboard. Tapping outside closes it.
export function Popup({ onClose, cardStyle, children }) {
  const { bottom } = useSafeAreaInsets()
  return (
    <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.popup} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View entering={SlideInDown.duration(380).easing(Easing.bezier(0.32, 0.72, 0, 1))} style={[s.card, cardStyle]}>
          <View style={s.grabber} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingTop: 12, paddingBottom: 22 + bottom, gap: 16 }}>{children}</ScrollView>
        </Animated.View>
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
  button: { alignItems: 'center', backgroundColor: C.ink, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18 },
  quiet: { backgroundColor: C.fill },
  pill: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.fill },
  chip: { paddingVertical: 9, paddingHorizontal: 15, borderRadius: 999, backgroundColor: C.fill },
  chipOn: { backgroundColor: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  group: { marginTop: 14, paddingHorizontal: 16, borderRadius: 20, backgroundColor: C.card },
  who: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.field },
  anyone: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.faint, borderStyle: 'dashed' },
  input: { paddingVertical: 13, paddingHorizontal: 15, borderRadius: 12, backgroundColor: C.field, fontFamily: F.body, fontSize: 17, color: C.ink },
  page: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 90 },
  sheet: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  tabs: { gap: 0, marginTop: 16, padding: 2, borderRadius: 10, backgroundColor: C.fill },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 8 },
  tabOn: { backgroundColor: C.card, boxShadow: '0px 1px 4px rgba(0, 0, 0, 0.14)' },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: C.ring, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: C.faint, borderColor: C.faint },
  checkOn: { backgroundColor: C.ink, borderColor: C.ink },
  popup: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.28)' },
  card: { maxHeight: '90%', width: '100%', maxWidth: 560, alignSelf: 'center', borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: C.card },
  grabber: { alignSelf: 'center', width: 36, height: 5, marginTop: 8, borderRadius: 3, backgroundColor: C.ring },
  notice: { position: 'absolute', bottom: 18, alignSelf: 'center', maxWidth: '92%', gap: 14, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 24, backgroundColor: C.ink, boxShadow: SHADOW },
})
