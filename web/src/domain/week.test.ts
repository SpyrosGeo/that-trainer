import { describe, expect, it } from 'vitest'
import { isDeload, programComplete, programWeek } from './week'

const enrollment = { startDate: '2026-12-07' }

describe('programWeek', () => {
  it('counts weeks from the start date', () => {
    expect(programWeek(enrollment, '2026-12-07')).toBe(1)
    expect(programWeek(enrollment, '2026-12-13')).toBe(1)
    expect(programWeek(enrollment, '2026-12-14')).toBe(2)
    expect(programWeek(enrollment, '2027-02-28')).toBe(12)
  })

  it('counts a date before the start date as week 1', () => {
    expect(programWeek(enrollment, '2026-11-20')).toBe(1)
  })

  it('keeps counting past the end of the Program', () => {
    expect(programWeek(enrollment, '2027-03-01')).toBe(13)
  })
})

describe('programComplete', () => {
  const program = { weeks: 12 }
  it('is false through the last week and true after it', () => {
    expect(programComplete(program, enrollment, '2027-02-28')).toBe(false)
    expect(programComplete(program, enrollment, '2027-03-01')).toBe(true)
  })
})

describe('isDeload', () => {
  it('is true for dates in a week switched to Deload', () => {
    const e = { startDate: '2026-12-07', deloadWeeks: [2] }
    expect(isDeload(e, '2026-12-13')).toBe(false)
    expect(isDeload(e, '2026-12-14')).toBe(true)
    expect(isDeload(e, '2026-12-20')).toBe(true)
    expect(isDeload(e, '2026-12-21')).toBe(false)
  })
})
