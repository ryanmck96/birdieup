// Friends tab: casual friends leaderboard (spec 2.2) and head-to-head profile (spec 2.6).
import { useState } from 'react'
import { View } from 'react-native'
import { space } from '../theme'
import { Avatar, Button, Card, ListRow, Screen, StatRow, Text, TextField, TierBadge, TierRing, TopBar } from '../components'
import { addPlayer, useStore } from '../store'
import { fmtDate, fmtIndex, headToHead, me, playerById, playerStats, playerTier, roundCourse, roundStats } from '../domain'
import { DataTable, TAB_BAR_SPACE } from './shared'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { ScreenProps, TabParams } from '../navigation'

export function FriendsScreen({ navigation }: BottomTabScreenProps<TabParams, 'Friends'>) {
  const [state, setState] = useStore()
  const [name, setName] = useState('')
  const [idx, setIdx] = useState('')
  const user = me(state)
  const rows = state.players
    .map(p => ({ p, st: playerStats(p.id, state), tier: playerTier(p.id, state).tier }))
    .sort((a, b) => (a.st.best ?? 999) - (b.st.best ?? 999))
  const add = () => {
    if (!name.trim()) return
    addPlayer(setState, name, Number(idx) || 0)
    setName(''); setIdx('')
  }

  return (
    <Screen header={<TopBar title="Friends" />} bottomInset={TAB_BAR_SPACE}>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Leaderboard</Text>
        <Text variant="caption" color="textSecondary">Just for bragging rights. Ranked by lowest round. Friends' tiers only count rounds saved on this phone.</Text>
        <DataTable rows={rows} rowKey={r => r.p.id} highlightFirst columns={[
          { key: 'pos', title: '#', flex: 0.4, render: (_, i) => i + 1 },
          { key: 'name', title: 'Player', flex: 2.6, render: r => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <TierRing tier={r.tier} width={1.5}>
                <Avatar name={r.p.name} photo={r.p.photo} tint={r.p.tint} size="sm" tone={r.p.id === user.id ? 'info' : 'primary'} />
              </TierRing>
              <View style={{ flexShrink: 1, gap: 2 }}>
                <Text variant="labelMedium" numberOfLines={1}>{r.p.name}</Text>
                <Text variant="micro" color="textSecondary">{r.tier.name}</Text>
              </View>
            </View>
          ) },
          { key: 'hi', title: 'HI', align: 'center', flex: 0.8, render: r => fmtIndex(r.p.index) },
          { key: 'rds', title: 'Rds', align: 'center', flex: 0.6, render: r => r.st.played },
          { key: 'best', title: 'Best', align: 'right', flex: 0.7, render: r => <Text variant="label">{r.st.best ?? '–'}</Text> },
        ]} />
      </View>

      <View style={{ gap: space.md }}>
        <Text variant="heading">Your friends</Text>
        <View>
          {state.players.filter(p => p.id !== user.id).map((p, i, arr) => {
            const h = headToHead(user.id, p.id, state)
            return (
              <ListRow key={p.id} title={p.name} leading={<Avatar name={p.name} />}
                subtitle={`Handicap ${fmtIndex(p.index)} · ${h.played ? `You ${h.wins}–${h.losses}${h.halved ? `–${h.halved}` : ''}` : 'No rounds together yet'}`}
                divider={i < arr.length - 1} onPress={() => navigation.getParent()?.navigate('Friend', { id: p.id })} />
            )
          })}
        </View>
        <Card style={{ gap: space.md }}>
          <Text variant="label">Add a friend</Text>
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
            <TextField containerStyle={{ flex: 1 }} placeholder="Name" value={name} onChangeText={setName} />
            <TextField containerStyle={{ width: 84 }} placeholder="HI" keyboardType="decimal-pad" value={idx} onChangeText={setIdx} onSubmitEditing={add} />
          </View>
          <Button label="Add friend" onPress={add} disabled={!name.trim()} />
          <Text variant="caption" color="textSecondary">Invites by email or username arrive with accounts. For now friends live on this phone.</Text>
        </Card>
      </View>
    </Screen>
  )
}

export function FriendScreen({ route, navigation }: ScreenProps<'Friend'>) {
  const [state] = useStore()
  const friend = playerById(state, route.params.id)
  const user = me(state)
  const st = playerStats(friend.id, state)
  const tier = playerTier(friend.id, state).tier
  const h = headToHead(user.id, friend.id, state)
  const history = state.rounds.filter(r => r.complete && r.playerIds.includes(friend.id)).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <Screen header={<TopBar title={friend.name} onBack={navigation.goBack} />}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <TierRing tier={tier}><Avatar name={friend.name} photo={friend.photo} tint={friend.tint} /></TierRing>
        <TierBadge tier={tier} size="sm" align="center" />
        <Text variant="displaySm">{fmtIndex(friend.index)}</Text>
        <Text variant="caption" color="textSecondary">Handicap index</Text>
      </View>
      <StatRow stats={[{ label: 'Rounds', value: st.played }, { label: 'Best', value: st.best ?? '–' }, { label: 'Avg', value: st.avg ?? '–' }]} />
      <Card style={{ gap: space.md }}>
        <Text variant="heading">Head to head</Text>
        {h.played === 0
          ? <Text variant="bodySm" color="textSecondary">Play a round together to start your record.</Text>
          : <>
              <StatRow stats={[{ label: 'You won', value: h.wins }, { label: 'They won', value: h.losses }, { label: 'Halved', value: h.halved }]} />
              <Text variant="caption" color="textSecondary">
                {h.avgDiff == null ? `From ${h.played} round${h.played > 1 ? 's' : ''} together.` : `Across ${h.played} round${h.played > 1 ? 's' : ''}, you average ${Math.abs(h.avgDiff)} shots ${h.avgDiff <= 0 ? 'better' : 'worse'} per round.`}
              </Text>
            </>}
      </Card>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Round history</Text>
        {history.length === 0 && <Text variant="bodySm" color="textSecondary">No rounds yet.</Text>}
        <View>
          {history.map((r, i) => {
            const c = roundCourse(state, r)
            return (
              <ListRow key={r.id} title={c?.name ?? 'Course'} subtitle={`${fmtDate(r.date)} · ${r.holes.length} holes`}
                trailing={<Text variant="title">{roundStats(r, friend.id, state).gross}</Text>} divider={i < history.length - 1}
                onPress={() => navigation.navigate('RoundDetail', { id: r.id })} />
            )
          })}
        </View>
      </View>
    </Screen>
  )
}
