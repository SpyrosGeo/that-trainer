import { exercises, programs, type ExerciseId } from '../program'
import { proposedSetCount } from './sets'
import type { Enrollment, LoggedSet, Session } from './types'
import { programWeek } from './week'

export interface Records {
  enrollments: readonly Enrollment[]
  sessions: readonly Session[]
  sets: readonly LoggedSet[]
}

interface Performance {
  session: Session
  sets: LoggedSet[]
}

/** The latest-dated Completed Session (passing `include`) that has Sets of this Exercise, across all Workouts and Enrollments. */
const latest = (exerciseId: string, r: Records, include: (s: Session) => boolean): Performance | undefined => {
  const sessionIds = new Set(r.sets.filter((x) => x.exerciseId === exerciseId).map((x) => x.session))
  let session: Session | undefined
  for (const s of r.sessions) {
    if (sessionIds.has(s.id) && s.status === 'completed' && include(s) && (!session || s.date >= session.date)) session = s
  }
  if (!session) return undefined
  const sets = r.sets.filter((x) => x.session === session.id && x.exerciseId === exerciseId).sort((a, b) => a.order - b.order)
  return { session, sets }
}

export const lastPerformance = (exerciseId: string, r: Records) => latest(exerciseId, r, () => true)

/**
 * Double progression: true when, in the last non-Deload Completed Session with this Exercise,
 * at least the proposed number of Sets was done and every one reached the top of the Exercise's Rep Range.
 */
export const progressionHint = (exerciseId: string, r: Records): boolean => {
  const exercise = exercises[exerciseId as ExerciseId] // undefined for Custom Exercises: they have no Rep Range
  const last = exercise && latest(exerciseId, r, (s) => !s.deload)
  if (!last) return false

  const enrollment = r.enrollments.find((e) => e.id === last.session.enrollment)
  const program = programs.find((p) => p.id === enrollment?.programId)
  const prescriptionId = last.sets[0].prescriptionId
  const prescription = program?.workouts.flatMap((w) => w.prescriptions).find((p) => p.id === prescriptionId)
  if (!enrollment || !program || !prescription) return false // ad hoc Sets have no proposed count

  const proposed = proposedSetCount(prescription, program.phases, programWeek(enrollment, last.session.date), false)
  return last.sets.length >= proposed && last.sets.every((x) => x.reps >= exercise.repRange[1])
}
