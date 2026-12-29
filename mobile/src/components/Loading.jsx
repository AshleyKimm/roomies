import { Text, View } from 'react-native'
import { C, F } from '../lib/theme'

// The first thing you see. `plain` uses the phone's own font, for while ours is still loading.
export default function Loading({ plain }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.door }}>
      <Text style={{ fontSize: 44, letterSpacing: -1.6, color: C.ink, ...(plain ? { fontWeight: '700' } : { fontFamily: F.title }) }}>Roomies.</Text>
    </View>
  )
}
