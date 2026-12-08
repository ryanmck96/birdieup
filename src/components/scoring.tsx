// Score entry controls from the "Score Counting" design: score strip, putts, penalties and their sheets.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native'
import { color, fontFamily, radius, size, space } from '../theme'
import { PENALTIES, PENALTY_KINDS, QUICK_PENALTIES, penaltyStrokes, setPenalty, type HolePenalties, type PenaltyKind } from '../penalties'
import type { IconName } from '../assets'
import { Icon, Text } from './primitives'
import { Button, Stepper } from './controls'
import { BottomSheet, ListRow } from './surfaces'

// ---------- ScoreMark ----------

/** Score with its scorecard mark: circles under par, squares over, doubled from two shots either way. */
export function ScoreMark({ score, par }: { score: number; par: number }) {
  const d = score - par
  const shape = { borderRadius: d < 0 ? radius.pill : radius.xs }
  return (
    <View style={[s.markOuter, shape, Math.abs(d) >= 2 && s.markLine]}>
      <View style={[s.markInner, shape, d !== 0 && s.markLine]}>
        <Text variant="displayXs" align="center">{score}</Text>
      </View>
    </View>
  )
}

// ---------- Tile ----------

function Tile({ selected, onPress, label, children, style }: {
  selected: boolean; onPress: () => void; label: string; children: ReactNode; style?: StyleProp<ViewStyle>
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
      style={({ pressed }) => [s.tile, style, selected && s.tileOn, pressed && s.pressed]}>
      {children}
    </Pressable>
  )
}

const Section = ({ title, trailing, children }: { title: string; trailing?: ReactNode; children: ReactNode }) => (
  <View style={{ gap: space.sm }}>
    <View style={s.sectionHead}><Text variant="label">{title}</Text>{trailing}</View>
    {children}
  </View>
)

// ---------- ScorePicker ----------

const STRIP = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const STEP = size.scoreTile + space.sm

/**
 * Scrolling 1–9 strip, then Other (10+) and Pick up. Opens around the entered score, or around par
 * with nothing selected. Tapping the selected tile clears it. Give it a `key` per hole.
 */
export function ScorePicker({ player, par, value, pickedUp, onScore, onPickUp }: {
  player: string; par: number; value: number | null; pickedUp: boolean
  onScore: (v: number | null) => void; onPickUp: (v: boolean) => void
}) {
  const ref = useRef<ScrollViewInstance>(null)
  const [width, setWidth] = useState(0)
  const [sheet, setSheet] = useState(false)
  const high = value != null && value > 9

  useEffect(() => {
    if (!width) return
    if (pickedUp) { ref.current?.scrollToEnd({ animated: false }); return }
    const i = Math.min(value ?? par, 10) - 1
    // Half a step past centre, as in the design: the tiles cut off at each edge show that the strip scrolls.
    ref.current?.scrollTo({ x: Math.max(0, space.sm + i * STEP + size.scoreTile / 2 + STEP / 2 - width / 2), animated: false })
    // Only on first layout: moving the strip under the player's thumb after a tap would be worse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width])

  return (
    <Section title="Score">
      <View style={s.strip} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: space.sm, gap: space.sm }}>
          {STRIP.map(n => (
            <Tile key={n} selected={value === n} onPress={() => onScore(value === n ? null : n)} label={`${player} score ${n}`} style={s.scoreTile}>
              <ScoreMark score={n} par={par} />
            </Tile>
          ))}
          <Tile selected={high} onPress={() => setSheet(true)} label={high ? `${player} score ${value}, change` : `${player} other score`} style={s.scoreTile}>
            {high ? <ScoreMark score={value} par={par} /> : <Text variant="label">Other</Text>}
          </Tile>
          <Tile selected={pickedUp} onPress={() => onPickUp(!pickedUp)} label={`${player} picked up`} style={[s.scoreTile, { width: 72 }]}>
            <Text variant="label">Pick up</Text>
          </Tile>
        </ScrollView>
      </View>
      <NumberSheet visible={sheet} title="Other score" subtitle={player} from={10} count={10} value={high ? value : null}
        onClose={() => setSheet(false)} onSave={onScore} />
    </Section>
  )
}

// ---------- PuttPicker ----------

export function PuttPicker({ player, value, onChange }: { player: string; value: number | null; onChange: (v: number | null) => void }) {
  const [sheet, setSheet] = useState(false)
  const many = value != null && value > 3
  return (
    <Section title="Putts">
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {[0, 1, 2, 3].map(n => (
          <Tile key={n} selected={value === n} onPress={() => onChange(value === n ? null : n)} label={`${player} ${n} putts`} style={s.choiceTile}>
            <Text variant="displayXxs">{n}</Text>
          </Tile>
        ))}
        <Tile selected={many} onPress={() => setSheet(true)} label={many ? `${player} ${value} putts, change` : `${player} 4 or more putts`} style={s.choiceTile}>
          {/* The Hobeaux demo font has no "+", so it's set in Ambit. */}
          <Text variant="displayXxs">{many ? value : 4}{!many && <Text style={{ fontFamily: fontFamily.bold }}>+</Text>}</Text>
        </Tile>
      </View>
      <NumberSheet visible={sheet} title="Putts" subtitle={player} from={4} count={5} value={many ? value : null}
        onClose={() => setSheet(false)} onSave={onChange} />
    </Section>
  )
}

// ---------- NumberSheet ----------

/** Pick an exact number from `from` upwards: tap a common one or step to any other, then save. */
function NumberSheet({ visible, title, subtitle, from, count, value, onClose, onSave }: {
  visible: boolean; title: string; subtitle: string; from: number; count: number; value: number | null
  onClose: () => void; onSave: (v: number | null) => void
}) {
  const [draft, setDraft] = useState(value ?? from)
  useEffect(() => { if (visible) setDraft(value ?? from) }, [visible, value, from])
  const save = (v: number | null) => { onSave(v); onClose() }
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose} footer={
      <View style={{ gap: space.xs }}>
        <Button label={`Save ${draft}`} onPress={() => save(draft)} />
        {value != null && <Button variant="ghost" label="Clear" onPress={() => save(null)} />}
      </View>
    }>
      <View style={{ gap: space.xl, alignItems: 'center' }}>
        <Text variant="labelMedium" color="textSecondary">{subtitle}</Text>
        <Stepper label={title} value={draft} placeholder={from} min={from} onChange={v => setDraft(v ?? from)} />
        <View style={s.grid}>
          {Array.from({ length: count }, (_, i) => from + i).map(n => (
            <Tile key={n} selected={draft === n} onPress={() => setDraft(n)} label={`${n}`} style={s.gridTile}><Text variant="displayXs">{n}</Text></Tile>
          ))}
        </View>
      </View>
    </BottomSheet>
  )
}

// ---------- PenaltyPicker ----------

const QUICK_ICONS: Record<(typeof QUICK_PENALTIES)[number], IconName> = {
  water: 'penaltyWater', ob: 'penaltyOb', lost: 'penaltyLost', unplayable: 'penaltyUnplayable',
}
const OTHER_KINDS = PENALTY_KINDS.filter(k => !(QUICK_PENALTIES as readonly PenaltyKind[]).includes(k))

/** Each tap adds one. Exact counts, including taking one off, are in the Other sheet. */
export function PenaltyPicker({ player, value, onChange }: { player: string; value?: HolePenalties; onChange: (p: HolePenalties) => void }) {
  const [sheet, setSheet] = useState(false)
  const strokes = penaltyStrokes(value)
  const others = OTHER_KINDS.reduce((a, k) => a + (value?.[k] ?? 0), 0)

  const item = (key: string, icon: IconName, label: string, count: number, a11y: string, onPress: () => void) => (
    <View key={key} style={{ alignItems: 'center', gap: space.xs }}>
      <View>
        <Tile selected={count > 0} onPress={onPress} label={a11y} style={s.choiceTile}><Icon name={icon} size={size.icon.sm} /></Tile>
        {count > 1 && <View style={s.badge} pointerEvents="none"><Text variant="micro" color="onPrimary">{count}</Text></View>}
      </View>
      <Text variant="caption" color="textSecondary">{label}</Text>
    </View>
  )

  return (
    <Section title="Penalties" trailing={strokes > 0 && (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Text variant="caption" color="textSecondary">{strokes} in score</Text>
        <Text variant="label" color="textLink" accessibilityRole="button" accessibilityLabel={`Clear penalties for ${player}`} suppressHighlighting onPress={() => onChange({})}>Clear</Text>
      </View>
    )}>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {QUICK_PENALTIES.map(k => item(k, QUICK_ICONS[k], PENALTIES[k].label, value?.[k] ?? 0,
          `Add ${PENALTIES[k].detail} penalty for ${player}, ${value?.[k] ?? 0} recorded`, () => onChange(setPenalty(value, k, (value?.[k] ?? 0) + 1))))}
        {item('other', 'penaltyOther', 'Other', others, `All penalties for ${player}`, () => setSheet(true))}
      </View>
      <BottomSheet visible={sheet} title="Penalties" onClose={() => setSheet(false)} footer={<Button label="Done" onPress={() => setSheet(false)} />}>
        <View>
          <Text variant="bodySm" color="textSecondary">For {player}. Penalties are part of the score you enter, so they don’t change it.</Text>
          {PENALTY_KINDS.map((k, i) => (
            <ListRow key={k} title={PENALTIES[k].label} divider={i < PENALTY_KINDS.length - 1}
              subtitle={`+${PENALTIES[k].strokes} · ${PENALTIES[k].detail}`}
              trailing={<Stepper compact min={0} label={PENALTIES[k].label} value={value?.[k] ?? 0} placeholder={0} onChange={v => onChange(setPenalty(value, k, v ?? 0))} />} />
          ))}
        </View>
      </BottomSheet>
    </Section>
  )
}

const s = StyleSheet.create({
  markOuter: { padding: 2, borderWidth: 1, borderColor: 'transparent' },
  markInner: { width: 30, height: 30, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  markLine: { borderColor: color.text },
  tile: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.xs },
  tileOn: { backgroundColor: color.selected },
  pressed: { opacity: 0.7 },
  scoreTile: { width: size.scoreTile, height: size.scoreTile },
  choiceTile: { width: size.choiceTile, height: size.choiceTile, backgroundColor: color.surfaceMuted },
  strip: { backgroundColor: color.surfaceMuted, borderRadius: radius.sm, overflow: 'hidden' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', maxWidth: 5 * STEP },
  gridTile: { width: size.scoreTile, height: size.choiceTile, backgroundColor: color.surfaceMuted },
  badge: {
    position: 'absolute', top: -5, right: -5, minWidth: 18, height: 18, borderRadius: radius.pill, paddingHorizontal: space.xxs,
    backgroundColor: color.primary, alignItems: 'center', justifyContent: 'center',
  },
})
