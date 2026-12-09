// Micro animations: press-down scale, staggered fade-up on mount and a small pop. All run on the native driver
// and switch off when the user has Reduce Motion on.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import { motion } from '../theme'

export function useReduceMotion() {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce)
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce)
    return () => sub.remove()
  }, [])
  return reduce
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

/** Pressable that sinks slightly while held and springs back on release. */
export function PressScale({ style, scaleTo = motion.pressScale, onPressIn, onPressOut, children, ...rest }:
  Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; scaleTo?: number; children?: ReactNode }) {
  const scale = useRef(new Animated.Value(1)).current
  const reduce = useReduceMotion()
  const to = (v: number) => Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: v === 1 ? 6 : 0 }).start()
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={e => { if (!reduce) to(scaleTo); onPressIn?.(e) }}
      onPressOut={e => { to(1); onPressOut?.(e) }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  )
}

/** Fades and rises into place on mount. `index` staggers siblings. */
export function FadeIn({ index = 0, children, style }: { index?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useRef(new Animated.Value(0)).current
  useEffect(() => {
    let cancelled = false
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (cancelled) return
      if (reduce) { t.setValue(1); return }
      Animated.timing(t, { toValue: 1, duration: motion.slow, delay: index * motion.stagger, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
    })
    return () => { cancelled = true }
  }, [])
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [motion.rise, 0] })
  return <Animated.View style={[style, { opacity: t, transform: [{ translateY }] }]}>{children}</Animated.View>
}

/** Scales its child up and back whenever `trigger` turns true (a like, a tick). */
export function Pop({ trigger, children }: { trigger: boolean; children: ReactNode }) {
  const scale = useRef(new Animated.Value(1)).current
  const first = useRef(true)
  const reduce = useReduceMotion()
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (!trigger || reduce) return
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.3, duration: motion.fast, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 10 }),
    ]).start()
  }, [trigger])
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
}
