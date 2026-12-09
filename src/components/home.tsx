// Home building blocks: the quick action carousel and the promo cards (refer a friend, rewards).
import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { color, radius, shadow, size, space } from '../theme'
import type { IconName } from '../assets'
import { Icon, Text } from './primitives'

export interface QuickAction { key: string; title: string; detail: string; icon: IconName; onPress: () => void; featured?: boolean }

const CARD_WIDTH = 148

/** Horizontally scrolling row of action tiles. Bleeds to the screen edges so the next tile peeks in. */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={CARD_WIDTH + space.md}
      style={{ marginHorizontal: -size.screenGutter }} contentContainerStyle={{ paddingHorizontal: size.screenGutter, gap: space.md, paddingBottom: space.lg }}>
      {actions.map(a => (
        <Pressable key={a.key} onPress={a.onPress} accessibilityRole="button" accessibilityLabel={`${a.title}. ${a.detail}`}
          style={({ pressed }) => [s.tile, a.featured && s.tileFeatured, pressed && { opacity: 0.85 }]}>
          <View style={[s.iconWrap, a.featured && { backgroundColor: color.glassOnDark }]}>
            <Icon name={a.icon} size={size.icon.sm} tint={a.featured ? color.accent : color.text} />
          </View>
          <View style={{ gap: space.xxs }}>
            <Text variant="label" color={a.featured ? 'textInverse' : 'text'}>{a.title}</Text>
            <Text variant="captionRegular" color={a.featured ? 'textInverse' : 'textSecondary'} style={a.featured && { opacity: 0.7 }} numberOfLines={2}>{a.detail}</Text>
          </View>
        </Pressable>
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
    ? <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [...style, pressed && { opacity: 0.85 }]}>{content}</Pressable>
    : <View style={style}>{content}</View>
}

const s = StyleSheet.create({
  tile: { width: CARD_WIDTH, minHeight: 132, justifyContent: 'space-between', gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, boxShadow: shadow.card },
  tileFeatured: { backgroundColor: color.surfaceInverse, borderColor: color.surfaceInverse },
  iconWrap: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: color.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  promo: { gap: space.lg, padding: space.xl, borderRadius: radius.xl, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, boxShadow: shadow.card, overflow: 'hidden' },
  promoDark: { backgroundColor: color.surfaceInverse, borderColor: color.surfaceInverse },
})
