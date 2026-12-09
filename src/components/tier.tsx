// Tier program UI (spec 7.3: tier badge and progress bar on the profile and leaderboard).
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { color, radius, space, tierColor } from '../theme'
import { fmtDate } from '../domain'
import type { Tier, TierStatus } from '../tiers'
import { Text } from './primitives'
import { Card } from './surfaces'

/** Pill with the tier's colour dot and name. */
export function TierBadge({ tier, size = 'md' }: { tier: Tier; size?: 'sm' | 'md' }) {
  const sm = size === 'sm'
  return (
    <View style={[s.badge, sm && s.badgeSm, { borderColor: tierColor[tier.id] }]} accessibilityLabel={`${tier.name} tier`}>
      <View style={[s.dot, sm && s.dotSm, { backgroundColor: tierColor[tier.id] }]} />
      <Text variant={sm ? 'micro' : 'captionStrong'}>{tier.name}</Text>
    </View>
  )
}

/** Coloured ring around an avatar from Birdie up (spec 7.1: Birdie's "tier ring"). Par shows the avatar as it is. */
export function TierRing({ tier, children, width = 2 }: { tier: Tier; children: ReactNode; width?: number }) {
  if (tier.id === 'par') return <>{children}</>
  return <View style={{ borderRadius: radius.pill, borderWidth: width, borderColor: tierColor[tier.id], padding: width }}>{children}</View>
}

export function ProgressBar({ value, fill = color.primary, label }: { value: number; fill?: string; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <View style={s.track} accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
      <View style={[s.fill, { width: `${pct}%`, backgroundColor: fill }]} />
    </View>
  )
}

/** Current tier, XP over the last 3 months and progress to the next tier, with a warning before a drop. */
export function TierCard({ status }: { status: TierStatus }) {
  const { tier, next, xp, progress, dropWarning } = status
  const toNext = next ? next.min - xp : 0
  return (
    <Card style={{ gap: space.md }}>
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

const s = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: space.xs, alignSelf: 'flex-start', borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xxs, backgroundColor: color.surface },
  badgeSm: { gap: space.xxs, borderWidth: 1, paddingHorizontal: space.xs, paddingVertical: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotSm: { width: 6, height: 6, borderRadius: 3 },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: color.surfaceMuted, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  warning: { backgroundColor: color.warningSurface, borderRadius: radius.md, padding: space.md },
})
