import { test } from 'node:test'
import assert from 'node:assert/strict'
import { claimForPrize, makeRewardCode, monthClosed, prizesForMonth } from './rewards.ts'
import type { MonthPrize, State } from './store.ts'

const base = (over: Partial<State> = {}): State => ({
  profile: { signedIn: true },
  players: [{ id: 'me', name: 'Me', index: 10, me: true }],
  courses: [], recentCourseIds: [], rounds: [], tournaments: [], prizes: [], claims: [],
  ...over,
} as unknown as State)

const prizes: MonthPrize[] = [
  { id: 'p2', month: '2026-11', position: 2, title: '2nd prize' },
  { id: 'p1', month: '2026-11', position: 1, title: '1st prize', sponsor: 'American Golf' },
  { id: 'pX', month: '2026-10', position: 1, title: 'old month' },
]

test('monthClosed is true only for past months', () => {
  assert.equal(monthClosed('2026-10', '2026-11-15'), true)
  assert.equal(monthClosed('2026-11', '2026-11-15'), false)
  assert.equal(monthClosed('2026-12', '2026-11-15'), false)
})

test('prizesForMonth filters by month and sorts by position', () => {
  assert.deepEqual(prizesForMonth(base({ prizes }), '2026-11').map(p => p.id), ['p1', 'p2'])
  assert.deepEqual(prizesForMonth(base({ prizes }), '2026-09'), [])
})

test('claimForPrize matches only the right player and prize', () => {
  const s = base({ prizes, claims: [{ id: 'c1', prizeId: 'p1', playerId: 'me', at: 0, code: 'BU-ABC', status: 'pending' }] })
  assert.ok(claimForPrize(s, 'p1', 'me'))
  assert.equal(claimForPrize(s, 'p2', 'me'), undefined)
  assert.equal(claimForPrize(s, 'p1', 'someone'), undefined)
})

test('makeRewardCode has the BU- prefix', () => {
  assert.match(makeRewardCode(), /^BU-[A-Z0-9]{1,6}$/)
})
