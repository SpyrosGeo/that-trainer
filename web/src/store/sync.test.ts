import 'fake-indexeddb/auto'
import { spawn, execFileSync, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import PocketBase from 'pocketbase'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { TrainerDb } from './db'
import { push, sync } from './sync'
import { remove, save } from './write'

// Two devices of one User against a real PocketBase with the repo's migrations and hooks.

const SCRIPT = resolve(import.meta.dirname, '../../../pb/pocketbase.sh')
const PORT = 8190
const URL = `http://127.0.0.1:${PORT}`
const ADMIN = { email: 'admin@example.test', password: 'adminpass123' }
const USER = { email: 'one@example.test', password: 'userpass123' }

let dataDir: string
let server: ChildProcess
let userId: string
let otherUserId: string

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function device(name: string) {
  const pb = new PocketBase(URL)
  pb.autoCancellation(false)
  await pb.collection('users').authWithPassword(USER.email, USER.password)
  return { pb, db: new TrainerDb(`${name}-${Math.random()}`) }
}

const set = (id: string, reps: number) => ({
  id,
  session: 'sessionaaaaaaaa',
  exerciseId: 'pull-ups',
  prescriptionId: 'a.lat-pulldown',
  order: 0,
  load: 0,
  reps,
  rir: null,
})

beforeAll(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'pb-sync-test-'))
  const env = { ...process.env, PB_DATA: dataDir }
  execFileSync(SCRIPT, ['migrate', 'up'], { env })
  execFileSync(SCRIPT, ['superuser', 'upsert', ADMIN.email, ADMIN.password], { env })
  server = spawn(SCRIPT, ['serve', `--http=127.0.0.1:${PORT}`, '--automigrate=false'], { env, stdio: 'ignore' })

  const admin = new PocketBase(URL)
  for (let i = 0; ; i++) {
    try {
      await admin.health.check()
      break
    } catch (e) {
      if (i > 50) throw e
      await sleep(100)
    }
  }
  await admin.collection('_superusers').authWithPassword(ADMIN.email, ADMIN.password)
  const create = (email: string) =>
    admin.collection('users').create({ email, password: USER.password, passwordConfirm: USER.password, verified: true })
  userId = (await create(USER.email)).id
  otherUserId = (await create('two@example.test')).id
}, 30_000)

afterAll(() => {
  server?.kill()
  rmSync(dataDir, { recursive: true, force: true })
})

describe('sync between two devices', () => {
  it('copies records made on one device to the other', async () => {
    const a = await device('a')
    const b = await device('b')
    await save(a.db, 'enrollments', { id: 'enrollmentaaaaa', programId: 'recomp-3day', startDate: '2026-12-07', deloadWeeks: [], createdAt: '2026-12-06T10:00:00Z' }, userId)
    await save(a.db, 'sets', { ...set('setaaaaaaaaaaa1', 8), rir: 0 }, userId)
    await sync(a.pb, a.db)
    await sync(b.pb, b.db)

    expect(await b.db.enrollments.get('enrollmentaaaaa')).toMatchObject({ programId: 'recomp-3day', deloadWeeks: [], dirty: 0 })
    expect(await b.db.sets.get('setaaaaaaaaaaa1')).toMatchObject({ reps: 8, rir: 0, deleted: false })
    expect(await a.db.sets.get('setaaaaaaaaaaa1')).toMatchObject({ dirty: 0 })
  })

  it('keeps the later edit when both devices edit the same Set offline, whichever pushes first', async () => {
    const a = await device('a')
    const b = await device('b')
    for (const [id, firstToPush] of [['setaaaaaaaaaaa2', 'later'], ['setaaaaaaaaaaa3', 'earlier']] as const) {
      await save(a.db, 'sets', set(id, 8), userId)
      await sync(a.pb, a.db)
      await sync(b.pb, b.db)

      await save(a.db, 'sets', set(id, 9), userId) // earlier edit
      await sleep(5)
      await save(b.db, 'sets', set(id, 10), userId) // later edit

      const order = firstToPush === 'later' ? [b, a] : [a, b]
      for (const d of order) await sync(d.pb, d.db)
      for (const d of [a, b]) await sync(d.pb, d.db)

      expect((await a.db.sets.get(id))?.reps, id).toBe(10)
      expect((await b.db.sets.get(id))?.reps, id).toBe(10)
      expect((await a.db.sets.get(id))?.dirty, id).toBe(0)
    }
  })

  it('syncs deletes as tombstones', async () => {
    const a = await device('a')
    const b = await device('b')
    await save(a.db, 'sets', set('setaaaaaaaaaaa4', 8), userId)
    await sync(a.pb, a.db)
    await sync(b.pb, b.db)
    await remove(b.db, 'sets', 'setaaaaaaaaaaa4')
    await sync(b.pb, b.db)
    await sync(a.pb, a.db)

    expect(await a.db.sets.get('setaaaaaaaaaaa4')).toMatchObject({ deleted: true, dirty: 0 })
  })

  it('seeds a new device with everything the User has', async () => {
    const fresh = await device('fresh')
    await sync(fresh.pb, fresh.db)
    expect(await fresh.db.sets.count()).toBe(4)
    expect(await fresh.db.enrollments.count()).toBe(1)
  })

  it('marks a record the server refuses as failed and still pushes the rest', async () => {
    const a = await device('refused')
    await save(a.db, 'custom_exercises', { id: 'customaaaaaaaaa', name: 'x'.repeat(101) }, userId)
    await save(a.db, 'sets', set('setrefusedaaaaa', 8), userId)
    await push(a.pb, a.db)
    expect((await a.db.custom_exercises.get('customaaaaaaaaa'))?.dirty).toBe(2)
    expect((await a.db.sets.get('setrefusedaaaaa'))?.dirty).toBe(0)
  })

  it('refuses a version from a clock more than a day ahead', async () => {
    const a = await device('ahead')
    await save(a.db, 'sets', set('setaheadaaaaaaa', 8), userId)
    await a.db.sets.update('setaheadaaaaaaa', { updatedAt: Date.now() + 2 * 86_400_000 })
    await push(a.pb, a.db)
    expect((await a.db.sets.get('setaheadaaaaaaa'))?.dirty).toBe(2)
    await expect(a.pb.collection('sets').getOne('setaheadaaaaaaa')).rejects.toMatchObject({ status: 404 })
  })

  it('never shows another User’s records', async () => {
    const pb = new PocketBase(URL)
    await pb.collection('users').authWithPassword('two@example.test', USER.password)
    const db = new TrainerDb(`other-${Math.random()}`)
    await sync(pb, db)
    expect(await db.sets.count()).toBe(0)
    expect(otherUserId).not.toBe(userId)
  })
})
