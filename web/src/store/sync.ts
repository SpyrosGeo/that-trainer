import type Dexie from 'dexie'
import type PocketBase from 'pocketbase'
import { ClientResponseError } from 'pocketbase'
import { claimDevice } from './auth'
import { collections, type SyncFields, type TrainerDb } from './db'
import { onWrite } from './write'

type Row = SyncFields & { id: string }

/** Fields PocketBase adds that the local store doesn't keep. */
const SERVER_ONLY = ['collectionId', 'collectionName', 'created', 'updated', 'expand']

const isStale = (e: unknown) => e instanceof ClientResponseError && e.status === 400 && e.response?.message === 'stale record'

// shortcut: a new record costs a 404 then a create, one request at a time; batch or create-first if first syncs get slow.
async function upsert(pb: PocketBase, name: string, body: Record<string, unknown>) {
  try {
    await pb.collection(name).update(String(body.id), body)
  } catch (e) {
    if (!(e instanceof ClientResponseError) || e.status !== 404) throw e
    await pb.collection(name).create(body)
  }
}

/**
 * Sends every dirty record. Stops at the first network error. A record the server refuses (400 or 403, e.g. a
 * field over its limit or a clock a day ahead) is marked failed rather than retried forever; other errors leave it dirty.
 */
export async function push(pb: PocketBase, db: TrainerDb) {
  for (const name of collections) {
    const table = db.table<Row, string>(name)
    for (const local of await table.where('dirty').equals(1).toArray()) {
      const { dirty: _, ...body } = local
      try {
        await upsert(pb, name, body)
      } catch (e) {
        if (e instanceof ClientResponseError && e.status === 0) throw e // offline: try again later
        if (!isStale(e)) {
          console.error(`push ${name}/${local.id} failed`, e)
          const refused = e instanceof ClientResponseError && (e.status === 400 || e.status === 403)
          if (refused) await markIfUnchanged(table, local, 2)
          continue
        }
        // stale: the server has a newer version, which pull brings down
      }
      await markIfUnchanged(table, local, 0)
    }
  }
}

/** Sets the flag only if the record wasn't edited again while the request was in flight. */
const markIfUnchanged = (table: Dexie.Table<Row, string>, local: Row, dirty: 0 | 2) =>
  table
    .where('id')
    .equals(local.id)
    .and((r) => r.updatedAt === local.updatedAt)
    .modify({ dirty })

/** Fetches records changed on the server since the last pull and keeps whichever version is newer. */
export async function pull(pb: PocketBase, db: TrainerDb) {
  for (const name of collections) {
    const key = `pulled:${name}`
    const since = (await db.meta.get(key))?.value
    // >= rather than >: records saved in the same millisecond as the cursor are not skipped; applying twice is harmless
    const remote = await pb.collection(name).getFullList({
      filter: since ? pb.filter('updated >= {:since}', { since }) : '',
      sort: 'updated',
    })
    if (!remote.length) continue

    const table = db.table<Row, string>(name)
    await db.transaction('rw', table, db.meta, async () => {
      for (const r of remote) {
        const local = await table.get(r.id)
        if (local && local.updatedAt >= r.updatedAt) continue
        const row = Object.fromEntries(Object.entries(r).filter(([k]) => !SERVER_ONLY.includes(k)))
        await table.put({ ...row, dirty: 0 } as Row)
      }
      await db.meta.put({ key, value: remote[remote.length - 1].updated })
    })
  }
}

/** Push, then pull. */
export async function sync(pb: PocketBase, db: TrainerDb) {
  await push(pb, db)
  await pull(pb, db)
}

/**
 * Keeps the store in sync: on start, when the device comes online or the app comes back to the foreground,
 * on login, and 1 s after the last local write. Never runs two syncs at once. Returns a stop function.
 */
export function startSync(pb: PocketBase, db: TrainerDb) {
  pb.autoCancellation(false) // the SDK would otherwise cancel a sync's request when the next one repeats it
  let running = false
  let again = false
  let timer: ReturnType<typeof setTimeout> | undefined

  const run = async () => {
    if (!pb.authStore.isValid || !navigator.onLine) return
    if (running) {
      again = true
      return
    }
    running = true
    try {
      await claimDevice(db, pb.authStore.record!.id)
      do {
        again = false
        await sync(pb, db)
      } while (again)
      // Tells the UI this User's server data is local, so a new device doesn't offer to start a second Enrollment.
      await db.meta.put({ key: 'synced', value: new Date().toISOString() })
    } catch (e) {
      console.warn('sync failed, will retry', e)
    } finally {
      running = false
    }
  }

  // Refreshing on every open keeps a token alive for a User who trains weekly; its change triggers a run.
  const refresh = () => {
    if (pb.authStore.isValid && navigator.onLine) pb.collection('users').authRefresh().catch((e) => console.warn('auth refresh failed', e))
  }
  const onVisible = () => {
    if (document.visibilityState !== 'visible') return
    refresh()
    run()
  }
  const onOnline = () => {
    refresh()
    run()
  }
  const unsubscribe = onWrite(() => {
    clearTimeout(timer)
    timer = setTimeout(run, 1000)
  })
  const unsubscribeAuth = pb.authStore.onChange(() => run())
  addEventListener('online', onOnline)
  document.addEventListener('visibilitychange', onVisible)
  refresh()
  run()

  return () => {
    unsubscribe()
    unsubscribeAuth()
    clearTimeout(timer)
    removeEventListener('online', onOnline)
    document.removeEventListener('visibilitychange', onVisible)
  }
}
