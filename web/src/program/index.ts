import { recomp3day } from './recomp-3day'
import { recomp4day } from './recomp-4day'
import type { Program } from './types'

/** The Programs offered in the picker, in display order. */
export const programs: readonly Program[] = [recomp3day, recomp4day]

export { exercises, type ExerciseId } from './exercises'
export { deloadTriggers } from './shared'
export type * from './types'
