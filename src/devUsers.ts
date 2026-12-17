// Development only: ready-made accounts, one per tier, with finished rounds over the last 3 months.
// Each replaces everything on the phone, so DevUsers.tsx backs up the real account first.
import type { CourseRecord, MonthPrize, Round, State, Tournament } from './store'
import type { TierId } from './tiers'

interface Plan {
  name: string
  index: number
  /** Average gross; rounds trend from 6 above it to 4 below, so there are personal bests. */
  avg: number
  rounds: number
  courses: number
  firsts: ('birdie' | 'eagle' | 'ace')[]
}

// XP floors, ignoring streaks, personal bests and handicap drops (which only add more):
// Par 4×5 + 2×10 + 10 = 50 (kept low: personal bests and handicap drops can add up to 40) · Birdie 13×5 + 4×10 + 10 = 115 · Eagle 26×5 + 16×10 + 20 = 310 · Albatross 40×5 + 40×10 + 30 = 630
export const DEV_PLANS: Record<TierId, Plan> = {
  par: { name: 'Pat Par', index: 28, avg: 100, rounds: 4, courses: 2, firsts: ['birdie'] },
  birdie: { name: 'Bea Birdie', index: 18, avg: 90, rounds: 13, courses: 4, firsts: ['birdie'] },
  eagle: { name: 'Ed Eagle', index: 10, avg: 82, rounds: 26, courses: 16, firsts: ['birdie', 'eagle'] },
  albatross: { name: 'Al Albatross', index: 3, avg: 75, rounds: 40, courses: 40, firsts: ['birdie', 'eagle', 'ace'] },
}

export const DEV_EMAIL_DOMAIN = '@test.birdieup'
export const isDevUser = (s: State) => !!s.profile.email?.endsWith(DEV_EMAIL_DOMAIN)

const PAR = [4, 4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5] // 72
// Holes used for the special scores: a par 4, a par 5 and a par 3
const SPECIAL = { birdie: 0, eagle: 4, ace: 3 } as const

const course = (n: number): CourseRecord => ({
  id: `dev-c${n}`, name: `Test Course ${n + 1}`, location: 'Test data', par: PAR, si: PAR.map((_, i) => i + 1),
  tees: [{ name: 'Blue', rating: 72, slope: 125 }, { name: 'White', rating: 70, slope: 120 }],
})

const daysBefore = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString().slice(0, 10)
}

/** 18 hole scores adding up to `total`, with any special holes fixed. */
function card(total: number, specials: number[], fixed: Record<number, number>, seed: number) {
  const s = PAR.map((p, h) => fixed[h] ?? p)
  const free = PAR.map((_, h) => h).filter(h => !specials.includes(h))
  let diff = total - s.reduce((a, b) => a + b, 0)
  for (let k = 0; diff !== 0; k++) {
    const h = free[(k * 5 + seed) % free.length]
    if (diff > 0) { s[h]++; diff-- }
    else if (s[h] > PAR[h] - 1) { s[h]--; diff++ } // never better than a birdie on a free hole
  }
  return s
}

/** A complete account for the tier, with rounds dated up to 2 days before `today` (YYYY-MM-DD). */
export function makeDevUser(tier: TierId, today: string): State {
  const plan = DEV_PLANS[tier]
  const courses = Array.from({ length: plan.courses }, (_, n) => course(n))
  const n = plan.rounds
  const rounds: Round[] = Array.from({ length: n }, (_, i) => {
    const date = daysBefore(today, 83 - Math.round((i * 81) / (n - 1)))
    const trend = plan.avg + 6 - (10 * i) / (n - 1)
    const total = Math.round(trend + [0, 2, -1, 1, -2][i % 5])
    // Firsts land in rounds 2, 3 and 4 so the first round sets a baseline
    const fixed: Record<number, number> = {}
    if (i === 1 && plan.firsts.includes('birdie')) fixed[SPECIAL.birdie] = 3
    if (i === 2 && plan.firsts.includes('eagle')) fixed[SPECIAL.eagle] = 3
    if (i === 3 && plan.firsts.includes('ace')) fixed[SPECIAL.ace] = 1
    const mine = card(total, Object.values(SPECIAL), fixed, i)
    const withFriend = i % 3 === 0
    const playerIds = withFriend ? ['me', 'dev-f1'] : ['me']
    const scores: Round['scores'] = { me: mine }
    if (withFriend) scores['dev-f1'] = card(total + 4, Object.values(SPECIAL), {}, i + 7)
    return {
      id: `dev-r${i}`, courseId: courses[i % courses.length].id, teeName: 'Blue', date, format: 'stroke',
      holes: PAR.map((_, h) => h), scoreType: 'home', playerIds,
      handicaps: Object.fromEntries(playerIds.map(p => [p, p === 'me' ? plan.index : 15])),
      scores, putts: Object.fromEntries(playerIds.map(p => [p, Array(18).fill(2)])),
      complete: true, likes: [], comments: [],
    }
  })
  // Dev-only reward fixture: a past-month society competition the player wins (verified by a
  // partner), plus a partner-funded prize for that month, so the Rewards claim flow can be tested.
  // Dated the last day of the previous month, so the month is closed and the prize is claimable.
  // Strip this block (and the Tournament/MonthPrize imports) before release.
  const prevMonthEnd = new Date(`${today}T12:00:00Z`)
  prevMonthEnd.setUTCDate(1)
  prevMonthEnd.setUTCDate(0)
  const compDate = prevMonthEnd.toISOString().slice(0, 10)
  const compRound: Round = {
    id: 'dev-comp-r', courseId: courses[0].id, teeName: 'Blue', date: compDate, format: 'stroke',
    holes: PAR.map((_, h) => h), scoreType: 'competition', playerIds: ['me', 'dev-f1'],
    handicaps: { me: plan.index, 'dev-f1': 15 },
    scores: { me: card(plan.avg, Object.values(SPECIAL), {}, 99), 'dev-f1': card(plan.avg + 18, Object.values(SPECIAL), {}, 123) },
    putts: { me: Array(18).fill(2), 'dev-f1': Array(18).fill(2) },
    complete: true, attestedBy: 'dev-f1', likes: [], comments: [],
  }
  const comp: Tournament = {
    id: 'dev-comp', name: 'Society Monthly Cup', courseId: courses[0].id, teeName: 'Blue',
    date: compDate, format: 'stroke', playerIds: ['me', 'dev-f1'], roundIds: [compRound.id],
  }
  const prize: MonthPrize = { id: 'dev-prize', month: compDate.slice(0, 7), position: 1, title: '£20 McGurk’s Golf voucher', sponsor: 'McGurk’s Golf' }

  return {
    profile: { signedIn: true, email: `${tier}${DEV_EMAIL_DOMAIN}`, autoHandicap: true, startIndex: plan.index, club: 'Test Golf Club', usualTee: 'Blue' },
    players: [
      { id: 'me', name: plan.name, index: plan.index, me: true },
      { id: 'dev-f1', name: 'Sam Partner', index: 15, tint: 'teal' },
    ],
    courses,
    recentCourseIds: courses.slice(0, 3).map(c => c.id),
    rounds: [...rounds, compRound],
    tournaments: [comp],
    prizes: [prize],
    claims: [],
  }
}
