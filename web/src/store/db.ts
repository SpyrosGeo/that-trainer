import Dexie, { type EntityTable } from 'dexie'
import type { CustomExercise, Enrollment, LoggedSet, Session } from '../domain/types'

/** Kept on every synced record. `dirty` is a number because IndexedDB can't index booleans. */
export interface SyncFields {
  user: string
  /** Client time in ms of the last local write: decides last-write-wins. */
  updatedAt: number
  /** Tombstone: deletes sync as updates. */
  deleted: boolean
  /** 0 synced, 1 waiting to push, 2 refused by the server (not retried until edited again). Never sent to the server. */
  dirty: 0 | 1 | 2
}

export type Local<T> = T & SyncFields

/** Synced tables, named like the PocketBase collections. */
export const collections = ['custom_exercises', 'enrollments', 'sessions', 'sets'] as const
export type CollectionName = (typeof collections)[number]

export interface Rows {
  custom_exercises: Local<CustomExercise>
  enrollments: Local<Enrollment>
  sessions: Local<Session>
  sets: Local<LoggedSet>
}

export class TrainerDb extends Dexie {
  custom_exercises!: EntityTable<Rows['custom_exercises'], 'id'>
  enrollments!: EntityTable<Rows['enrollments'], 'id'>
  sessions!: EntityTable<Rows['sessions'], 'id'>
  sets!: EntityTable<Rows['sets'], 'id'>
  /** `pulled:<collection>` sync cursors, `owner` (the User this device's data belongs to) and `synced` (first full sync done). */
  meta!: EntityTable<{ key: string; value: string }, 'key'>

  constructor(name = 'that-trainer') {
    super(name)
    this.version(1).stores({
      custom_exercises: 'id, dirty',
      enrollments: 'id, dirty',
      sessions: 'id, dirty, enrollment, date',
      sets: 'id, dirty, session, exerciseId',
      meta: 'key',
    })
  }
}
