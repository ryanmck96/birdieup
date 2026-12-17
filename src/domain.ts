// Derived data: standings, stats, leaderboards. Pure functions over State; no React.
import {
  compareKeys, countbackKey, differential, handicapIndex, playerResult, playingHandicap,
  type Course, type Format, type PlayerResult,
} from './scoring'
import { penaltyStrokes } from './penalties'
import { tierStatus, type PlayedRound } from './tiers'
import type { CourseRecord, MonthPrize, Player, Round, State, Tournament } from './store'
import { claimForPrize, makeRewardCode, monthClosed, prizesForMonth, shiftMonth } from './rewards'

export const fmtLabel = (f: Format) => (f === 'stableford' ? 'Stableford' : 'Stroke play')
export const toParStr = (n: number) => (n === 0 ? 'E' : n > 0 ? `+${n}` : `${n}`)
export const fmtDate = (iso: string) => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y.slice(2)}` }
/** '2026-11' as 'November 2026'. */
export const monthLabel = (key: string) => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
export const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'}`
export const fmtIndex = (n: number) => (n < 0 ? `+${Math.abs(n).toFixed(1)}` : n.toFixed(1))

export function timeAgo(ms: number, now = Date.now()) {
  const m = Math.round((now - ms) / 60000)
  if (m < 1) return 'now'
  if (m < 60) return `${m}m`
  const h = Math.round(m / 60)
  return h < 24 ? `${h}hrs` : `${Math.round(h / 24)}d`
}

export const me = (s: State) => s.players.find(p => p.me)!
export const playerById = (s: State, id: string): Player => s.players.find(p => p.id === id) ?? { id, name: 'Unknown', index: 0 }
export const courseById = (s: State, id: string) => s.courses.find(c => c.id === id)

/** Flatten a course + tee into the shape the scoring engine expects. */
export function rated(c: CourseRecord, teeName: string): Course {
  const t = c.tees.find(x => x.name === teeName) ?? c.tees[0]
  return { id: c.id, name: c.name, tee: t.name, rating: t.rating, slope: t.slope, par: c.par, si: c.si }
}

export const roundCourse = (s: State, r: Round) => {
  const c = courseById(s, r.courseId)
  return c ? rated(c, r.teeName) : undefined
}

/** A hole is finished once it has a score or the player picked up. */
export const holeDone = (r: Round, pid: string, h: number) => r.scores[pid]?.[h] != null || !!r.pickups?.[pid]?.[h]

/** Gross and net have no meaning once a player has picked up; golfers write "NR" (no return). */
export const orNR = <T,>(value: T, pickedUp: number): T | 'NR' => (pickedUp ? 'NR' : value)

/** "Birdie", "Par", "Double bogey"… for a hole score. */
export function scoreName(score: number, par: number): string {
  if (score === 1) return 'Hole in one'
  const d = score - par
  return ({ [-3]: 'Albatross', [-2]: 'Eagle', [-1]: 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey' } as Record<number, string>)[d] ?? toParStr(d)
}

// ---------- standings ----------

export interface Standing {
  player: Player
  ph: number
  res: PlayerResult
  toPar: number // net, after handicap shots
  grossToPar: number // actual shots
  key: number[]
  flagged: boolean
}

export function standings(round: Round, s: State): Standing[] {
  const course = roundCourse(s, round)
  if (!course) return []
  const rows = round.playerIds.map(pid => {
    const player = playerById(s, pid)
    const idx = round.handicaps[pid] ?? player.index
    const ph = playingHandicap(idx, course, round.holes.length)
    const scores = round.scores[pid] ?? []
    const res = playerResult(scores, ph, course, round.holes, round.pickups?.[pid])
    // Handicap validation: a full 18 whose differential beats the index by 7+ is flagged for review.
    const flagged = round.holes.length === 18 && res.thru === 18 && differential(res.handicapGross, course) < idx - 7
    return { player, ph, res, toPar: res.net - res.parPlayed, grossToPar: res.gross - res.parPlayed, key: countbackKey(scores, ph, course, round.format, round.holes), flagged }
  })
  return rows.sort((a, b) =>
    round.format === 'stableford'
      ? b.res.points - a.res.points || compareKeys(a.key, b.key)
      : Number(a.res.pickedUp > 0) - Number(b.res.pickedUp > 0) || a.toPar - b.toPar || compareKeys(a.key, b.key),
  )
}

/** Leaderboard while a round is being played. Stroke play ranks on actual shots; handicaps only come in at the end. */
export const liveStandings = (round: Round, s: State): Standing[] =>
  round.format === 'stableford'
    ? standings(round, s)
    : standings(round, s).sort((a, b) => Number(a.res.pickedUp > 0) - Number(b.res.pickedUp > 0) || a.grossToPar - b.grossToPar)

/** Shots so far with over/under par, e.g. "45 (+9)". */
export const shotsText = (st: Standing) =>
  st.res.pickedUp ? 'NR' : st.res.thru ? `${st.res.gross} (${toParStr(st.grossToPar)})` : '–'

/** "22 over par", "level par", "3 under par" */
export const toParWords = (n: number) => (n === 0 ? 'level par' : `${Math.abs(n)} ${n > 0 ? 'over' : 'under'} par`)

// ---------- per-round stats (feed card) ----------

export function roundStats(round: Round, pid: string, s: State) {
  const st = standings(round, s).find(x => x.player.id === pid)
  const course = roundCourse(s, round)
  const putts = round.putts?.[pid] ?? []
  let puttTotal = 0, puttHoles = 0, gir = 0, penalties = 0
  for (const h of round.holes) {
    penalties += penaltyStrokes(round.penalties?.[pid]?.[h])
    const p = putts[h], g = round.scores[pid]?.[h]
    if (p == null || g == null || !course) continue
    puttTotal += p; puttHoles++
    if (g - p <= course.par[h] - 2) gir++
  }
  return {
    gross: orNR(st?.res.gross ?? 0, st?.res.pickedUp ?? 0),
    points: st?.res.points ?? 0,
    net: orNR(st?.res.net ?? 0, st?.res.pickedUp ?? 0),
    penalties,
    putts: puttHoles ? puttTotal : null,
    girPct: puttHoles ? Math.round((gir / puttHoles) * 100) : null,
  }
}

// ---------- player stats ----------

export function playerStats(pid: string, s: State) {
  const rounds = s.rounds.filter(r => r.complete && r.playerIds.includes(pid))
  // Rounds with a pick-up still count for handicap, points and birdies, but have no gross score to compare.
  const finished = rounds
    .filter(r => r.holes.length === 18 && r.holes.every(h => holeDone(r, pid, h)))
    .map(r => {
      const course = roundCourse(s, r)!
      const res = playerResult(r.scores[pid], playingHandicap(r.handicaps[pid] ?? 0, course, 18), course, undefined, r.pickups?.[pid])
      return { round: r, course, gross: res.gross, points: res.points, pickedUp: res.pickedUp, diff: differential(res.handicapGross, course) }
    })
    .sort((a, b) => a.round.date.localeCompare(b.round.date))
  const full = finished.filter(f => !f.pickedUp)
  const grosses = full.map(f => f.gross)
  let birdies = 0, eagles = 0, aces = 0
  for (const f of finished) {
    f.round.holes.forEach(h => {
      const sc = f.round.scores[pid][h]
      if (sc == null) return
      const d = sc - f.course.par[h]
      if (sc === 1) aces++
      else if (d <= -2) eagles++
      else if (d === -1) birdies++
    })
  }
  const bestByCourse = new Map<string, (typeof full)[number]>()
  for (const f of full) {
    const cur = bestByCourse.get(f.course.id)
    if (!cur || f.gross < cur.gross) bestByCourse.set(f.course.id, f)
  }
  return {
    played: rounds.length,
    full,
    best: grosses.length ? Math.min(...grosses) : null,
    avg: grosses.length ? Math.round(grosses.reduce((a, b) => a + b, 0) / grosses.length) : null,
    bestPts: finished.length ? Math.max(...finished.map(f => f.points)) : null,
    diffs: finished.map(f => f.diff),
    estIndex: handicapIndex(finished.map(f => f.diff)),
    birdies, eagles, aces,
    bestByCourse: [...bestByCourse.values()],
  }
}

export function badges(st: ReturnType<typeof playerStats>): { icon: string; label: string }[] {
  return [
    st.aces ? { icon: '🕳️', label: `Hole-in-one ×${st.aces}` } : null,
    st.eagles ? { icon: '🦅', label: `Eagle ×${st.eagles}` } : null,
    st.birdies ? { icon: '🐦', label: `Birdies ×${st.birdies}` } : null,
    (st.bestPts ?? 0) >= 36 ? { icon: '🎯', label: 'Played to handicap' } : null,
    st.played >= 10 ? { icon: '🏌️', label: '10 rounds logged' } : null,
  ].filter(Boolean) as { icon: string; label: string }[]
}

// ---------- tier program ----------

/** A player's finished rounds in the shape tiers.ts needs, with their handicap index after each. */
export function playedRounds(pid: string, s: State): PlayedRound[] {
  const diffs: number[] = []
  return s.rounds
    .filter(r => r.complete && r.playerIds.includes(pid))
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap(r => {
      const course = roundCourse(s, r)
      if (!course) return []
      const scores = r.scores[pid] ?? []
      const full = r.holes.length === 18 && r.holes.every(h => holeDone(r, pid, h))
      let gross18: number | null = null
      if (full) {
        const res = playerResult(scores, playingHandicap(r.handicaps[pid] ?? 0, course, 18), course, undefined, r.pickups?.[pid])
        diffs.push(differential(res.handicapGross, course))
        if (!res.pickedUp) gross18 = res.gross
      }
      return [{
        id: r.id, date: r.date, courseId: course.id, courseName: course.name,
        holes: r.holes.map(h => ({ score: scores[h] ?? null, par: course.par[h] })),
        gross18, indexAfter: handicapIndex(diffs),
      }]
    })
}

/** Tier for any player, from the rounds on this phone. Friends' tiers are only complete once rounds are shared. */
export const playerTier = (pid: string, s: State, on = new Date().toISOString().slice(0, 10)) => tierStatus(playedRounds(pid, s), on)

// ---------- tournaments ----------

export interface EventRow {
  player: Player; gross: number; net: number; toPar: number; points: number; thru: number; pickedUp: number; key: number[]; provisional: boolean; flagged: boolean
}

export function eventLeaderboard(t: Tournament, s: State): EventRow[] {
  const rounds = t.roundIds.map(id => s.rounds.find(r => r.id === id)).filter(Boolean) as Round[]
  const rows = new Map<string, EventRow>()
  for (const pid of t.playerIds) {
    rows.set(pid, { player: playerById(s, pid), gross: 0, net: 0, toPar: 0, points: 0, thru: 0, pickedUp: 0, key: [], provisional: false, flagged: false })
  }
  for (const r of rounds) {
    for (const sd of standings(r, s)) {
      const row = rows.get(sd.player.id)
      if (!row) continue
      row.gross += sd.res.gross; row.net += sd.res.net; row.toPar += sd.toPar
      row.points += sd.res.points; row.thru += sd.res.thru; row.pickedUp += sd.res.pickedUp
      row.key = sd.key // countback uses the latest round
      row.provisional ||= !r.attestedBy
      row.flagged ||= sd.flagged
    }
  }
  return [...rows.values()].sort((a, b) =>
    t.format === 'stableford'
      ? b.points - a.points || compareKeys(a.key, b.key)
      : (a.thru ? 0 : 1) - (b.thru ? 0 : 1) || Number(a.pickedUp > 0) - Number(b.pickedUp > 0) || a.toPar - b.toPar || compareKeys(a.key, b.key),
  )
}

// ---------- monthly rewards leaderboard ----------

/** Points by finishing position in a tournament (spec 2.2: "1st = X points, 2nd = Y…"). */
export const POSITION_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]

export const monthKey = (iso: string) => iso.slice(0, 7)

/**
 * Monthly club leaderboard. Only tournaments in the month count, and within them only rounds a
 * playing partner has attested (spec 3: casual rounds and unverified scores never qualify).
 */
export function monthlyLeaderboard(s: State, month: string) {
  const totals = new Map<string, { player: Player; points: number; events: number; wins: number }>()
  for (const t of s.tournaments.filter(t => monthKey(t.date) === month)) {
    const verifiedRounds = t.roundIds.map(id => s.rounds.find(r => r.id === id)).filter(r => r?.complete && r.attestedBy)
    if (!verifiedRounds.length) continue
    const board = eventLeaderboard({ ...t, roundIds: verifiedRounds.map(r => r!.id) }, s).filter(r => r.thru > 0 && !r.flagged && (t.format === 'stableford' || !r.pickedUp))
    board.forEach((row, i) => {
      const cur = totals.get(row.player.id) ?? { player: row.player, points: 0, events: 0, wins: 0 }
      cur.points += POSITION_POINTS[i] ?? 0
      cur.events++
      if (i === 0) cur.wins++
      totals.set(row.player.id, cur)
    })
  }
  return [...totals.values()].sort((a, b) => b.points - a.points || b.wins - a.wins)
}

// ---------- head to head ----------

/** Record between two players across rounds they both finished (spec 2.6). */
export function headToHead(aId: string, bId: string, s: State) {
  let wins = 0, losses = 0, halved = 0, diffSum = 0, n = 0, compared = 0
  for (const r of s.rounds.filter(r => r.complete && r.playerIds.includes(aId) && r.playerIds.includes(bId))) {
    const st = standings(r, s)
    const a = st.find(x => x.player.id === aId), b = st.find(x => x.player.id === bId)
    if (!a || !b || a.res.thru !== r.holes.length || b.res.thru !== r.holes.length) continue
    const cmp = r.format === 'stableford' ? b.res.points - a.res.points : Number(a.res.pickedUp > 0) - Number(b.res.pickedUp > 0) || (a.res.pickedUp ? 0 : a.toPar - b.toPar)
    if (cmp < 0) wins++
    else if (cmp > 0) losses++
    else halved++
    n++
    if (!a.res.pickedUp && !b.res.pickedUp) { diffSum += a.res.gross - b.res.gross; compared++ }
  }
  return { played: n, wins, losses, halved, avgDiff: compared ? Math.round((diffSum / compared) * 10) / 10 : null }
}

// ---------- monthly prizes & claims ----------

export { claimForPrize, makeRewardCode, monthClosed, prizesForMonth, shiftMonth }

/** The prize a player can claim for a closed month: they finished in a prize position and haven't claimed it yet. */
export function claimablePrize(s: State, month: string, playerId: string): MonthPrize | null {
  if (!monthClosed(month)) return null
  const rank = monthlyLeaderboard(s, month).findIndex(r => r.player.id === playerId)
  if (rank < 0) return null
  const prize = prizesForMonth(s, month).find(p => p.position === rank + 1)
  if (!prize || claimForPrize(s, prize.id, playerId)) return null
  return prize
}

export interface Win { prize: MonthPrize; position: number }

/** Every prize the player has won and not claimed yet, from any closed month, newest first. */
export const unclaimedWins = (s: State, playerId: string): Win[] =>
  [...new Set(s.prizes.map(p => p.month))].sort().reverse()
    .map(month => claimablePrize(s, month, playerId))
    .filter(p => p !== null)
    .map(prize => ({ prize, position: prize.position }))
