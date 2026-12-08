import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeTestRounds } from './testRounds.ts'
import { differential, handicapIndex } from './scoring.ts'

const par = [4, 4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5]
const tee = { name: 'Blue', rating: 72, slope: 113 }
const course = { id: 'c', name: 'T', location: '', par, si: par.map((_, i) => i + 1), tees: [tee] }
const gross = (r: ReturnType<typeof makeTestRounds>[number]) => r.scores.me.reduce<number>((a, b) => a + (b ?? 0), 0)
const diffs = (totals: number[]) => totals.map(t => differential(t, { ...course, ...tee, tee: tee.name }))

test('ten rounds of 80–90 averaging 85, all before the given date', () => {
  const rounds = makeTestRounds(course, 'Blue', { id: 'me', name: 'Me', index: 54 }, '2026-12-07')
  const totals = rounds.map(gross)
  assert.equal(totals.reduce((a, b) => a + b, 0) / 10, 85)
  assert.ok(Math.min(...totals) === 80 && Math.max(...totals) === 90)
  assert.ok(rounds.every(r => r.date < '2026-12-07'))
  assert.equal(rounds[0].date, '2026-12-04')
})

test('handicap: 11 rounds use the best 3, 20 or more use the best 8', () => {
  const t = [88, 84, 90, 82, 86, 89, 80, 87, 83, 81]
  assert.equal(handicapIndex(diffs([...t, 85])), 9) // 80, 81, 82
  // Last 20 of 21 drops the oldest (81): best 8 are 80, 80, 81, 82, 82, 83, 83, 84
  assert.equal(handicapIndex(diffs([...[...t].reverse(), ...[...t].reverse(), 85])), 9.9)
})
