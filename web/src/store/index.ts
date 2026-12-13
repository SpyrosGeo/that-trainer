import PocketBase from 'pocketbase'
import { guardBotCheck, reloadForBotCheck } from './botcheck'
import { TrainerDb } from './db'

/** Same origin in dev (Vite proxy) and production (nginx on the Pi serves the app and proxies /api). */
export const pb = new PocketBase('/')
export const db = new TrainerDb()
guardBotCheck(pb, reloadForBotCheck)

export { live, newId, remove, save } from './write'
export { logout, syncBacklog, unpushedCount } from './auth'
export { startSync } from './sync'
export type { Local } from './db'
export { BotCheckError } from './botcheck'
