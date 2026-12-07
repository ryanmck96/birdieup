import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyEstimate, isAutoHandicap } from './autoHandicap.ts'
import type { Profile, State } from './store.ts'

const state = (profile: Partial<Profile>, index = 54): State => ({
  profile: { signedIn: true, ...profile }, players: [{ id: 'me', name: 'Me', index, me: true }, { id: 'f', name: 'Friend', index: 12 }],
  courses: [], recentCourseIds: [], rounds: [], tournaments: [],
})
const index = (s: State) => s.players[0].index

test('follows the estimate, then goes back to the starting handicap without one', () => {
  const s = state({ autoHandicap: true })
  assert.equal(applyEstimate(s, null), s)
  const a = applyEstimate(s, 9)
  const b = applyEstimate(a, 11.2)
  assert.deepEqual([index(a), index(b), b.profile.startIndex], [9, 11.2, 54])
  assert.equal(b.players[1].index, 12)
  const c = applyEstimate(b, null)
  assert.deepEqual([index(c), c.profile.startIndex], [54, undefined])
})

test('an official handicap is never changed, and comes back when switching to it', () => {
  const s = state({ autoHandicap: false }, 18.4)
  assert.equal(applyEstimate(s, 9), s)
  const auto = applyEstimate({ ...s, profile: { ...s.profile, autoHandicap: true } }, 9)
  assert.equal(index(auto), 9)
  assert.equal(index(applyEstimate({ ...auto, profile: { ...auto.profile, autoHandicap: false } }, 9)), 18.4)
})

test('older accounts: official only if they gave a union or number', () => {
  assert.equal(isAutoHandicap({ signedIn: true }), true)
  assert.equal(isAutoHandicap({ signedIn: true, handicapBody: 'ireland' }), false)
  assert.equal(isAutoHandicap({ signedIn: true, memberNo: '1' }), false)
})
