// "Ways to increase your tier" list, shared by Home and the Tier screen.
import { View } from 'react-native'
import { color, radius, space } from '../theme'
import { Text } from '../components'
import type { TierTip } from '../tiers'

export function TipList({ tips }: { tips: TierTip[] }) {
  return (
    <View style={{ backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.border, overflow: 'hidden' }}>
      {tips.map((t, i) => (
        <View key={t.title} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderTopWidth: i ? 1 : 0, borderTopColor: color.divider }}>
          <View style={{ flex: 1, gap: space.xxs }}>
            <Text variant="bodyStrong">{t.title}</Text>
            <Text variant="caption" color="textSecondary">{t.detail}</Text>
          </View>
          <View style={{ backgroundColor: color.surfaceInverse, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xxs }}>
            <Text variant="captionStrong" color="textAccent">+{t.xp} XP</Text>
          </View>
        </View>
      ))}
    </View>
  )
}
