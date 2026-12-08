// "Play" flow: Select course → Round setup → Players, as bottom sheets over the current tab.
// Figma frames "Play - Search" (select course) and "Play - Search" / Frame 68 (round setup).
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { space } from '../theme'
import {
  BottomSheet, Button, Checkbox, FieldButton, Icon, LinkButton, ListRow, Location, Radio, SectionHeader,
  SegmentedControl, Text, TextField, Tag,
} from '../components'
import { addPlayer, today, uid, useStore, type CourseRecord, type Round, type ScoreType } from '../store'
import { fmtIndex, me } from '../domain'
import { holeOrder, type Format } from '../scoring'
import { apiCourseId, fetchCourse, golfApiEnabled, golfApiPro, milesBetween, nearbyCourses, searchCourses, type CourseHit, type LatLng } from '../golfApi'
import { useLocation } from '../location'
import { notify } from './shared'

type Step = 'course' | 'setup' | 'players'

interface PlayFlowApi { openPlay: (opts?: { tournamentId?: string }) => void }
const PlayFlowContext = createContext<PlayFlowApi>({ openPlay: () => {} })
export const usePlayFlow = () => useContext(PlayFlowContext)

export function PlayFlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useStore()
  const navigation = useNavigation()
  const [step, setStep] = useState<Step | null>(null)

  // Setup choices
  const [courseId, setCourseId] = useState<string | null>(null)
  const [holeCount, setHoleCount] = useState<9 | 18>(18)
  const [startHole, setStartHole] = useState(0)
  const [scoreType, setScoreType] = useState<ScoreType>('home')
  const [teeName, setTeeName] = useState('')
  const [format, setFormat] = useState<Format>('stableford')
  const [playerIds, setPlayerIds] = useState<string[]>(['me'])
  const [tournamentId, setTournamentId] = useState<string | undefined>()

  const course = state.courses.find(c => c.id === courseId)
  const tournament = state.tournaments.find(t => t.id === tournamentId)

  const api = useMemo<PlayFlowApi>(() => ({
    openPlay: opts => {
      const t = state.tournaments.find(x => x.id === opts?.tournamentId)
      setTournamentId(t?.id)
      setPlayerIds(t?.playerIds ?? ['me'])
      setHoleCount(18); setStartHole(0)
      if (t) {
        setCourseId(t.courseId); setTeeName(t.teeName); setFormat(t.format); setScoreType('competition')
        setStep('setup')
      } else {
        setScoreType('home')
        setStep('course')
      }
    },
  }), [state.tournaments])

  const close = () => setStep(null)

  // A course just downloaded isn't in `state` until the next render, so the sheet passes it along.
  const pickCourse = (id: string, fresh?: CourseRecord) => {
    const c = fresh ?? state.courses.find(x => x.id === id)
    if (!c) return
    setCourseId(id)
    const named = (n?: string) => c.tees.find(t => n && t.name.toLowerCase() === n.toLowerCase())?.name
    setTeeName(named(state.profile.usualTee) ?? named('Blue') ?? c.tees[0].name)
    setStartHole(0)
    setStep('setup')
  }

  const start = () => {
    if (!course) return
    const r: Round = {
      id: uid(), courseId: course.id, teeName, date: today(), format,
      holes: holeOrder(holeCount, startHole), scoreType,
      playerIds, handicaps: Object.fromEntries(playerIds.map(id => [id, state.players.find(p => p.id === id)?.index ?? 0])),
      scores: Object.fromEntries(playerIds.map(id => [id, Array(18).fill(null)])),
      putts: Object.fromEntries(playerIds.map(id => [id, Array(18).fill(null)])),
      complete: false, tournamentId: scoreType === 'competition' ? tournamentId : undefined, likes: [], comments: [],
    }
    setState(s => ({
      ...s,
      rounds: [...s.rounds, r],
      recentCourseIds: [course.id, ...s.recentCourseIds.filter(id => id !== course.id)].slice(0, 5),
      tournaments: s.tournaments.map(t => (t.id === r.tournamentId ? { ...t, roundIds: [...t.roundIds, r.id] } : t)),
    }))
    close()
    navigation.navigate('Round', { id: r.id })
  }

  return (
    <PlayFlowContext.Provider value={api}>
      {children}
      <SelectCourseSheet visible={step === 'course'} onClose={close} onPick={pickCourse}
        onAddCourse={() => { close(); navigation.navigate('AddCourse') }} />
      {course && (
        <BottomSheet
          visible={step === 'setup'}
          title="Round setup"
          onClose={close}
          onBack={tournament ? undefined : () => setStep('course')}
          footer={<Button label="Next" onPress={() => setStep('players')} />}
        >
          <View style={{ gap: space.lg }}>
            <FieldButton value={course.name} onPress={() => !tournament && setStep('course')} />
          </View>
          <View style={{ gap: space.xl }}>
            <SegmentedControl options={[{ value: 18, label: '18 holes' }, { value: 9, label: '9 holes' }]} value={holeCount}
              onChange={v => { setHoleCount(v); setStartHole(0) }} />
            <SegmentedControl label="Starting hole" scrollable value={startHole} onChange={setStartHole}
              options={Array.from({ length: 18 }, (_, i) => ({ value: i, label: `#${i + 1}` }))} />
            <SegmentedControl label="Score type" value={scoreType} onChange={setScoreType} disabled={!!tournament}
              options={[{ value: 'home', label: 'Home' }, { value: 'away', label: 'Away' }, { value: 'competition', label: 'Competition' }]} />
          </View>
          <View style={{ gap: space.md }}>
            <Text variant="title">Select tee</Text>
            <View>
              {course.tees.map((t, i) => (
                <ListRow key={t.name} title={t.name} subtitle={`${t.rating.toFixed(1)}/${t.slope}`}
                  leading={<Radio selected={teeName === t.name} />} selected={teeName === t.name}
                  trailing={t.yards ? `${t.yards.toLocaleString('en-GB')}yds` : undefined}
                  divider={i < course.tees.length - 1} onPress={() => setTeeName(t.name)} />
              ))}
            </View>
          </View>
        </BottomSheet>
      )}
      <PlayersSheet
        visible={step === 'players'}
        onClose={close}
        onBack={() => setStep('setup')}
        format={format} setFormat={setFormat}
        formatLocked={!!tournament}
        playerIds={playerIds} setPlayerIds={setPlayerIds}
        scoreType={scoreType}
        tournamentId={tournamentId} setTournamentId={setTournamentId}
        courseId={courseId}
        onStart={start}
        onAddPlayer={(name, idx) => { const p = addPlayer(setState, name, idx); setPlayerIds(ids => [...ids, p.id]) }}
      />
    </PlayFlowContext.Provider>
  )
}

// ---------- Select course ----------

/**
 * Online search against the course database, run only when the player submits (keyboard search key or the
 * "Search all courses" row). Each search is a paid request, so results are kept per query for the session.
 */
const searchCache = new Map<string, CourseHit[]>()
function useCourseSearch() {
  const [submitted, setSubmitted] = useState('')
  const [hits, setHits] = useState<CourseHit[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState('')
  const submit = (raw: string) => {
    const q = raw.trim().toLowerCase()
    if (!golfApiEnabled || q.length < 3 || status === 'loading') return
    setSubmitted(q)
    const cached = searchCache.get(q)
    if (cached) { setHits(cached); setStatus('idle'); return }
    setStatus('loading')
    searchCourses(q)
      .then(h => { searchCache.set(q, h); setHits(h); setStatus('idle') })
      .catch(e => { setError(e.message); setStatus('error') })
  }
  return { submitted, hits, status, error, submit }
}

/** Courses near the player from the database. Pro keys only; fetched once per app session. */
let nearbyCache: CourseHit[] | null = null
function useNearbyCourses(from: LatLng | null) {
  const [hits, setHits] = useState<CourseHit[] | null>(nearbyCache)
  useEffect(() => {
    if (!golfApiPro || !from || nearbyCache) return
    let cancelled = false
    nearbyCourses(from)
      .then(h => { nearbyCache = h; if (!cancelled) setHits(h) })
      .catch(() => {}) // offline etc.: fall back to saved courses
    return () => { cancelled = true }
  }, [from])
  return hits
}

type Item = { key: string; name: string; location: string; distanceMi?: number; savedId?: string; hit?: CourseHit }

function SelectCourseSheet({ visible, onClose, onPick, onAddCourse }: { visible: boolean; onClose: () => void; onPick: (id: string, fresh?: CourseRecord) => void; onAddCourse: () => void }) {
  const [state, setState] = useStore()
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [opening, setOpening] = useState<string | null>(null)
  const q = query.trim().toLowerCase()
  const here = useLocation(visible && golfApiEnabled)
  const search = useCourseSearch()
  const nearbyHits = useNearbyCourses(here)

  // Saved courses, with a real distance when we know both where the player and the course are.
  const saved: Item[] = state.courses.map(c => ({
    key: c.id, savedId: c.id, name: c.name, location: c.location,
    distanceMi: here && c.lat != null && c.lng != null ? Math.round(milesBetween(here, { lat: c.lat, lng: c.lng }) * 10) / 10 : c.distanceMi,
  }))
  const savedIds = new Set(saved.map(c => c.key))
  const fromHit = (h: CourseHit): Item => {
    const id = apiCourseId(h.apiId)
    const distanceMi = h.distanceMi ?? (here && h.lat != null && h.lng != null ? Math.round(milesBetween(here, { lat: h.lat, lng: h.lng }) * 10) / 10 : undefined)
    return { key: id, name: h.name, location: h.location, distanceMi, savedId: savedIds.has(id) ? id : undefined, hit: h }
  }
  const byDistance = (a: Item, b: Item) => (a.distanceMi ?? 999) - (b.distanceMi ?? 999)

  const matches = saved.filter(c => !q || c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q)).sort(byDistance)
  const online = search.hits.map(fromHit).filter(i => !i.savedId)
  // Nearby: database results when available (Pro), merged with saved courses; otherwise saved courses only.
  const nearby = nearbyHits
    ? [...nearbyHits.map(fromHit), ...saved.filter(c => !nearbyHits.some(h => apiCourseId(h.apiId) === c.key))].sort(byDistance)
    : matches
  const recent = state.recentCourseIds.map(id => saved.find(c => c.key === id)).filter(Boolean) as Item[]
  const searching = golfApiEnabled && q.length >= 3
  const searched = search.submitted === q // results on screen belong to what's typed now

  // Details are fetched once on pick and saved to the phone, so the course never costs another request.
  const pick = async (item: Item) => {
    if (opening) return
    if (item.savedId) {
      const old = state.courses.find(c => c.id === item.savedId)
      // Courses saved before hole yardages existed are topped up once. The round can start without them.
      if (!old || !golfApiEnabled || !old.id.startsWith(apiCourseId('')) || old.tees.some(t => t.holeYards)) return onPick(item.savedId)
      setOpening(item.key)
      try {
        const fresh = await fetchCourse(old.id.slice(apiCourseId('').length))
        const topped = { ...old, tees: old.tees.map(t => ({ ...t, holeYards: fresh.tees.find(f => f.name === t.name)?.holeYards ?? [] })) }
        setState(s => ({ ...s, courses: s.courses.map(c => (c.id === topped.id ? topped : c)) }))
      } catch { /* offline or out of requests: yards show as a dash */ } finally {
        setOpening(null)
      }
      return onPick(item.savedId)
    }
    if (!item.hit) return
    setOpening(item.key)
    try {
      const course = await fetchCourse(item.hit.apiId)
      setState(s => ({ ...s, courses: [...s.courses.filter(c => c.id !== course.id), course] }))
      onPick(course.id, course)
    } catch (e) {
      notify('Couldn’t load that course', (e as Error).message)
    } finally {
      setOpening(null)
    }
  }

  const list = (items: Item[]) => (
    <View>
      {items.map((c, i) => (
        <ListRow key={c.key} title={c.name} subtitle={<Location text={c.location} tone="textSecondary" />} divider={i < items.length - 1} onPress={() => pick(c)}
          trailing={opening === c.key ? <ActivityIndicator size="small" /> : c.distanceMi != null ? `${c.distanceMi}mi` : undefined} />
      ))}
    </View>
  )
  const nearbyItems = showAll ? nearby : nearby.slice(0, 4)

  return (
    <BottomSheet visible={visible} title="Select course" onClose={onClose}>
      <TextField icon="search" placeholder="Search for a course" value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search"
        onSubmitEditing={() => search.submit(query)} trailing={search.status === 'loading' ? <ActivityIndicator size="small" /> : undefined} />
      {q ? (
        <>
          {searching && (
            <View style={{ gap: space.md }}>
              <SectionHeader title="All courses" icon="search" />
              {!searched ? (
                // Searching costs a request, so it only runs when asked: here or with the keyboard's search key.
                <ListRow title={`Search all courses for “${query.trim()}”`} leading={<Icon name="search" size={20} />} divider={false} onPress={() => search.submit(query)} />
              ) : search.status === 'loading' ? (
                <ActivityIndicator style={{ alignSelf: 'flex-start' }} />
              ) : search.status === 'error' ? (
                <Text variant="bodySm" color="danger">{search.error}</Text>
              ) : online.length === 0 ? (
                <Text variant="bodySm" color="textSecondary">No other courses match “{query}”.</Text>
              ) : list(online)}
            </View>
          )}
          <View style={{ gap: space.md }}>
            <SectionHeader title={searching ? 'Saved on this phone' : 'Results'} icon="nearby" />
            {matches.length ? list(matches) : <Text variant="bodySm" color="textSecondary">No saved courses match “{query}”.</Text>}
          </View>
        </>
      ) : (
        <>
          <View style={{ gap: space.md }}>
            <SectionHeader title={nearbyHits ? 'Nearby' : 'Your courses'} icon="nearby" actionLabel={showAll ? 'Show less' : 'View all'} onAction={nearby.length > 4 ? () => setShowAll(v => !v) : undefined} />
            {nearby.length ? list(nearbyItems) : (
              <Text variant="bodySm" color="textSecondary">
                {golfApiEnabled ? 'Search for your course above. Courses you play are saved here.' : 'Add your course below. Courses you add are saved here.'}
              </Text>
            )}
          </View>
          {recent.length > 0 && (
            <View style={{ gap: space.md }}>
              <SectionHeader title="Recent" icon="clock" />
              {list(recent)}
            </View>
          )}
        </>
      )}
      <LinkButton label="Can't find your course? Add it" onPress={onAddCourse} />
    </BottomSheet>
  )
}

/** Field that shows the chosen course and opens the course search sheet (competitions, calculator). */
export function CoursePickerField({ courseId, onChange, label = 'Course' }: { courseId: string; onChange: (id: string, course?: CourseRecord) => void; label?: string }) {
  const [state] = useStore()
  const navigation = useNavigation()
  const [open, setOpen] = useState(false)
  const course = state.courses.find(c => c.id === courseId)
  return (
    <View style={{ gap: space.md }}>
      <Text variant="label">{label}</Text>
      <FieldButton value={course?.name ?? 'Choose a course'} trailingIcon={course ? 'edit' : 'search'} onPress={() => setOpen(true)} />
      <SelectCourseSheet visible={open} onClose={() => setOpen(false)} onPick={(id, fresh) => { onChange(id, fresh); setOpen(false) }}
        onAddCourse={() => { setOpen(false); navigation.navigate('AddCourse') }} />
    </View>
  )
}

// ---------- Players ----------

function PlayersSheet(p: {
  visible: boolean; onClose: () => void; onBack: () => void
  format: Format; setFormat: (f: Format) => void; formatLocked: boolean
  playerIds: string[]; setPlayerIds: React.Dispatch<React.SetStateAction<string[]>>
  scoreType: ScoreType; tournamentId?: string; setTournamentId: (id?: string) => void; courseId: string | null
  onStart: () => void; onAddPlayer: (name: string, index: number) => void
}) {
  const [state] = useStore()
  const [name, setName] = useState('')
  const [idx, setIdx] = useState('')
  const user = me(state)
  const toggle = (id: string) => p.setPlayerIds(ids => (ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]))
  const competitions = state.tournaments.filter(t => t.courseId === p.courseId)
  const needsEvent = p.scoreType === 'competition' && !p.tournamentId

  const add = () => {
    if (!name.trim()) return
    p.onAddPlayer(name, Number(idx) || 0)
    setName(''); setIdx('')
  }

  return (
    <BottomSheet visible={p.visible} title="Players" onClose={p.onClose} onBack={p.onBack}
      footer={<Button label="Tee off" disabled={!p.playerIds.length || needsEvent} onPress={p.onStart} />}>
      <SegmentedControl label="Format" value={p.format} onChange={p.setFormat} disabled={p.formatLocked}
        options={[{ value: 'stableford', label: 'Stableford' }, { value: 'stroke', label: 'Stroke play' }]} />

      {p.scoreType === 'competition' && (
        <View style={{ gap: space.md }}>
          <Text variant="title">Competition</Text>
          {competitions.length === 0
            ? <Text variant="bodySm" color="textSecondary">No competitions at this course. Create one from the Rewards tab, or play this as a Home or Away round.</Text>
            : competitions.map((t, i) => (
              <ListRow key={t.id} title={t.name} subtitle={t.date} leading={<Radio selected={p.tournamentId === t.id} />}
                divider={i < competitions.length - 1} onPress={() => { p.setTournamentId(t.id); p.setPlayerIds(t.playerIds) }} />
            ))}
          <Tag tone="info" label="Competition scores need a playing partner to confirm them" />
        </View>
      )}

      <View style={{ gap: space.md }}>
        <Text variant="title">Who's playing? ({p.playerIds.length})</Text>
        <View>
          {state.players.map((pl, i) => (
            <ListRow key={pl.id} title={pl.id === user.id ? `${pl.name} (you)` : pl.name} subtitle={`Handicap ${fmtIndex(pl.index)}`}
              leading={<Checkbox checked={p.playerIds.includes(pl.id)} />} selected={p.playerIds.includes(pl.id)}
              divider={i < state.players.length - 1} onPress={() => toggle(pl.id)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
          <TextField containerStyle={{ flex: 1 }} placeholder="Add a player" value={name} onChangeText={setName} returnKeyType="next" />
          <TextField containerStyle={{ width: 84 }} placeholder="HI" keyboardType="decimal-pad" value={idx} onChangeText={setIdx} onSubmitEditing={add} />
          <Button label="Add" inline variant="secondary" onPress={add} />
        </View>
      </View>
      <Text variant="caption" color="textSecondary">Handicaps are locked in when you tee off.</Text>
    </BottomSheet>
  )
}
