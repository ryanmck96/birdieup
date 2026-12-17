// Home: brand header with handicap card and tier strip (collapses on scroll), quick actions, the latest activity,
// refer a friend, this month's rewards and the quickest ways to earn tier XP.
import { useRef, useState } from 'react'
import { Animated, Share, View, type ScrollViewInstance, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { color, space, size } from '../theme'
import { AppHeader, Button, EmptyState, FadeIn, LinkButton, PromoCard, QuickActions, SectionHeader, Text, TierBadge, type QuickAction } from '../components'
import { today, useStore } from '../store'
import { courseById, fmtIndex, me, monthKey, monthlyLeaderboard, playedRounds, ordinal, playerStats, playerTier, unclaimedWins } from '../domain'
import { tierTips } from '../tiers'
import { memberPrefix } from '../signup'
import { usePlayFlow } from './PlayFlow'
import { FeedItem, feedEntries, feedKey } from './ActivityFeed'
import { TipList } from './TierTips'
import { WonCard } from './WonCard'
import { TAB_BAR_SPACE, notify } from './shared'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { TabParams } from '../navigation'

const FEED_PREVIEW = 4

const greetingFor = (d: Date) => (d.getHours() < 12 ? 'Good morning' : d.getHours() < 18 ? 'Good afternoon' : 'Good evening')

const INVITE = "I'm tracking my golf on BirdieUp. Join me so we can compare rounds and take each other on."

export function HomeScreen({ navigation }: BottomTabScreenProps<TabParams, 'Home'>) {
  const [state] = useStore()
  const { openPlay } = usePlayFlow()
  const scrollY = useRef(new Animated.Value(0)).current
  const scroller = useRef<ScrollViewInstance>(null)
  const [header, setHeader] = useState({ height: 0, range: 0 })
  const user = me(state)
  const stats = playerStats(user.id, state)
  const tier = playerTier(user.id, state)
  const tips = tierTips(playedRounds(user.id, state), today())
  const feed = feedEntries(state)
  const wins = unclaimedWins(state, user.id)
  const live = state.rounds.find(r => !r.complete)
  const root = navigation.getParent()

  const month = monthKey(today())
  const board = monthlyLeaderboard(state, month)
  const myRow = board.findIndex(r => r.player.id === user.id)
  const now = new Date()
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate()
  const monthName = now.toLocaleDateString('en-GB', { month: 'long' })

  // Account nudges come first while they're relevant, then the everyday actions.
  const actions: QuickAction[] = [
    { key: 'play', title: 'Play a round', detail: 'Score it hole by hole', icon: 'tabPlay', onPress: () => openPlay() },
    { key: 'comp', title: 'Tournaments', detail: 'Create or join a competition', icon: 'trophy', onPress: () => root?.navigate('CreateTournament') },
    !user.photo && { key: 'photo', title: 'Add a photo', detail: 'So your mates know it is you', icon: 'user', onPress: () => root?.navigate('Profile') },
    state.profile.goalIndex == null && { key: 'goal', title: 'Set a goal', detail: 'Pick a handicap to aim for', icon: 'tabStats', onPress: () => root?.navigate('Profile') },
    { key: 'friend', title: 'Add a friend', detail: 'Compare rounds head to head', icon: 'tabFriends', onPress: () => navigation.navigate('Friends') },
    { key: 'calc', title: 'Handicap calculator', detail: 'What you need to shoot', icon: 'scorecard', onPress: () => root?.navigate('Calculator') },
  ].filter(Boolean) as QuickAction[]

  const invite = async () => {
    try { await Share.share({ message: INVITE }) }
    catch { notify('Sharing is not available here', INVITE) }
  }

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })
  // Never leave the header half collapsed: when the scroll comes to rest inside the collapse range, finish the move.
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y
    const { range } = header
    if (range && y > 0 && y < range) scroller.current?.scrollTo({ y: y < range / 2 ? 0 : range, animated: true })
  }
  let section = 0

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Animated.ScrollView ref={scroller} onScroll={onScroll} scrollEventThrottle={16}
        onScrollEndDrag={e => { if (!e.nativeEvent.velocity?.y) settle(e) }} onMomentumScrollEnd={settle}
        scrollIndicatorInsets={{ top: header.height }}
        contentContainerStyle={{ paddingHorizontal: size.screenGutter, paddingTop: header.height + space.md, paddingBottom: TAB_BAR_SPACE, gap: space.xxl }}>
        {wins.map(w => (
          <FadeIn key={w.prize.id}>
            <WonCard win={w} onPress={() => {
              navigation.navigate('Rewards', { month: w.prize.month })
              root?.navigate('ClaimReward', { prizeId: w.prize.id })
            }} />
          </FadeIn>
        ))}
        {live && (
          <Button label={`Resume round · ${courseById(state, live.courseId)?.name ?? ''}`} onPress={() => root?.navigate('Round', { id: live.id })} />
        )}

        <FadeIn index={section++}><QuickActions actions={actions} /></FadeIn>

        <FadeIn index={section++} style={{ gap: space.lg }}>
          <SectionHeader title="Activity Feed" />
          {feed.length === 0
            ? <EmptyState title="No rounds yet" body="Log your first round and it'll show up here for your mates to see."
                action={<Button label="Play a round" inline onPress={() => openPlay()} style={{ marginTop: space.md }} />} />
            : feed.slice(0, FEED_PREVIEW).map((e, i) => <FeedItem key={feedKey(e)} entry={e} photo={i === 0} />)}
          {feed.length > FEED_PREVIEW && <Button variant="secondary" label={`View all ${feed.length}`} onPress={() => root?.navigate('Activity')} />}
        </FadeIn>

        <FadeIn index={section++}>
          <PromoCard dark eyebrow="Refer a friend" title="Golf is better with your mates"
            body="Invite friends to compare rounds, settle head to heads and climb the leaderboard together."
            action={<Button variant="secondary" label="Invite a friend" onPress={invite} />} />
        </FadeIn>

        <FadeIn index={section++}>
          <PromoCard eyebrow={`${monthName} rewards · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
            title={myRow >= 0 ? `You're ${ordinal(myRow + 1)} with ${board[myRow].points} points` : 'Get on this month’s leaderboard'}
            body={myRow >= 0 ? 'The top 3 win when the month closes.' : 'Play verified competition rounds to earn points. The top 3 win when the month closes.'}
            action={<LinkButton label="See the leaderboard" chevron align="flex-start" onPress={() => navigation.navigate('Rewards')} />} />
        </FadeIn>

        <FadeIn index={section++} style={{ gap: space.lg }}>
          <SectionHeader title="Ways to increase your tier" actionLabel="Your tier" onAction={() => root?.navigate('Tier')} />
          <TipList tips={tips} />
          <Text variant="caption" color="textSecondary">You are {tier.tier.name} with {tier.xp} XP from the last 3 months.</Text>
        </FadeIn>
      </Animated.ScrollView>
      <AppHeader
        scrollY={scrollY}
        onMeasure={setHeader}
        greeting={`${greetingFor(now)}, ${user.name.split(' ')[0]}`}
        member={state.profile.memberNo ? { label: `${memberPrefix(state.profile.handicapBody)} No`, value: state.profile.memberNo } : undefined}
        photo={user.photo}
        onProfile={() => root?.navigate('Profile')}
        handicap={{
          index: fmtIndex(user.index),
          club: state.profile.club,
          rounds: stats.played,
          best: stats.best ?? '–',
          avg: stats.avg ?? '–',
          badge: <TierBadge tier={tier.tier} align="flex-end" onPress={() => root?.navigate('Tier')} />,
        }}
      />
    </View>
  )
}
