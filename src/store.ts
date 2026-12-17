import { createContext, createElement, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { applyEstimate } from './autoHandicap'
import { me, playerStats } from './domain'
import type { Format, Scores } from './scoring'
import type { HolePenalties } from './penalties'
import type { HandicapBody, HeardFrom } from './signup'
import type { AvatarTint } from './theme'

export interface Player {
  id: string
  name: string
  index: number
  me?: boolean
  /** Small square JPEG as a data URI (photo.ts). */
  photo?: string
  /** Background behind the initials when there's no photo. */
  tint?: AvatarTint
}

export interface Profile {
  signedIn: boolean
  email?: string
  phone?: string
  /** Who issued the handicap, and the player's number there. Typed in by the player, not checked. */
  handicapBody?: HandicapBody
  memberNo?: string
  /** True: the index follows the player's rounds. False: they have an official one. Read it with isAutoHandicap(). */
  autoHandicap?: boolean
  /** The player's own number, kept while the index follows their rounds. */
  startIndex?: number
  club?: string
  /** Chosen first when setting up a round, if the course has it. */
  usualTee?: string
  goalIndex?: number
  heardFrom?: HeardFrom
}

export interface Tee { name: string; rating: number; slope: number; yards?: number; /** Per hole, 18 entries; 0 = unknown. Missing on courses added by hand or saved by older builds. */ holeYards?: number[]; /** hex, from the course database */ color?: string }

export interface CourseRecord {
  id: string
  name: string
  location: string
  distanceMi?: number
  /** From the course database; used for distance from the player. */
  lat?: number
  lng?: number
  par: number[] // 18
  si: number[] // 18
  tees: Tee[]
}

export type ScoreType = 'home' | 'away' | 'competition'

export interface Comment { id: string; by: string; text: string; at: number }

export interface Round {
  id: string
  courseId: string
  teeName: string
  date: string // YYYY-MM-DD
  format: Format
  holes: number[] // hole indexes in playing order (9 or 18)
  scoreType: ScoreType
  playerIds: string[]
  handicaps: Record<string, number> // index at time of play
  scores: Record<string, Scores>
  putts: Record<string, Scores>
  /** Holes the player picked up on (score stays null). Optional: older saved rounds don't have it. */
  pickups?: Record<string, boolean[]>
  /** Penalties per hole. Already included in `scores`, so never add them on top. */
  penalties?: Record<string, HolePenalties[]>
  complete: boolean
  attestedBy?: string // playing partner who confirmed the scores
  tournamentId?: string
  likes: string[] // player ids
  comments: Comment[]
}

export interface Tournament {
  id: string
  name: string
  courseId: string
  teeName: string
  date: string
  format: Format
  playerIds: string[]
  roundIds: string[]
}

export interface MonthPrize {
  id: string
  month: string // YYYY-MM
  position: number // finishing position this prize is for (1 = winner)
  title: string // e.g. 'A£25 American Golf voucher'
  sponsor?: string // partner funding the prize, shown to the whole leaderboard
}

export type ClaimStatus = 'pending' | 'fulfilled'

export interface RewardClaim {
  id: string
  prizeId: string
  playerId: string
  at: number // when the player claimed it
  code: string // redemption / voucher code
  status: ClaimStatus
}

export interface State {
  profile: Profile
  players: Player[]
  courses: CourseRecord[]
  recentCourseIds: string[]
  rounds: Round[]
  tournaments: Tournament[]
  prizes: MonthPrize[]
  claims: RewardClaim[]
}

export const uid = () => Math.random().toString(36).slice(2, 10)
export const today = () => new Date().toISOString().slice(0, 10)

// Courses come from the course database (golfApi.ts) or are added by hand; none are built in.
// These ids are the placeholder courses earlier builds shipped with; they're dropped on load
// unless a saved round or competition still points at one.
const RETIRED_SEED_IDS = new Set(['els', 'dubai-hills', 'trump-dubai', 'the-track', 'sharjah', 'al-zorah'])

function migrate(saved: State): State {
  const used = new Set([...saved.rounds.map(r => r.courseId), ...saved.tournaments.map(t => t.courseId)])
  const courses = saved.courses.filter(c => !RETIRED_SEED_IDS.has(c.id) || used.has(c.id))
  const ids = new Set(courses.map(c => c.id))
  // Earlier builds only had a GHIN number
  const { ghin, ...profile } = saved.profile as Profile & { ghin?: string }
  if (ghin && !profile.memberNo) Object.assign(profile, { memberNo: ghin, handicapBody: 'ghin' })
  return { ...saved, profile, courses, recentCourseIds: saved.recentCourseIds.filter(id => ids.has(id)) }
}

export const initialState: State = {
  profile: { signedIn: false },
  players: [{ id: 'me', name: 'Me', index: 18, me: true }],
  courses: [],
  recentCourseIds: [],
  rounds: [],
  tournaments: [],
  prizes: [],
  claims: [],
}

const KEY = 'birdieup:v2'

type Setter = React.Dispatch<React.SetStateAction<State>>
const StoreContext = createContext<{ state: State; setState: Setter } | null>(null)

const withHandicap = (s: State) => applyEstimate(s, playerStats(me(s).id, s).estIndex)

/** App-wide state, persisted to AsyncStorage on every change. */
export function StoreProvider({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const [state, setRaw] = useState<State>(initialState)
  // Every change goes through here, so the handicap is right however rounds were finished, edited, added or deleted.
  const setState = useCallback<Setter>(update => setRaw(prev => {
    const next = typeof update === 'function' ? update(prev) : update
    return next.rounds === prev.rounds && next.profile === prev.profile ? next : withHandicap(next)
  }), [])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(raw => { if (raw) setState(migrate({ ...initialState, ...(JSON.parse(raw) as State) })) })
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {})
  }, [state, ready])
  if (!ready) return fallback ?? null
  return createElement(StoreContext.Provider, { value: { state, setState } }, children)
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return [ctx.state, ctx.setState] as const
}

// ---------- state updaters ----------

export const updateRound = (set: Setter, id: string, patch: Partial<Round> | ((r: Round) => Partial<Round>)) =>
  set(s => ({ ...s, rounds: s.rounds.map(r => (r.id === id ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r)) }))

export const addPlayer = (set: Setter, name: string, index: number): Player => {
  const p: Player = { id: uid(), name: name.trim(), index }
  set(s => ({ ...s, players: [...s.players, p] }))
  return p
}

export const updateMe = (set: Setter, patch: Partial<Player>) =>
  set(s => ({ ...s, players: s.players.map(p => (p.me ? { ...p, ...patch } : p)) }))

export const updateProfile = (set: Setter, patch: Partial<Profile>) =>
  set(s => ({ ...s, profile: { ...s.profile, ...patch } }))

export function deleteRound(set: Setter, id: string) {
  set(s => ({
    ...s,
    rounds: s.rounds.filter(r => r.id !== id),
    tournaments: s.tournaments.map(t => ({ ...t, roundIds: t.roundIds.filter(x => x !== id) })),
  }))
}

// ---------- rewards (monthly prizes + claims) ----------

/** Replace all prizes for a month with the given set (empty titles are dropped by the caller). */
export const saveMonthPrizes = (set: Setter, month: string, prizes: Omit<MonthPrize, 'id' | 'month'>[]) =>
  set(s => ({ ...s, prizes: [...s.prizes.filter(p => p.month !== month), ...prizes.map(p => ({ ...p, id: uid(), month }))] }))

/** Record a player's claim for a prize, with its redemption code. No-op if already claimed. */
export const claimPrize = (set: Setter, prizeId: string, playerId: string, code: string) =>
  set(s => (s.claims.some(c => c.prizeId === prizeId && c.playerId === playerId)
    ? s
    : { ...s, claims: [...s.claims, { id: uid(), prizeId, playerId, at: Date.now(), code, status: 'pending' as ClaimStatus }] }))
