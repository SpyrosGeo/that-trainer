import PocketBase from 'pocketbase'
import { TrainerDb } from './db'

/** Same origin in dev (Vite proxy) and production (PocketBase serves the app). */
export const pb = new PocketBase('/')
export const db = new TrainerDb()

export { live, newId, remove, save } from './write'
export { logout, syncBacklog, unpushedCount } from './auth'
export { startSync } from './sync'
export type { Local } from './db'
