// Account creation, four steps: account, handicap, how you found us, profile. Only the first two can block.
import { useEffect, useRef, useState } from 'react'
import { BackHandler, KeyboardAvoidingView, ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, radius, space, type AvatarTint } from '../theme'
import { Button, ChoiceChips, IconButton, SegmentedControl, Text, TextField, Topo } from '../components'
import { updateMe, updateProfile, useStore } from '../store'
import { fmtIndex } from '../domain'
import {
  accountErrors, HANDICAP_BODIES, HEARD_FROM, memberPrefix, MIN_PASSWORD, parseIndex, parsePhone, TYPICAL_SCORES, USUAL_TEES,
  type AccountFields, type HandicapBody, type HeardFrom, type TypicalScore,
} from '../signup'
import { AvatarEditor } from './ProfileFields'
import type { ScreenProps } from '../navigation'

const STEPS = [
  { title: 'Create your account', body: 'It only takes a minute.' },
  { title: 'Your handicap', body: 'We use it to work out your shots on every course.' },
  { title: 'How you found us', body: 'One tap, and it helps us reach more golfers.' },
  { title: 'Make it yours', body: 'All optional. You can change it any time in your profile.' },
]

const options = <K extends string>(map: Record<K, string>) => (Object.keys(map) as K[]).map(value => ({ value, label: map[value] }))
const BODIES = options<HandicapBody>(HANDICAP_BODIES)
const SOURCES = options<HeardFrom>(HEARD_FROM)
const TEES = USUAL_TEES.map(t => ({ value: t as string, label: t }))

interface Draft extends AccountFields {
  hasHandicap: 'yes' | 'no'
  index: string
  body?: HandicapBody
  memberNo: string
  typical?: TypicalScore
  heardFrom?: HeardFrom
  photo?: string
  tint: AvatarTint
  club: string
  usualTee?: string
  goal: string
}

type Errors = Partial<Record<keyof Draft, string>>

export function SignUpScreen({ navigation }: ScreenProps<'SignUp'>) {
  const insets = useSafeAreaInsets()
  const [, setState] = useStore()
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Errors>({})
  const [d, setDraft] = useState<Draft>({
    name: '', email: '', phone: '', password: '', hasHandicap: 'yes', index: '', memberNo: '', tint: 'forest', club: '', goal: '',
  })
  const set = (patch: Partial<Draft>) => {
    setDraft(x => ({ ...x, ...patch }))
    setErrors(e => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }
  const emailRef = useRef<TextInputInstance>(null), phoneRef = useRef<TextInputInstance>(null), passwordRef = useRef<TextInputInstance>(null)

  const back = () => { setErrors({}); if (step) setStep(step - 1); else navigation.goBack() }
  // Android's back button goes to the previous step, not out of the form
  useEffect(() => {
    if (!step) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setErrors({}); setStep(step - 1); return true })
    return () => sub.remove()
  }, [step])

  const typical = TYPICAL_SCORES.find(t => t.value === d.typical)
  const index = d.hasHandicap === 'yes' ? parseIndex(d.index) : typical?.index ?? null

  const check = (): Errors => {
    if (step === 0) return accountErrors(d)
    if (step === 1) {
      if (index != null) return {}
      return d.hasHandicap === 'yes'
        ? { index: 'Enter a number from +10 to 54, like 18.4.' }
        : { typical: "Pick the closest one. A rough guess is fine." }
    }
    if (step === 3 && d.goal.trim() && parseIndex(d.goal) == null) return { goal: 'Enter a number from +10 to 54, or leave it empty.' }
    return {}
  }

  const next = () => {
    const e = check()
    setErrors(e)
    if (Object.keys(e).length) return
    if (step < STEPS.length - 1) return setStep(step + 1)
    finish()
  }

  const finish = () => {
    const official = d.hasHandicap === 'yes'
    updateMe(setState, { name: d.name.trim(), index: index!, photo: d.photo, tint: d.tint })
    // No backend yet: the account lives on this phone and the password is never stored.
    // Every field is set, so nothing carries over from an earlier account on this phone.
    updateProfile(setState, {
      signedIn: true,
      email: d.email.trim(),
      phone: parsePhone(d.phone) ?? undefined,
      autoHandicap: !official,
      startIndex: undefined,
      handicapBody: official ? d.body : undefined,
      memberNo: (official && d.memberNo.trim()) || undefined,
      club: d.club.trim() || undefined,
      usualTee: d.usualTee,
      goalIndex: parseIndex(d.goal) ?? undefined,
      heardFrom: d.heardFrom,
    })
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.surfaceInverse }}>
      <Topo variant="auth" />
      <View style={[s.bar, { paddingTop: insets.top + space.md }]}>
        <IconButton icon="back" label="Back" tint={color.textInverse} onPress={back} />
        <View style={s.progress} accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((x, i) => <View key={x.title} style={[s.segment, i <= step && { backgroundColor: color.accent, opacity: 1 }]} />)}
        </View>
        <Text variant="caption" color="textInverse">{step + 1} of {STEPS.length}</Text>
      </View>

      {/* Keyed by step so each one starts at the top */}
      <ScrollView key={step} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false} showsVerticalScrollIndicator={false}>
        <View style={s.headline}>
          <Text variant="displayMd" color="textInverse" accessibilityRole="header">{STEPS[step].title}</Text>
          <Text variant="body" color="textInverse">{STEPS[step].body}</Text>
        </View>
        <View style={s.sheet}>
          {step === 0 && (
            <>
              <TextField label="Full name" value={d.name} onChangeText={name => set({ name })} error={errors.name} placeholder="John Murphy"
                autoCapitalize="words" autoComplete="name" textContentType="name" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => emailRef.current?.focus()} />
              <TextField ref={emailRef} label="Email" value={d.email} onChangeText={email => set({ email })} error={errors.email} placeholder="john@email.com"
                keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => phoneRef.current?.focus()} />
              <TextField ref={phoneRef} label="Mobile number (optional)" value={d.phone} onChangeText={phone => set({ phone })} error={errors.phone} hint="Start with your country code."
                placeholder="+971 50 123 4567" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordRef.current?.focus()} />
              <TextField ref={passwordRef} label="Password" value={d.password} onChangeText={password => set({ password })} error={errors.password} hint={`At least ${MIN_PASSWORD} characters.`}
                placeholder="Password" secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={next} />
            </>
          )}

          {step === 1 && (
            <>
              <SegmentedControl label="Do you have a handicap?" value={d.hasHandicap} onChange={hasHandicap => { set({ hasHandicap }); setErrors({}) }}
                options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'Not yet' }]} />
              {d.hasHandicap === 'yes' ? (
                <>
                  <TextField label="Handicap index" value={d.index} onChangeText={v => set({ index: v })} error={errors.index} hint="Enter plus handicaps as +2.1."
                    placeholder="18.4" keyboardType="numbers-and-punctuation" maxLength={5} />
                  <ChoiceChips label="Who is it with? (optional)" options={BODIES} value={d.body} onChange={body => set({ body })} />
                  {d.body && (
                    <TextField label={`${memberPrefix(d.body)} number (optional)`} value={d.memberNo} onChangeText={memberNo => set({ memberNo })}
                      autoCapitalize="characters" autoCorrect={false} maxLength={20} />
                  )}
                  <Text variant="caption" color="textSecondary">BirdieUp isn't linked to the golf unions yet, so update your index in your profile when it changes.</Text>
                </>
              ) : (
                <>
                  <View style={{ gap: space.md }}>
                    <ChoiceChips label="What do you usually shoot for 18 holes?" options={TYPICAL_SCORES.map(t => ({ value: t.value as TypicalScore, label: t.label }))}
                      value={d.typical} onChange={v => set({ typical: v })} />
                    {errors.typical && <Text variant="caption" color="danger" accessibilityLiveRegion="polite">{errors.typical}</Text>}
                  </View>
                  {typical && (
                    <Text variant="bodySm" color="textSecondary">
                      We'll start you on <Text variant="label">{fmtIndex(typical.index)}</Text>. It's a rough guide, not an official handicap. After 3 full rounds, it updates automatically from your scores.
                    </Text>
                  )}
                </>
              )}
            </>
          )}

          {step === 2 && <ChoiceChips label="Where did you hear about BirdieUp?" options={SOURCES} value={d.heardFrom} onChange={heardFrom => set({ heardFrom })} />}

          {step === 3 && (
            <>
              <AvatarEditor name={d.name} photo={d.photo} tint={d.tint} onPhoto={photo => set({ photo })} onTint={tint => set({ tint })} />
              <TextField label="Home club" value={d.club} onChangeText={club => set({ club })} placeholder="The Els Club, Dubai" autoCapitalize="words" />
              <ChoiceChips label="Usual tees" options={TEES} value={d.usualTee} onChange={usualTee => set({ usualTee })} />
              <TextField label="Handicap goal" value={d.goal} onChangeText={goal => set({ goal })} error={errors.goal} hint="We'll show how far you have to go in your stats."
                placeholder="15.0" keyboardType="numbers-and-punctuation" maxLength={5} />
            </>
          )}
        </View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <Button label={step === STEPS.length - 1 ? 'Create account' : step === 2 && !d.heardFrom ? 'Skip' : 'Continue'}
          variant={step === 2 && !d.heardFrom ? 'secondary' : 'primary'} onPress={next} />
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingHorizontal: space.xxl, paddingBottom: space.md },
  progress: { flex: 1, flexDirection: 'row', gap: space.xs },
  segment: { flex: 1, height: space.xxs, borderRadius: radius.pill, backgroundColor: color.textInverse, opacity: 0.25 },
  headline: { gap: space.sm, paddingHorizontal: space.xxl, paddingTop: space.lg, paddingBottom: space.xxl },
  sheet: { flexGrow: 1, gap: space.xxl, backgroundColor: color.bg, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: space.xxl },
  footer: { backgroundColor: color.bg, borderTopWidth: 1, borderTopColor: color.divider, paddingHorizontal: space.xxl, paddingTop: space.lg },
})
