// Mapping tests against response shapes from the GolfCourseAPI OpenAPI spec (no network).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fetchCourse, milesBetween, nearbyCourses, searchCourses, ProRequiredError } from './golfApi.ts'

const mockFetch = (body: unknown, status = 200) => {
  globalThis.fetch = (async () => ({ ok: status < 400, status, json: async () => body })) as typeof fetch
}
const PAR = [4, 5, 4, 4, 3, 5, 3, 4, 4, 4, 4, 3, 4, 5, 4, 4, 3, 5]
const SI = [6, 10, 12, 16, 14, 2, 18, 4, 8, 3, 9, 17, 7, 1, 13, 11, 15, 5]
const holes = (par: number[], si: number[], yards = 400) => par.map((p, i) => ({ par: p, yardage: yards, handicap: si[i] }))

test('18-hole course maps par, SI, coordinates and only rated tees', async () => {
  mockFetch({
    id: '7k2m9qb4', club_name: 'Pebble Beach Golf Links', course_name: 'Pebble Beach',
    location: { city: 'Pebble Beach', state: 'CA', country: 'United States', latitude: 36.5696, longitude: -121.9497 },
    tees: { male: [
      { tee_name: 'Blue', course_rating: 74.9, slope_rating: 144, total_yards: 7200, holes: holes(PAR, SI) },
      { tee_name: 'Practice', holes: holes(PAR, SI) },
    ] },
  })
  const c = await fetchCourse('7k2m9qb4')
  assert.equal(c.id, 'gca:7k2m9qb4')
  assert.equal(c.name, 'Pebble Beach Golf Links – Pebble Beach')
  assert.equal(c.location, 'Pebble Beach, CA')
  assert.equal(c.lat, 36.5696)
  assert.deepEqual(c.par, PAR)
  assert.deepEqual(c.si, SI)
  assert.deepEqual(c.tees, [{ name: 'Blue', rating: 74.9, slope: 144, yards: 7200, holeYards: Array(18).fill(400) }])
})

test('9-hole course with odd stroke indexes becomes 18 holes with a full 1–18 order', async () => {
  mockFetch({
    id: 'aaaaaaaa', club_name: 'The Hay', course_name: 'The Hay', location: { city: 'Dubai', country: 'United Arab Emirates' },
    tees: { male: [{ tee_name: 'White', course_rating: 27, slope_rating: 90, total_yards: 900, holes: holes([3, 3, 3, 3, 3, 3, 3, 3, 3], [9, 1, 17, 5, 13, 3, 15, 7, 11]) }] },
  })
  const c = await fetchCourse('aaaaaaaa')
  assert.equal(c.name, 'The Hay')
  assert.equal(c.location, 'Dubai, United Arab Emirates')
  assert.equal(c.par.length, 18)
  assert.deepEqual([...c.si].sort((a, b) => a - b), Array.from({ length: 18 }, (_, i) => i + 1))
  assert.equal(c.si[1], 1); assert.equal(c.si[10], 2)
  assert.deepEqual(c.tees[0], { name: 'White', rating: 54, slope: 90, yards: 1800, holeYards: Array(18).fill(400) })
})

test('course with no rated tees is refused', async () => {
  mockFetch({ id: 'bbbbbbbb', club_name: 'X', course_name: 'X', tees: { male: [{ tee_name: 'Red', holes: holes(PAR, SI) }] } })
  await assert.rejects(fetchCourse('bbbbbbbb'), /no slope or course rating/)
})

test('search adds distance when the player location is known', async () => {
  mockFetch({ courses: [{ id: 'cccccccc', club_name: 'Spyglass Hill', course_name: 'Spyglass Hill', location: { city: 'Pebble Beach', state: 'CA', country: 'United States', latitude: 36.58, longitude: -121.95 } }] })
  const [h] = await searchCourses('spy', { from: { lat: 36.57, lng: -121.95 } })
  assert.equal(h.name, 'Spyglass Hill')
  assert.equal(h.distanceMi, 0.7)
})

test('nearby on a free key reports Pro required', async () => {
  mockFetch({}, 403)
  await assert.rejects(nearbyCourses({ lat: 25.2, lng: 55.3 }), ProRequiredError)
})

test('milesBetween is roughly right (Dubai → Abu Dhabi ≈ 75 mi)', () => {
  const d = milesBetween({ lat: 25.2048, lng: 55.2708 }, { lat: 24.4539, lng: 54.3773 })
  assert.ok(d > 70 && d < 80, String(d))
})

test('real response: The Els Club Dubai (wrapped in { course })', async () => {
  const { readFileSync } = await import('node:fs')
  mockFetch(JSON.parse(readFileSync(new URL('./fixtures/gca-els-club.json', import.meta.url), 'utf8')))
  const c = await fetchCourse('t72ywerf')
  assert.equal(c.name, 'The Els Club - Dubai')
  assert.equal(c.location, 'Dubai, United Arab Emirates')
  assert.equal(c.par.reduce((a, b) => a + b), 72)
  assert.deepEqual(c.tees.map(t => `${t.name} ${t.rating}/${t.slope}`), ['Black 75.7/138', 'Blue 72.5/133', 'White 70/125'])
})

test('multi-word search with no fuzzy hits retries with whole-word matching', async () => {
  const urls: string[] = []
  globalThis.fetch = (async (u: string) => {
    urls.push(u)
    const hit = u.includes('fuzzy_match=false')
    return { ok: true, status: 200, json: async () => ({ courses: hit ? [{ id: 't72ywerf', club_name: 'The Els Club - Dubai', course_name: 'The Els Club - Dubai', location: {} }] : [] }) }
  }) as unknown as typeof fetch
  const hits = await searchCourses('els club dubai')
  assert.equal(hits.length, 1)
  assert.equal(urls.length, 2)
})
