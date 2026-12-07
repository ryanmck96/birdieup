// Pure scoring logic: handicaps, Stableford, totals, countback, WHS helpers.

export type Format = 'stroke' | 'stableford'

export interface Course {
  id: string
  name: string
  tee: string
  rating: number // course rating
  slope: number // slope rating (55–155, 113 = standard)
  par: number[] // 18 entries
  si: number[] // stroke index 1–18 per hole
}

export const parTotal = (c: Course) => c.par.reduce((a, b) => a + b, 0)

/** WHS course handicap: HI × slope/113 + (CR − par), rounded. */
export function courseHandicap(index: number, c: Course): number {
  return Math.round(index * (c.slope / 113) + (c.rating - parTotal(c)))
}

export const ALL_HOLES = Array.from({ length: 18 }, (_, i) => i)

/** Holes for a round: 18, or 9 starting from `start` (0-based), wrapping past 18. */
export function holeOrder(count: 9 | 18, start = 0): number[] {
  return Array.from({ length: count }, (_, i) => (start + i) % 18)
}

/** Handicap for the round: full course handicap for 18 holes, half (rounded) for 9. */
export function playingHandicap(index: number, c: Course, holeCount: number): number {
  const ch = index * (c.slope / 113) + (c.rating - parTotal(c))
  return Math.round(holeCount === 9 ? ch / 2 : ch)
}

/**
 * Strokes received on a hole ranked `rank` (1 = hardest) among `n` holes played.
 * Negative for plus handicaps, which give strokes back on the easiest holes.
 */
export function strokesForRank(ph: number, rank: number, n = 18): number {
  if (ph >= 0) return Math.floor(ph / n) + (rank <= ph % n ? 1 : 0)
  const p = -ph
  return 0 - (Math.floor(p / n) + (rank > n - (p % n) ? 1 : 0))
}

/** Strokes received on a hole of the given stroke index in an 18-hole round. */
export const shotsOnHole = (ph: number, si: number) => strokesForRank(ph, si, 18)

/** Strokes per hole index for the holes being played (other holes get 0). */
export function strokeAllocation(ph: number, c: Course, holes: number[] = ALL_HOLES): number[] {
  const out = Array(18).fill(0)
  const ranked = [...holes].sort((a, b) => c.si[a] - c.si[b])
  ranked.forEach((h, i) => { out[h] = strokesForRank(ph, i + 1, holes.length) })
  return out
}

/** Stableford points: 2 for net par, +1 per stroke under, 0 floor. null gross (no score / pick-up) = 0. */
export function stablefordPoints(gross: number | null, par: number, shots: number): number {
  if (gross == null) return 0
  return Math.max(0, par + shots - gross + 2)
}

export type Scores = (number | null)[]

export interface PlayerResult {
  gross: number
  net: number
  points: number
  thru: number // holes finished: scored or picked up
  pickedUp: number // holes without a score because the player picked up
  /** Gross for handicap purposes: picked-up holes count as net double bogey (WHS). Equals `gross` without pick-ups. */
  handicapGross: number
  parPlayed: number
  holePoints: number[] // indexed by hole (0–17)
  holeNet: (number | null)[]
}

export function playerResult(scores: Scores, ph: number, c: Course, holes: number[] = ALL_HOLES, pickups: boolean[] = []): PlayerResult {
  const strokes = strokeAllocation(ph, c, holes)
  let gross = 0, points = 0, thru = 0, given = 0, parPlayed = 0, pickedUp = 0, pickupStrokes = 0
  const holePoints: number[] = Array(18).fill(0)
  const holeNet: (number | null)[] = Array(18).fill(null)
  for (const i of holes) {
    const s = scores[i] ?? null
    const p = stablefordPoints(s, c.par[i], strokes[i])
    holePoints[i] = p
    points += p
    if (s != null) {
      gross += s; thru++; given += strokes[i]; parPlayed += c.par[i]
      holeNet[i] = s - strokes[i]
    } else if (pickups[i]) {
      pickedUp++; thru++
      pickupStrokes += c.par[i] + 2 + strokes[i]
    }
  }
  return { gross, net: gross - given, points, thru, pickedUp, handicapGross: gross + pickupStrokes, parPlayed, holePoints, holeNet }
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

/**
 * Countback key for tie-breaking on the closing holes: last 9, 6, 3, 1 (last 6, 3, 1 for 9-hole rounds),
 * in playing order. Stableford: higher points wins. Stroke: lower net wins, using the matching
 * fraction of the handicap. Returned so that "smaller is better" for a lexicographic compare.
 */
export function countbackKey(scores: Scores, ph: number, c: Course, format: Format, holes: number[] = ALL_HOLES): number[] {
  const segs = holes.length >= 18 ? [9, 6, 3, 1] : [6, 3, 1]
  const n = holes.length
  if (format === 'stableford') {
    const r = playerResult(scores, ph, c, holes)
    return segs.map(k => -sum(holes.slice(n - k).map(h => r.holePoints[h])))
  }
  return segs.map(k => {
    const g = sum(holes.slice(n - k).map(h => scores[h] ?? 99))
    return g - ph * (k / n)
  })
}

export function compareKeys(a: number[], b: number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]
  return 0
}

/** WHS score differential: (113 / slope) × (adjusted gross − course rating). */
export function differential(gross: number, c: Course): number {
  return Math.round((113 / c.slope) * (gross - c.rating) * 10) / 10
}

/** Gross score needed for a differential equal to the target index. */
export function scoreForDifferential(target: number, c: Course): number {
  return Math.floor(target * (c.slope / 113) + c.rating)
}

/** WHS: how many of your best rounds count, and the adjustment, for the number of rounds you have (3–20). */
const INDEX_TABLE: [maxRounds: number, best: number, adjustment: number][] = [
  [3, 1, -2], [4, 1, -1], [5, 1, 0], [6, 2, -1], [8, 2, 0], [11, 3, 0],
  [14, 4, 0], [16, 5, 0], [18, 6, 0], [19, 7, 0], [20, 8, 0],
]
export const roundsCounted = (n: number) => INDEX_TABLE.find(([max]) => Math.min(20, n) <= max)![1]

/** WHS index from differentials (most recent last). Uses the last 20 and the official count table. */
export function handicapIndex(diffs: number[]): number | null {
  const recent = diffs.slice(-20)
  const n = recent.length
  if (n < 3) return null
  const [, best, adj] = INDEX_TABLE.find(([max]) => n <= max)!
  const sorted = [...recent].sort((a, b) => a - b).slice(0, best)
  const idx = sum(sorted) / best + adj
  return Math.min(54, Math.round(idx * 10) / 10)
}
