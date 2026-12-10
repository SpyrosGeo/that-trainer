import type { Program } from '../program'
import type { Enrollment } from './types'

const DAY_MS = 86_400_000

/** Whole days from `from` to `to`, both `YYYY-MM-DD`. Parsed as UTC so DST shifts never change the count. */
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)

/** 1-based Program Week of `date`. A date before the start counts as week 1; after the end it keeps counting. */
export const programWeek = (enrollment: Pick<Enrollment, 'startDate'>, date: string) =>
  Math.max(1, Math.floor(daysBetween(enrollment.startDate, date) / 7) + 1)

/** Whether `date` falls in a week the User switched to Deload. */
export const isDeload = (enrollment: Pick<Enrollment, 'startDate' | 'deloadWeeks'>, date: string) =>
  enrollment.deloadWeeks.includes(programWeek(enrollment, date))

export const programComplete = (program: Pick<Program, 'weeks'>, enrollment: Pick<Enrollment, 'startDate'>, date: string) =>
  programWeek(enrollment, date) > program.weeks
