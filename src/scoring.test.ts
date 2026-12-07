import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  courseHandicap, shotsOnHole, stablefordPoints, playerResult, countbackKey,
  compareKeys, handicapIndex, scoreForDifferential, playingHandicap, strokeAllocation, holeOrder, type Course,
} from './scoring.ts'
import { entryProblem, penaltyStrokes, setPenalty } from './penalties.ts'

const course: Course = {
  id: 'c', name: 'Test', tee: 'White', rating: 72, slope: 113,
  par: Array(18).fill(4), si: Array.from({ length: 18 }, (_, i) => i + 1),
}

test('course handicap at standard slope equals index', () => {
  assert.equal(courseHandicap(18, course), 18)
  assert.equal(courseHandicap(10, { ...course, slope: 130 }), 12)
})

test('shots per hole', () => {
  assert.equal(shotsOnHole(18, 18), 1)
  assert.equal(shotsOnHole(10, 10), 1)
  assert.equal(shotsOnHole(10, 11), 0)
  assert.equal(shotsOnHole(20, 2), 2)
  assert.equal(shotsOnHole(20, 3), 1)
  assert.equal(shotsOnHole(-2, 18), -1)
  assert.equal(shotsOnHole(-2, 16), 0)
})

test('stableford points', () => {
  assert.equal(stablefordPoints(4, 4, 0), 2)
  assert.equal(stablefordPoints(5, 4, 1), 2)
  assert.equal(stablefordPoints(3, 4, 1), 4)
  assert.equal(stablefordPoints(8, 4, 0), 0)
  assert.equal(stablefordPoints(null, 4, 1), 0)
})

test('18 handicap playing net par everywhere scores 36 points', () => {
  const r = playerResult(Array(18).fill(5), 18, course)
  assert.equal(r.points, 36)
  assert.equal(r.gross, 90)
  assert.equal(r.net, 72)
})

test('countback prefers better back nine', () => {
  const a = [...Array(9).fill(5), ...Array(9).fill(4)]
  const b = [...Array(9).fill(4), ...Array(9).fill(5)]
  assert.ok(compareKeys(countbackKey(a, 0, course, 'stroke'), countbackKey(b, 0, course, 'stroke')) < 0)
  assert.ok(compareKeys(countbackKey(a, 0, course, 'stableford'), countbackKey(b, 0, course, 'stableford')) < 0)
})

test('handicap index from differentials', () => {
  assert.equal(handicapIndex([10, 12]), null)
  assert.equal(handicapIndex([10, 12, 14]), 8)
  assert.equal(handicapIndex(Array(20).fill(10)), 10)
})

test('score needed for target', () => {
  assert.equal(scoreForDifferential(10, course), 82)
})

test('9-hole round uses half handicap and ranks stroke index within the nine', () => {
  const holes = [9, 10, 11, 12, 13, 14, 15, 16, 17] // back nine, SI 10–18
  assert.equal(playingHandicap(18, course, 9), 9)
  const alloc = strokeAllocation(9, course, holes)
  assert.deepEqual(holes.map(h => alloc[h]), Array(9).fill(1))
  assert.equal(alloc[0], 0)
  const r = playerResult(Array(18).fill(5), 9, course, holes)
  assert.equal(r.points, 18)
  assert.equal(r.thru, 9)
})

test('holeOrder wraps from a starting hole', () => {
  assert.deepEqual(holeOrder(9, 15), [15, 16, 17, 0, 1, 2, 3, 4, 5])
})

test('a pick-up finishes the hole, scores 0 points and counts as net double bogey for handicap', () => {
  const scores = Array(18).fill(5); scores[3] = null
  const pickups = Array(18).fill(false); pickups[3] = true
  const r = playerResult(scores, 18, course, undefined, pickups)
  assert.equal(r.thru, 18)
  assert.equal(r.pickedUp, 1)
  assert.equal(r.points, 34)
  assert.equal(r.gross, 85)
  assert.equal(r.handicapGross, 92) // 85 + par 4 + 2 + 1 shot
  assert.equal(playerResult(scores, 18, course).thru, 17) // unscored, not picked up
})

test('penalties: strokes, removal and impossible entries', () => {
  assert.equal(penaltyStrokes({ water: 2, wrongBall: 1 }), 4)
  assert.equal(penaltyStrokes(undefined), 0)
  assert.deepEqual(setPenalty({ water: 1 }, 'water', 0), {})
  assert.equal(entryProblem(1, 0), null)
  assert.equal(entryProblem(4, 2, { water: 1 }), null)
  assert.match(entryProblem(3, 3)!, /3 putts can’t fit/)
  assert.match(entryProblem(4, 2, { water: 2 })!, /2 putts and 2 penalty strokes/)
  assert.equal(entryProblem(null, 5), null)
})
