// Splash ("Welcome") and Login, from Figma frames "Splash Screen" and "Login".
import { useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, radius, space } from '../theme'
import { images } from '../assets'
import { Button, LinkButton, Logo, PhotoCarousel, Text, TextField, Topo, WaveDivider } from '../components'
import { updateMe, updateProfile, useStore } from '../store'
import { me } from '../domain'
import { isEmail } from '../signup'
import { notify } from './shared'
import { DevUsers } from './DevUsers'
import type { ScreenProps } from '../navigation'

/** Dark brand backdrop, logo, headline and a mint sheet pinned to the bottom. */
function AuthLayout({ children, hero, gap = 22 }: { children: ReactNode; hero?: ReactNode; gap?: number }) {
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.surfaceInverse }}>
      <Topo variant="auth" style={{ bottom: 104 }} />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[s.top, { paddingTop: insets.top + 31 }]}>
          <Logo height={32} />
          {/* The hero fills the space between logo and headline and centres in it, so the gaps above and below match. */}
          <View style={s.heroArea}>{hero}</View>
          <View style={s.headline}>
            <View>
              <Text variant="displayLg" color="textInverse" align="center">Your game,</Text>
              <Text variant="displayLg" color="textAccent" align="center">levelled up.</Text>
            </View>
            <Text variant="body" color="textInverse" align="center">Track every round, take on your mates, and watch your handicap drop.</Text>
          </View>
        </View>
        <View style={[s.sheet, { gap, paddingBottom: Math.max(insets.bottom, space.xxl) }]}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const SPLASH_PHOTOS = [images.hero1, images.hero2, images.hero3, images.hero4, images.hero5, images.hero6, images.hero7, images.hero8]

const comingSoon = () => notify('Google sign-in is coming soon', 'It needs the BirdieUp backend. Use email for now.')

/** Height of everything on the splash except the photo cards and the safe areas. */
const SPLASH_FIXED = 562

export function WelcomeScreen({ navigation }: ScreenProps<'Welcome'>) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  // Shorter phones get smaller photos (or none) so all three buttons fit without scrolling.
  const card = Math.min(209, height - insets.top - Math.max(0, insets.bottom - space.xxl) - SPLASH_FIXED)
  return (
    <AuthLayout hero={card >= 72 && <PhotoCarousel photos={SPLASH_PHOTOS} cardHeight={card} cardWidth={Math.round(card * (175 / 209))} />} gap={space.md}>
      <Button label="Sign in with email" onPress={() => navigation.navigate('Login')} />
      <Button label="Sign in with Google" variant="secondary" icon="google" onPress={comingSoon} />
      <View style={{ marginVertical: space.xs }}><WaveDivider label="or" /></View>
      <Button label="Create an account" variant="secondary" onPress={() => navigation.navigate('SignUp')} />
      {__DEV__ && <LinkButton label="Test users" tone="textSecondary" onPress={() => navigation.navigate('Login')} />}
    </AuthLayout>
  )
}

export function LoginScreen({ navigation }: ScreenProps<'Login'>) {
  const [state, setState] = useStore()
  const [email, setEmail] = useState(state.profile.email ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const signIn = () => {
    if (!isEmail(email)) return setError('Enter a valid email address.')
    if (!password) return setError('Enter your password.')
    // No backend yet: accept any password and keep only the email on the device.
    updateProfile(setState, { signedIn: true, email: email.trim() })
    if (me(state).name === 'Me') {
      const local = email.trim().split('@')[0].replace(/[._-]+/g, ' ')
      updateMe(setState, { name: local.replace(/\b\w/g, ch => ch.toUpperCase()) })
    }
  }

  return (
    <AuthLayout>
      <View style={{ gap: space.lg }}>
        <TextField label="Email" value={email} onChangeText={t => { setEmail(t); setError(null) }} placeholder="john@email.com"
          keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" returnKeyType="next" />
        <TextField label="Password" value={password} onChangeText={t => { setPassword(t); setError(null) }} placeholder="Password"
          secureTextEntry autoComplete="password" textContentType="password" returnKeyType="go" onSubmitEditing={signIn} />
        {error && <Text variant="caption" style={{ color: color.danger }} accessibilityLiveRegion="polite">{error}</Text>}
        <Button label="Sign in" onPress={signIn} />
        <LinkButton label="Forgot password" tone="text" onPress={() => notify('Password reset is coming soon', 'It needs the BirdieUp backend.')} />
      </View>
      <WaveDivider label="or" />
      <Button label="Sign in with Google" variant="secondary" icon="google" onPress={comingSoon} />
      <LinkButton label="New here? Create an account" tone="text" onPress={() => navigation.navigate('SignUp')} />
      {__DEV__ && <DevUsers />}
    </AuthLayout>
  )
}

const s = StyleSheet.create({
  top: { flex: 1, alignItems: 'center', gap: space.huge, paddingBottom: space.huge },
  heroArea: { flex: 1, width: '100%', justifyContent: 'center' },
  headline: { gap: 9, paddingHorizontal: space.xxl },
  sheet: { backgroundColor: color.bg, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: space.xxl },
})
