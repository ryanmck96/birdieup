// Live scoring (Figma "Score Counting") and the finished-round detail page.
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, radius, shadow, size, space } from '../theme'
import {
  Avatar, BottomSheet, Button, Card, CommentBubble, Dot, Icon, IconButton, Panel, PenaltyPicker, PuttPicker, ScoreMark, ScorePicker,
  HeaderBackdrop, Screen, StatRow, Tag, Text, TextField, Topo, TopBar,
} from '../components'
import { deleteRound, uid, updateRound, useStore, type Round } from '../store'
import {
  courseById, fmtDate, fmtIndex, fmtLabel, holeDone, liveStandings, me, orNR, playerById, roundCourse, roundStats, scoreName, shotsText, standings,
  timeAgo, toParStr, toParWords, type Standing,
} from '../domain'
import { strokeAllocation, type Course } from '../scoring'
import { entryProblem, PENALTIES, PENALTY_KINDS } from '../penalties'
import { confirm, DataTable, Scorecard } from './shared'
import type { ScreenProps } from '../navigation'

// ---------- Live scoring ----------

export function RoundScreen({ route, navigation }: ScreenProps<'Round'>) {
  const [state, setState] = useStore()
  const insets = useSafeAreaInsets()
  const round = state.rounds.find(r => r.id === route.params.id)
  const course = round && roundCourse(state, round)
  const [pos, setPos] = useState(() => (round ? Math.max(0, round.holes.findIndex(h => round.playerIds.some(p => !holeDone(round, p, h)))) : 0))
  const [openId, setOpenId] = useState<string | null>(round?.playerIds[0] ?? null)
  const [cardOpen, setCardOpen] = useState(false)
  if (!round || !course) return <Screen header={<TopBar title="Round" onBack={navigation.goBack} />}><Text>Round not found.</Text></Screen>

  const hole = round.holes[pos]
  const table = liveStandings(round, state)
  const last = pos === round.holes.length - 1
  const meta = courseById(state, round.courseId)
  const yards = meta?.tees.find(t => t.name === round.teeName)?.holeYards?.[hole]

  const goTo = (i: number) => { setPos(i); setOpenId(round.playerIds[0]) }

  const finish = () => {
    const done = () => {
      setCardOpen(false)
      updateRound(setState, round.id, { complete: true })
      navigation.replace('RoundDetail', { id: round.id })
    }
    const missing = round.holes.filter(h => round.playerIds.some(p => !holeDone(round, p, h))).length
    if (missing) confirm(`${missing} hole${missing > 1 ? 's have' : ' has'} no score for someone. Finish anyway?`, done, 'Finish')
    else done()
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[s.holeHeader, { paddingTop: insets.top + space.sm }]}>
        <HeaderBackdrop />
        <View style={s.headerRow}>
          <IconButton icon="back" label="Leave round, scores are saved" tint={color.textInverse} onPress={navigation.goBack} />
          <Text variant="title" color="textInverse" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>{meta?.name}</Text>
          <IconButton icon="scorecardLight" label="Scorecard and leaderboard" onPress={() => setCardOpen(true)} />
        </View>
        <View style={s.holeCard}>
          <View style={s.holeNav}>
            <HoleArrow dir="left" disabled={pos === 0} onPress={() => goTo(pos - 1)} />
            <View style={{ alignItems: 'center', gap: space.xs }}>
              <Text variant="label" color="textInverse">Hole</Text>
              <Text variant="displayHole" color="textAccent">{hole + 1}</Text>
            </View>
            <HoleArrow dir="right" disabled={last} onPress={() => goTo(pos + 1)} />
          </View>
          <StatRow tone="dark" compact stats={[{ label: 'Par', value: course.par[hole] }, { label: 'Yards', value: yards || '–' }, { label: 'S.I', value: course.si[hole] }]} />
        </View>
      </View>

      <ScrollView key={hole} contentContainerStyle={{ padding: size.screenGutter, paddingTop: space.xxl, gap: space.lg }}>
        {round.playerIds.map(pid => (
          <PlayerCard key={pid} round={round} course={course} hole={hole} standing={table.find(t => t.player.id === pid)!}
            open={openId === pid} onOpen={() => setOpenId(pid)} />
        ))}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
        {last ? <Button label="Finish round" onPress={finish} /> : <Button label="Next hole" onPress={() => goTo(pos + 1)} />}
      </View>

      <BottomSheet visible={cardOpen} title="Scorecard" onClose={() => setCardOpen(false)} footer={<Button variant="secondary" label="Finish round" onPress={finish} />}>
        <View style={{ gap: space.md }}>
          <Text variant="caption" color="textSecondary">{fmtLabel(round.format)} · {round.teeName} tees · Hole {pos + 1} of {round.holes.length}</Text>
          <View style={s.holeGrid}>
            {round.holes.map((h, i) => {
              const done = round.playerIds.every(p => holeDone(round, p, h))
              return (
                <Pressable key={h} accessibilityRole="button" accessibilityLabel={`Hole ${h + 1}${done ? ', scored' : ''}`} accessibilityState={{ selected: i === pos }}
                  onPress={() => { goTo(i); setCardOpen(false) }} style={[s.holeTile, done && s.holeDone, i === pos && s.holeOn]}>
                  <Text variant="labelMedium" color={i === pos ? 'onPrimary' : 'text'}>{h + 1}</Text>
                </Pressable>
              )
            })}
          </View>
        </View>
        {table.length > 1 && (
          <View style={{ gap: space.md }}>
            <Text variant="heading">Leaderboard</Text>
            <DataTable rows={table} rowKey={r => r.player.id} highlightFirst columns={[
              { key: 'pos', title: '#', flex: 0.4, render: (_, i) => i + 1 },
              { key: 'name', title: 'Player', flex: 2.5, render: r => r.player.name },
              { key: 'thru', title: 'Thru', align: 'center', render: r => r.res.thru },
              { key: 'shots', title: 'Shots', align: 'right', flex: 1.4, render: r => <Text variant="label">{shotsText(r)}</Text> },
              ...(round.format === 'stableford' ? [{ key: 'pts', title: 'Pts', align: 'right' as const, flex: 0.8, render: (r: Standing) => <Text variant="label">{r.res.points}</Text> }] : []),
            ]} />
          </View>
        )}
        <Scorecard round={round} course={course} table={table} />
      </BottomSheet>
    </View>
  )
}

function HoleArrow({ dir, disabled, onPress }: { dir: 'left' | 'right'; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={dir === 'left' ? 'Previous hole' : 'Next hole'} accessibilityState={{ disabled }}
      disabled={disabled} hitSlop={space.sm} onPress={onPress}
      style={({ pressed }) => [s.arrow, (pressed || disabled) && { opacity: disabled ? 0.3 : 0.7 }]}>
      <Icon name="caretRight" size={size.icon.md} style={dir === 'left' && { transform: [{ scaleX: -1 }] }} />
    </Pressable>
  )
}

/** One player's entry for the hole. Closed, it's a single row showing their score; open, it has every control. */
function PlayerCard({ round, course, hole, standing: st, open, onOpen }: {
  round: Round; course: Course; hole: number; standing: Standing; open: boolean; onOpen: () => void
}) {
  const [, setState] = useStore()
  const pid = st.player.id, name = st.player.name, par = course.par[hole]
  const shots = strokeAllocation(st.ph, course, round.holes)[hole]
  const score = round.scores[pid]?.[hole] ?? null
  const putts = round.putts?.[pid]?.[hole] ?? null
  const pickedUp = !!round.pickups?.[pid]?.[hole]
  const penalties = round.penalties?.[pid]?.[hole]
  const problem = entryProblem(score, putts, penalties)

  /** Copy of one player's 18-hole list with this hole replaced. */
  const put = <T,>(all: Record<string, T[]> | undefined, empty: T, v: T): Record<string, T[]> => {
    const arr = Array.from({ length: 18 }, (_, i) => all?.[pid]?.[i] ?? empty)
    arr[hole] = v
    return { ...all, [pid]: arr }
  }
  const save = (patch: (r: Round) => Partial<Round>) => updateRound(setState, round.id, patch)
  const setResult = (v: number | null, up: boolean) => save(r => ({ scores: put(r.scores, null, v), pickups: put(r.pickups, false, up) }))

  const result = pickedUp ? 'Picked up' : score != null ? scoreName(score, par) : null
  const header = (
    <View style={s.playerRow}>
      <Avatar name={name} photo={st.player.photo} tint={st.player.tint} />
      <View style={{ flex: 1, gap: space.xs }}>
        <View style={s.inline}>
          <Text variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Text>
          <Dot />
          <Text variant="label">{fmtIndex(round.handicaps[pid] ?? st.player.index)}</Text>
          {shots > 0 && <Text variant="label" color="success" accessibilityLabel={`Receives ${shots} shot${shots > 1 ? 's' : ''}`}>{'•'.repeat(shots)}</Text>}
        </View>
        <View style={s.inline}>
          <Text variant="caption" color="textSecondary">{open ? `PH ${st.ph}` : `Total ${shotsText(st)}`}</Text>
          {result && <><Dot /><Text variant="caption" color="textSecondary">{result}</Text></>}
          {result && round.format === 'stableford' && <><Dot /><Text variant="caption" color="textSecondary">{st.res.holePoints[hole]} pts</Text></>}
        </View>
      </View>
      {open
        ? (
          <View style={{ alignItems: 'flex-end', gap: space.xs }}>
            <Text variant="caption" color="textSecondary">Total{round.format === 'stableford' ? ` · ${st.res.points} pts` : ''}</Text>
            <Text variant="heading" accessibilityLabel={st.res.thru && !st.res.pickedUp ? `${st.res.gross} shots, ${toParWords(st.grossToPar)}` : undefined}>{shotsText(st)}</Text>
          </View>
        )
        : score != null ? <ScoreMark score={score} par={par} />
        : <Text variant="label" color={pickedUp ? 'text' : 'textLink'}>{pickedUp ? 'PU' : 'Add score'}</Text>}
    </View>
  )

  if (!open) return <Card onPress={onOpen}>{header}{problem && <Text variant="caption" color="warning" style={{ marginTop: space.sm }}>{problem}</Text>}</Card>
  return (
    <Card style={{ gap: space.lg }}>
      {header}
      <ScorePicker player={name} par={par} value={score} pickedUp={pickedUp} onScore={v => setResult(v, false)} onPickUp={up => setResult(null, up)} />
      <PuttPicker player={name} value={putts} onChange={v => save(r => ({ putts: put(r.putts, null, v) }))} />
      <PenaltyPicker player={name} value={penalties} onChange={p => save(r => ({ penalties: put(r.penalties, {}, p) }))} />
      {problem && <Text variant="caption" color="warning" accessibilityLiveRegion="polite">{problem}</Text>}
    </Card>
  )
}

// ---------- Round detail ----------

const ScoreToPar = ({ score, toPar, st }: { score: number; toPar: number; st: Standing }) => (
  <View style={{ alignItems: 'center', gap: space.xxs }}>
    <Text variant="labelMedium">{orNR(score, st.res.pickedUp)}</Text>
    {!st.res.pickedUp && st.res.thru > 0 && <Text variant="caption" color="textSecondary">{toParStr(toPar)}</Text>}
  </View>
)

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
  const myResult = table.find(t => t.player.id === user.id)
  const penaltyList = PENALTY_KINDS
    .map(k => ({ k, n: (round.penalties?.[user.id] ?? []).reduce((a, h) => a + (h?.[k] ?? 0), 0) }))
    .filter(x => x.n)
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
        {myResult && myResult.res.thru > 0 && !myResult.res.pickedUp && (
          <Text variant="bodySm" color="textSecondary">
            You took {myResult.res.gross} shots, {toParWords(myResult.grossToPar)}. With your playing handicap of {myResult.ph < 0 ? `+${-myResult.ph}` : myResult.ph}, your net score is{' '}
            <Text variant="label">{myResult.res.net}, {toParWords(myResult.toPar)}</Text>.
          </Text>
        )}
        {!!mine?.penalties && (
          <Text variant="caption" color="textSecondary">
            {mine.penalties} penalty stroke{mine.penalties > 1 ? 's' : ''}: {penaltyList.map(x => `${x.n} × ${PENALTIES[x.k].label}`).join(', ')}
          </Text>
        )}
      </View>

      <DataTable rows={table} rowKey={r => r.player.id} highlightFirst columns={[
        { key: 'pos', title: '#', flex: 0.4, render: (_, i) => i + 1 },
        { key: 'name', title: 'Player', flex: 2.4, render: r => (
          <View style={{ gap: space.xxs }}>
            <Text variant="labelMedium" numberOfLines={1}>{r.player.name}</Text>
            {r.flagged && <Tag tone="warning" label="Review" />}
          </View>
        ) },
        { key: 'ph', title: 'PH', align: 'center', flex: 0.7, render: r => r.ph },
        { key: 'gross', title: 'Gross', align: 'center', render: r => <ScoreToPar score={r.res.gross} toPar={r.grossToPar} st={r} /> },
        { key: 'net', title: 'Net', align: 'center', render: r => <ScoreToPar score={r.res.net} toPar={r.toPar} st={r} /> },
        { key: 'pts', title: 'Pts', align: 'right', flex: 0.7, render: r => <Text variant="label">{r.res.points}</Text> },
      ]} />
      {table.some(t => t.flagged) && <Text variant="caption" color="textSecondary">“Review” marks a score unusually low for that player's handicap. A club admin checks it before it counts.</Text>}

      {table.some(t => t.res.pickedUp > 0) && (
        <Text variant="caption" color="textSecondary">
          NR means no return: the player picked up on at least one hole{round.format === 'stableford' ? '. Their points still count.' : ', so they have no stroke play score.'}
        </Text>
      )}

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
            <CommentBubble author={playerById(state, c.by).name} photo={playerById(state, c.by).photo} tint={playerById(state, c.by).tint} text={c.text} ago={timeAgo(c.at)} />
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
    backgroundColor: color.bg, borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl,
    paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.md, overflow: 'hidden', boxShadow: shadow.header, zIndex: 2,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm, paddingVertical: space.sm },
  holeCard: { backgroundColor: color.surfaceInverseDeep, borderRadius: radius.xl, padding: space.xl, gap: space.lg },
  holeNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { backgroundColor: color.glassOnDark, borderRadius: radius.sm, padding: space.sm },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  footer: { paddingHorizontal: size.screenGutter, paddingTop: space.md, backgroundColor: color.bg, borderTopWidth: 1, borderTopColor: color.divider },
  holeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  holeTile: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, alignItems: 'center', justifyContent: 'center' },
  holeDone: { backgroundColor: 'rgba(52, 168, 83, 0.12)', borderColor: 'transparent' },
  holeOn: { backgroundColor: color.primary, borderColor: color.primary },
})
