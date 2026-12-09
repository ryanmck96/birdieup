// Containers and data display: Card, Panel, StatTile, Avatar, ListRow, SectionHeader, BottomSheet, Screen.
import type { ReactNode } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View, KeyboardAvoidingView, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { avatarTint, color, radius, shadow, size, space, palette, type AvatarTint } from '../theme'
import { Icon, Text } from './primitives'
import { IconButton, LinkButton } from './controls'
import { PressScale } from './motion'
import type { IconName } from '../assets'

// ---------- Card / Panel ----------

export function Card({ children, onPress, style, padded = true }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const st = [s.card, padded && { padding: space.lg }, style]
  return onPress
    ? <PressScale accessibilityRole="button" onPress={onPress} scaleTo={0.985} style={st}>{children}</PressScale>
    : <View style={st}>{children}</View>
}

/** Recessed panel inside a card ("Round Stats" block). */
export const Panel = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[s.panel, style]}>{children}</View>
)

// ---------- Stat tiles ----------

export type StatTone = 'light' | 'dark' | 'photo'

export function StatTile({ label, value, tone = 'light', compact }: { label: string; value: string | number; tone?: StatTone; compact?: boolean }) {
  const bg = tone === 'light' ? color.surfaceMuted : tone === 'dark' ? color.glassOnDark : color.glassOnPhoto
  const fg = tone === 'light' ? 'text' : 'textInverse'
  return (
    <View style={[s.tile, { backgroundColor: bg }]} accessible accessibilityLabel={`${label} ${value}`}>
      <Text variant="caption" color={fg} align="center">{label}</Text>
      <Text variant={compact ? 'displayXxs' : 'displaySm'} color={fg} align="center">{value}</Text>
    </View>
  )
}

export const StatRow = ({ stats, tone, compact }: { stats: { label: string; value: string | number }[]; tone?: StatTone; compact?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: space.sm }}>
    {stats.map(st => <StatTile key={st.label} {...st} tone={tone} compact={compact} />)}
  </View>
)

// ---------- Avatar ----------

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('') || '?'

/** Photo if there is one, otherwise initials on the player's colour. `tone` is the fallback colour. */
export function Avatar({ name, photo, tint, size: sz = 'md', tone = 'primary' }: {
  name: string; photo?: string; tint?: AvatarTint; size?: 'sm' | 'md' | 'lg'; tone?: 'primary' | 'info'
}) {
  const d = size.avatar[sz]
  if (photo) return <Image source={photo} contentFit="cover" style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: color.surfaceMuted }} accessibilityLabel={name} />
  return (
    <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: tint ? avatarTint[tint] : tone === 'info' ? color.info : color.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text variant={sz === 'lg' ? 'displayMd' : sz === 'md' ? 'labelMedium' : 'micro'} color="onPrimary" style={sz === 'sm' ? { fontSize: 8.4 } : undefined}>{initials(name)}</Text>
    </View>
  )
}

// ---------- List rows ----------

export interface ListRowProps {
  title: string
  subtitle?: ReactNode
  trailing?: ReactNode
  leading?: ReactNode
  onPress?: () => void
  divider?: boolean
  selected?: boolean
}

/** Row used in course, tee and player lists. 16pt vertical padding, hairline divider. */
export function ListRow({ title, subtitle, trailing, leading, onPress, divider = true, selected }: ListRowProps) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={selected != null ? { selected } : undefined}
      style={({ pressed }) => [s.row, divider && s.rowDivider, pressed && { opacity: 0.6 }]}
    >
      {leading}
      <View style={{ flex: 1, gap: space.md }}>
        <Text variant="bodyStrong" numberOfLines={1}>{title}</Text>
        {typeof subtitle === 'string' ? <Text variant="caption" color="textSecondary">{subtitle}</Text> : subtitle}
      </View>
      {typeof trailing === 'string' ? <Text variant="labelMedium" color="textTertiary">{trailing}</Text> : trailing}
    </Pressable>
  )
}

export function SectionHeader({ title, icon, actionLabel = 'View all', onAction }: { title: string; icon?: IconName; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        {icon && <Icon name={icon} size={18} />}
        <Text variant="title">{title}</Text>
      </View>
      {onAction && <LinkButton label={actionLabel} onPress={onAction} chevron />}
    </View>
  )
}

// ---------- BottomSheet ----------

export interface BottomSheetProps {
  visible: boolean
  title: string
  onClose: () => void
  onBack?: () => void
  children: ReactNode
  footer?: ReactNode
}

/** Modal sheet from the "Select course" / "Round setup" designs. */
export function BottomSheet({ visible, title, onClose, onBack, children, footer }: BottomSheetProps) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onBack ?? onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={s.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close sheet" />
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, space.xxxl), maxHeight: '92%' }]}>
          <View style={s.handle} />
          <View style={s.sheetHeader}>
            <View style={s.sheetHeaderSide}>{onBack && <IconButton icon="back" label="Back" onPress={onBack} />}</View>
            <Text variant="title" align="center" style={{ flex: 1 }}>{title}</Text>
            <View style={[s.sheetHeaderSide, { alignItems: 'flex-end' }]}><IconButton icon="close" label="Close" onPress={onClose} /></View>
          </View>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.xxxl, paddingBottom: space.xxs }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

// ---------- Screen ----------

/** Standard scrolling screen with the mint background and gutters. */
export function Screen({ children, header, padded = true, contentStyle, bottomInset = 0 }: {
  children: ReactNode; header?: ReactNode; padded?: boolean; contentStyle?: StyleProp<ViewStyle>; bottomInset?: number
}) {
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.bg }}>
      {header}
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[padded && { padding: size.screenGutter, gap: space.xl }, { paddingBottom: space.huge + bottomInset }, contentStyle]}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** Simple top bar for pushed screens: back, title, optional right action. */
export function TopBar({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[s.topBar, { paddingTop: insets.top + space.sm }]}>
      <View style={s.sheetHeaderSide}>{onBack && <IconButton icon="back" label="Back" onPress={onBack} />}</View>
      <Text variant="title" align="center" style={{ flex: 1 }} numberOfLines={1}>{title}</Text>
      <View style={[s.sheetHeaderSide, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  )
}

const s = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.border, boxShadow: shadow.card, overflow: 'hidden' },
  panel: { backgroundColor: color.surfaceSunken, borderRadius: radius.md, padding: space.lg, gap: space.md },
  tile: { flex: 1, borderRadius: radius.sm, padding: space.md, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingVertical: space.lg },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: color.divider },
  overlay: { flex: 1, backgroundColor: color.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderWidth: 1, borderBottomWidth: 0, borderColor: color.border,
    paddingTop: space.md, paddingHorizontal: space.lg, gap: space.xl,
  },
  handle: { alignSelf: 'center', width: 49, height: 4, borderRadius: radius.pill, backgroundColor: color.handle },
  sheetHeader: { flexDirection: 'row', alignItems: 'center' },
  sheetHeaderSide: { width: 40 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: size.screenGutter, paddingBottom: space.md, backgroundColor: color.bg },
})
