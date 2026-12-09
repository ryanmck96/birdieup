// Interactive controls: Button, TextField, SegmentedControl, Stepper, Radio.
import { useState, type ReactNode, type Ref } from 'react'
import { Pressable, ScrollView, StyleSheet, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native'
import { color, radius, shadow, size, space, textVariants } from '../theme'
import { Icon, Text } from './primitives'
import { PressScale } from './motion'
import type { IconName } from '../assets'

// ---------- Button ----------

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export interface ButtonProps {
  label: string
  onPress: () => void
  variant?: ButtonVariant
  icon?: IconName
  disabled?: boolean
  /** Shrink to content instead of filling the row. */
  inline?: boolean
  style?: StyleProp<ViewStyle>
  accessibilityLabel?: string
}

export function Button({ label, onPress, variant = 'primary', icon, disabled, inline, style, accessibilityLabel }: ButtonProps) {
  const v = buttonVariants[variant]
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[s.button, v.container, !inline && s.block, disabled && s.disabled, style]}
    >
      {icon && <Icon name={icon} size={size.icon.sm} />}
      <Text variant="heading" style={{ color: v.text }}>{label}</Text>
    </PressScale>
  )
}

const buttonVariants: Record<ButtonVariant, { container: ViewStyle; text: string }> = {
  primary: { container: { backgroundColor: color.primary, boxShadow: shadow.button }, text: color.onPrimary },
  secondary: { container: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, boxShadow: shadow.button }, text: color.text },
  ghost: { container: { backgroundColor: 'transparent', height: undefined, paddingVertical: space.sm }, text: color.textLink },
  danger: { container: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border }, text: color.danger },
}

/** Text-only link, e.g. "Forgot password", "View all". */
export function LinkButton({ label, onPress, tone = 'textLink', chevron, align = 'center' }: {
  label: string; onPress: () => void; tone?: 'textLink' | 'text' | 'textSecondary'; chevron?: boolean; align?: 'center' | 'flex-start' | 'flex-end'
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.md, alignSelf: align }, pressed && s.pressed]}>
      <Text variant={tone === 'text' ? 'labelMedium' : 'bodyStrong'} color={tone}>{label}</Text>
      {chevron && <Icon name="chevron" size={10} style={{ transform: [{ rotate: '-90deg' }] }} />}
    </Pressable>
  )
}

/** Circular icon-only button (sheet back/close, header profile). */
export function IconButton({ icon, onPress, label, size: sz = size.icon.sm, framed, tint }: {
  icon: IconName; onPress: () => void; label: string; size?: number; framed?: boolean; tint?: string
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={10}
      style={({ pressed }) => [framed && s.iconFramed, pressed && s.pressed]}>
      <Icon name={icon} size={sz} tint={tint} />
    </Pressable>
  )
}

// ---------- TextField ----------

export interface TextFieldProps extends TextInputProps {
  label?: string
  icon?: IconName
  /** Element on the right edge (e.g. an edit icon). */
  trailing?: ReactNode
  containerStyle?: StyleProp<ViewStyle>
  /** Quiet help under the field; replaced by `error` when there is one. */
  hint?: string
  error?: string
  ref?: Ref<TextInputInstance>
}

export function TextField({ label, icon, trailing, secureTextEntry, containerStyle, hint, error, style, ref, ...rest }: TextFieldProps) {
  const [hidden, setHidden] = useState(!!secureTextEntry)
  return (
    <View style={[{ gap: space.md, minWidth: 0 }, containerStyle]}>
      {label && <Text variant="label">{label}</Text>}
      <View style={[s.field, rest.editable === false && s.fieldLocked, !!error && { borderColor: color.danger }]}>
        {icon && <Icon name={icon} size={size.icon.sm} />}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={color.textPlaceholder}
          secureTextEntry={hidden}
          style={[textVariants.body, s.input, style]}
          {...rest}
        />
        {secureTextEntry && (
          <IconButton icon="eyeOff" label={hidden ? 'Show password' : 'Hide password'} onPress={() => setHidden(h => !h)} />
        )}
        {trailing}
      </View>
      {error
        ? <Text variant="caption" color="danger" accessibilityLiveRegion="polite">{error}</Text>
        : hint && <Text variant="caption" color="textSecondary">{hint}</Text>}
    </View>
  )
}

/** Pill-shaped tappable value that looks like a field (e.g. selected course). */
export function FieldButton({ value, onPress, trailingIcon = 'edit' }: { value: string; onPress: () => void; trailingIcon?: IconName }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.field, { justifyContent: 'space-between' }, pressed && s.pressed]}>
      <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{value}</Text>
      <Icon name={trailingIcon} size={size.icon.sm} />
    </Pressable>
  )
}

// ---------- SegmentedControl ----------

export interface SegmentedControlProps<V extends string | number> {
  options: { value: V; label: string }[]
  value: V
  onChange: (v: V) => void
  /** Fixed-width, horizontally scrolling segments (e.g. starting hole #1–#18). */
  scrollable?: boolean
  label?: string
  disabled?: boolean
}

export function SegmentedControl<V extends string | number>({ options, value, onChange, scrollable, label, disabled }: SegmentedControlProps<V>) {
  const items = options.map(o => {
    const on = o.value === value
    return (
      <Pressable
        key={String(o.value)}
        accessibilityRole="radio"
        accessibilityState={{ selected: on, disabled }}
        disabled={disabled}
        onPress={() => onChange(o.value)}
        style={[s.segment, scrollable ? { width: 62 } : { flex: 1 }, on && s.segmentOn, disabled && !on && s.disabled]}
      >
        <Text variant="bodyStrong" numberOfLines={1}>{o.label}</Text>
      </Pressable>
    )
  })
  return (
    <View style={{ gap: space.md }}>
      {label && <Text variant="label">{label}</Text>}
      {scrollable
        ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.track} contentContainerStyle={{ padding: space.xxs }}>{items}</ScrollView>
        : <View accessibilityRole="radiogroup" style={[s.track, { flexDirection: 'row', padding: space.xxs }]}>{items}</View>}
    </View>
  )
}

// ---------- ChoiceChips ----------

/** Wrapping single-choice pills, for longer option lists than a SegmentedControl can hold. Tap the chosen one to clear it. */
export function ChoiceChips<V extends string>({ options, value, onChange, label }: {
  options: { value: V; label: string }[]; value?: V; onChange: (v: V | undefined) => void; label?: string
}) {
  return (
    <View style={{ gap: space.md }}>
      {label && <Text variant="label">{label}</Text>}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {options.map(o => {
          const on = o.value === value
          return (
            <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(on ? undefined : o.value)}
              style={({ pressed }) => [s.chip, on && s.chipOn, pressed && s.pressed]}>
              <Text variant="labelMedium" color={on ? 'onPrimary' : 'text'}>{o.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

// ---------- Stepper (score entry) ----------

export function Stepper({ value, onChange, placeholder, min = 1, label, compact }: {
  value: number | null; onChange: (v: number | null) => void; placeholder: number; min?: number; label: string; compact?: boolean
}) {
  const dim = compact ? 36 : 48
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? space.xs : space.sm }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} hitSlop={6}
        onPress={() => onChange(value == null ? placeholder : Math.max(min, value - 1))}
        style={({ pressed }) => [s.stepBtn, { width: dim, height: dim }, pressed && s.pressed]}>
        <Text variant="title">−</Text>
      </Pressable>
      <Text variant={compact ? 'heading' : 'displaySm'} color={value == null ? 'textTertiary' : 'text'} align="center" style={{ minWidth: compact ? 24 : 36 }}
        accessibilityLabel={`${label}: ${value ?? 'not entered'}`}>
        {value ?? '–'}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label}`} hitSlop={6}
        onPress={() => onChange(value == null ? placeholder : value + 1)}
        style={({ pressed }) => [s.stepBtn, s.stepBtnPrimary, { width: dim, height: dim }, pressed && s.pressed]}>
        <Text variant="title" color="onPrimary">+</Text>
      </Pressable>
    </View>
  )
}

// ---------- Radio / Checkbox ----------

export const Radio = ({ selected }: { selected: boolean }) => <Icon name={selected ? 'radioOn' : 'radioOff'} size={size.icon.md} />

export function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View style={[s.checkbox, checked && { backgroundColor: color.primary, borderColor: color.primary }]}>
      {checked && <Text variant="captionStrong" color="onPrimary">✓</Text>}
    </View>
  )
}

const s = StyleSheet.create({
  button: {
    height: size.control, borderRadius: radius.pill, paddingHorizontal: space.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
  },
  block: { alignSelf: 'stretch' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  iconFramed: {
    backgroundColor: color.surface, borderWidth: 1, borderColor: color.primary, borderRadius: radius.pill, padding: space.xs,
  },
  field: {
    height: size.control, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border,
    boxShadow: shadow.button, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.sm,
  },
  fieldLocked: { backgroundColor: color.surfaceMuted, borderColor: 'transparent', boxShadow: 'none' },
  // minWidth 0 lets the input shrink inside a row (web inputs otherwise keep a ~20ch intrinsic width)
  input: { flex: 1, minWidth: 0, width: '100%', color: color.text, paddingVertical: 0, height: '100%' },
  track: { backgroundColor: color.surfaceMuted, borderRadius: radius.pill, flexGrow: 0 },
  segment: { paddingVertical: space.md, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: color.surface },
  chip: {
    minHeight: size.choiceTile, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: 'center',
    backgroundColor: color.surface, borderWidth: 1, borderColor: color.border,
  },
  chipOn: { backgroundColor: color.primary, borderColor: color.primary },
  stepBtn: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surfaceMuted },
  stepBtnPrimary: { backgroundColor: color.primary },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: color.border, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface,
  },
})
