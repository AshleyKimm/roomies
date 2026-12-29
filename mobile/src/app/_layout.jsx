import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold'
import { useFonts } from 'expo-font'
import { Slot } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Header from '../components/Header'
import HomeSetup from '../components/HomeSetup'
import Loading from '../components/Loading'
import Login from '../components/Login'
import Nudges from '../components/Nudges'
import { Notice, T } from '../components/ui'
import { StoreProvider, useStore } from '../lib/store'
import { C } from '../lib/theme'

export { ErrorBoundary } from '../components/Oops'

const LOADING_MS = 900 // long enough for the loading page to be seen

function Screen() {
  const { status, problem, clearProblem, places, homeId } = useStore()
  if (status === 'loading') return <Loading />
  if (status === 'signedOut') return <Login />
  if (status === 'noHome') return <HomeSetup />
  return (
    <>
      <SafeAreaView edges={['top', 'left', 'right']} style={s.top}>
        <Header />
      </SafeAreaView>
      <View style={s.page}>
        {places.length > 1 && <T font="heavy" size={14} color={C.soft} style={s.where}>{places.find((p) => p.id === homeId)?.name}</T>}
        <Nudges />
        <View key={homeId} style={{ flex: 1 }}><Slot /></View>
        <Notice notice={problem && { text: problem }} onClose={clearProblem} />
      </View>
    </>
  )
}

export default function Layout() {
  const [loaded, failed] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold })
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
          <Screen />
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const s = StyleSheet.create({
  top: { backgroundColor: C.door },
  page: { flex: 1, backgroundColor: C.door },
  // Which place you're looking at, once you have more than one.
  where: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 6 },
})
