import { describe, expect, it } from 'vitest'
import { parse } from './Session'
import { formatDate, today } from './date'

describe('parse', () => {
  it('reads a decimal point or a decimal comma', () => {
    expect(parse('62.5', '8', '')).toEqual({ load: 62.5, reps: 8, rir: null })
    expect(parse('62,5', '8', '2')).toEqual({ load: 62.5, reps: 8, rir: 2 })
  })

  it('accepts zero Load, for bodyweight Exercises', () => {
    expect(parse('0', '10', '')).toEqual({ load: 0, reps: 10, rir: null })
  })

  it('rejects missing or invalid values', () => {
    for (const [load, reps, rir] of [
      ['', '8', ''],
      ['abc', '8', ''],
      ['-5', '8', ''],
      ['60', '0', ''],
      ['60', '8.5', ''],
      ['60', '8', '-1'],
      ['60', '8', '1.5'],
    ])
      expect(parse(load, reps, rir)).toBeUndefined()
  })
})

describe('formatDate', () => {
  it('shows weekday, day and month, and the year only when it is not this one', () => {
    const year = new Date().getFullYear()
    expect(formatDate(`${year}-12-10`)).toMatch(/^\w{3} 10 Dec$/)
    expect(formatDate('2020-03-05')).toBe('Thu, 5 Mar 2020')
  })
})

describe('today', () => {
  it('is the local date as YYYY-MM-DD, zero-padded', () => {
    expect(today(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
    expect(today(new Date(2026, 11, 31, 0, 5))).toBe('2026-12-31')
  })
})
