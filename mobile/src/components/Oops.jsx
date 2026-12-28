import { Alert, View } from 'react-native'
import { forgetSaved } from '../lib/store'
import { Button, Link } from './ui'
import Welcome from './Welcome'

// Shown instead of a blank screen if something breaks.
export function ErrorBoundary({ retry }) {
  const startFresh = () => Alert.alert('Start fresh?', 'This clears everything Roomies saved on this phone. Homes you share with an account aren’t affected.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Clear', style: 'destructive', onPress: () => forgetSaved().then(retry, retry) },
  ])
  return (
    <Welcome title="Oops." note="Something went wrong. Trying again usually fixes it.">
      <Button title="Try again" onPress={retry} />
      <View style={{ alignItems: 'center', marginTop: 8 }}><Link title="Still broken? Start fresh" onPress={startFresh} /></View>
    </Welcome>
  )
}
