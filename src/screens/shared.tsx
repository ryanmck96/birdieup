// Screen-level building blocks shared by several screens: data tables, scorecard, notify().
import type { ReactNode } from 'react'
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { color, radius, space } from '../theme'
import { Card, Text } from '../components'
import type { Course } from '../scoring'
import type { Round } from '../store'
import { orNR, type Standing } from '../domain'

/** Space screens leave under content so the floating tab bar doesn't cover it. */
export const TAB_BAR_SPACE = 120

export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') globalThis.alert?.(message ? `${title}\n\n${message}` : title)
  else Alert.alert(title, message)
}

export function confirm(title: string, onYes: () => void, yesLabel = 'Delete') {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(title)) onYes(); return }
  Alert.alert(title, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: yesLabel, style: 'destructive', onPress: onYes }])
}

// ---------- DataTable ----------

export interface Column<T> {
  key: string
  title: string
  flex?: number
  align?: 'left' | 'center' | 'right'
  render: (row: T, i: number) => ReactNode
}

export function DataTable<T>({ columns, rows, rowKey, highlightFirst }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; highlightFirst?: boolean }) {
  const cell = (c: Column<T>, content: ReactNode, header?: boolean) => (
    <View key={c.key} style={{ flex: c.flex ?? 1, alignItems: c.align === 'right' ? 'flex-end' : c.align === 'center' ? 'center' : 'flex-start' }}>
      {typeof content === 'string' || typeof content === 'number'
        ? <Text variant={header ? 'caption' : 'labelMedium'} color={header ? 'textSecondary' : 'text'} numberOfLines={1}>{content}</Text>
        : content}
    </View>
  )
  return (
    <Card padded={false}>
      <View style={[s.tr, { backgroundColor: color.surfaceSunken }]}>{columns.map(c => cell(c, c.title, true))}</View>
      {rows.map((r, i) => (
        <View key={rowKey(r)} style={[s.tr, i === rows.length - 1 && { borderBottomWidth: 0 }, highlightFirst && i === 0 && { backgroundColor: 'rgba(9, 224, 70, 0.08)' }]}>
          {columns.map(c => cell(c, c.render(r, i)))}
        </View>
      ))}
    </Card>
  )
}

// ---------- Scorecard grid ----------

export function Scorecard({ round, course, table }: { round: Round; course: Course; table: Standing[] }) {
  const holes = round.holes
  const markStyle = (sc: number | null, par: number) =>
    sc == null ? null : sc <= par - 2 ? s.eagle : sc === par - 1 ? s.birdie : sc === par + 1 ? s.bogey : sc >= par + 2 ? s.double : null
  const Cell = ({ children, w = 30, strong }: { children: ReactNode; w?: number; strong?: boolean }) => (
    <View style={{ width: w, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xs }}>
      {typeof children === 'object' ? children : <Text variant={strong ? 'label' : 'caption'}>{children}</Text>}
    </View>
  )
  return (
    <Card padded={false}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: space.sm }}>
        <View>
          <View style={s.scRow}><Cell w={72}>Hole</Cell>{holes.map(h => <Cell key={h}>{h + 1}</Cell>)}<Cell w={40}>Tot</Cell></View>
          <View style={s.scRow}>
            <Cell w={72}>Par</Cell>{holes.map(h => <Cell key={h}>{course.par[h]}</Cell>)}
            <Cell w={40}>{holes.reduce((a, h) => a + course.par[h], 0)}</Cell>
          </View>
          {table.map(t => (
            <View key={t.player.id} style={s.scRow}>
              <Cell w={72}><Text variant="caption" numberOfLines={1} style={{ width: 68 }}>{t.player.name}</Text></Cell>
              {holes.map(h => {
                const sc = round.scores[t.player.id]?.[h] ?? null
                return <Cell key={h}><View style={[s.mark, markStyle(sc, course.par[h])]}><Text variant="caption">{sc ?? (round.pickups?.[t.player.id]?.[h] ? 'PU' : '–')}</Text></View></Cell>
              })}
              <Cell w={40} strong>{orNR(t.res.gross, t.res.pickedUp)}</Cell>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={s.legend}>
        {[['Eagle+', s.eagle], ['Birdie', s.birdie], ['Bogey', s.bogey], ['Double+', s.double]].map(([l, st]) => (
          <View key={l as string} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs }}>
            <View style={[s.mark, { width: 12, height: 12 }, st as object]} />
            <Text variant="micro" color="textSecondary">{l as string}</Text>
          </View>
        ))}
      </View>
    </Card>
  )
}

const s = StyleSheet.create({
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, paddingHorizontal: space.md, borderBottomWidth: 1, borderBottomColor: color.divider, gap: space.xs },
  scRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: color.divider },
  mark: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  birdie: { borderWidth: 1.5, borderColor: color.success, borderRadius: radius.pill },
  eagle: { borderWidth: 3, borderColor: color.success, borderRadius: radius.pill },
  bogey: { borderWidth: 1.5, borderColor: color.warning, borderRadius: 3 },
  double: { borderWidth: 3, borderColor: color.warning, borderRadius: 3 },
  legend: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.md, paddingBottom: space.md },
})
