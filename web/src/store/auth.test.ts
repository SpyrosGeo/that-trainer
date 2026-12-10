import 'fake-indexeddb/auto'
import PocketBase from 'pocketbase'
import { describe, expect, it } from 'vitest'
import { claimDevice, logout, unpushedCount } from './auth'
import { TrainerDb } from './db'
import { save } from './write'

const custom = (id: string) => ({ id, name: 'Cable fly' })
const fresh = () => new TrainerDb(`auth-${Math.random()}`)

describe('local store ownership', () => {
  it('keeps the data when the same User logs in again', async () => {
    const db = fresh()
    await claimDevice(db, 'user1')
    await save(db, 'custom_exercises', custom('customaaaaaaaa1'), 'user1')
    await claimDevice(db, 'user1')
    expect(await db.custom_exercises.count()).toBe(1)
  })

  it('wipes records and sync cursors when a different User logs in', async () => {
    const db = fresh()
    await claimDevice(db, 'user1')
    await save(db, 'custom_exercises', custom('customaaaaaaaa1'), 'user1')
    await db.meta.put({ key: 'pulled:sets', value: '2026-12-01' })
    await claimDevice(db, 'user2')
    expect(await db.custom_exercises.count()).toBe(0)
    expect(await db.meta.toArray()).toEqual([{ key: 'owner', value: 'user2' }])
  })

  it('logout clears the token and every table, and counts what would be lost', async () => {
    const db = fresh()
    const pb = new PocketBase('http://127.0.0.1:1')
    pb.authStore.save('token', null)
    await claimDevice(db, 'user1')
    await save(db, 'custom_exercises', custom('customaaaaaaaa1'), 'user1')
    expect(await unpushedCount(db)).toBe(1)
    await logout(pb, db)
    expect(pb.authStore.token).toBe('')
    expect(await db.custom_exercises.count()).toBe(0)
    expect(await db.meta.count()).toBe(0)
  })
})
