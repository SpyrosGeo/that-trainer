import 'fake-indexeddb/auto'
import PocketBase from 'pocketbase'
import { afterEach, expect, it, vi } from 'vitest'
import { BotCheckError, guardBotCheck } from './botcheck'
import { TrainerDb } from './db'
import { push } from './sync'
import { save } from './write'

afterEach(() => vi.unstubAllGlobals())

// What fetch gives for a 302 when redirects are not followed: with a Location, an opaque redirect; without one
// (the real proxy's challenge page), the 302 itself.
it.each([
  ['with a Location', 'opaqueredirect', 0],
  ['without a Location', 'basic', 302],
])('a redirect to the bot check %s leaves records dirty instead of marking them synced', async (_, type, status) => {
  const fetch = vi.fn(async (_url: string, options: RequestInit) => {
    expect(options.redirect).toBe('manual')
    return { type, status, url: '', json: () => Promise.reject(new SyntaxError('no body')) }
  })
  vi.stubGlobal('fetch', fetch)
  const onCheck = vi.fn()
  const pb = new PocketBase('http://example.test')
  guardBotCheck(pb, onCheck)
  const db = new TrainerDb(`botcheck-${Math.random()}`)
  await save(db, 'custom_exercises', { id: 'customaaaaaaaa1', name: 'Cable fly' }, 'user1')

  await expect(push(pb, db)).rejects.toMatchObject({ status: 0, originalError: expect.any(BotCheckError) })
  expect(onCheck).toHaveBeenCalled()
  expect((await db.custom_exercises.get('customaaaaaaaa1'))?.dirty).toBe(1)
})
