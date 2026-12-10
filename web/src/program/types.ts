import type { ExerciseId } from './exercises'

/** Compound Exercises and isolation Exercises get different RIR targets per Phase. */
export type ExerciseKind = 'compound' | 'isolation'

export interface Exercise {
  name: string
  kind: ExerciseKind
  /** Min and max reps per working Set. Same in every Workout and Program, so the Progression Hint has one target. */
  repRange: readonly [min: number, max: number]
  /** Load is added weight (0 = bodyweight only). */
  bodyweight?: true
}

export interface Prescription {
  /** Stable within its Program: stored on logged Sets. */
  id: string
  /** First is the default; the rest are alternatives with separate histories. */
  exercises: readonly ExerciseId[]
  /** Working Sets at full count (Phases and Deload reduce it). */
  sets: number
  /** Display-only rest guidance. Omitted on the first member of a Superset. */
  rest?: string
  /** Prescriptions sharing a label in one Workout form a Superset, numbered from 1 (shown as "Superset 1"). */
  superset?: string
}

export interface Workout {
  id: string
  name: string
  suggestedWeekday: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'
  prescriptions: readonly Prescription[]
}

export interface Phase {
  /** The Phase runs from this Program Week until the next Phase starts; the last one also covers weeks past the end. */
  fromWeek: number
  /** Cap on proposed Sets per Prescription, if any. */
  maxSets?: number
  /** Display-only RIR target. */
  rir: Record<ExerciseKind, string>
}

export interface Program {
  id: string
  name: string
  /** Shown in the Program picker. */
  summary: string
  weeks: number
  /** In Rotation order. */
  workouts: readonly Workout[]
  phases: readonly Phase[]
}
