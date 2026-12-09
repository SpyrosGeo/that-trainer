import { describe, expect, it } from 'vitest'
import { recomp3day } from '../program/recomp-3day'
import { recomp4day } from '../program/recomp-4day'
import { currentEnrollment, proposedWorkout, switchProgram } from './enrollment'
import type { Enrollment, Session } from './types'

const enrollment: Enrollment = {
  id: 'e1',
  programId: 'recomp-3day',
  startDate: '2026-12-07',
  deloadWeeks: [5],
  createdAt: '2026-12-06T10:00:00Z',
}

const session = (workoutId: string, date: string, extra: Partial<Session> = {}): Session => ({
  id: `${workoutId}-${date}`,
  enrollment: 'e1',
  workoutId,
  date,
  status: 'completed',
  deload: false,
  ...extra,
})

describe('proposedWorkout', () => {
  it('proposes the first Workout when nothing is completed', () => {
    expect(proposedWorkout(recomp3day, enrollment, []).id).toBe('a')
  })

  it('proposes the Workout after the last Completed Session, wrapping round', () => {
    expect(proposedWorkout(recomp3day, enrollment, [session('a', '2026-12-07')]).id).toBe('b')
    expect(proposedWorkout(recomp3day, enrollment, [session('a', '2026-12-07'), session('c', '2026-12-11')]).id).toBe('a')
  })

  it('goes by Session date, so a back-dated Session does not move the Rotation', () => {
    const sessions = [session('b', '2026-12-09'), session('a', '2026-12-01')]
    expect(proposedWorkout(recomp3day, enrollment, sessions).id).toBe('c')
  })

  it('ignores In Progress Sessions and other Enrollments', () => {
    const sessions = [
      session('a', '2026-12-07'),
      session('b', '2026-12-09', { status: 'in_progress' }),
      session('c', '2026-12-10', { enrollment: 'e0' }),
    ]
    expect(proposedWorkout(recomp3day, enrollment, sessions).id).toBe('b')
  })

  it('cycles through four Workouts in the 4-day Program', () => {
    expect(proposedWorkout(recomp4day, enrollment, [session('c', '2026-12-10')]).id).toBe('d')
  })
})

describe('currentEnrollment', () => {
  it('is the newest Enrollment, even when start dates are equal', () => {
    const newer = { ...enrollment, id: 'e2', createdAt: '2027-01-12T08:00:00Z' }
    expect(currentEnrollment([newer, enrollment])?.id).toBe('e2')
    expect(currentEnrollment([enrollment, newer])?.id).toBe('e2')
  })

  it('is undefined with no Enrollments', () => {
    expect(currentEnrollment([])).toBeUndefined()
  })
})

describe('switchProgram', () => {
  it('starts a new Enrollment that keeps the start date and Deload weeks', () => {
    expect(switchProgram(enrollment, 'recomp-4day', 'e2', '2027-01-12T08:00:00Z')).toEqual({
      id: 'e2',
      programId: 'recomp-4day',
      startDate: '2026-12-07',
      deloadWeeks: [5],
      createdAt: '2027-01-12T08:00:00Z',
    })
  })

  it('restarts the Rotation at the first Workout of the new Program', () => {
    const switched = switchProgram(enrollment, 'recomp-4day', 'e2', '2027-01-12T08:00:00Z')
    expect(proposedWorkout(recomp4day, switched, [session('a', '2027-01-11')]).id).toBe('a')
  })
})
