import 'fake-indexeddb/auto'
import PocketBase from 'pocketbase'
import { afterEach, expect, it, vi } from 'vitest'
import { guardBotCheck } from './botcheck'
import { TrainerDb } from './db'
import { push } from './sync'
import { save } from './write'

afterEach(() => vi.unstubAllGlobals())

it('a redirect to the bot check leaves records dirty instead of marking them synced', async () => {
  // What fetch gives for a 302 when redirects are not followed.
  const fetch = vi.fn(async (_url: string, options: RequestInit) => {
    expect(options.redirect).toBe('manual')
    return { type: 'opaqueredirect', status: 0, url: '', json: () => Promise.reject(new SyntaxError('no body')) }
  })
  vi.stubGlobal('fetch', fetch)
  const onCheck = vi.fn()
  const pb = new PocketBase('http://example.test')
  guardBotCheck(pb, onCheck)
  const db = new TrainerDb(`botcheck-${Math.random()}`)
  await save(db, 'custom_exercises', { id: 'customaaaaaaaa1', name: 'Cable fly' }, 'user1')

  await expect(push(pb, db)).rejects.toMatchObject({ status: 0 })
  expect(onCheck).toHaveBeenCalled()
  expect((await db.custom_exercises.get('customaaaaaaaa1'))?.dirty).toBe(1)
})
