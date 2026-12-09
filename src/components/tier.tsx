// Tier program UI (spec 7.3: tier badge and progress bar on the profile and leaderboard).
import { useEffect, useRef, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Image } from 'expo-image'
import { color, motion, radius, space, tierColor, tierPill } from '../theme'
import { images } from '../assets'
import { fmtDate } from '../domain'
import type { Tier, TierStatus } from '../tiers'
import { Icon, Text } from './primitives'
import { Card } from './surfaces'

const tierArt = { par: images.tierPar, birdie: images.tierBirdie, eagle: images.tierEagle, albatross: images.tierAlbatross } as const

/** Glossy tier pill: the tier's badge artwork and name on its own colour (Figma 131:885). Pass `onPress` to make it a button. */
export function TierBadge({ tier, size = 'md', onPress, align = 'flex-start' }: { tier: Tier; size?: 'sm' | 'md'; onPress?: () => void; align?: 'flex-start' | 'center' | 'flex-end' }) {
  const sm = size === 'sm'
  const body = (
    <LinearGradient colors={tierPill[tier.id]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[s.badge, sm && s.badgeSm]}>
      <Image source={tierArt[tier.id]} contentFit="contain" style={sm ? { width: 11, height: 13 } : { width: 16, height: 18 }} />
      <Text variant={sm ? 'micro' : 'labelMedium'} color="textInverse">{tier.name}</Text>
    </LinearGradient>
  )
  return onPress
    ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${tier.name} tier. Open tier details`} hitSlop={6}
        style={({ pressed }) => [{ alignSelf: align }, pressed && { opacity: 0.8 }]}>{body}</Pressable>
    : <View accessible accessibilityLabel={`${tier.name} tier`} style={{ alignSelf: align }}>{body}</View>
}

/** Coloured ring around an avatar from Birdie up (spec 7.1: Birdie's "tier ring"). Par shows the avatar as it is. */
export function TierRing({ tier, children, width = 2 }: { tier: Tier; children: ReactNode; width?: number }) {
  if (tier.id === 'par') return <>{children}</>
  return <View style={{ borderRadius: radius.pill, borderWidth: width, borderColor: tierColor[tier.id], padding: width }}>{children}</View>
}

export function ProgressBar({ value, fill = color.primary, label }: { value: number; fill?: string; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  // Fills from empty on first show, then eases between values. Width is a layout prop, so this stays on the JS driver.
  const w = useRef(new Animated.Value(0)).current
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (reduce) w.setValue(pct)
      else Animated.timing(w, { toValue: pct, duration: motion.slow * 2, delay: motion.base, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start()
    })
  }, [pct])
  const width = w.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] })
  return (
    <View style={s.track} accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
      <Animated.View style={[s.fill, { width, backgroundColor: fill }]} />
    </View>
  )
}

/** Current tier, XP over the last 3 months and progress to the next tier, with a warning before a drop. */
export function TierCard({ status, onPress }: { status: TierStatus; onPress?: () => void }) {
  const { tier, next, xp, progress, dropWarning } = status
  const toNext = next ? next.min - xp : 0
  return (
    <Card style={{ gap: space.md }} onPress={onPress}>
      <View style={s.row}>
        <View style={{ gap: space.xs }}>
          <Text variant="caption" color="textSecondary">Your tier</Text>
          <TierBadge tier={tier} />
        </View>
        <View style={{ alignItems: 'flex-end', gap: space.xxs }}>
          <Text variant="displaySm">{xp}</Text>
          <Text variant="caption" color="textSecondary">XP, last 3 months</Text>
        </View>
      </View>
      <ProgressBar value={progress} fill={tierColor[next?.id ?? tier.id]} label={next ? `${toNext} XP to ${next.name}` : 'Top tier reached'} />
      <Text variant="bodySm" color="textSecondary">
        {next ? <><Text variant="label">{toNext} XP</Text> to {next.name}</> : 'You have reached the top tier. Keep playing to stay here.'}
      </Text>
      {next && <Text variant="caption" color="textSecondary">At {next.name}: {next.perks[0]}</Text>}
      {dropWarning && (
        <View style={s.warning}>
          <Text variant="bodySm">
            Some XP expires on {fmtDate(dropWarning.by)}. Earn {dropWarning.needed} XP before then to stay {tier.name}.
          </Text>
        </View>
      )}
    </Card>
  )
}

/** Slim tier summary for the dark Home header; opens the Tier screen. */
export function TierStrip({ status, onPress }: { status: TierStatus; onPress: () => void }) {
  const { tier, next, xp, progress } = status
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={`${tier.name} tier, ${xp} XP. ${next ? `${next.min - xp} XP to ${next.name}.` : 'Top tier.'} Open tier details`}
      style={({ pressed }) => [s.strip, pressed && { opacity: 0.8 }]}>
      <View style={[s.dot, { backgroundColor: tierColor[tier.id] }]} />
      <View style={{ flex: 1, gap: space.xs }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="captionStrong" color="textInverse">{tier.name} tier · {xp} XP</Text>
          <Text variant="caption" color="textInverse" style={{ opacity: 0.6 }}>{next ? `${next.min - xp} to ${next.name}` : 'Top tier'}</Text>
        </View>
        <View style={[s.track, s.trackDark]}>
          <View style={[s.fill, { width: `${Math.min(1, progress) * 100}%`, backgroundColor: tierColor[next?.id ?? tier.id] }]} />
        </View>
      </View>
      <Icon name="caretRight" size={14} tint={color.textInverse} />
    </Pressable>
  )
}

const s = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.glassOnDark, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  trackDark: { height: 4, backgroundColor: 'rgba(246, 252, 246, 0.12)' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)', borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: space.xxs, overflow: 'hidden' },
  badgeSm: { gap: space.xxs, paddingHorizontal: space.xs, paddingVertical: 2 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotSm: { width: 6, height: 6, borderRadius: 3 },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: color.surfaceMuted, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  warning: { backgroundColor: color.warningSurface, borderRadius: radius.md, padding: space.md },
})
