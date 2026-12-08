// Foundation primitives: text, icon, layout helpers. Everything else composes these.
import type { ReactNode } from 'react'
import { Text as RNText, View, StyleSheet, type TextProps, type StyleProp, type ViewStyle, type TextStyle } from 'react-native'
import { Image, type ImageProps } from 'expo-image'
import { color, space, textVariants, type TextVariant, radius } from '../theme'
import { icons, images, type IconName } from '../assets'

type ColorKey = keyof typeof color

export interface AppTextProps extends TextProps {
  variant?: TextVariant
  color?: ColorKey
  align?: TextStyle['textAlign']
}

/** The only text component screens should use. */
export function Text({ variant = 'body', color: c = 'text', align, style, ...rest }: AppTextProps) {
  return <RNText {...rest} style={[textVariants[variant], { color: color[c], textAlign: align }, style]} />
}

export interface IconProps extends Omit<ImageProps, 'source'> {
  name: IconName
  size?: number
  /** Recolour a single-colour icon. Leave unset to keep the colours from Figma. */
  tint?: string
}

export function Icon({ name, size = 20, tint, style, ...rest }: IconProps) {
  return <Image {...rest} source={icons[name]} tintColor={tint} contentFit="contain" style={[{ width: size, height: size }, style]} accessibilityIgnoresInvertColors />
}

/** Inline 4pt dot used between metadata ("Ryan · 18.8"). */
export const Dot = ({ tone = 'text' }: { tone?: ColorKey }) => (
  <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color[tone], opacity: 0.4 }} />
)

/** Horizontal or vertical stack with a token gap. */
export function Stack({ children, gap = 'md', row, align, justify, style, wrap }: {
  children: ReactNode
  gap?: keyof typeof space
  row?: boolean
  align?: ViewStyle['alignItems']
  justify?: ViewStyle['justifyContent']
  wrap?: boolean
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[{ flexDirection: row ? 'row' : 'column', gap: space[gap], alignItems: align, justifyContent: justify, flexWrap: wrap ? 'wrap' : undefined }, style]}>
      {children}
    </View>
  )
}

export const Spacer = () => <View style={{ flex: 1 }} />

/** Hand-drawn wavy rule from the login screen, with optional centred label. */
export function WaveDivider({ label }: { label?: string }) {
  const wave = <Image source={images.waveDivider} contentFit="fill" style={{ flex: 1, height: 4 }} />
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
      {wave}
      {label && <Text variant="labelMedium" color="textTertiary">{label}</Text>}
      {label && wave}
    </View>
  )
}

/** Flag + location caption ("🇦🇪 Dubai, UAE"). */
export function Location({ text, flag = true, tone = 'textSecondary' }: { text: string; flag?: boolean; tone?: ColorKey }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
      {flag && <Image source={icons.flagUae} style={{ width: 16, height: 9 }} />}
      <Text variant="caption" color={tone}>{text}</Text>
    </View>
  )
}

/** Small status pill, e.g. "Provisional", "Verified". */
export function Tag({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'success' | 'warning' | 'info' }) {
  const tones = {
    neutral: { bg: color.surfaceMuted, fg: color.text },
    success: { bg: 'rgba(52, 168, 83, 0.12)', fg: color.success },
    warning: { bg: color.warningSurface, fg: color.warning },
    info: { bg: 'rgba(66, 133, 244, 0.12)', fg: color.info },
  }[tone]
  return (
    <View style={[s.tag, { backgroundColor: tones.bg }]}>
      <RNText style={[textVariants.micro, { color: tones.fg }]}>{label}</RNText>
    </View>
  )
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={s.empty}>
      <Text variant="heading" align="center">{title}</Text>
      {body && <Text variant="bodySm" color="textSecondary" align="center">{body}</Text>}
      {action}
    </View>
  )
}

const s = StyleSheet.create({
  tag: { borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 3, alignSelf: 'flex-start' },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.huge, paddingHorizontal: space.xxl },
})
