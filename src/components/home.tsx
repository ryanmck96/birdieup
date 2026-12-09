// Home building blocks: the quick action carousel and the promo cards (refer a friend, rewards).
import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { color, radius, shadow, size, space } from '../theme'
import type { IconName } from '../assets'
import { Icon, Text } from './primitives'
import { PressScale } from './motion'

export interface QuickAction { key: string; title: string; detail: string; icon: IconName; onPress: () => void; featured?: boolean }

/**
 * Glass action tiles (Figma 131:836). Two fill the screen width, as in the design; any more scroll in from the right.
 * The detail line is read out to screen readers rather than shown.
 */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  const { width } = useWindowDimensions()
  const tile = (Math.min(width, 600) - 2 * size.screenGutter - space.md) / 2
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={tile + space.md}
      style={{ marginHorizontal: -size.screenGutter }} contentContainerStyle={{ paddingHorizontal: size.screenGutter, gap: space.md }}>
      {actions.map(a => (
        <PressScale key={a.key} onPress={a.onPress} accessibilityRole="button" accessibilityLabel={`${a.title}. ${a.detail}`}
          scaleTo={0.95} style={[s.tile, { width: tile }]}>
          <Icon name={a.icon} size={size.icon.sm} tint={color.accent} />
          <Text variant="labelMedium" numberOfLines={1}>{a.title}</Text>
        </PressScale>
      ))}
    </ScrollView>
  )
}

/** Card with a heading, short copy and one action. `dark` uses the brand green, for the one card that should stand out. */
export function PromoCard({ eyebrow, title, body, action, dark, onPress }: {
  eyebrow?: string; title: string; body?: ReactNode; action?: ReactNode; dark?: boolean; onPress?: () => void
}) {
  const content = (
    <>
      <View style={{ gap: space.xs }}>
        {eyebrow && <Text variant="captionStrong" color={dark ? 'textAccent' : 'textSecondary'}>{eyebrow}</Text>}
        <Text variant="title" color={dark ? 'textInverse' : 'text'}>{title}</Text>
        {typeof body === 'string' ? <Text variant="bodySm" color={dark ? 'textInverse' : 'textSecondary'} style={dark && { opacity: 0.75 }}>{body}</Text> : body}
      </View>
      {action}
    </>
  )
  const style = [s.promo, dark && s.promoDark]
  return onPress
    ? <PressScale onPress={onPress} accessibilityRole="button" scaleTo={0.985} style={style}>{content}</PressScale>
    : <View style={style}>{content}</View>
}

const s = StyleSheet.create({
  tile: { gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: color.glass, borderWidth: 1, borderColor: color.glassBorder },
  promo: { gap: space.lg, padding: space.xl, borderRadius: radius.xl, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, boxShadow: shadow.card, overflow: 'hidden' },
  promoDark: { backgroundColor: color.surfaceInverse, borderColor: color.surfaceInverse },
})
