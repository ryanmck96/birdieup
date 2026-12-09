// Tier program (spec 7): Tier XP from playing, counted over a rolling 3 months, sets the player's tier.
// Pure and free of app imports, so it can be unit tested. domain.ts turns saved rounds into PlayedRound.
//
// Only XP the phone can see is counted here: rounds, new courses, personal milestones and streaks.
// Verified-round, competition, invite and attestation XP need the shared database (spec 7.2).

export type TierId = 'par' | 'birdie' | 'eagle' | 'albatross'

export interface Tier { id: TierId; name: string; min: number; perks: string[] }

/** Thresholds are a first guess from the spec's points table (see README); tune once real activity is known. */
export const TIERS: Tier[] = [
  { id: 'par', name: 'Par', min: 0, perks: ['Log rounds and join the friends leaderboard', 'Free monthly BirdieUp challenges', 'Par badge on your profile'] },
  { id: 'birdie', name: 'Birdie', min: 100, perks: ['Green tier ring on your profile', 'Friend tournaments and society events', 'Monthly stats recap', 'Monthly reward points ×1.1'] },
  { id: 'eagle', name: 'Eagle', min: 300, perks: ['Priority and discounted entry to BirdieUp competitions', 'Monthly reward points ×1.25', 'Eagle badge and profile card', 'Early access to new features'] },
  { id: 'albatross', name: 'Albatross', min: 600, perks: ['Monthly reward points ×1.5 and the biggest prizes', 'Invite-only seasonal Albatross tournament', 'Custom profile theme and partner perks'] },
]

export const XP = { round: 5, newCourse: 10, milestone: 10, streak: 15 } as const
/** A streak bonus is earned every time this many weeks in a row have a round. */
export const STREAK_WEEKS = 4
export const WINDOW_MONTHS = 3
/** Warn the player this many days before XP expiring would drop their tier. */
export const WARN_DAYS = 14

/** One finished round, from the player's point of view. */
export interface PlayedRound {
  id: string
  date: string // YYYY-MM-DD
  courseId: string
  courseName: string
  /** Score and par for each hole played; score is null after a pick-up. */
  holes: { score: number | null; par: number }[]
  /** Gross for a full 18 with no pick-ups, otherwise null. Used for personal bests. */
  gross18: number | null
  /** Handicap index from all full rounds up to and including this one; null until there are 3. */
  indexAfter: number | null
}

export interface XpEvent { roundId: string; date: string; xp: number; label: string }

const addMonths = (iso: string, months: number) => {
  const d = new Date(`${iso}T12:00:00Z`)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  // 30 Nov + 3 months is 28 Feb, not 2 Mar
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d.toISOString().slice(0, 10)
}
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
/** Weeks since 1970, starting on Mondays. */
const weekNo = (iso: string) => Math.floor((Date.parse(`${iso}T12:00:00Z`) / 86400000 + 3) / 7)

/** Walks the rounds once, returning every XP award (oldest first) and what the player has done so far. */
function walk(rounds: PlayedRound[]) {
  const sorted = [...rounds].sort((a, b) => a.date.localeCompare(b.date))
  const events: XpEvent[] = []
  const courses = new Set<string>()
  const weeks = new Set<number>()
  const firsts = new Set<string>()
  let best: number | null = null
  let indexFloor: number | null = null

  for (const r of sorted) {
    const add = (xp: number, label: string) => events.push({ roundId: r.id, date: r.date, xp, label })
    add(XP.round, 'Round logged')

    if (!courses.has(r.courseId)) { courses.add(r.courseId); add(XP.newCourse, `New course: ${r.courseName}`) }

    for (const h of r.holes) {
      if (h.score == null) continue
      const first = h.score === 1 ? 'Hole in one' : h.score - h.par <= -2 ? 'Eagle' : h.score - h.par === -1 ? 'Birdie' : null
      if (first && !firsts.has(first)) { firsts.add(first); add(XP.milestone, `First ${first.toLowerCase()}`) }
    }

    if (r.gross18 != null) {
      if (best != null && r.gross18 < best) add(XP.milestone, `Personal best: ${r.gross18}`)
      best = Math.min(best ?? Infinity, r.gross18)
    }

    // A "notch" is a whole number: 18.4 to 17.9 counts once, and only the first time below 18.
    if (r.indexAfter != null) {
      const floor = Math.floor(r.indexAfter)
      if (indexFloor != null && floor < indexFloor) add(XP.milestone, `Handicap down to ${r.indexAfter.toFixed(1)}`)
      indexFloor = Math.min(indexFloor ?? Infinity, floor)
    }

    const w = weekNo(r.date)
    if (!weeks.has(w)) {
      weeks.add(w)
      let run = 1
      while (weeks.has(w - run)) run++
      if (run % STREAK_WEEKS === 0) add(XP.streak, `${run} weeks in a row`)
    }
  }
  return { events, courses, weeks, firsts, best, indexFloor }
}

/** Every XP award the player has earned, oldest first. Rounds may be in any order. */
export const xpEvents = (rounds: PlayedRound[]): XpEvent[] => walk(rounds).events

export interface TierTip { title: string; detail: string; xp: number }

/** The quickest next XP for this player, most useful first (Home's "ways to increase your tier"). */
export function tierTips(rounds: PlayedRound[], today: string, max = 3): TierTip[] {
  const { courses, weeks, firsts, best, indexFloor } = walk(rounds)
  const tips: TierTip[] = []
  const thisWeek = weekNo(today)
  // The streak still counts if the last round was last week
  const end = weeks.has(thisWeek) ? thisWeek : weeks.has(thisWeek - 1) ? thisWeek - 1 : null
  let run = 0
  if (end != null) while (weeks.has(end - run)) run++
  const toBonus = STREAK_WEEKS - (run % STREAK_WEEKS)

  if (!rounds.length) tips.push({ title: 'Log your first round', detail: 'Every finished round earns XP, and a new course earns more.', xp: XP.round + XP.newCourse })
  else if (end === thisWeek - 1) tips.push({ title: `Keep your ${run}-week streak`, detail: 'Play a round before Sunday.', xp: XP.round + (toBonus === 1 ? XP.streak : 0) })
  else if (end === thisWeek) tips.push({ title: `${toBonus} more week${toBonus > 1 ? 's' : ''} for a streak bonus`, detail: `Play a round every week. Every ${STREAK_WEEKS} weeks in a row earns a bonus.`, xp: XP.streak })
  else tips.push({ title: 'Start a weekly streak', detail: `Play a round every week. Every ${STREAK_WEEKS} weeks in a row earns a bonus.`, xp: XP.streak })

  if (rounds.length) tips.push({ title: 'Play a new course', detail: `You have played ${courses.size} course${courses.size === 1 ? '' : 's'} so far.`, xp: XP.newCourse })
  if (best != null) tips.push({ title: `Beat your best of ${best}`, detail: 'A new personal best over 18 holes.', xp: XP.milestone })
  if (indexFloor != null) tips.push({ title: `Get your handicap below ${indexFloor}`, detail: 'Each new whole number earns XP.', xp: XP.milestone })
  for (const f of ['Birdie', 'Eagle']) {
    if (rounds.length && !firsts.has(f)) { tips.push({ title: `Make your first ${f.toLowerCase()}`, detail: 'A one-off bonus.', xp: XP.milestone }); break }
  }
  return tips.slice(0, max)
}

export const tierFor = (xp: number): Tier => [...TIERS].reverse().find(t => xp >= t.min)!

export interface TierStatus {
  xp: number
  tier: Tier
  next: Tier | null
  /** 0–1 through the current tier towards the next. 1 at Albatross. */
  progress: number
  /** XP counted now, newest first. */
  recent: (XpEvent & { expires: string })[]
  /** Set when XP expiring within WARN_DAYS would drop the player a tier. */
  dropWarning: { by: string; to: Tier; needed: number } | null
}

/** The player's tier on `today` (YYYY-MM-DD). */
export function tierStatus(rounds: PlayedRound[], today: string): TierStatus {
  const recent = xpEvents(rounds)
    .map(e => ({ ...e, expires: addMonths(e.date, WINDOW_MONTHS) }))
    .filter(e => e.date <= today && e.expires > today)
    .reverse()
  const xp = recent.reduce((a, e) => a + e.xp, 0)
  const tier = tierFor(xp)
  const next = TIERS[TIERS.indexOf(tier) + 1] ?? null
  const progress = next ? (xp - tier.min) / (next.min - tier.min) : 1

  // Walk forward through the expiry dates in the warning period; warn about the first one that drops a tier.
  let dropWarning: TierStatus['dropWarning'] = null
  const horizon = addDays(today, WARN_DAYS)
  const expiring = recent.filter(e => e.expires <= horizon).sort((a, b) => a.expires.localeCompare(b.expires))
  let left = xp
  for (const [i, e] of expiring.entries()) {
    left -= e.xp
    if (expiring[i + 1]?.expires === e.expires) continue // everything from the same day goes together
    if (left < tier.min) { dropWarning = { by: e.expires, to: tierFor(left), needed: tier.min - left }; break }
  }
  return { xp, tier, next, progress, recent, dropWarning }
}
