/** Per-User records as the domain sees them: callers drop tombstoned records first, with the store's `live`. Dates are local `YYYY-MM-DD`. */

export interface Enrollment {
  id: string
  programId: string
  startDate: string
  deloadWeeks: readonly number[]
  /** ISO timestamp. The newest Enrollment is the current one. */
  createdAt: string
}

export interface Session {
  id: string
  enrollment: string
  workoutId: string
  date: string
  status: 'in_progress' | 'completed'
  deload: boolean
}

export interface LoggedSet {
  id: string
  session: string
  /** Catalog id or Custom Exercise id. */
  exerciseId: string
  /** Empty when the Exercise was added ad hoc. */
  prescriptionId: string
  order: number
  load: number
  reps: number
  /** Null when not recorded. */
  rir: number | null
}

export interface CustomExercise {
  id: string
  name: string
}
