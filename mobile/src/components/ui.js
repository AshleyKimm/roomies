import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { C, F, SHADOW } from '../lib/theme'

export function T({ font = 'body', size = 16, color = C.ink, style, ...props }) {
  return <Text style={[{ fontFamily: F[font], fontSize: size, color }, style]} {...props} />
}

export function Button({ title, onPress, quiet, disabled }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, quiet && s.quiet, { opacity: disabled ? 0.4 : pressed ? 0.75 : 1 }]}>
      <T font="bold" color={quiet ? C.ink : '#fff'}>{title}</T>
    </Pressable>
  )
}

export function Link({ title, onPress, color = C.soft, ...props }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress} {...props}>
      <T font="bold" size={15} color={color} style={s.link}>{title}</T>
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

export function Who({ person, size = 36, faded }) {
  return (
    <View style={[s.who, { width: size, height: size, borderRadius: size / 2 }, !person && s.anyone, faded && { opacity: 0.4 }]}>
      <T font="heavy" size={size * 0.38} color={person ? C.ink : C.soft}>{person?.initial ?? '?'}</T>
    </View>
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

export function Notice({ notice, onClose }) {
  if (!notice) return null
  return (
    <Row style={s.notice} accessibilityLiveRegion="polite">
      <T font="bold" size={15} color="#fff" style={{ flexShrink: 1 }}>{notice.text}</T>
      <Link title="Undo" color="#fff" onPress={() => { notice.undo(); onClose() }} />
      <Pressable hitSlop={10} onPress={onClose} accessibilityRole="button" accessibilityLabel="Dismiss"><T color="#fff" size={18}>×</T></Pressable>
    </Row>
  )
}

const s = StyleSheet.create({
  button: { backgroundColor: C.ink, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18 },
  quiet: { backgroundColor: C.field },
  link: { textDecorationLine: 'underline' },
  chip: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 10, backgroundColor: C.field },
  chipOn: { backgroundColor: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  magnet: { position: 'absolute', top: -6, alignSelf: 'center', width: 12, height: 12, borderRadius: 6, backgroundColor: C.magnet, boxShadow: '0px 1px 3px rgba(24, 24, 27, 0.35)' },
  who: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.field },
  anyone: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.faint, borderStyle: 'dashed' },
  popup: { flex: 1, justifyContent: 'center', padding: 18, backgroundColor: 'rgba(24, 24, 27, 0.35)' },
  card: { maxHeight: '88%', width: '100%', maxWidth: 440, alignSelf: 'center', borderRadius: 16, backgroundColor: C.card },
  notice: { position: 'absolute', bottom: 18, alignSelf: 'center', maxWidth: '92%', gap: 14, paddingVertical: 11, paddingHorizontal: 18, borderRadius: 14, backgroundColor: C.ink, boxShadow: SHADOW },
})
