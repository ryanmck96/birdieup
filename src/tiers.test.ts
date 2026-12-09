import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tierFor, tierStatus, tierTips, xpEvents, type PlayedRound } from './tiers.ts'

const pars = Array(18).fill(4)
let n = 0
const round = (date: string, o: Partial<PlayedRound> & { scores?: (number | null)[] } = {}): PlayedRound => ({
  id: `r${n++}`, date, courseId: 'c1', courseName: 'Yas Links',
  holes: (o.scores ?? Array(18).fill(5)).map((score, i) => ({ score, par: pars[i] })),
  gross18: null, indexAfter: null, ...o,
})
const labels = (rs: PlayedRound[]) => xpEvents(rs).map(e => e.label)

test('first round earns round and new course XP; a repeat course earns only the round', () => {
  const ev = xpEvents([round('2026-11-02'), round('2026-11-20')])
  assert.deepEqual(ev.map(e => e.xp), [5, 10, 5])
  assert.deepEqual(labels([round('2026-11-02'), round('2026-11-20', { courseId: 'c2', courseName: 'Els Club' })]).slice(-1), ['New course: Els Club'])
})

test('first birdie, eagle and hole in one count once each', () => {
  const s = Array(18).fill(4); s[0] = 3; s[1] = 2; s[2] = 3
  const s2 = Array(18).fill(4); s2[3] = 1
  assert.deepEqual(labels([round('2026-11-02', { scores: s }), round('2026-11-20', { scores: s2 })]).filter(l => l.startsWith('First')),
    ['First birdie', 'First eagle', 'First hole in one'])
})

test('personal best needs an earlier full round to beat', () => {
  const l = labels([round('2026-10-01', { gross18: 90 }), round('2026-10-20', { gross18: 92 }), round('2026-11-10', { gross18: 86 })])
  assert.deepEqual(l.filter(x => x.startsWith('Personal')), ['Personal best: 86'])
})

test('handicap drop counts the first time below each whole number', () => {
  const l = labels([18.4, 17.9, 18.2, 17.5, 16.8].map((indexAfter, i) => round(`2026-10-0${i + 1}`, { indexAfter })))
  assert.deepEqual(l.filter(x => x.startsWith('Handicap')), ['Handicap down to 17.9', 'Handicap down to 16.8'])
})

test('a streak bonus every 4 weeks in a row', () => {
  // Mondays 2 Nov 2026 onwards, plus a second round in week 1 that must not count twice
  const dates = ['2026-11-02', '2026-11-04', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']
  assert.deepEqual(labels(dates.map(d => round(d))).filter(l => l.includes('weeks')), ['4 weeks in a row', '8 weeks in a row'])
  // A missed week restarts the count
  assert.deepEqual(labels(['2026-11-02', '2026-11-09', '2026-11-23', '2026-11-30'].map(d => round(d))).filter(l => l.includes('weeks')), [])
})

test('only the last 3 months count, and month ends are handled', () => {
  const st = tierStatus([round('2026-08-30'), round('2026-09-10', { courseId: 'c2' })], '2026-11-30')
  // 30 Aug expires 30 Nov; 10 Sep is still counted
  assert.equal(st.xp, 15)
  assert.equal(tierStatus([round('2026-11-30')], '2027-02-27').xp, 15)
  assert.equal(tierStatus([round('2026-11-30')], '2027-02-28').xp, 0)
})

test('tiers by threshold, with progress to the next', () => {
  assert.equal(tierFor(0).id, 'par')
  assert.equal(tierFor(99).id, 'par')
  assert.equal(tierFor(100).id, 'birdie')
  assert.equal(tierFor(300).id, 'eagle')
  assert.equal(tierFor(650).id, 'albatross')
  // 20 rounds on different courses = 300 XP plus a 4-week streak
  const rounds = Array.from({ length: 20 }, (_, i) => round(`2026-11-${String(i + 1).padStart(2, '0')}`, { courseId: `c${i}` }))
  const st = tierStatus(rounds, '2026-12-01')
  assert.equal(st.tier.id, 'eagle')
  assert.equal(st.next?.id, 'albatross')
  assert.ok(st.progress > 0 && st.progress < 1)
})

test('warns before expiring XP drops a tier', () => {
  // 100 XP from 7 rounds on new courses (105), the oldest two expiring soon
  const rounds = ['2026-09-05', '2026-09-08', '2026-10-01', '2026-10-15', '2026-11-01', '2026-11-15', '2026-11-25'].map((d, i) => round(d, { courseId: `c${i}` }))
  const st = tierStatus(rounds, '2026-11-30')
  assert.equal(st.tier.id, 'birdie')
  assert.equal(st.dropWarning?.by, '2026-12-05')
  assert.equal(st.dropWarning?.needed, 10) // both awards from 5 Sep (15 XP) go together
  assert.equal(st.dropWarning?.to.id, 'par')
  assert.equal(tierStatus(rounds, '2026-11-01').dropWarning, null)
})

test('tips: first round, then streak, new course, best and handicap', () => {
  assert.equal(tierTips([], '2026-12-09')[0].title, 'Log your first round')
  // Rounds on Mondays 23 Nov and 30 Nov; today is Wednesday 9 Dec, so the streak needs a round this week
  const rounds = [round('2026-11-23', { gross18: 88 }), round('2026-11-30', { gross18: 85, indexAfter: 14.2 })]
  const tips = tierTips(rounds, '2026-12-09', 5)
  assert.deepEqual(tips.map(t => t.title), ['Keep your 2-week streak', 'Play a new course', 'Beat your best of 85', 'Get your handicap below 14', 'Make your first birdie'])
  // After playing this week the tip moves to the next bonus
  assert.equal(tierTips([...rounds, round('2026-12-08')], '2026-12-09')[0].title, '1 more week for a streak bonus')
  // A missed week starts again
  assert.equal(tierTips(rounds, '2026-12-16')[0].title, 'Start a weekly streak')
})
