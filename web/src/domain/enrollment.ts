import type { Program, Workout } from '../program'
import type { Enrollment, Session } from './types'

/** The newest Enrollment by creation time. */
export const currentEnrollment = (enrollments: readonly Enrollment[]): Enrollment | undefined =>
  enrollments.reduce<Enrollment | undefined>(
    (newest, e) => (!newest || Date.parse(e.createdAt) > Date.parse(newest.createdAt) ? e : newest),
    undefined,
  )

/** The Workout after the latest-dated Completed Session of this Enrollment; the first Workout if there is none. */
export const proposedWorkout = (program: Program, enrollment: Enrollment, sessions: readonly Session[]): Workout => {
  let last: Session | undefined
  for (const s of sessions) {
    // shortcut: equal dates are ordered by input order (no completion time is stored), add completedAt if that misleads
    if (s.enrollment === enrollment.id && s.status === 'completed' && (!last || s.date >= last.date)) last = s
  }
  const i = program.workouts.findIndex((w) => w.id === last?.workoutId)
  return program.workouts[(i + 1) % program.workouts.length]
}

/** A new Enrollment in another Program that keeps the start date and Deload weeks, so the Program Week continues. */
export const switchProgram = (current: Enrollment, programId: string, id: string, createdAt: string): Enrollment => ({
  id,
  programId,
  startDate: current.startDate,
  deloadWeeks: current.deloadWeeks,
  createdAt,
})
