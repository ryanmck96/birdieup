// Live scoring and the finished-round detail page. Not in Figma yet; built from the design system.
import { useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, radius, shadow, size, space } from '../theme'
import {
  Avatar, Button, Card, CommentBubble, Dot, Icon, IconButton, Panel, Screen, SegmentedControl, StatRow, Stepper, Tag, Text,
  TextField, Topo, TopBar,
} from '../components'
import { deleteRound, uid, updateRound, useStore } from '../store'
import { fmtDate, fmtLabel, me, playerById, roundCourse, roundStats, standings, timeAgo, toParStr, courseById } from '../domain'
import { strokeAllocation } from '../scoring'
import { confirm, DataTable, Scorecard } from './shared'
import type { ScreenProps } from '../navigation'

// ---------- Live scoring ----------

export function RoundScreen({ route, navigation }: ScreenProps<'Round'>) {
  const [state, setState] = useStore()
  const insets = useSafeAreaInsets()
  const round = state.rounds.find(r => r.id === route.params.id)
  const course = round && roundCourse(state, round)
  const firstOpen = round ? Math.max(0, round.holes.findIndex(h => round.playerIds.some(p => round.scores[p]?.[h] == null))) : 0
  const [pos, setPos] = useState(firstOpen)
  if (!round || !course) return <Screen header={<TopBar title="Round" onBack={navigation.goBack} />}><Text>Round not found.</Text></Screen>

  const hole = round.holes[pos]
  const table = standings(round, state)
  const last = pos === round.holes.length - 1
  const meta = courseById(state, round.courseId)

  const setValue = (kind: 'scores' | 'putts', pid: string, v: number | null) =>
    updateRound(setState, round.id, r => {
      const arr = [...(r[kind][pid] ?? Array(18).fill(null))]
      arr[hole] = v
      return { [kind]: { ...r[kind], [pid]: arr } }
    })

  const finish = () => {
    updateRound(setState, round.id, { complete: true })
    navigation.replace('RoundDetail', { id: round.id })
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[s.holeHeader, { paddingTop: insets.top + space.sm }]}>
        <Topo />
        <View style={s.headerRow}>
          <IconButton icon="back" label="Leave round" tint={color.textInverse} onPress={navigation.goBack} />
          <Text variant="label" color="textInverse" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>{meta?.name}</Text>
          <View style={{ width: 20 }} />
        </View>
        <View style={s.holeCard}>
          <View>
            <Text variant="label" color="textInverse">Hole</Text>
            <Text variant="displayXl" color="textAccent">{hole + 1}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: space.xl }}>
            <StatRow tone="dark" stats={[{ label: 'Par', value: course.par[hole] }, { label: 'Stroke index', value: course.si[hole] }]} />
          </View>
        </View>
        <Text variant="caption" color="textInverse" align="center" style={{ opacity: 0.7 }}>
          {fmtLabel(round.format)} · {round.teeName} tees · {round.holes.length} holes · {pos + 1} of {round.holes.length}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: size.screenGutter, gap: space.lg, paddingBottom: space.huge }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
          {round.holes.map((h, i) => {
            const done = round.playerIds.every(p => round.scores[p]?.[h] != null)
            const on = i === pos
            return (
              <View key={h} style={[s.chip, done && s.chipDone, on && s.chipOn]}>
                <Text variant="labelMedium" color={on ? 'onPrimary' : 'text'} onPress={() => setPos(i)} accessibilityRole="button" accessibilityLabel={`Hole ${h + 1}${done ? ', scored' : ''}`}
                  style={{ paddingHorizontal: space.md, paddingVertical: space.sm }}>{h + 1}</Text>
              </View>
            )
          })}
        </ScrollView>

        {round.playerIds.map(pid => {
          const st = table.find(t => t.player.id === pid)!
          const alloc = strokeAllocation(st.ph, course, round.holes)
          const shots = alloc[hole]
          const sc = round.scores[pid]?.[hole] ?? null
          const pt = round.putts?.[pid]?.[hole] ?? null
          return (
            <Card key={pid} style={{ gap: space.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Avatar name={st.player.name} />
                <View style={{ flex: 1, gap: space.xs }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                    <Text variant="label">{st.player.name}</Text>
                    {shots > 0 && <Text variant="label" color="success">{'•'.repeat(shots)}</Text>}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                    <Text variant="caption" color="textSecondary">PH {st.ph}</Text>
                    <Dot />
                    <Text variant="caption" color="textSecondary">
                      {round.format === 'stableford' ? `${st.res.points} pts` : `${st.res.gross} (${toParStr(st.toPar)})`}
                    </Text>
                    {sc != null && round.format === 'stableford' && <><Dot /><Text variant="caption" color="success">+{st.res.holePoints[hole]} this hole</Text></>}
                  </View>
                </View>
                <Stepper label={`${st.player.name} score`} value={sc} placeholder={course.par[hole] + Math.max(0, shots)} onChange={v => setValue('scores', pid, v)} />
              </View>
              <View style={s.puttRow}>
                <Text variant="caption" color="textSecondary">Putts</Text>
                <Stepper compact min={0} label={`${st.player.name} putts`} value={pt} placeholder={2} onChange={v => setValue('putts', pid, v)} />
              </View>
            </Card>
          )
        })}

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label="Previous" variant="secondary" disabled={pos === 0} onPress={() => setPos(p => p - 1)} style={{ flex: 1 }} />
          {last
            ? <Button label="Finish round" onPress={finish} style={{ flex: 1.4 }} />
            : <Button label="Next hole" onPress={() => setPos(p => p + 1)} style={{ flex: 1.4 }} />}
        </View>

        {table.length > 1 && (
          <View style={{ gap: space.md }}>
            <Text variant="heading">Leaderboard</Text>
            <DataTable rows={table} rowKey={r => r.player.id} highlightFirst columns={[
              { key: 'pos', title: '#', flex: 0.4, render: (_, i) => i + 1 },
              { key: 'name', title: 'Player', flex: 2.5, render: r => r.player.name },
              { key: 'thru', title: 'Thru', align: 'center', render: r => r.res.thru },
              { key: 'score', title: round.format === 'stableford' ? 'Pts' : 'Net', align: 'right',
                render: r => <Text variant="label">{round.format === 'stableford' ? r.res.points : toParStr(r.toPar)}</Text> },
            ]} />
          </View>
        )}
      </ScrollView>
    </View>
  )
}

// ---------- Round detail ----------

export function RoundDetailScreen({ route, navigation }: ScreenProps<'RoundDetail'>) {
  const [state, setState] = useStore()
  const [draft, setDraft] = useState('')
  const round = state.rounds.find(r => r.id === route.params.id)
  const course = round && roundCourse(state, round)
  if (!round || !course) return <Screen header={<TopBar title="Round" onBack={navigation.goBack} />}><Text>Round not found.</Text></Screen>

  const user = me(state)
  const meta = courseById(state, round.courseId)
  const table = standings(round, state)
  const mine = round.playerIds.includes(user.id) ? roundStats(round, user.id, state) : null
  const tournament = state.tournaments.find(t => t.id === round.tournamentId)
  const partners = round.playerIds.filter(p => p !== user.id)
  const needsVerification = round.scoreType === 'competition' || !!tournament

  const post = () => {
    if (!draft.trim()) return
    updateRound(setState, round.id, r => ({ comments: [...r.comments, { id: uid(), by: user.id, text: draft.trim(), at: Date.now() }] }))
    setDraft('')
  }
  const remove = () => confirm('Delete this round?', () => { deleteRound(setState, round.id); navigation.goBack() })

  return (
    <Screen header={<TopBar title={meta?.name ?? 'Round'} onBack={navigation.goBack} />}>
      <View style={{ gap: space.sm }}>
        <Text variant="caption" color="textSecondary">
          {fmtDate(round.date)} · {fmtLabel(round.format)} · {round.teeName} tees · {round.holes.length} holes{tournament ? ` · ${tournament.name}` : ''}
        </Text>
        {mine && <StatRow stats={[
          { label: 'Score', value: mine.gross },
          { label: round.format === 'stableford' ? 'Points' : 'Net', value: round.format === 'stableford' ? mine.points : mine.net },
          { label: 'Putts', value: mine.putts ?? '–' },
          { label: 'GIR%', value: mine.girPct ?? '–' },
        ]} />}
      </View>

      <DataTable rows={table} rowKey={r => r.player.id} highlightFirst columns={[
        { key: 'pos', title: '#', flex: 0.4, render: (_, i) => i + 1 },
        { key: 'name', title: 'Player', flex: 2.4, render: r => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs }}>
            <Text variant="labelMedium" numberOfLines={1}>{r.player.name}</Text>
            {r.flagged && <Tag tone="warning" label="Review" />}
          </View>
        ) },
        { key: 'ph', title: 'PH', align: 'center', flex: 0.7, render: r => r.ph },
        { key: 'gross', title: 'Gross', align: 'center', render: r => r.res.gross },
        { key: 'net', title: 'Net', align: 'center', render: r => r.res.net },
        { key: 'pts', title: 'Pts', align: 'right', flex: 0.7, render: r => <Text variant="label">{r.res.points}</Text> },
      ]} />
      {table.some(t => t.flagged) && <Text variant="caption" color="textSecondary">“Review” marks a score unusually low for that player's handicap. A club admin checks it before it counts.</Text>}

      <Scorecard round={round} course={course} table={table} />

      {needsVerification && (
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="heading">Verification</Text>
            <Tag tone={round.attestedBy ? 'success' : 'warning'} label={round.attestedBy ? 'Verified' : 'Provisional'} />
          </View>
          {round.attestedBy
            ? <Text variant="bodySm" color="textSecondary">Confirmed by {playerById(state, round.attestedBy).name}. These scores count towards the monthly leaderboard.</Text>
            : <Text variant="bodySm" color="textSecondary">Competition scores count once a playing partner confirms them.</Text>}
          {!round.attestedBy && partners.map(pid => (
            <Button key={pid} variant="secondary" label={`${playerById(state, pid).name} confirms`} onPress={() => updateRound(setState, round.id, { attestedBy: pid })} />
          ))}
        </Card>
      )}

      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Text variant="heading" style={{ flex: 1 }}>Comments</Text>
          <Button inline variant={round.likes.includes(user.id) ? 'primary' : 'secondary'} icon="thumbsUp" label={`${round.likes.length}`}
            accessibilityLabel={round.likes.includes(user.id) ? 'Unlike round' : 'Like round'}
            onPress={() => updateRound(setState, round.id, r => ({ likes: r.likes.includes(user.id) ? r.likes.filter(x => x !== user.id) : [...r.likes, user.id] }))} />
        </View>
        {round.comments.length === 0 && <Text variant="bodySm" color="textSecondary">No comments yet.</Text>}
        {round.comments.map(c => (
          <Panel key={c.id} style={{ padding: 0 }}>
            <CommentBubble author={playerById(state, c.by).name} text={c.text} ago={timeAgo(c.at)} />
          </Panel>
        ))}
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
          <TextField containerStyle={{ flex: 1 }} placeholder="Say something nice…" value={draft} onChangeText={setDraft} onSubmitEditing={post} returnKeyType="send" />
          <Button inline label="Post" onPress={post} disabled={!draft.trim()} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button variant="secondary" label="Edit scores" style={{ flex: 1 }} onPress={() => { updateRound(setState, round.id, { complete: false }); navigation.replace('Round', { id: round.id }) }} />
        <Button variant="danger" label="Delete" style={{ flex: 1 }} onPress={remove} />
      </View>
    </Screen>
  )
}

const s = StyleSheet.create({
  holeHeader: {
    backgroundColor: color.surfaceInverse, borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl,
    paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.md, overflow: 'hidden', boxShadow: shadow.header, zIndex: 2,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm, paddingVertical: space.sm },
  holeCard: { backgroundColor: color.surfaceInverseDeep, borderRadius: radius.xl, padding: space.xl, flexDirection: 'row', alignItems: 'center' },
  chip: { borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, minWidth: 40, alignItems: 'center' },
  chipDone: { backgroundColor: 'rgba(52, 168, 83, 0.12)', borderColor: 'transparent' },
  chipOn: { backgroundColor: color.primary, borderColor: color.primary },
  puttRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.surfaceSunken, borderRadius: radius.md, paddingVertical: space.xs, paddingHorizontal: space.md },
})
