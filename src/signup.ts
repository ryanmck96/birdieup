// Account creation: options and field checks. Pure, so it can be unit tested.

export const HANDICAP_BODIES = {
  ghin: 'GHIN',
  egf: 'EGF (UAE)',
  ireland: 'Golf Ireland',
  england: 'England Golf',
  scotland: 'Scottish Golf',
  wales: 'Wales Golf',
  other: 'Other',
} as const
export type HandicapBody = keyof typeof HANDICAP_BODIES

/** Goes before "No" or "number" for the membership number, e.g. "GHIN number". */
export const memberPrefix = (body?: HandicapBody) =>
  !body || body === 'other' ? 'Membership' : body === 'egf' ? 'EGF' : HANDICAP_BODIES[body]

/** Rough starting handicap for players without one, from what they usually shoot on a par 72. */
export const TYPICAL_SCORES = [
  { value: 'u80', label: 'Under 80', index: 6 },
  { value: '80s', label: '80–89', index: 13 },
  { value: '90s', label: '90–99', index: 22 },
  { value: '100s', label: '100–109', index: 30 },
  { value: '110s', label: '110 or more', index: 40 },
  { value: 'new', label: "I'm new to golf", index: 54 },
] as const
export type TypicalScore = (typeof TYPICAL_SCORES)[number]['value']

export const HEARD_FROM = {
  friend: 'A friend',
  club: 'My golf club',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  facebook: 'Facebook',
  search: 'Google search',
  store: 'App store',
  event: 'Golf event',
  other: 'Somewhere else',
} as const
export type HeardFrom = keyof typeof HEARD_FROM

export const USUAL_TEES = ['Black', 'Blue', 'White', 'Yellow', 'Red'] as const

export const MIN_PASSWORD = 8
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const isEmail = (v: string) => EMAIL_RE.test(v.trim())

/** "+2.1" → -2.1, "18,4" → 18.4. Null if it isn't a valid index (+10 to 54, one decimal). */
export function parseIndex(text: string): number | null {
  const m = /^(\+?)(\d{1,2}(?:\.\d?)?)$/.exec(text.trim().replace(',', '.'))
  if (!m) return null
  const n = Number(m[2])
  if (m[1]) return n > 10 ? null : n === 0 ? 0 : -n
  return n <= 54 ? n : null
}

/** International form with the spacing removed, e.g. "+353851234567". Null if there's no country code. */
export function parsePhone(text: string): string | null {
  const t = text.replace(/[\s().-]/g, '').replace(/^00/, '+')
  return /^\+[1-9]\d{7,14}$/.test(t) ? t : null
}

export interface AccountFields { name: string; email: string; phone: string; password: string }

export function accountErrors(f: AccountFields): Partial<Record<keyof AccountFields, string>> {
  const e: Partial<Record<keyof AccountFields, string>> = {}
  if (!f.name.trim()) e.name = 'Enter your name.'
  if (!isEmail(f.email)) e.email = 'Enter a valid email address.'
  if (f.phone.trim() && !parsePhone(f.phone)) e.phone = 'Enter the full number with its country code, like +971 or +353.'
  if (f.password.length < MIN_PASSWORD) e.password = `Use at least ${MIN_PASSWORD} characters.`
  return e
}
