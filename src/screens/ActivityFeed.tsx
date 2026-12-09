// Activity feed: one card per player per finished round. Home shows the latest few; "View all" opens the full list.
import { FlatList, View } from 'react-native'
import { space, size } from '../theme'
import { EmptyState, RoundFeedCard, TopBar } from '../components'
import { useStore, updateRound, type Round, type State } from '../store'
import { courseById, fmtDate, fmtIndex, me, playerById, roundCourse, roundStats, timeAgo } from '../domain'
import type { ScreenProps } from '../navigation'
import { useNavigation } from '@react-navigation/native'

export interface FeedEntry { round: Round; pid: string }

/** Newest first. */
export const feedEntries = (s: State): FeedEntry[] => s.rounds
  .filter(r => r.complete)
  .slice()
  .sort((a, b) => b.date.localeCompare(a.date))
  .flatMap(r => r.playerIds.map(pid => ({ round: r, pid })))

export const feedKey = (e: FeedEntry) => `${e.round.id}:${e.pid}`

/** `photo` shows the course photo: Home uses it on the newest card only. */
export function FeedItem({ entry: { round, pid }, photo }: { entry: FeedEntry; photo?: boolean }) {
  const [state, setState] = useStore()
  const navigation = useNavigation()
  const user = me(state)
  const p = playerById(state, pid)
  const course = courseById(state, round.courseId)
  const rs = roundStats(round, pid, state)
  const last = round.comments[round.comments.length - 1]
  const author = last && playerById(state, last.by)
  const rated = roundCourse(state, round)
  const toggleLike = () =>
    updateRound(setState, round.id, x => ({ likes: x.likes.includes(user.id) ? x.likes.filter(id => id !== user.id) : [...x.likes, user.id] }))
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
      photo={photo}
      stats={[
        round.format === 'stableford' ? { label: 'Points', value: rs.points } : { label: 'Score', value: rs.gross },
        { label: 'Putts', value: rs.putts ?? '–' },
        { label: 'GIR%', value: rs.girPct ?? '–' },
      ]}
      likes={round.likes.length}
      liked={round.likes.includes(user.id)}
      comments={round.comments.length}
      latestComment={last ? { author: author.name, photo: author.photo, tint: author.tint, text: last.text, ago: timeAgo(last.at) } : undefined}
      onLike={toggleLike}
      onPress={() => navigation.navigate('RoundDetail', { id: round.id })}
    />
  )
}

export function ActivityScreen({ navigation }: ScreenProps<'Activity'>) {
  const [state] = useStore()
  const feed = feedEntries(state)
  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Activity" onBack={navigation.goBack} />
      <FlatList
        data={feed}
        keyExtractor={feedKey}
        contentContainerStyle={{ padding: size.screenGutter, gap: space.xl, paddingBottom: space.giant }}
        ListEmptyComponent={<EmptyState title="No rounds yet" body="Finished rounds from you and your friends show up here." />}
        renderItem={({ item, index }) => <FeedItem entry={item} photo={index === 0} />}
      />
    </View>
  )
}
