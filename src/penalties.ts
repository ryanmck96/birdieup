// Penalties a player can record on a hole (Rules of Golf, 2023). They are a breakdown of the
// score, not an extra: a 6 with one water penalty is still a 6.

export const PENALTIES = {
  water: { label: 'Water', detail: 'Penalty area, red or yellow stakes', strokes: 1 },
  ob: { label: 'OB', detail: 'Out of bounds, replayed', strokes: 1 },
  lost: { label: 'Lost', detail: 'Lost ball, replayed', strokes: 1 },
  unplayable: { label: 'Unplayable', detail: 'Unplayable lie', strokes: 1 },
  unplayableBunker: { label: 'Unplayable, out of bunker', detail: 'Dropped outside the bunker', strokes: 2 },
  localDrop: { label: 'OB or lost, local rule', detail: 'Dropped by the fairway instead of replaying', strokes: 2 },
  wrongBall: { label: 'Wrong ball', detail: 'Played a ball that wasn’t yours', strokes: 2 },
  wrongPlace: { label: 'Wrong place', detail: 'Includes teeing off outside the tee area', strokes: 2 },
  movedBall: { label: 'Moved your ball', detail: 'Or lifted it without marking', strokes: 1 },
  otherOne: { label: 'Other, 1 stroke', detail: 'Any other one-stroke penalty', strokes: 1 },
  otherTwo: { label: 'Other, 2 strokes', detail: 'Sand touched, lie improved, advice and so on', strokes: 2 },
} as const

export type PenaltyKind = keyof typeof PENALTIES
export type HolePenalties = Partial<Record<PenaltyKind, number>>

export const PENALTY_KINDS = Object.keys(PENALTIES) as PenaltyKind[]
/** The four with their own button on the scoring card. */
export const QUICK_PENALTIES = ['water', 'ob', 'lost', 'unplayable'] as const satisfies readonly PenaltyKind[]

export const penaltyStrokes = (p?: HolePenalties | null): number =>
  PENALTY_KINDS.reduce((sum, k) => sum + (p?.[k] ?? 0) * PENALTIES[k].strokes, 0)

/** Set a count, dropping the key at zero so an empty hole is always `{}`. */
export function setPenalty(p: HolePenalties | null | undefined, kind: PenaltyKind, count: number): HolePenalties {
  const { [kind]: _, ...rest } = p ?? {}
  return count > 0 ? { ...rest, [kind]: count } : rest
}

/** Explains why putts and penalties can't add up to the score, or null when they can. */
export function entryProblem(score: number | null, putts: number | null, penalties?: HolePenalties | null): string | null {
  if (score == null) return null
  const pen = penaltyStrokes(penalties)
  // At least one stroke was played from the tee that is neither a putt nor a penalty.
  if ((putts ?? 0) + pen + 1 <= score) return null
  const parts = [putts ? `${putts} putt${putts > 1 ? 's' : ''}` : '', pen ? `${pen} penalty stroke${pen > 1 ? 's' : ''}` : ''].filter(Boolean)
  return `${parts.join(' and ')} can’t fit in a score of ${score}. Check this hole.`
}
