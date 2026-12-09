import { describe, expect, it } from 'vitest'
import { exercises, programs } from '.'

describe.each(programs.map((p) => [p.id, p] as const))('%s', (_, program) => {
  it('has unique Prescription ids', () => {
    const ids = program.workouts.flatMap((w) => w.prescriptions.map((p) => p.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('uses only catalog Exercises', () => {
    for (const w of program.workouts)
      for (const p of w.prescriptions) for (const id of p.exercises) expect(exercises).toHaveProperty([id])
  })

  it('pairs each Superset as two adjacent Prescriptions, rest text on the second only', () => {
    for (const w of program.workouts) {
      const labels = w.prescriptions.map((p) => p.superset)
      for (const label of new Set(labels.filter(Boolean))) {
        const first = labels.indexOf(label)
        expect(labels.lastIndexOf(label), `${w.id} ${label}`).toBe(first + 1)
        expect(w.prescriptions[first].rest, `${w.id} ${label}`).toBeUndefined()
        expect(w.prescriptions[first + 1].rest, `${w.id} ${label}`).toBeDefined()
      }
    }
  })

  it('gives rest text to every Prescription outside a Superset', () => {
    for (const w of program.workouts)
      for (const p of w.prescriptions.filter((p) => !p.superset)) expect(p.rest, p.id).toBeDefined()
  })
})

it('has unique Program ids', () => {
  expect(new Set(programs.map((p) => p.id)).size).toBe(programs.length)
})
