import { expect, it } from 'vitest'
import { newId } from './write'

it('makes ids PocketBase accepts', () => {
  expect(newId()).toMatch(/^[a-z0-9]{15}$/)
  expect(newId()).not.toBe(newId())
})
