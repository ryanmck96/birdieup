// Profile (spec 2.6) and Add course (spec 4.1: users can add courses not in the database).
import { useState } from 'react'
import { View } from 'react-native'
import { space } from '../theme'
import { Avatar, Button, Card, Screen, SegmentedControl, Text, TextField, TopBar } from '../components'
import { initialState, uid, updateMe, updateProfile, useStore, type CourseRecord, type Tee } from '../store'
import { fmtIndex, me } from '../domain'
import { confirm } from './shared'
import type { ScreenProps } from '../navigation'

export function ProfileScreen({ navigation }: ScreenProps<'Profile'>) {
  const [state, setState] = useStore()
  const user = me(state)
  const [index, setIndex] = useState(String(user.index))

  return (
    <Screen header={<TopBar title="Profile" onBack={navigation.goBack} />}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Avatar name={user.name} />
        <Text variant="title">{user.name}</Text>
        <Text variant="caption" color="textSecondary">{state.profile.email}</Text>
      </View>
      <Card style={{ gap: space.lg }}>
        <TextField label="Name" value={user.name} onChangeText={name => updateMe(setState, { name })} />
        <TextField label="Handicap index" keyboardType="numbers-and-punctuation" value={index}
          onChangeText={v => { setIndex(v); const n = Number(v.replace('+', '-')); if (v !== '' && !isNaN(n)) updateMe(setState, { index: n }) }} />
        <Text variant="caption" color="textSecondary">Currently {fmtIndex(user.index)}. Enter plus handicaps as +2.1.</Text>
        <TextField label="GHIN number" keyboardType="number-pad" value={state.profile.ghin ?? ''} onChangeText={ghin => updateProfile(setState, { ghin })} />
        <TextField label="Home club" placeholder="e.g. The Els Club, Dubai" value={state.profile.club ?? ''} onChangeText={club => updateProfile(setState, { club })} />
      </Card>
      <Button variant="secondary" label="Sign out" onPress={() => updateProfile(setState, { signedIn: false })} />
      <Button variant="danger" label="Delete all data on this phone" onPress={() => confirm('Delete every round, competition and friend on this phone?', () => setState(initialState))} />
    </Screen>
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
