import type PocketBase from 'pocketbase'
import { collections, type TrainerDb } from './db'

const tables = [...collections, 'meta'] as const

/**
 * Makes `userId` the owner of the local store. Local data from anyone else (or from before a logout) is wiped
 * first, so it is neither shown to this User nor pushed under their account.
 */
export async function claimDevice(db: TrainerDb, userId: string) {
  await db.transaction('rw', tables, async () => {
    if ((await db.meta.get('owner'))?.value === userId) return
    await Promise.all(tables.map((name) => db.table(name).clear()))
    await db.meta.put({ key: 'owner', value: userId })
  })
}

/** Local records the server doesn't have yet. Logging out loses them. */
export async function unpushedCount(db: TrainerDb) {
  const counts = await Promise.all(collections.map((name) => db.table(name).where('dirty').equals(1).count()))
  return counts.reduce((a, b) => a + b, 0)
}

/** Logs out and wipes the local store, so the next User of this device starts clean. */
export async function logout(pb: PocketBase, db: TrainerDb) {
  pb.authStore.clear()
  await db.transaction('rw', tables, () => Promise.all(tables.map((name) => db.table(name).clear())))
}
