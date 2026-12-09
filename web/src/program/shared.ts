import type { Phase, Prescription } from './types'

/** Phases and RIR targets from docs/research/exercise-routine.md §4.2; used by both Programs. */
export const phases: readonly Phase[] = [
  { fromWeek: 1, maxSets: 2, rir: { compound: '2–3', isolation: '2–3' } },
  { fromWeek: 3, rir: { compound: '2', isolation: '1–2' } },
  { fromWeek: 7, rir: { compound: '1–2', isolation: '0–2' } },
]

/** Shown next to the Deload toggle (research §4.5). */
export const deloadTriggers = [
  'Performance drops on two or more main lifts across two Sessions in a row',
  'Persistent joint pain',
  'Sleep or soreness clearly worse for more than a week',
] as const

/** Gives each Prescription the id `<workoutId>.<default exerciseId>`. Changing a default Exercise changes the id, and Sets already logged keep the old one. */
export const prescriptions = (workoutId: string, list: readonly Omit<Prescription, 'id'>[]): Prescription[] =>
  list.map((p) => ({ ...p, id: `${workoutId}.${p.exercises[0]}` }))
