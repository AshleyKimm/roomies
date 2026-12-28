import { Text, View } from 'react-native'
import { C, F } from '../lib/theme'

// The first thing you see. `plain` uses the phone's own font, for while ours is still loading.
export default function Loading({ plain }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.door }}>
      <Text style={{ fontSize: 40, letterSpacing: -1.2, color: C.ink, ...(plain ? { fontWeight: '600' } : { fontFamily: F.heavy }) }}>Roomies.</Text>
    </View>
  )
}
