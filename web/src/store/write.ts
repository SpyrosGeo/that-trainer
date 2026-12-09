import type { CollectionName, Rows, SyncFields, TrainerDb } from './db'

type Listener = () => void
const listeners = new Set<Listener>()

/** Called after every local write; sync uses it to schedule a push. Returns an unsubscribe function. */
export const onWrite = (fn: Listener) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Newer than both the clock and the previous version, so a phone clock that stepped back still wins locally. */
const nextVersion = (previous?: { updatedAt: number }) => Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1)

/** Creates or replaces a record and marks it for push. */
export async function save<N extends CollectionName>(
  db: TrainerDb,
  name: N,
  record: Omit<Rows[N], keyof SyncFields>,
  user: string,
) {
  const table = db.table<Rows[N], string>(name)
  await db.transaction('rw', table, async () => {
    const previous = await table.get(record.id)
    await table.put({ ...record, user, updatedAt: nextVersion(previous), deleted: false, dirty: 1 } as Rows[N])
  })
  listeners.forEach((fn) => fn())
}

/** Tombstones a record and marks it for push. */
export async function remove(db: TrainerDb, name: CollectionName, id: string) {
  const table = db.table<SyncFields & { id: string }, string>(name)
  await db.transaction('rw', table, async () => {
    const previous = await table.get(id)
    if (previous) await table.put({ ...previous, deleted: true, updatedAt: nextVersion(previous), dirty: 1 })
  })
  listeners.forEach((fn) => fn())
}
