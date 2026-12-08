// GolfCourseAPI client (https://api.golfcourseapi.com/docs/api).
// Free plan: 35 requests/day; search and course details work, `/v1/proximity` (nearby) needs Pro and
// returns 403 on free keys, which we treat as "nearby unavailable" rather than an error.
// Course details are fetched once when a course is picked and then kept on the phone.
//
// The key is read from EXPO_PUBLIC_GOLFCOURSEAPI_KEY (.env). EXPO_PUBLIC_ values are bundled into the
// app, so this is for development only: before release, route these calls through the BirdieUp backend.
import type { CourseRecord, Tee } from './store'

const BASE = 'https://api.golfcourseapi.com/v1'
const KEY = process.env.EXPO_PUBLIC_GOLFCOURSEAPI_KEY

export const golfApiEnabled = !!KEY
/** Set EXPO_PUBLIC_GOLFCOURSEAPI_PRO=true on a Pro key: turns on the nearby search (free keys get 403s that still count). */
export const golfApiPro = golfApiEnabled && process.env.EXPO_PUBLIC_GOLFCOURSEAPI_PRO === 'true'

export interface LatLng { lat: number; lng: number }

export interface CourseHit {
  apiId: string
  name: string
  location: string
  lat?: number
  lng?: number
  distanceMi?: number
}

/** Thrown by nearbyCourses on a free key: the endpoint needs a Pro subscription. */
export class ProRequiredError extends Error {}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${KEY}` }, signal })
  if (res.status === 403 && path.startsWith('/proximity')) throw new ProRequiredError('Nearby courses need a Pro plan.')
  if (res.status === 401) throw new Error('The course search key was rejected.')
  if (res.status === 429) throw new Error('Course search limit reached for today. Try again tomorrow.')
  if (!res.ok) throw new Error(`Course search failed (${res.status}).`)
  return res.json() as Promise<T>
}

export async function searchCourses(query: string, opts: { from?: LatLng | null; signal?: AbortSignal } = {}): Promise<CourseHit[]> {
  const run = (fuzzy: boolean) =>
    get<{ courses?: ApiSummary[] }>(`/search?${new URLSearchParams({ search_query: query, fuzzy_match: String(fuzzy) })}`, opts.signal).then(d => d.courses ?? [])
  // Fuzzy matching treats the query as one substring, so "els club dubai" misses "The Els Club - Dubai".
  // For multi-word queries with no hits, retry once with whole-word matching (costs one more request).
  let courses = await run(true)
  if (!courses.length && /\s/.test(query.trim())) courses = await run(false)
  return courses.map(c => toHit(c, opts.from))
}

export async function nearbyCourses(from: LatLng, opts: { radiusMi?: number; signal?: AbortSignal } = {}): Promise<CourseHit[]> {
  const q = new URLSearchParams({ latitude: String(from.lat), longitude: String(from.lng), radius: String(opts.radiusMi ?? 25), unit: 'mi', limit: '25' })
  const data = await get<{ courses?: (ApiSummary & { distance?: number })[] }>(`/proximity?${q}`, opts.signal)
  return (data.courses ?? []).map(c => ({ ...toHit(c), distanceMi: c.distance != null ? round1(c.distance) : undefined }))
}

export const apiCourseId = (apiId: string) => `gca:${apiId}`

export async function fetchCourse(apiId: string): Promise<CourseRecord> {
  // The live API wraps the course as { course: {...} }, although the OpenAPI spec shows it bare.
  const raw = await get<ApiCourse | { course: ApiCourse }>(`/courses/${apiId}`)
  const c = 'course' in raw ? raw.course : raw
  // Handicaps are worked out from the men's ratings until profiles record which tees set a player uses.
  const male = (c.tees?.male ?? []).filter(t => t.course_rating && t.slope_rating && t.holes?.length)
  if (!male.length) throw new Error('This course has no slope or course rating yet, so handicaps can’t be worked out. Add it yourself instead.')

  // Par and stroke index are given per tee; take them from the first tee with a full, valid card.
  const card = male.find(t => validCard(t.holes!)) ?? null
  if (!card) throw new Error('This course is missing par or stroke index data. Add it yourself instead.')
  const nine = card.holes!.length === 9
  // 9-hole cards sometimes use odd indexes (1, 3, …, 17); rank them 1–9 first.
  const holes = nine ? rankIndexes(card.holes!) : card.holes!

  // A 9-hole course is stored as 18 (played twice): odd stroke indexes on the first loop, even on the second.
  // Its 9-hole rating is doubled because our scoring works on 18-hole ratings (halved for 9 holes).
  const par = nine ? [...holes, ...holes].map(h => h.par!) : holes.slice(0, 18).map(h => h.par!)
  const si = nine ? [...holes.map(h => h.handicap! * 2 - 1), ...holes.map(h => h.handicap! * 2)] : holes.slice(0, 18).map(h => h.handicap!)
  const tees: Tee[] = male
    .filter(t => t.holes!.length === holes.length)
    .map(t => ({
      name: t.tee_name,
      rating: nine ? round1(t.course_rating! * 2) : t.course_rating!,
      slope: t.slope_rating!,
      yards: t.total_yards ? (nine ? t.total_yards * 2 : t.total_yards) : undefined,
      holeYards: (nine ? [...t.holes!, ...t.holes!] : t.holes!.slice(0, 18)).map(h => h.yardage ?? 0),
    }))

  const loc = c.location ?? {}
  return {
    id: apiCourseId(c.id),
    name: courseLabel(c.club_name, c.course_name),
    location: place(loc),
    lat: loc.latitude, lng: loc.longitude,
    par, si, tees,
  }
}

// ---------- helpers ----------

/** Great-circle distance in miles. */
export function milesBetween(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

const round1 = (n: number) => Math.round(n * 10) / 10

function toHit(c: ApiSummary, from?: LatLng | null): CourseHit {
  const loc = c.location ?? {}
  const here = loc.latitude != null && loc.longitude != null ? { lat: loc.latitude, lng: loc.longitude } : null
  return { apiId: c.id, name: courseLabel(c.club_name, c.course_name), location: place(loc), lat: here?.lat, lng: here?.lng, distanceMi: from && here ? round1(milesBetween(from, here)) : undefined }
}

/** Club and course names are often identical; show both only when they differ. */
const courseLabel = (club: string, course: string) => (!course || course === club || /^\d+-hole course$/i.test(course) ? club : `${club} – ${course}`)
const place = (l: ApiLocation) => [l.city, l.state && l.country === 'United States' ? l.state : l.country].filter(Boolean).join(', ') || 'Unknown'

function validCard(holes: ApiHole[]) {
  if (holes.length !== 9 && holes.length !== 18) return false
  if (!holes.every(h => h.par && h.par >= 3 && h.par <= 6 && h.handicap && h.handicap >= 1 && h.handicap <= 18)) return false
  const sis = holes.map(h => h.handicap!)
  return new Set(sis).size === holes.length && (holes.length === 9 || sis.every(s => s <= 18))
}

function rankIndexes(holes: ApiHole[]): ApiHole[] {
  const order = holes.map(h => h.handicap!).sort((a, b) => a - b)
  return holes.map(h => ({ ...h, handicap: order.indexOf(h.handicap!) + 1 }))
}

interface ApiLocation { address?: string; city?: string; state?: string; country?: string; latitude?: number; longitude?: number }
interface ApiSummary { id: string; club_name: string; course_name: string; location?: ApiLocation }
interface ApiHole { par?: number; yardage?: number; handicap?: number }
interface ApiTee { tee_name: string; course_rating?: number; slope_rating?: number; total_yards?: number; holes?: ApiHole[] }
interface ApiCourse extends ApiSummary { tees?: { male?: ApiTee[]; female?: ApiTee[] } }
