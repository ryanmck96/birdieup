// Home: brand header with handicap card (collapses on scroll) and the activity feed. Figma "Home".
import { useState } from 'react'
import { FlatList, LayoutAnimation, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { color, space, size } from '../theme'
import { AppHeader, Button, EmptyState, RoundFeedCard, Text } from '../components'
import { useStore, updateRound } from '../store'
import { fmtDate, fmtIndex, me, playerById, playerStats, roundCourse, roundStats, courseById, timeAgo } from '../domain'
import { memberPrefix } from '../signup'
import { usePlayFlow } from './PlayFlow'
import { TAB_BAR_SPACE } from './shared'
import type { Round } from '../store'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { TabParams } from '../navigation'

export function HomeScreen({ navigation }: BottomTabScreenProps<TabParams, 'Home'>) {
  const [state, setState] = useStore()
  const { openPlay } = usePlayFlow()
  const [collapsed, setCollapsed] = useState(false)
  const user = me(state)
  const stats = playerStats(user.id, state)

  // One feed card per player per completed round, newest first.
  const feed = state.rounds
    .filter(r => r.complete)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap(r => r.playerIds.map(pid => ({ round: r, pid })))

  const live = state.rounds.find(r => !r.complete)

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = e.nativeEvent.contentOffset.y > 60
    if (next !== collapsed) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
      setCollapsed(next)
    }
  }

  const toggleLike = (r: Round) =>
    updateRound(setState, r.id, x => ({ likes: x.likes.includes(user.id) ? x.likes.filter(id => id !== user.id) : [...x.likes, user.id] }))

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <AppHeader
        collapsed={collapsed}
        photo={user.photo}
        onProfile={() => navigation.getParent()?.navigate('Profile')}
        handicap={{
          index: fmtIndex(user.index),
          member: state.profile.memberNo ? { label: `${memberPrefix(state.profile.handicapBody)} No`, value: state.profile.memberNo } : undefined,
          club: state.profile.club,
          rounds: stats.played,
          best: stats.best ?? '–',
          avg: stats.avg ?? '–',
        }}
      />
      <FlatList
        data={feed}
        keyExtractor={item => `${item.round.id}:${item.pid}`}
        onScroll={onScroll}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingHorizontal: size.screenGutter, paddingTop: space.huge, paddingBottom: TAB_BAR_SPACE, gap: space.xl }}
        ListHeaderComponent={
          <View style={{ gap: space.xl }}>
            {live && (
              <Button label={`Resume round · ${courseById(state, live.courseId)?.name ?? ''}`} onPress={() => navigation.getParent()?.navigate('Round', { id: live.id })} />
            )}
            <Text variant="heading">Activity Feed</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState title="No rounds yet" body="Log your first round and it'll show up here for your mates to see."
            action={<Button label="Play a round" inline onPress={() => openPlay()} style={{ marginTop: space.md }} />} />
        }
        renderItem={({ item: { round, pid }, index }) => {
          const p = playerById(state, pid)
          const course = courseById(state, round.courseId)
          const rs = roundStats(round, pid, state)
          const last = round.comments[round.comments.length - 1]
          const author = last && playerById(state, last.by)
          const rated = roundCourse(state, round)
          return (
            <RoundFeedCard
              playerName={p.name}
              playerPhoto={p.photo}
              playerTint={p.tint}
              playerIndex={fmtIndex(round.handicaps[pid] ?? p.index)}
              course={course?.name ?? 'Unknown course'}
              location={course?.location ?? ''}
              teeName={rated?.tee ?? round.teeName}
              date={fmtDate(round.date)}
              photo={index === 0}
              stats={[
                round.format === 'stableford' ? { label: 'Points', value: rs.points } : { label: 'Score', value: rs.gross },
                { label: 'Putts', value: rs.putts ?? '–' },
                { label: 'GIR%', value: rs.girPct ?? '–' },
              ]}
              likes={round.likes.length}
              liked={round.likes.includes(user.id)}
              comments={round.comments.length}
              latestComment={last ? { author: author.name, photo: author.photo, tint: author.tint, text: last.text, ago: timeAgo(last.at) } : undefined}
              onLike={() => toggleLike(round)}
              onPress={() => navigation.getParent()?.navigate('RoundDetail', { id: round.id })}
            />
          )
        }}
      />
    </View>
  )
}
