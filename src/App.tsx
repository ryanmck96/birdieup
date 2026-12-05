import { ActivityIndicator, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { color, fontAssets } from './theme'
import { StoreProvider } from './store'
import { RootNavigator } from './navigation'

const Loading = () => (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surfaceInverse }}>
    <ActivityIndicator color={color.accent} />
  </View>
)

export default function App() {
  const [fontsLoaded] = useFonts(fontAssets)
  if (!fontsLoaded) return <Loading />
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <StoreProvider fallback={<Loading />}>
        <RootNavigator />
      </StoreProvider>
    </SafeAreaProvider>
  )
}
