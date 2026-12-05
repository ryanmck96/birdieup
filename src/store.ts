import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Format, Scores } from './scoring'

export interface Player { id: string; name: string; index: number; me?: boolean }

export interface Profile {
  signedIn: boolean
  email?: string
  ghin?: string
  club?: string
}

export interface Tee { name: string; rating: number; slope: number; yards?: number; /** hex, from the course database */ color?: string }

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

export interface State {
  profile: Profile
  players: Player[]
  courses: CourseRecord[]
  recentCourseIds: string[]
  rounds: Round[]
  tournaments: Tournament[]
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
  return { ...saved, courses, recentCourseIds: saved.recentCourseIds.filter(id => ids.has(id)) }
}

export const initialState: State = {
  profile: { signedIn: false },
  players: [{ id: 'me', name: 'Me', index: 18, me: true }],
  courses: [],
  recentCourseIds: [],
  rounds: [],
  tournaments: [],
}

const KEY = 'birdieup:v2'

type Setter = React.Dispatch<React.SetStateAction<State>>
const StoreContext = createContext<{ state: State; setState: Setter } | null>(null)

/** App-wide state, persisted to AsyncStorage on every change. */
export function StoreProvider({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const [state, setState] = useState<State>(initialState)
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
