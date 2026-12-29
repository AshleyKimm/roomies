import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native'
import { C } from '../lib/theme'
import { T } from './ui'

// The plain centred page used before you're in a home.
export default function Welcome({ title, note, message, children }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.door }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 380, alignSelf: 'center', padding: 28, gap: 14 }}>
        <T font="title" size={44} accessibilityRole="header" style={{ letterSpacing: -1.6, textAlign: 'center' }}>{title}</T>
        {note && <T color={C.soft} style={{ textAlign: 'center', marginBottom: 10 }}>{note}</T>}
        {children}
        {message && <T size={15} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{message}</T>}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
