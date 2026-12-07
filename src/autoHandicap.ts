// Keeps the player's handicap in step with their rounds, unless they have an official one. Pure, so it can be unit tested.
import type { Profile, State } from './store'

/** Accounts from before this setting existed count as official if they gave a golf union or membership number. */
export const isAutoHandicap = (p: Profile) => p.autoHandicap ?? !(p.handicapBody || p.memberNo)

/**
 * Sets the player's index to the estimate from their rounds. Their own number is kept in `profile.startIndex`, and comes
 * back if the estimate goes away (fewer than 3 full rounds left) or they switch to an official handicap.
 */
export function applyEstimate(s: State, estimate: number | null): State {
  const user = s.players.find(p => p.me)
  if (!user) return s
  const target = isAutoHandicap(s.profile) ? estimate : null
  const start = s.profile.startIndex
  if (target == null && start == null) return s
  const index = target ?? start!
  const startIndex = target == null ? undefined : start ?? user.index
  if (index === user.index && startIndex === start) return s
  return { ...s, profile: { ...s.profile, startIndex }, players: s.players.map(p => (p.me ? { ...p, index } : p)) }
}
