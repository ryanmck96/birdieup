// Brand-level components built from the primitives: app header, handicap card, tab bar, feed card.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native'
import { Image, type ImageProps } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, motion, radius, shadow, size, space, tee as teeColors, type AvatarTint } from '../theme'
import { images, type IconName } from '../assets'
import { Dot, Icon, Location, Text } from './primitives'
import { IconButton } from './controls'
import { Avatar, Panel, StatRow } from './surfaces'
import { Pop, PressScale } from './motion'

// ---------- Logo & topo texture ----------

export const Logo = ({ height = 24 }: { height?: number }) => (
  <Image source={images.logo} style={{ height, width: height * (133.3 / 24) }} contentFit="contain" accessibilityLabel="BirdieUp" />
)

/** Contour-line texture used behind dark brand surfaces. */
export function Topo({ variant = 'header', style }: { variant?: 'header' | 'auth'; style?: StyleProp<ViewStyle> }) {
  if (variant === 'auth') {
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
        <Image source={images.topoAuth} contentFit="cover" style={StyleSheet.absoluteFill} />
      </View>
    )
  }
  // In Figma the header texture is a 331×475 vector rotated 90°.
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center' }, style]}>
      <View style={{ width: 475, height: 331, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={images.topoHeader} contentFit="fill" style={{ width: 331, height: 475, transform: [{ rotate: '90deg' }] }} />
      </View>
    </View>
  )
}

// ---------- App header + handicap card ----------

export interface HandicapSummary {
  index: number | string
  member?: { label: string; value: string }
  club?: string
  rounds: number | string
  best: number | string
  avg: number | string
}

export interface HeaderMeasure { height: number; range: number }

/**
 * Home's brand header. It floats over the scroll view and follows the scroll position on the native driver:
 * the whole header slides up by the scroll distance (up to `range`) while the logo bar is pushed back down so it
 * stays put. The full handicap card and `footer` fade out as they go, and a compact handicap row fades in at the
 * bottom edge. Nothing re-lays out while scrolling, so there is no feedback loop and no jump.
 * `onMeasure` reports the full height (pad the scroll content by it) and the collapse distance.
 */
export function AppHeader({ onProfile, photo, handicap, footer, scrollY, onMeasure }: {
  onProfile: () => void; photo?: string; handicap: HandicapSummary; footer?: ReactNode
  scrollY: Animated.Value; onMeasure?: (m: HeaderMeasure) => void
}) {
  const insets = useSafeAreaInsets()
  const [m, setM] = useState({ total: 0, bar: 0, compact: 0 })
  const range = Math.max(1, m.total - m.bar - m.compact - 2 * space.lg)

  useEffect(() => { if (m.total) onMeasure?.({ height: m.total, range }) }, [m.total, range])

  const shift = scrollY.interpolate({ inputRange: [0, range], outputRange: [0, range], extrapolate: 'clamp' })
  const lift = Animated.multiply(shift, -1)
  const fullOpacity = scrollY.interpolate({ inputRange: [0, range * 0.6], outputRange: [1, 0], extrapolate: 'clamp' })
  const fullScale = scrollY.interpolate({ inputRange: [0, range], outputRange: [1, 0.94], extrapolate: 'clamp' })
  const compactOpacity = scrollY.interpolate({ inputRange: [range * 0.55, range], outputRange: [0, 1], extrapolate: 'clamp' })
  const compactRise = scrollY.interpolate({ inputRange: [range * 0.55, range], outputRange: [6, 0], extrapolate: 'clamp' })

  const set = (k: keyof typeof m) => (e: LayoutChangeEvent) => {
    const v = Math.round(e.nativeEvent.layout.height)
    setM(prev => (prev[k] === v ? prev : { ...prev, [k]: v }))
  }

  return (
    <Animated.View onLayout={set('total')} style={[s.header, { transform: [{ translateY: lift }] }]}>
      <Topo />
      <Animated.View style={{ opacity: fullOpacity, transform: [{ scale: fullScale }], marginTop: m.bar, padding: space.lg, gap: space.md }}>
        <HandicapCard {...handicap} />
        {footer}
      </Animated.View>
      <Animated.View pointerEvents="none" style={[s.compactWrap, { opacity: compactOpacity, transform: [{ translateY: compactRise }] }]}>
        <View onLayout={set('compact')} style={[s.hcCard, s.hcCollapsed]}>
          <Text variant="label" color="textInverse">Your handicap</Text>
          <Text variant="displaySm" color="textAccent">{handicap.index}</Text>
        </View>
      </Animated.View>
      {/* Drawn last so it sits over the fading card; carries its own texture so it matches the header behind it. */}
      <Animated.View onLayout={set('bar')} style={[s.barLayer, { paddingTop: insets.top, transform: [{ translateY: shift }] }]}>
        <Topo />
        <View style={s.headerBar}>
          <Logo />
          {photo
            ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={onProfile} hitSlop={10}>
                <Image source={photo} contentFit="cover" style={s.headerPhoto} />
              </Pressable>
            )
            : <IconButton icon="user" label="Profile" size={size.icon.xs} framed onPress={onProfile} />}
        </View>
      </Animated.View>
    </Animated.View>
  )
}

export function HandicapCard({ index, member, club, rounds, best, avg }: HandicapSummary) {
  return (
    <View style={[s.hcCard, { gap: space.xl }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ gap: space.lg }}>
          <Text variant="label" color="textInverse">Your handicap</Text>
          <Text variant="displayXl" color="textAccent" accessibilityLabel={`Handicap index ${index}`}>{index}</Text>
        </View>
        <View style={{ gap: space.lg, alignItems: 'flex-end', flexShrink: 1 }}>
          {member ? <Meta label={`${member.label}:`} value={member.value} /> : null}
          {club ? <Meta label="Member of" value={club} /> : null}
        </View>
      </View>
      <StatRow tone="dark" stats={[{ label: 'Rounds', value: rounds }, { label: 'Best', value: best }, { label: 'Avg', value: avg }]} />
    </View>
  )
}

const Meta = ({ label, value }: { label: string; value: string }) => (
  <View style={{ gap: space.sm, alignItems: 'flex-end' }}>
    <Text variant="captionStrong" color="textInverse" style={{ opacity: 0.5 }}>{label}</Text>
    <Text variant="captionRegular" color="textInverse" align="right">{value}</Text>
  </View>
)

// ---------- Photo carousel ----------

/**
 * Endless, slowly drifting row of tilted photo cards (splash screen).
 * The list is rendered twice and the row slides left by one full set, then loops, so there is no visible jump.
 * Runs on the native driver; stays still when the user has Reduce Motion on.
 */
export function PhotoCarousel({ photos, cardWidth = 175, cardHeight = 209, gap = 20, pxPerSecond = 22 }: {
  photos: ImageProps["source"][]; cardWidth?: number; cardHeight?: number; gap?: number; pxPerSecond?: number
}) {
  const x = useRef(new Animated.Value(0)).current
  const [still, setStill] = useState(false)
  const setWidth = photos.length * (cardWidth + gap)

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill)
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill)
    return () => sub.remove()
  }, [])

  useEffect(() => {
    if (still) { x.setValue(-(cardWidth + gap) / 2); return }
    const loop = Animated.loop(Animated.timing(x, {
      toValue: -setWidth, duration: (setWidth / pxPerSecond) * 1000, easing: Easing.linear, useNativeDriver: true,
    }))
    x.setValue(0)
    loop.start()
    return () => loop.stop()
  }, [still, setWidth, pxPerSecond])

  return (
    <View style={{ width: '100%', height: cardHeight + 16, justifyContent: 'center', overflow: 'hidden' }}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ flexDirection: 'row', gap, paddingLeft: gap / 2, transform: [{ translateX: x }] }}>
        {[...photos, ...photos].map((src, i) => (
          <View key={i} style={[s.photoCard, { width: cardWidth, height: cardHeight, transform: [{ rotate: i % 2 ? '1.5deg' : '-1.5deg' }] }]}>
            <Image source={src} contentFit="cover" style={StyleSheet.absoluteFill} />
          </View>
        ))}
      </Animated.View>
    </View>
  )
}

// ---------- Tab bar ----------

// Play and the bump share a centre, so the white ring between them is even all the way round.
const PLAY_RING = 6
const BUMP_STROKE = 1
const BUMP = size.tabBarPlay + 2 * (PLAY_RING + BUMP_STROKE)
/** How far the bump rises above the bar. */
const TAB_BUMP_RISE = 11

export interface TabItem { key: string; label: string; icon: IconName; focused: boolean; onPress: () => void }

/** Bottom bar with the raised Play button in the middle. Two tabs either side. */
export function TabBar({ left, right, onPlay }: { left: TabItem[]; right: TabItem[]; onPlay: () => void }) {
  const insets = useSafeAreaInsets()
  const tab = ({ key, ...t }: TabItem) => <Tab key={key} {...t} />
  return (
    <View style={s.tabWrap} pointerEvents="box-none">
      <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        {left.map(tab)}
        <View style={s.playSlot} />
        {right.map(tab)}
      </View>
      {/* Drawn over the bar and cut off just below its top line, so the line stops at the bump and the two read as one outline. */}
      <View style={s.tabBumpClip} pointerEvents="none"><View style={s.tabBump} /></View>
      {/* Lives inside tabWrap (not overflowing the bar) so the whole circle is tappable on Android. */}
      <View style={s.playLayer} pointerEvents="box-none">
        <PressScale onPress={onPlay} accessibilityRole="button" accessibilityLabel="Play a round" scaleTo={0.92} style={s.play}>
          <Icon name="tabPlay" size={size.icon.lg} />
          <Text variant="caption" color="textAccent" numberOfLines={1}>Play</Text>
        </PressScale>
      </View>
    </View>
  )
}

/** Tab that fades up to full strength and lifts its icon a touch when it becomes the current tab. */
function Tab({ label, icon, focused, onPress }: Omit<TabItem, 'key'>) {
  const on = useRef(new Animated.Value(focused ? 1 : 0)).current
  useEffect(() => {
    Animated.timing(on, { toValue: focused ? 1 : 0, duration: motion.base, easing: Easing.out(Easing.quad), useNativeDriver: true }).start()
  }, [focused])
  const opacity = on.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] })
  const translateY = on.interpolate({ inputRange: [0, 1], outputRange: [0, -2] })
  return (
    <PressScale onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label} scaleTo={0.92} style={s.tab}>
      <Animated.View style={{ alignItems: 'center', gap: space.xxs, opacity }}>
        <Animated.View style={{ transform: [{ translateY }] }}><Icon name={icon} size={size.icon.md} /></Animated.View>
        <Text variant="caption" numberOfLines={1}>{label}</Text>
      </Animated.View>
    </PressScale>
  )
}

// ---------- Feed card ----------

export interface RoundFeedCardProps {
  playerName: string
  playerPhoto?: string
  playerTint?: AvatarTint
  playerIndex: number | string
  course: string
  location: string
  teeName: string
  date: string
  stats: { label: string; value: string | number }[]
  photo?: boolean
  likes: number
  liked: boolean
  comments: number
  latestComment?: CommentProps
  onPress: () => void
  onLike: () => void
}

const teeTint = (tee: string) => teeColors[tee.toLowerCase() as keyof typeof teeColors] ?? color.textSecondary

export function RoundFeedCard(p: RoundFeedCardProps) {
  const statsHeader = (inverse: boolean) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text variant="label" color={inverse ? 'textInverse' : 'text'}>Round Stats</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs }}>
        <Text variant="label" color={inverse ? 'textInverse' : 'textLink'}>Scorecard</Text>
        <Icon name={inverse ? 'scorecardLight' : 'scorecard'} size={size.icon.xs} />
      </View>
    </View>
  )
  return (
    // The card body and the like button are sibling pressables: nesting buttons is invalid on web and confuses screen readers.
    <View style={s.feedCard}>
     <PressScale onPress={p.onPress} accessibilityRole="button" accessibilityLabel={`${p.playerName}'s round at ${p.course}`} scaleTo={0.99}>
      <View style={{ flexDirection: 'row', gap: space.md, padding: space.lg }}>
        <Avatar name={p.playerName} photo={p.playerPhoto} tint={p.playerTint} />
        <View style={{ gap: space.md, flexShrink: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Text variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>{p.playerName}</Text>
            <Dot />
            <Text variant="label">{p.playerIndex}</Text>
          </View>
          <View style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
              <Text variant="caption" color="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>{p.course}</Text>
              <Dot />
              <Text variant="caption" style={{ color: teeTint(p.teeName) === color.textSecondary ? color.textSecondary : teeTint(p.teeName) }}>{p.teeName}</Text>
            </View>
            <Location text={p.location} />
          </View>
        </View>
        <Text variant="caption" color="textSecondary" align="right" style={{ flex: 1 }}>{p.date}</Text>
      </View>

      <View style={{ paddingHorizontal: space.sm }}>
        {p.photo ? (
          <View style={s.photoPanel}>
            <Image source={images.roundPhoto} contentFit="cover" style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.5)']} locations={[0.434, 1]} style={StyleSheet.absoluteFill} />
            {statsHeader(true)}
            <StatRow tone="photo" stats={p.stats} />
          </View>
        ) : (
          <Panel>
            {statsHeader(false)}
            <StatRow stats={p.stats} />
          </Panel>
        )}
      </View>
     </PressScale>
      <View style={{ paddingHorizontal: space.sm, paddingBottom: space.sm, paddingTop: space.xxs, gap: space.xxs }}>
        <View style={{ flexDirection: 'row', gap: space.md, padding: space.sm }}>
          <Pressable onPress={p.onLike} hitSlop={8} accessibilityRole="button" accessibilityLabel={p.liked ? 'Unlike' : 'Like'} accessibilityState={{ selected: p.liked }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs }}>
            <Pop trigger={p.liked}><Icon name="thumbsUp" size={size.icon.xs} tint={p.liked ? color.success : undefined} /></Pop>
            <Text variant="caption" color={p.liked ? 'success' : 'text'}>{p.likes}</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs }}>
            <Icon name="comment" size={size.icon.xs} />
            <Text variant="caption">{p.comments}</Text>
          </View>
        </View>
        {p.latestComment && <Pressable onPress={p.onPress} accessibilityRole="button" accessibilityLabel="Open comments"><CommentBubble {...p.latestComment} /></Pressable>}
      </View>
    </View>
  )
}

export interface CommentProps { author: string; photo?: string; tint?: AvatarTint; text: string; ago: string }

export function CommentBubble({ author, photo, tint, text, ago }: CommentProps) {
  return (
    <View style={s.comment}>
      <Avatar name={author} photo={photo} tint={tint} size="sm" tone="info" />
      <View style={{ flex: 1, gap: space.sm }}>
        <Text variant="captionStrong">{author}</Text>
        <Text variant="bodySm">{text}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text variant="micro" color="textSecondary">{ago}</Text>
        <Icon name="more" size={size.icon.xs} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  header: {
    backgroundColor: color.surfaceInverse, borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl,
    boxShadow: shadow.header, overflow: 'hidden', zIndex: 2, position: 'absolute', top: 0, left: 0, right: 0,
  },
  barLayer: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', backgroundColor: color.surfaceInverse },
  compactWrap: { position: 'absolute', left: space.lg, right: space.lg, bottom: space.lg },
  headerBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xxl, paddingVertical: space.sm },
  headerPhoto: { width: size.icon.lg, height: size.icon.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: color.surface },
  hcCard: { backgroundColor: color.surfaceInverseDeep, borderRadius: radius.xl, padding: space.xl, overflow: 'hidden' },
  hcCollapsed: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.md },
  photoCard: { borderRadius: radius.lg, borderWidth: 2, borderColor: color.bg, overflow: 'hidden', backgroundColor: color.surface },
  // Bump and Play are centred by the wrapper; tabs share the remaining width equally so it works on any screen width.
  tabWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  tabBumpClip: { position: 'absolute', top: 0, width: BUMP, height: TAB_BUMP_RISE + BUMP_STROKE, overflow: 'hidden' },
  tabBump: {
    width: BUMP, height: BUMP, borderRadius: BUMP / 2,
    backgroundColor: color.surface, borderWidth: BUMP_STROKE, borderColor: color.tabBarBorder,
  },
  tabBar: {
    marginTop: TAB_BUMP_RISE, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: color.surface, borderWidth: 1, borderBottomWidth: 0, borderColor: color.tabBarBorder,
    borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingTop: space.lg, paddingHorizontal: space.sm,
  },
  tab: { flex: 1, alignItems: 'center', gap: space.xxs, paddingVertical: space.xs },
  playSlot: { width: size.tabBarPlay + space.lg },
  playLayer: { position: 'absolute', top: PLAY_RING + BUMP_STROKE, left: 0, right: 0, alignItems: 'center' },
  play: {
    width: size.tabBarPlay, height: size.tabBarPlay, borderRadius: size.tabBarPlay / 2,
    backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center', gap: space.xxs,
  },
  feedCard: { backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.border, boxShadow: shadow.card, overflow: 'hidden' },
  photoPanel: { height: 297, borderRadius: radius.md, overflow: 'hidden', padding: space.lg, gap: space.md, justifyContent: 'flex-end', backgroundColor: color.surfaceSunken },
  comment: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, padding: space.sm, backgroundColor: color.surface, borderRadius: radius.md },
})
