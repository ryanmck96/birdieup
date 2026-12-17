// Rewards tab: monthly club leaderboard with position points (spec 2.2, 3), competitions list,
// tournament detail with countback + CSV share, and create-tournament (spec 2.5).
import { useState } from 'react'
import { Share, View } from 'react-native'
import { color, radius, space } from '../theme'
import {
  Avatar, Button, Card, Checkbox, ListRow, Location, Screen, SegmentedControl, StatRow, Tag, Text, TextField, TopBar,
} from '../components'
import { addPlayer, claimPrize, saveMonthPrizes, today, uid, useStore, type Tournament } from '../store'
import { POSITION_POINTS, claimForPrize, claimablePrize, eventLeaderboard, fmtDate, fmtIndex, fmtLabel, makeRewardCode, me, orNR, monthKey, monthlyLeaderboard, prizesForMonth, toParStr } from '../domain'
import type { Format } from '../scoring'
import { CoursePickerField, usePlayFlow } from './PlayFlow'
import { DataTable, TAB_BAR_SPACE, notify } from './shared'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { ScreenProps, TabParams } from '../navigation'

const monthName = (key: string) => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
const shiftMonth = (key: string, by: number) => {
  const d = new Date(`${key}-01T00:00:00`)
  d.setMonth(d.getMonth() + by)
  return d.toISOString().slice(0, 7)
}
const MEDALS = ['🥇', '🥈', '🥉']
const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] ?? ['th', 'st', 'nd', 'rd'][n % 100] ?? 'th'}`

export function RewardsScreen({ navigation }: BottomTabScreenProps<TabParams, 'Rewards'>) {
  const [state] = useStore()
  const [month, setMonth] = useState(monthKey(today()))
  const board = monthlyLeaderboard(state, month)
  const user = me(state)
  const myRank = board.findIndex(r => r.player.id === user.id)
  const current = month === monthKey(today())
  const events = state.tournaments.slice().sort((a, b) => b.date.localeCompare(a.date))
  const prizes = prizesForMonth(state, month)
  const claimable = claimablePrize(state, month, user.id)
  const myClaim = prizes.map(p => claimForPrize(state, p.id, user.id)).find(Boolean)

  return (
    <Screen header={<TopBar title="Rewards" />} bottomInset={TAB_BAR_SPACE}>
      <View style={{ backgroundColor: color.surfaceInverseDeep, borderRadius: radius.xl, padding: space.xl, gap: space.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="label" color="textInverse" onPress={() => setMonth(m => shiftMonth(m, -1))} accessibilityRole="button" accessibilityLabel="Previous month">‹</Text>
          <Text variant="label" color="textInverse">{monthName(month)}</Text>
          <Text variant="label" color="textInverse" onPress={() => !current && setMonth(m => shiftMonth(m, 1))} accessibilityRole="button" accessibilityLabel="Next month" style={{ opacity: current ? 0.3 : 1 }}>›</Text>
        </View>
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <Text variant="caption" color="textInverse" style={{ opacity: 0.6 }}>Your position</Text>
          <Text variant="displayXl" color="textAccent">{myRank >= 0 ? `#${myRank + 1}` : '–'}</Text>
        </View>
        <StatRow tone="dark" stats={[
          { label: 'Points', value: myRank >= 0 ? board[myRank].points : 0 },
          { label: 'Events', value: myRank >= 0 ? board[myRank].events : 0 },
          { label: 'Wins', value: myRank >= 0 ? board[myRank].wins : 0 },
        ]} />
        <Text variant="caption" color="textInverse" align="center" style={{ opacity: 0.7 }}>
          {current ? 'Leaderboard closes at the end of the month. Top 3 win rewards.' : 'Final standings.'}
        </Text>
      </View>

      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="heading">Prizes</Text>
          <Button inline variant="secondary" label="Set prizes" onPress={() => navigation.getParent()?.navigate('ManagePrizes', { month })} />
        </View>
        {claimable && (
          <Card onPress={() => navigation.getParent()?.navigate('ClaimReward', { prizeId: claimable.id })} style={{ backgroundColor: color.surfaceInverseDeep, gap: space.xs }}>
            <Text variant="label" color="textAccent">You finished {ordinal(myRank + 1)} — claim your prize</Text>
            <Text variant="title" color="textInverse">{claimable.title}</Text>
            <Text variant="caption" color="textInverse" style={{ opacity: 0.7 }}>Tap to claim ›</Text>
          </Card>
        )}
        {prizes.length === 0
          ? <Text variant="bodySm" color="textSecondary">No prizes set for this month yet.{current ? ' Add partner-funded prizes to drive the leaderboard.' : ''}</Text>
          : <View>
              {prizes.map((p, i) => (
                <ListRow key={p.id} title={p.title}
                  subtitle={p.sponsor ? `${ordinal(p.position)} place · ${p.sponsor}` : `${ordinal(p.position)} place`}
                  leading={<Text variant="title">{MEDALS[p.position - 1] ?? `#${p.position}`}</Text>}
                  trailing={claimForPrize(state, p.id, user.id) ? <Tag tone="success" label="Claimed" /> : undefined}
                  divider={i < prizes.length - 1} />
              ))}
            </View>}
        {myClaim && (
          <Card style={{ gap: space.xs }}>
            <Text variant="caption" color="textSecondary">Your reward code</Text>
            <Text variant="title" color="textAccent">{myClaim.code}</Text>
          </Card>
        )}
      </View>

      <View style={{ gap: space.md }}>
        <Text variant="heading">Monthly leaderboard</Text>
        {board.length === 0
          ? <Text variant="bodySm" color="textSecondary">No verified competition scores this month. Only competition rounds confirmed by a playing partner count; casual rounds never do.</Text>
          : <DataTable rows={board} rowKey={r => r.player.id} highlightFirst columns={[
              { key: 'pos', title: '#', flex: 0.5, render: (_, i) => MEDALS[i] ?? i + 1 },
              { key: 'name', title: 'Player', flex: 2.6, render: r => (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Avatar name={r.player.name} photo={r.player.photo} tint={r.player.tint} size="sm" tone={r.player.id === user.id ? 'info' : 'primary'} />
                  <Text variant="labelMedium" numberOfLines={1} style={{ flexShrink: 1 }}>{r.player.name}</Text>
                </View>
              ) },
              { key: 'ev', title: 'Events', align: 'center', render: r => r.events },
              { key: 'pts', title: 'Pts', align: 'right', flex: 0.7, render: r => <Text variant="label">{r.points}</Text> },
            ]} />}
        <Text variant="caption" color="textSecondary">Points per event: {POSITION_POINTS.slice(0, 5).join(', ')}… for 1st to 5th. Flagged scores don't count until reviewed.</Text>
      </View>

      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="heading">Competitions</Text>
          <Button inline variant="secondary" label="+ Create" onPress={() => navigation.getParent()?.navigate('CreateTournament')} />
        </View>
        {events.length === 0 && <Text variant="bodySm" color="textSecondary">No competitions yet. Create one for your society or club.</Text>}
        <View>
          {events.map((t, i) => {
            const c = state.courses.find(x => x.id === t.courseId)
            return (
              <ListRow key={t.id} title={t.name} subtitle={`${c?.name ?? ''} · ${fmtDate(t.date)} · ${fmtLabel(t.format)}`}
                trailing={`${t.playerIds.length} players`} divider={i < events.length - 1}
                onPress={() => navigation.getParent()?.navigate('Tournament', { id: t.id })} />
            )
          })}
        </View>
      </View>
    </Screen>
  )
}

export function TournamentScreen({ route, navigation }: ScreenProps<'Tournament'>) {
  const [state] = useStore()
  const { openPlay } = usePlayFlow()
  const t = state.tournaments.find(x => x.id === route.params.id)
  if (!t) return <Screen header={<TopBar title="Competition" onBack={navigation.goBack} />}><Text>Not found.</Text></Screen>
  const c = state.courses.find(x => x.id === t.courseId)
  const board = eventLeaderboard(t, state)
  const stable = t.format === 'stableford'

  const share = () => {
    const lines = [['Pos', 'Player', 'Gross', 'Net', 'Net to par', 'Points', 'Status'].join(',')]
    board.forEach((r, i) => lines.push([i + 1, `"${r.player.name}"`, orNR(r.gross, r.pickedUp), orNR(r.net, r.pickedUp), orNR(r.toPar, r.pickedUp), r.points, r.provisional ? 'provisional' : 'verified'].join(',')))
    Share.share({ title: `${t.name} leaderboard`, message: lines.join('\n') }).catch(() => notify('Sharing is not available here'))
  }

  return (
    <Screen header={<TopBar title={t.name} onBack={navigation.goBack} />}>
      <View style={{ gap: space.sm }}>
        <Location text={`${c?.name ?? ''} · ${t.teeName} tees`} flag={false} />
        <Text variant="caption" color="textSecondary">{fmtDate(t.date)} · {fmtLabel(t.format)} · Ties on countback (last 9, 6, 3, 1)</Text>
      </View>
      <DataTable rows={board} rowKey={r => r.player.id} highlightFirst={board[0]?.thru > 0} columns={[
        { key: 'pos', title: '#', flex: 0.4, render: (_, i) => i + 1 },
        { key: 'name', title: 'Player', flex: 2.6, render: r => (
          <View style={{ gap: 3 }}>
            <Text variant="labelMedium" numberOfLines={1}>{r.player.name}</Text>
            {r.thru > 0 && <Tag tone={r.provisional ? 'warning' : 'success'} label={r.flagged ? 'Under review' : r.provisional ? 'Provisional' : 'Verified'} />}
          </View>
        ) },
        { key: 'thru', title: 'Thru', align: 'center', flex: 0.7, render: r => r.thru || '–' },
        { key: 'score', title: stable ? 'Pts' : 'Net', align: 'center', flex: 0.7, render: r => <Text variant="label">{r.thru ? (stable ? r.points : orNR(toParStr(r.toPar), r.pickedUp)) : '–'}</Text> },
        { key: 'gross', title: 'Gross', align: 'right', flex: 0.8, render: r => (r.thru ? orNR(r.gross, r.pickedUp) : '–') },
      ]} />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label="Start a round" style={{ flex: 2 }} onPress={() => openPlay({ tournamentId: t.id })} />
        <Button label="Share CSV" variant="secondary" style={{ flex: 1 }} onPress={share} />
      </View>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Rounds</Text>
        {t.roundIds.length === 0 && <Text variant="bodySm" color="textSecondary">No rounds yet.</Text>}
        <View>
          {t.roundIds.map((rid, i) => {
            const r = state.rounds.find(x => x.id === rid)
            if (!r) return null
            return (
              <ListRow key={rid} title={`${fmtDate(r.date)} · ${r.playerIds.length} players`} subtitle={r.complete ? (r.attestedBy ? 'Verified' : 'Awaiting confirmation') : 'In progress'}
                divider={i < t.roundIds.length - 1} onPress={() => navigation.navigate(r.complete ? 'RoundDetail' : 'Round', { id: r.id })} />
            )
          })}
        </View>
      </View>
    </Screen>
  )
}

export function CreateTournamentScreen({ navigation }: ScreenProps<'CreateTournament'>) {
  const [state, setState] = useStore()
  const user = me(state)
  const [name, setName] = useState('')
  const [date, setDate] = useState(today())
  const [courseId, setCourseId] = useState(state.recentCourseIds[0] ?? '')
  const course = state.courses.find(c => c.id === courseId)
  const [teeName, setTeeName] = useState(course?.tees[0]?.name ?? '')
  const [format, setFormat] = useState<Format>('stableford')
  const [ids, setIds] = useState<string[]>([user.id])
  const [newName, setNewName] = useState('')
  const [newIdx, setNewIdx] = useState('')
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)

  const add = () => {
    if (!newName.trim()) return
    const p = addPlayer(setState, newName, Number(newIdx) || 0)
    setIds(x => [...x, p.id]); setNewName(''); setNewIdx('')
  }
  const create = () => {
    const t: Tournament = { id: uid(), name: name.trim() || 'Competition', courseId, teeName, date, format, playerIds: ids, roundIds: [] }
    setState(s => ({ ...s, tournaments: [...s.tournaments, t] }))
    navigation.replace('Tournament', { id: t.id })
  }

  return (
    <Screen header={<TopBar title="Create competition" onBack={navigation.goBack} />}>
      <TextField label="Name" placeholder="e.g. Saturday Society Cup" value={name} onChangeText={setName} />
      <TextField label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} keyboardType="numbers-and-punctuation" />
      <SegmentedControl label="Format" value={format} onChange={setFormat}
        options={[{ value: 'stableford', label: 'Stableford' }, { value: 'stroke', label: 'Stroke play' }]} />
      <CoursePickerField courseId={courseId} onChange={(id, fresh) => { setCourseId(id); setTeeName((fresh ?? state.courses.find(c => c.id === id))?.tees[0]?.name ?? '') }} />
      {course && <SegmentedControl label="Tee" value={teeName} onChange={setTeeName} options={course.tees.map(t => ({ value: t.name, label: t.name }))} />}
      <View style={{ gap: space.md }}>
        <Text variant="title">Field ({ids.length})</Text>
        <View>
          {state.players.map((p, i) => (
            <ListRow key={p.id} title={p.id === user.id ? `${p.name} (you)` : p.name} subtitle={`Handicap ${fmtIndex(p.index)}`}
              leading={<Checkbox checked={ids.includes(p.id)} />} divider={i < state.players.length - 1}
              onPress={() => setIds(x => (x.includes(p.id) ? x.filter(y => y !== p.id) : [...x, p.id]))} />
          ))}
        </View>
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
            <TextField containerStyle={{ flex: 1 }} placeholder="Add a player" value={newName} onChangeText={setNewName} />
            <TextField containerStyle={{ width: 84 }} placeholder="HI" keyboardType="decimal-pad" value={newIdx} onChangeText={setNewIdx} onSubmitEditing={add} />
          </View>
          <Button variant="secondary" label="Add to field" onPress={add} disabled={!newName.trim()} />
        </Card>
      </View>
      <Button label="Create competition" disabled={ids.length < 2 || !validDate || !course} onPress={create} />
      {ids.length < 2 && <Text variant="caption" color="textSecondary" align="center">Add at least 2 players.</Text>}
    </Screen>
  )
}

export function ManagePrizesScreen({ route, navigation }: ScreenProps<'ManagePrizes'>) {
  const [state, setState] = useStore()
  const { month } = route.params
  const existing = prizesForMonth(state, month)
  const [rows, setRows] = useState(() =>
    [1, 2, 3].map(pos => {
      const p = existing.find(x => x.position === pos)
      return { position: pos, title: p?.title ?? '', sponsor: p?.sponsor ?? '' }
    }),
  )
  const setRow = (i: number, patch: Partial<{ title: string; sponsor: string }>) =>
    setRows(rs => rs.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const save = () => {
    saveMonthPrizes(setState, month, rows.filter(x => x.title.trim()).map(x => ({ position: x.position, title: x.title.trim(), sponsor: x.sponsor.trim() || undefined })))
    navigation.goBack()
  }
  return (
    <Screen header={<TopBar title="Set prizes" onBack={navigation.goBack} />}>
      <Text variant="bodySm" color="textSecondary">Prizes for {monthName(month)}. Winners can claim once the month closes. Partner-funded prizes show the sponsor to the whole leaderboard.</Text>
      {rows.map((x, i) => (
        <Card key={x.position} style={{ gap: space.md }}>
          <Text variant="label">{MEDALS[i]} {ordinal(x.position)} place</Text>
          <TextField label="Prize" placeholder="e.g. £25 American Golf voucher" value={x.title} onChangeText={t => setRow(i, { title: t })} />
          <TextField label="Sponsor (optional)" placeholder="e.g. American Golf" value={x.sponsor} onChangeText={t => setRow(i, { sponsor: t })} />
        </Card>
      ))}
      <Button label="Save prizes" onPress={save} />
    </Screen>
  )
}

export function ClaimRewardScreen({ route, navigation }: ScreenProps<'ClaimReward'>) {
  const [state, setState] = useStore()
  const user = me(state)
  const prize = state.prizes.find(p => p.id === route.params.prizeId)
  const [claim, setClaim] = useState(() => (prize ? claimForPrize(state, prize.id, user.id) : undefined))
  if (!prize) return <Screen header={<TopBar title="Reward" onBack={navigation.goBack} />}><Text>Not found.</Text></Screen>

  const doClaim = () => {
    const code = makeRewardCode()
    claimPrize(setState, prize.id, user.id, code)
    setClaim({ id: '', prizeId: prize.id, playerId: user.id, at: Date.now(), code, status: 'pending' })
  }
  const share = () => { if (claim) Share.share({ message: `My BirdieUp reward: ${prize.title} — code ${claim.code}` }).catch(() => notify('Sharing is not available here')) }

  return (
    <Screen header={<TopBar title="Your reward" onBack={navigation.goBack} />}>
      <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.lg }}>
        <Text variant="displayXl">🏆</Text>
        <Text variant="title" align="center">{prize.title}</Text>
        {prize.sponsor ? <Text variant="caption" color="textSecondary">Sponsored by {prize.sponsor}</Text> : null}
      </View>
      {claim ? (
        <>
          <Card style={{ gap: space.xs, alignItems: 'center' }}>
            <Text variant="caption" color="textSecondary">Your redemption code</Text>
            <Text variant="displayXl" color="textAccent">{claim.code}</Text>
          </Card>
          <Text variant="caption" color="textSecondary" align="center">Show this code at {prize.sponsor ?? 'the partner'} to redeem. A confirmation is on its way to your email.</Text>
          <Button label="Share code" variant="secondary" onPress={share} />
          <Button label="Done" onPress={() => navigation.goBack()} />
        </>
      ) : (
        <>
          <Text variant="body" align="center" color="textSecondary">You've earned this reward. Claim it to get your redemption code.</Text>
          <Button label="Claim reward" onPress={doClaim} />
        </>
      )}
    </Screen>
  )
}
