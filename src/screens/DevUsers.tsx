// Development builds only: switch to a ready-made test account for each tier, and back to your own.
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { color, radius, space, tierColor } from '../theme'
import { Button, Card, Text } from '../components'
import { today, useStore, type State } from '../store'
import { DEV_PLANS, isDevUser, makeDevUser } from '../devUsers'
import { TIERS } from '../tiers'
import { confirm } from './shared'

const BACKUP_KEY = 'birdieup:dev-backup'

export function DevUsers() {
  const [state, setState] = useStore()
  const [backup, setBackup] = useState<State | null>(null)
  useEffect(() => { AsyncStorage.getItem(BACKUP_KEY).then(raw => setBackup(raw ? JSON.parse(raw) : null)).catch(() => {}) }, [])

  const current = isDevUser(state) ? state.profile.email?.split('@')[0] : null
  const hasRealData = !isDevUser(state) && (state.profile.signedIn || state.rounds.length > 0)

  const switchTo = async (tier: keyof typeof DEV_PLANS) => {
    // Keep the real account safe the first time we leave it
    if (hasRealData) {
      await AsyncStorage.setItem(BACKUP_KEY, JSON.stringify(state))
      setBackup(state)
    }
    setState(makeDevUser(tier, today()))
  }
  const restore = async () => {
    if (!backup) return
    setState(backup)
    await AsyncStorage.removeItem(BACKUP_KEY)
    setBackup(null)
  }
  const ask = (tier: keyof typeof DEV_PLANS) => (hasRealData && backup
    // An older backup exists and the phone now has a different real account: don't lose either silently
    ? confirm('Replace the saved backup with the account on this phone?', () => switchTo(tier), 'Replace')
    : switchTo(tier))

  return (
    <Card style={{ gap: space.md }}>
      <Text variant="label">Test users (development only)</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {TIERS.map(t => {
          const on = current === t.id
          return (
            <Pressable key={t.id} onPress={() => ask(t.id)} accessibilityRole="button" accessibilityState={{ selected: on }}
              accessibilityLabel={`Sign in as the ${t.name} test user, ${DEV_PLANS[t.id].rounds} rounds`}
              style={({ pressed }) => [{
                flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md,
                borderRadius: radius.md, borderWidth: on ? 2 : 1, borderColor: on ? tierColor[t.id] : color.border, backgroundColor: color.surface,
              }, pressed && { opacity: 0.7 }]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tierColor[t.id] }} />
              <View>
                <Text variant="labelMedium">{t.name}</Text>
                <Text variant="micro" color="textSecondary">{DEV_PLANS[t.id].rounds} rounds</Text>
              </View>
            </Pressable>
          )
        })}
      </View>
      {backup && (
        <Button variant="secondary" label={`Back to ${backup.players.find(p => p.me)?.name ?? 'my account'}`} onPress={restore} />
      )}
      <Text variant="caption" color="textSecondary">
        Each test user replaces the data on this phone. Your own account is saved first, and a button appears here to bring it back.
      </Text>
    </Card>
  )
}
