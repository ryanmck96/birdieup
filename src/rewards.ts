// Monthly reward prizes and claims: pure helpers over State, with no React and no cross-module
// runtime imports, so they stay unit-testable in isolation. claimablePrize (which needs the
// monthly leaderboard) lives in domain.ts alongside the other derived-standings logic.
import type { MonthPrize, State } from './store'

/** A month is closed once it is in the past; prizes can only be claimed then. */
export const monthClosed = (month: string, now = new Date().toISOString().slice(0, 10)) => month < now.slice(0, 7)

/** Prizes defined for a month, best position first. */
export const prizesForMonth = (s: State, month: string): MonthPrize[] =>
  s.prizes.filter(p => p.month === month).sort((a, b) => a.position - b.position)

/** A player's claim for a given prize, if they have made one. */
export const claimForPrize = (s: State, prizeId: string, playerId: string) =>
  s.claims.find(c => c.prizeId === prizeId && c.playerId === playerId)

/** A short, human-readable reward code. Placeholder for now; real codes come from the partner/backend. */
export const makeRewardCode = () => 'BU-' + Math.random().toString(36).slice(2, 8).toUpperCase()
