// Stats tab (spec 2.6 profile stats, 5 trend chart / best rounds / badges) and the handicap calculator (spec 2.4).
import { useState } from 'react'
import { View } from 'react-native'
import { color, radius, space } from '../theme'
import { Button, Card, ListRow, Location, Screen, SegmentedControl, StatRow, Text, TextField, TierCard, TopBar } from '../components'
import { isAutoHandicap } from '../autoHandicap'
import { useStore } from '../store'
import { badges, fmtDate, fmtIndex, me, playerStats, playerTier, rated } from '../domain'
import { STREAK_WEEKS, XP } from '../tiers'
import { courseHandicap, differential, parTotal, roundsCounted, scoreForDifferential } from '../scoring'
import { DataTable, TAB_BAR_SPACE } from './shared'
import { CoursePickerField } from './PlayFlow'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { ScreenProps, TabParams } from '../navigation'

export function StatsScreen({ navigation }: BottomTabScreenProps<TabParams, 'Stats'>) {
  const [state] = useStore()
  const user = me(state)
  const st = playerStats(user.id, state)
  const earned = badges(st)
  const auto = isAutoHandicap(state.profile)
  const tier = playerTier(user.id, state)

  return (
    <Screen header={<TopBar title="Your stats" />} bottomInset={TAB_BAR_SPACE}>
      <TierCard status={tier} />
      <StatRow stats={[
        { label: 'Rounds', value: st.played },
        { label: 'Best', value: st.best ?? '–' },
        { label: 'Avg', value: st.avg ?? '–' },
      ]} />

      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="heading">Handicap index</Text>
          <Text variant="displaySm">{fmtIndex(user.index)}</Text>
        </View>
        {state.profile.goalIndex != null && (
          <Text variant="bodySm" color="textSecondary">
            {user.index <= state.profile.goalIndex
              ? `You've reached your goal of ${fmtIndex(state.profile.goalIndex)}. Set a new one in your profile.`
              : `${(user.index - state.profile.goalIndex).toFixed(1)} to go to reach your goal of ${fmtIndex(state.profile.goalIndex)}.`}
          </Text>
        )}
        {st.estIndex == null
          ? (
            <Text variant="bodySm" color="textSecondary">
              Finish 3 full 18-hole rounds and {auto ? 'your handicap will update automatically from your scores.' : "we'll estimate your handicap from your scores."}
            </Text>
          )
          : (
            <Text variant="bodySm" color="textSecondary">
              {auto ? 'Updates after every full round. It comes' : <>This is your official handicap. Your rounds here suggest <Text variant="label">{fmtIndex(st.estIndex)}</Text>,</>} from the best {roundsCounted(st.diffs.length)} of your last {Math.min(20, st.diffs.length)} rounds.{st.diffs.length < 20 ? ' With 20 rounds, your best 8 count.' : ''}
            </Text>
          )}
        <Button variant="secondary" label="Handicap calculator" onPress={() => navigation.getParent()?.navigate('Calculator')} />
      </Card>

      {st.diffs.length > 1 && <Trend values={st.diffs} />}

      <View style={{ gap: space.md }}>
        <Text variant="heading">Achievements</Text>
        {earned.length
          ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {earned.map(b => (
                <View key={b.label} style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center', backgroundColor: color.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: color.border, paddingHorizontal: space.md, paddingVertical: space.sm }}>
                  <Text variant="bodySm">{b.icon}</Text>
                  <Text variant="labelMedium">{b.label}</Text>
                </View>
              ))}
            </View>
          : <Text variant="bodySm" color="textSecondary">Nothing yet. Birdies, eagles and playing to your handicap all earn badges.</Text>}
      </View>

      <View style={{ gap: space.md }}>
        <Text variant="heading">Recent XP</Text>
        {tier.recent.length === 0 && <Text variant="bodySm" color="textSecondary">Finish a round to earn your first XP.</Text>}
        <View>
          {tier.recent.slice(0, 6).map((e, i, arr) => (
            <ListRow key={`${e.roundId}-${e.label}`} title={e.label} subtitle={`${fmtDate(e.date)} · counts until ${fmtDate(e.expires)}`}
              trailing={<Text variant="label">+{e.xp}</Text>} divider={i < arr.length - 1} />
          ))}
        </View>
        <Text variant="caption" color="textSecondary">
          Earn XP for every round ({XP.round}), each new course ({XP.newCourse}), firsts such as your first birdie, personal bests and handicap drops ({XP.milestone}), and every {STREAK_WEEKS} weeks in a row with a round ({XP.streak}). XP counts for 3 months. Competitions and verified rounds will earn more once they arrive.
        </Text>
      </View>

      <View style={{ gap: space.md }}>
        <Text variant="heading">Best round at each course</Text>
        {st.bestByCourse.length === 0 && <Text variant="bodySm" color="textSecondary">Finish a full round to see your best scores here.</Text>}
        <View>
          {st.bestByCourse.map((b, i) => {
            const meta = state.courses.find(c => c.id === b.course.id)
            return (
              <ListRow key={b.course.id} title={b.course.name} subtitle={meta ? <Location text={meta.location} /> : undefined}
                trailing={<View style={{ alignItems: 'flex-end', gap: space.xs }}><Text variant="title">{b.gross}</Text><Text variant="caption" color="textTertiary">{fmtDate(b.round.date)}</Text></View>}
                divider={i < st.bestByCourse.length - 1} onPress={() => navigation.getParent()?.navigate('RoundDetail', { id: b.round.id })} />
            )
          })}
        </View>
      </View>
    </Screen>
  )
}

/** Bar chart of score differentials, oldest → newest. Lower differential is better, so it draws a taller bar. */
function Trend({ values }: { values: number[] }) {
  const recent = values.slice(-20)
  const min = Math.min(...recent), max = Math.max(...recent)
  return (
    <Card style={{ gap: space.md }}>
      <Text variant="heading">Handicap trend</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 96, gap: space.xxs }}
        accessible accessibilityLabel={`Score differentials for your last ${recent.length} rounds. Latest ${recent[recent.length - 1]}.`}>
        {recent.map((v, i) => (
          <View key={i} style={{
            flex: 1, maxWidth: 28, borderRadius: 4,
            backgroundColor: i === recent.length - 1 ? color.accent : color.primary,
            height: `${20 + (max === min ? 40 : ((max - v) / (max - min)) * 80)}%`,
          }} />
        ))}
      </View>
      <Text variant="caption" color="textSecondary">Score differential per round. Taller is better. Latest: {recent[recent.length - 1]}</Text>
    </Card>
  )
}

// ---------- Calculator ----------

export function CalculatorScreen({ navigation }: ScreenProps<'Calculator'>) {
  const [state] = useStore()
  const user = me(state)
  const [current, setCurrent] = useState(String(user.index))
  const [target, setTarget] = useState(String(Math.max(0, Math.round((user.index - 2) * 10) / 10)))
  const [courseId, setCourseId] = useState(state.recentCourseIds[0] ?? '')
  const meta = state.courses.find(c => c.id === courseId)
  const [teeName, setTeeName] = useState(meta?.tees[0]?.name ?? '')
  const picker = <CoursePickerField courseId={courseId} onChange={(id, fresh) => { setCourseId(id); setTeeName((fresh ?? state.courses.find(c => c.id === id))?.tees[0]?.name ?? '') }} />
  if (!meta) {
    return (
      <Screen header={<TopBar title="Handicap calculator" onBack={navigation.goBack} />}>
        {picker}
        <Text variant="bodySm" color="textSecondary">Choose a course to see the score you need for your target handicap.</Text>
      </Screen>
    )
  }
  const course = rated(meta, teeName)
  const cur = Number(current) || 0
  const tgt = Number(target) || 0
  const need = scoreForDifferential(tgt, course)
  const base = parTotal(course) + courseHandicap(cur, course)
  const scenarios = [-8, -5, -3, 0, 3, 6].map(d => base + d)

  return (
    <Screen header={<TopBar title="Handicap calculator" onBack={navigation.goBack} />}>
      {picker}
      <SegmentedControl label="Tee" value={teeName} onChange={setTeeName} options={meta.tees.map(t => ({ value: t.name, label: t.name }))} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <TextField containerStyle={{ flex: 1 }} label="Current index" keyboardType="decimal-pad" value={current} onChangeText={setCurrent} />
        <TextField containerStyle={{ flex: 1 }} label="Target index" keyboardType="decimal-pad" value={target} onChangeText={setTarget} />
      </View>

      <View style={{ backgroundColor: color.surfaceInverseDeep, borderRadius: radius.xl, padding: space.xl, gap: space.md, alignItems: 'center' }}>
        <Text variant="label" color="textInverse" align="center">To post a {fmtIndex(tgt)} differential, shoot</Text>
        <Text variant="displayXl" color="textAccent">{need}</Text>
        <Text variant="caption" color="textInverse" style={{ opacity: 0.7 }} align="center">
          or better off the {teeName} tees ({course.rating}/{course.slope}). Your course handicap there is {courseHandicap(cur, course)}.
        </Text>
      </View>
      <Text variant="caption" color="textSecondary">
        Your index is the average of your best 8 differentials from your last 20 rounds, so one round at this score moves you towards {fmtIndex(tgt)}. It usually takes a few.
      </Text>

      <View style={{ gap: space.md }}>
        <Text variant="heading">What if I shoot…</Text>
        <DataTable rows={scenarios} rowKey={String} columns={[
          { key: 'score', title: 'Score', render: sc => <Text variant="label">{sc}</Text> },
          { key: 'diff', title: 'Differential', align: 'center', render: sc => differential(sc, course) },
          { key: 'delta', title: 'vs current', align: 'right', render: sc => {
            const d = Math.round((differential(sc, course) - cur) * 10) / 10
            return <Text variant="labelMedium" color={d < 0 ? 'success' : 'textSecondary'}>{d > 0 ? `+${d}` : d}</Text>
          } },
        ]} />
      </View>
    </Screen>
  )
}
