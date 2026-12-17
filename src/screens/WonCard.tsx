// "You won!" card for prizes from closed months that the player hasn't claimed yet. Shown on Home and at the top of Rewards.
import { View } from 'react-native'
import { color, radius, space } from '../theme'
import { PressScale, Text } from '../components'
import { monthLabel, ordinal, type Win } from '../domain'

export function WonCard({ win, onPress }: { win: Win; onPress: () => void }) {
  const { prize, position } = win
  return (
    <PressScale onPress={onPress} scaleTo={0.985} accessibilityRole="button"
      accessibilityLabel={`You won! You finished ${ordinal(position)} in ${monthLabel(prize.month)}. Claim your ${prize.title}`}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.xl, borderRadius: radius.xl,
        backgroundColor: color.surfaceInverse, borderWidth: 1, borderColor: color.accent,
      }}>
      <Text variant="displayLg">🏆</Text>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text variant="displaySm" color="textAccent">You won</Text>
        <Text variant="label" color="textInverse">{prize.title}</Text>
        <Text variant="caption" color="textSecondary">{ordinal(position)} place, {monthLabel(prize.month)}</Text>
        <Text variant="label" color="textAccent">Claim your prize ›</Text>
      </View>
    </PressScale>
  )
}
