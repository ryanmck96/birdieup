// Derived data: standings, stats, leaderboards. Pure functions over State; no React.
import {
  compareKeys, countbackKey, differential, handicapIndex, playerResult, playingHandicap,
  type Course, type Format, type PlayerResult,
} from './scoring'
import type { CourseRecord, Player, Round, State, Tournament } from './store'

export const fmtLabel = (f: Format) => (f === 'stableford' ? 'Stableford' : 'Stroke play')
export const toParStr = (n: number) => (n === 0 ? 'E' : n > 0 ? `+${n}` : `${n}`)
export const fmtDate = (iso: string) => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y.slice(2)}` }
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

// ---------- standings ----------

export interface Standing {
  player: Player
  ph: number
  res: PlayerResult
  toPar: number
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
    const res = playerResult(scores, ph, course, round.holes)
    // Handicap validation: a full 18 whose differential beats the index by 7+ is flagged for review.
    const flagged = round.holes.length === 18 && res.thru === 18 && differential(res.gross, course) < idx - 7
    return { player, ph, res, toPar: res.net - res.parPlayed, key: countbackKey(scores, ph, course, round.format, round.holes), flagged }
  })
  return rows.sort((a, b) =>
    round.format === 'stableford'
      ? b.res.points - a.res.points || compareKeys(a.key, b.key)
      : a.toPar - b.toPar || compareKeys(a.key, b.key),
  )
}

// ---------- per-round stats (feed card) ----------

export function roundStats(round: Round, pid: string, s: State) {
  const st = standings(round, s).find(x => x.player.id === pid)
  const course = roundCourse(s, round)
  const putts = round.putts?.[pid] ?? []
  let puttTotal = 0, puttHoles = 0, gir = 0
  for (const h of round.holes) {
    const p = putts[h], g = round.scores[pid]?.[h]
    if (p == null || g == null || !course) continue
    puttTotal += p; puttHoles++
    if (g - p <= course.par[h] - 2) gir++
  }
  return {
    gross: st?.res.gross ?? 0,
    points: st?.res.points ?? 0,
    net: st?.res.net ?? 0,
    putts: puttHoles ? puttTotal : null,
    girPct: puttHoles ? Math.round((gir / puttHoles) * 100) : null,
  }
}

// ---------- player stats ----------

export function playerStats(pid: string, s: State) {
  const rounds = s.rounds.filter(r => r.complete && r.playerIds.includes(pid))
  const full = rounds
    .filter(r => r.holes.length === 18 && r.holes.every(h => r.scores[pid]?.[h] != null))
    .map(r => {
      const course = roundCourse(s, r)!
      const res = playerResult(r.scores[pid], playingHandicap(r.handicaps[pid] ?? 0, course, 18), course)
      return { round: r, course, gross: res.gross, points: res.points, diff: differential(res.gross, course) }
    })
    .sort((a, b) => a.round.date.localeCompare(b.round.date))
  const grosses = full.map(f => f.gross)
  let birdies = 0, eagles = 0, aces = 0
  for (const f of full) {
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
    bestPts: full.length ? Math.max(...full.map(f => f.points)) : null,
    diffs: full.map(f => f.diff),
    estIndex: handicapIndex(full.map(f => f.diff)),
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

// ---------- tournaments ----------

export interface EventRow {
  player: Player; gross: number; net: number; toPar: number; points: number; thru: number; key: number[]; provisional: boolean; flagged: boolean
}

export function eventLeaderboard(t: Tournament, s: State): EventRow[] {
  const rounds = t.roundIds.map(id => s.rounds.find(r => r.id === id)).filter(Boolean) as Round[]
  const rows = new Map<string, EventRow>()
  for (const pid of t.playerIds) {
    rows.set(pid, { player: playerById(s, pid), gross: 0, net: 0, toPar: 0, points: 0, thru: 0, key: [], provisional: false, flagged: false })
  }
  for (const r of rounds) {
    for (const sd of standings(r, s)) {
      const row = rows.get(sd.player.id)
      if (!row) continue
      row.gross += sd.res.gross; row.net += sd.res.net; row.toPar += sd.toPar
      row.points += sd.res.points; row.thru += sd.res.thru
      row.key = sd.key // countback uses the latest round
      row.provisional ||= !r.attestedBy
      row.flagged ||= sd.flagged
    }
  }
  return [...rows.values()].sort((a, b) =>
    t.format === 'stableford'
      ? b.points - a.points || compareKeys(a.key, b.key)
      : (a.thru ? 0 : 1) - (b.thru ? 0 : 1) || a.toPar - b.toPar || compareKeys(a.key, b.key),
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
    const board = eventLeaderboard({ ...t, roundIds: verifiedRounds.map(r => r!.id) }, s).filter(r => r.thru > 0 && !r.flagged)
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
  let wins = 0, losses = 0, halved = 0, diffSum = 0, n = 0
  for (const r of s.rounds.filter(r => r.complete && r.playerIds.includes(aId) && r.playerIds.includes(bId))) {
    const st = standings(r, s)
    const a = st.find(x => x.player.id === aId), b = st.find(x => x.player.id === bId)
    if (!a || !b || a.res.thru !== r.holes.length || b.res.thru !== r.holes.length) continue
    const cmp = r.format === 'stableford' ? b.res.points - a.res.points : a.toPar - b.toPar
    if (cmp < 0) wins++
    else if (cmp > 0) losses++
    else halved++
    diffSum += a.res.gross - b.res.gross
    n++
  }
  return { played: n, wins, losses, halved, avgDiff: n ? Math.round((diffSum / n) * 10) / 10 : null }
}
