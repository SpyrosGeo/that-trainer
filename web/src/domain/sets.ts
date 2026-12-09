import type { Phase, Prescription } from '../program'

/** The Phase in force in `week`: the last one starting at or before it. */
export const phaseFor = (phases: readonly Phase[], week: number): Phase =>
  phases.findLast((p) => p.fromWeek <= week) ?? phases[0]

/** Working Sets to propose: the Phase cap first, then the Deload cut (keep 60%, rounded down, at least 1). */
export const proposedSetCount = (
  prescription: Pick<Prescription, 'sets'>,
  phases: readonly Phase[],
  week: number,
  deload: boolean,
) => {
  const sets = Math.min(prescription.sets, phaseFor(phases, week).maxSets ?? Infinity)
  // integer math: 3 * 0.6 is 1.7999…, which floors correctly, but avoid relying on float luck
  return deload ? Math.max(1, Math.floor((sets * 6) / 10)) : sets
}
