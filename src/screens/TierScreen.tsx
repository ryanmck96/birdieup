// Tier program detail (spec 7): current tier, quickest ways to earn, every tier's perks and recent XP.
import { View } from 'react-native'
import { color, radius, space, tierColor } from '../theme'
import { Card, ListRow, Screen, Text, TierBadge, TierCard, TopBar } from '../components'
import { useStore } from '../store'
import { fmtDate, me, playedRounds, playerTier } from '../domain'
import { STREAK_WEEKS, TIERS, XP, tierTips } from '../tiers'
import type { ScreenProps } from '../navigation'
import { TipList } from './TierTips'

export function TierScreen({ navigation }: ScreenProps<'Tier'>) {
  const [state] = useStore()
  const user = me(state)
  const status = playerTier(user.id, state)
  const tips = tierTips(playedRounds(user.id, state), new Date().toISOString().slice(0, 10), 5)

  return (
    <Screen header={<TopBar title="Your tier" onBack={navigation.goBack} />}>
      <TierCard status={status} />

      <View style={{ gap: space.md }}>
        <Text variant="heading">Quickest ways to earn XP</Text>
        <TipList tips={tips} />
      </View>

      <View style={{ gap: space.md }}>
        <Text variant="heading">Tiers</Text>
        {TIERS.map(t => {
          const current = t.id === status.tier.id
          return (
            <Card key={t.id} style={[{ gap: space.md }, current && { borderWidth: 2, borderColor: tierColor[t.id] }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <TierBadge tier={t} />
                <Text variant="caption" color="textSecondary">{current ? 'Your tier' : t.min ? `${t.min} XP` : 'Everyone starts here'}</Text>
              </View>
              <View style={{ gap: space.xs }}>
                {t.perks.map(p => <Text key={p} variant="bodySm" color="textSecondary">• {p}</Text>)}
              </View>
            </Card>
          )
        })}
        <Text variant="caption" color="textSecondary">Perks above Par arrive with competitions and rewards.</Text>
      </View>

      <View style={{ gap: space.md }}>
        <Text variant="heading">How XP works</Text>
        <View style={{ backgroundColor: color.surfaceSunken, borderRadius: radius.md, padding: space.lg, gap: space.sm }}>
          {[
            ['Each finished round', XP.round],
            ['Each new course', XP.newCourse],
            ['First birdie, eagle or hole in one', XP.milestone],
            ['New personal best', XP.milestone],
            ['Handicap down a whole number', XP.milestone],
            [`Every ${STREAK_WEEKS} weeks in a row with a round`, XP.streak],
          ].map(([label, xp]) => (
            <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
              <Text variant="bodySm" style={{ flex: 1 }}>{label}</Text>
              <Text variant="label">+{xp}</Text>
            </View>
          ))}
          <Text variant="caption" color="textSecondary">XP counts for 3 months. Verified rounds, competitions and inviting friends will earn more once they arrive.</Text>
        </View>
      </View>

      <View style={{ gap: space.md }}>
        <Text variant="heading">Recent XP</Text>
        {status.recent.length === 0 && <Text variant="bodySm" color="textSecondary">Finish a round to earn your first XP.</Text>}
        <View>
          {status.recent.slice(0, 15).map((e, i, arr) => (
            <ListRow key={`${e.roundId}-${e.label}`} title={e.label} subtitle={`${fmtDate(e.date)} · counts until ${fmtDate(e.expires)}`}
              trailing={<Text variant="label">+{e.xp}</Text>} divider={i < arr.length - 1} />
          ))}
        </View>
      </View>
    </Screen>
  )
}
