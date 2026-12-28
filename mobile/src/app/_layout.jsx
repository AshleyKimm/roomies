import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { useFonts } from 'expo-font'
import { Slot } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Header from '../components/Header'
import Loading from '../components/Loading'
import { StoreProvider } from '../lib/store'
import { C } from '../lib/theme'

const LOADING_MS = 900 // long enough for the loading page to be seen

export default function Layout() {
  const [loaded, failed] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold })
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), LOADING_MS)
    return () => clearTimeout(timer)
  }, [])
  if (!waited || (!loaded && !failed)) return <Loading plain={!loaded} />

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StoreProvider>
          <StatusBar style="dark" />
          <SafeAreaView edges={['top', 'left', 'right']} style={s.freezer}>
            <Header />
          </SafeAreaView>
          <View style={s.seam} />
          <View style={s.door}>
            <Slot />
            <View pointerEvents="none" style={s.handle} />
          </View>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const s = StyleSheet.create({
  freezer: { backgroundColor: C.freezer },
  seam: { height: 1, backgroundColor: C.handle },
  door: { flex: 1, backgroundColor: C.door },
  handle: { position: 'absolute', left: 6, top: 22, width: 4, height: 120, borderRadius: 2, backgroundColor: C.handle },
})
