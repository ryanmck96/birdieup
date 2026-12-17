import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEV_PLANS, isDevUser, makeDevUser } from './devUsers.ts'
import { tierStatus, type PlayedRound, type TierId } from './tiers.ts'

const TODAY = '2026-12-09'
// The app also adds handicap-drop XP; leaving it out here tests the floor each tier must clear.
const played = (s: ReturnType<typeof makeDevUser>): PlayedRound[] => s.rounds.filter(r => r.scoreType !== 'competition').map(r => {
  const c = s.courses.find(x => x.id === r.courseId)!
  const scores = r.scores.me
  return {
    id: r.id, date: r.date, courseId: c.id, courseName: c.name,
    holes: r.holes.map(h => ({ score: scores[h], par: c.par[h] })),
    gross18: scores.reduce<number>((a, b) => a + (b ?? 0), 0), indexAfter: null,
  }
})

for (const tier of Object.keys(DEV_PLANS) as TierId[]) {
  test(`${tier} test user lands in the ${tier} tier`, () => {
    const s = makeDevUser(tier, TODAY)
    assert.ok(isDevUser(s))
    assert.equal(s.rounds.filter(r => r.scoreType !== 'competition').length, DEV_PLANS[tier].rounds)
    assert.equal(s.tournaments.length, 1)
    assert.equal(s.prizes.length, 1)
    assert.ok(s.rounds.every(r => r.complete && r.date < TODAY && r.scores.me.length === 18))
    const st = tierStatus(played(s), TODAY)
    assert.equal(st.tier.id, tier, `${st.xp} XP`)
  })
}

test('scores average close to the plan, with the special holes in place', () => {
  const s = makeDevUser('albatross', TODAY)
  const totals = s.rounds.map(r => r.scores.me.reduce<number>((a, b) => a + (b ?? 0), 0))
  assert.ok(Math.abs(totals.reduce((a, b) => a + b, 0) / totals.length - DEV_PLANS.albatross.avg) <= 1.5)
  assert.equal(s.rounds[3].scores.me[3], 1)
  assert.equal(s.rounds[2].scores.me[4], 3)
})
