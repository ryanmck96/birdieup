// Development only: fills in finished rounds so handicap, stats and badges can be tested without playing.
import type { CourseRecord, Player, Round } from './store'

/** Averages 85, between 80 and 90. */
const TOTALS = [88, 84, 90, 82, 86, 89, 80, 87, 83, 81]

const PREFIX = 'test-'
export const isTestRound = (r: Round) => r.id.startsWith(PREFIX)

const daysBefore = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString().slice(0, 10)
}

/** Ten 18-hole stroke play rounds, three days apart, ending before `before` so the player's own rounds stay the newest. */
export function makeTestRounds(course: CourseRecord, teeName: string, player: Player, before: string): Round[] {
  const par = course.par.reduce((a, b) => a + b, 0)
  return TOTALS.map((total, n) => {
    const date = daysBefore(before, (n + 1) * 3)
    // Par everywhere, then the extra shots go on one at a time, starting from a different hole each round.
    const scores = [...course.par]
    for (let i = 0; i < total - par; i++) scores[(i * 5 + n) % 18]++
    return {
      id: `${PREFIX}${date}-${Math.random().toString(36).slice(2, 8)}`,
      courseId: course.id, teeName, date, format: 'stroke', holes: course.par.map((_, i) => i), scoreType: 'home',
      playerIds: [player.id], handicaps: { [player.id]: player.index },
      scores: { [player.id]: scores }, putts: { [player.id]: Array(18).fill(2) },
      complete: true, likes: [], comments: [],
    }
  })
}
