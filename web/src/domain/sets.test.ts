import { describe, expect, it } from 'vitest'
import { recomp3day } from '../program/recomp-3day'
import { proposedSetCount } from './sets'

const { phases } = recomp3day
const three = { sets: 3 }
const two = { sets: 2 }

describe('proposedSetCount', () => {
  it('caps Sets at 2 in weeks 1–2 and uses the full count from week 3', () => {
    expect(proposedSetCount(three, phases, 1, false)).toBe(2)
    expect(proposedSetCount(three, phases, 2, false)).toBe(2)
    expect(proposedSetCount(three, phases, 3, false)).toBe(3)
    expect(proposedSetCount(two, phases, 1, false)).toBe(2)
  })

  it('keeps the last Phase rules past the end of the Program', () => {
    expect(proposedSetCount(three, phases, 13, false)).toBe(3)
  })

  it('cuts a Deload by 40%, rounded down, with at least 1 Set', () => {
    expect(proposedSetCount({ sets: 5 }, phases, 4, true)).toBe(3)
    expect(proposedSetCount(three, phases, 4, true)).toBe(1)
    expect(proposedSetCount(two, phases, 4, true)).toBe(1)
    expect(proposedSetCount({ sets: 1 }, phases, 4, true)).toBe(1)
  })

  it('applies the Phase cap before the Deload cut', () => {
    expect(proposedSetCount(three, phases, 1, true)).toBe(1)
  })
})
