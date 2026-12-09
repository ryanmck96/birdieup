// Profile (spec 2.6) and Add course (spec 4.1: users can add courses not in the database).
import { useState } from 'react'
import { View } from 'react-native'
import { space } from '../theme'
import { Button, Card, ChoiceChips, Screen, SegmentedControl, Text, TextField, TierBadge, TopBar } from '../components'
import { isAutoHandicap } from '../autoHandicap'
import { initialState, uid, updateMe, updateProfile, useStore, type CourseRecord, type Tee } from '../store'
import { fmtIndex, me, playerTier } from '../domain'
import { HANDICAP_BODIES, memberPrefix, parseIndex, parsePhone, USUAL_TEES, type HandicapBody } from '../signup'
import { AvatarEditor } from './ProfileFields'
import { DevUsers } from './DevUsers'
import { isTestRound, makeTestRounds } from '../testRounds'
import { confirm, notify } from './shared'
import type { ScreenProps } from '../navigation'

export function ProfileScreen({ navigation }: ScreenProps<'Profile'>) {
  const [state, setState] = useStore()
  const user = me(state)
  const { profile } = state
  const auto = isAutoHandicap(profile)
  const following = auto && profile.startIndex != null // enough rounds for an estimate
  const [index, setIndex] = useState(fmtIndex(profile.startIndex ?? user.index))
  const [goal, setGoal] = useState(profile.goalIndex == null ? '' : fmtIndex(profile.goalIndex))
  const [phone, setPhone] = useState(profile.phone ?? '')

  // Typed values are saved as soon as they're valid; until then the last good one stays.
  return (
    <Screen header={<TopBar title="Profile" onBack={navigation.goBack} />}>
      <AvatarEditor name={user.name} photo={user.photo} tint={user.tint} onPhoto={photo => updateMe(setState, { photo })} onTint={tint => updateMe(setState, { tint })} />
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Text variant="title">{user.name}</Text>
        <TierBadge tier={playerTier(user.id, state).tier} align="center" />
        <Text variant="caption" color="textSecondary">{profile.email}</Text>
      </View>
      <Card style={{ gap: space.lg }}>
        <TextField label="Name" value={user.name} onChangeText={name => updateMe(setState, { name })} />
        <TextField label="Mobile number" keyboardType="phone-pad" autoComplete="tel" placeholder="+971 50 123 4567" value={phone}
          error={phone.trim() && !parsePhone(phone) ? 'Enter the full number with its country code.' : undefined}
          onChangeText={v => { setPhone(v); const n = parsePhone(v); if (n || !v.trim()) updateProfile(setState, { phone: n ?? undefined }) }} />
        <TextField label="Home club" placeholder="The Els Club, Dubai" value={profile.club ?? ''} onChangeText={club => updateProfile(setState, { club })} />
        <ChoiceChips label="Usual tees" options={USUAL_TEES.map(t => ({ value: t as string, label: t }))} value={profile.usualTee} onChange={usualTee => updateProfile(setState, { usualTee })} />
      </Card>
      <Card style={{ gap: space.lg }}>
        <SegmentedControl label="Handicap" value={auto ? 'auto' : 'official'} options={[{ value: 'auto', label: 'From my rounds' }, { value: 'official', label: 'Official' }]}
          onChange={v => { setIndex(fmtIndex(profile.startIndex ?? user.index)); updateProfile(setState, { autoHandicap: v === 'auto' }) }} />
        {following
          ? <TextField label="Handicap index" value={fmtIndex(user.index)} editable={false} hint="Updates automatically after every full 18-hole round." />
          : (
            <TextField label={auto ? 'Starting handicap' : 'Handicap index'} keyboardType="numbers-and-punctuation" value={index} maxLength={5}
              hint={auto ? 'Used until you have 3 full rounds. Then it updates from your scores.' : 'Enter plus handicaps as +2.1.'}
              error={parseIndex(index) == null ? `Enter a number from +10 to 54. Still using ${fmtIndex(user.index)}.` : undefined}
              onChangeText={v => { setIndex(v); const n = parseIndex(v); if (n != null) updateMe(setState, { index: n }) }} />
          )}
        <TextField label="Handicap goal" keyboardType="numbers-and-punctuation" value={goal} maxLength={5}
          error={goal.trim() && parseIndex(goal) == null ? 'Enter a number from +10 to 54, or leave it empty.' : undefined}
          onChangeText={v => { setGoal(v); const n = parseIndex(v); if (n != null || !v.trim()) updateProfile(setState, { goalIndex: n ?? undefined }) }} />
        {!auto && (
          <>
            <ChoiceChips label="Handicap with" options={(Object.keys(HANDICAP_BODIES) as HandicapBody[]).map(value => ({ value, label: HANDICAP_BODIES[value] }))}
              value={profile.handicapBody} onChange={handicapBody => updateProfile(setState, { handicapBody })} />
            <TextField label={`${memberPrefix(profile.handicapBody)} number`} value={profile.memberNo ?? ''} autoCapitalize="characters" autoCorrect={false} maxLength={20}
              onChangeText={memberNo => updateProfile(setState, { memberNo })} />
          </>
        )}
      </Card>
      {__DEV__ && <DevUsers />}
      {__DEV__ && <TestRounds />}
      <Button variant="secondary" label="Sign out" onPress={() => updateProfile(setState, { signedIn: false })} />
      <Button variant="danger" label="Delete all data on this phone" onPress={() => confirm('Delete every round, competition and friend on this phone?', () => setState(initialState))} />
    </Screen>
  )
}

/** Development builds only. Uses the course and tees from the player's latest finished 18-hole round. */
function TestRounds() {
  const [state, setState] = useStore()
  const user = me(state)
  const count = state.rounds.filter(isTestRound).length
  const add = () => {
    const mine = state.rounds.filter(r => r.complete && r.holes.length === 18 && r.playerIds.includes(user.id)).sort((a, b) => b.date.localeCompare(a.date))
    const course = mine[0] && state.courses.find(c => c.id === mine[0].courseId)
    if (!course) return notify('Finish an 18-hole round first', 'Test rounds copy its course and tees.')
    const rounds = makeTestRounds(course, mine[0].teeName, user, mine[mine.length - 1].date)
    setState(s => ({ ...s, rounds: [...s.rounds, ...rounds] }))
    notify('10 test rounds added', `${course.name}, scores from 80 to 90. Open Stats to see your estimated handicap.`)
  }
  return (
    <Card style={{ gap: space.md }}>
      <Text variant="label">Testing (development only)</Text>
      <Button variant="secondary" label="Add 10 test rounds" onPress={add} />
      {count > 0 && <Button variant="danger" label={`Remove ${count} test rounds`} onPress={() => setState(s => ({ ...s, rounds: s.rounds.filter(r => !isTestRound(r)) }))} />}
    </Card>
  )
}

const DEFAULT_TEES: Tee[] = [{ name: 'Blue', rating: 72, slope: 113 }, { name: 'White', rating: 70, slope: 113 }]

export function AddCourseScreen({ navigation }: ScreenProps<'AddCourse'>) {
  const [, setState] = useStore()
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [tees, setTees] = useState(DEFAULT_TEES.map(t => ({ name: t.name, rating: String(t.rating), slope: String(t.slope) })))
  const [par, setPar] = useState<string[]>(Array(18).fill('4'))
  const [si, setSi] = useState<string[]>(Array.from({ length: 18 }, (_, i) => String(i + 1)))
  const [nine, setNine] = useState<0 | 9>(0)

  const siOk = [...si.map(Number)].sort((a, b) => a - b).every((v, i) => v === i + 1)
  const parOk = par.every(p => Number(p) >= 3 && Number(p) <= 6)
  const teesOk = tees.every(t => t.name.trim() && Number(t.rating) > 50 && Number(t.slope) >= 55 && Number(t.slope) <= 155)
  const canSave = !!name.trim() && siOk && parOk && teesOk

  const setAt = (arr: string[], set: (a: string[]) => void, i: number, v: string) => { const n = [...arr]; n[i] = v.replace(/\D/g, ''); set(n) }
  const save = () => {
    const c: CourseRecord = {
      id: uid(), name: name.trim(), location: location.trim() || 'Unknown', par: par.map(Number), si: si.map(Number),
      tees: tees.map(t => ({ name: t.name.trim(), rating: Number(t.rating), slope: Number(t.slope) })),
    }
    setState(s => ({ ...s, courses: [...s.courses, c] }))
    navigation.goBack()
  }

  return (
    <Screen header={<TopBar title="Add a course" onBack={navigation.goBack} />}>
      <TextField label="Course name" value={name} onChangeText={setName} />
      <TextField label="Location" placeholder="e.g. Dubai, UAE" value={location} onChangeText={setLocation} />

      <View style={{ gap: space.md }}>
        <Text variant="title">Tees</Text>
        {tees.map((t, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
            <TextField containerStyle={{ flex: 1.2 }} label={i === 0 ? 'Tee' : undefined} value={t.name} onChangeText={v => setTees(x => x.map((y, j) => (j === i ? { ...y, name: v } : y)))} />
            <TextField containerStyle={{ flex: 1 }} label={i === 0 ? 'Rating' : undefined} keyboardType="decimal-pad" value={t.rating} onChangeText={v => setTees(x => x.map((y, j) => (j === i ? { ...y, rating: v } : y)))} />
            <TextField containerStyle={{ flex: 1 }} label={i === 0 ? 'Slope' : undefined} keyboardType="number-pad" value={t.slope} onChangeText={v => setTees(x => x.map((y, j) => (j === i ? { ...y, slope: v } : y)))} />
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button inline variant="secondary" label="+ Add tee" onPress={() => setTees(x => [...x, { name: '', rating: '70', slope: '113' }])} />
          {tees.length > 1 && <Button inline variant="danger" label="Remove last" onPress={() => setTees(x => x.slice(0, -1))} />}
        </View>
      </View>

      <View style={{ gap: space.md }}>
        <Text variant="title">Holes</Text>
        <SegmentedControl value={nine} onChange={setNine} options={[{ value: 0, label: 'Front 9' }, { value: 9, label: 'Back 9' }]} />
        <Card style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Text variant="caption" color="textSecondary" style={{ width: 44 }}>Hole</Text>
            <Text variant="caption" color="textSecondary" style={{ flex: 1 }}>Par</Text>
            <Text variant="caption" color="textSecondary" style={{ flex: 1 }}>Stroke index</Text>
          </View>
          {Array.from({ length: 9 }, (_, k) => nine + k).map(i => (
            <View key={i} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
              <Text variant="label" style={{ width: 44 }}>{i + 1}</Text>
              <TextField containerStyle={{ flex: 1 }} keyboardType="number-pad" maxLength={1} value={par[i]} onChangeText={v => setAt(par, setPar, i, v)} accessibilityLabel={`Hole ${i + 1} par`} />
              <TextField containerStyle={{ flex: 1 }} keyboardType="number-pad" maxLength={2} value={si[i]} onChangeText={v => setAt(si, setSi, i, v)} accessibilityLabel={`Hole ${i + 1} stroke index`} />
            </View>
          ))}
        </Card>
        <Text variant="caption" color="textSecondary">
          Par {par.reduce((a, b) => a + (Number(b) || 0), 0)}
          {!siOk ? ' · Stroke indexes must use each of 1–18 once' : ''}
          {!parOk ? ' · Par must be 3–6 on every hole' : ''}
          {!teesOk ? ' · Each tee needs a name, rating and a slope of 55–155' : ''}
        </Text>
      </View>
      <Button label="Save course" disabled={!canSave} onPress={save} />
    </Screen>
  )
}
