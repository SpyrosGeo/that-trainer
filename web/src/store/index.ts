import PocketBase from 'pocketbase'
import { TrainerDb } from './db'

/** Same origin in dev (Vite proxy) and production (PocketBase serves the app). */
export const pb = new PocketBase('/')
export const db = new TrainerDb()

export { remove, save } from './write'
export { startSync } from './sync'
