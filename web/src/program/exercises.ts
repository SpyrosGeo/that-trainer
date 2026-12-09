import type { Exercise } from './types'

/** Catalog shared by every Program. Keys are stable ids stored on logged Sets: never rename one. */
export const exercises = {
  'barbell-bench-press': { name: 'Barbell bench press', kind: 'compound', repRange: [6, 8] },
  'dumbbell-bench-press': { name: 'Dumbbell bench press', kind: 'compound', repRange: [6, 8] },
  'lat-pulldown': { name: 'Lat pulldown', kind: 'compound', repRange: [8, 10] },
  'pull-ups': { name: 'Pull-ups', kind: 'compound', repRange: [8, 10], bodyweight: true },
  'incline-dumbbell-press': { name: 'Incline dumbbell press', kind: 'compound', repRange: [8, 12] },
  'seated-cable-row': { name: 'Seated cable row', kind: 'compound', repRange: [8, 12] },
  'chest-supported-row': { name: 'Chest-supported row', kind: 'compound', repRange: [8, 12] },
  'machine-chest-press': { name: 'Machine chest press', kind: 'compound', repRange: [8, 12] },
  'machine-shoulder-press': { name: 'Machine shoulder press', kind: 'compound', repRange: [8, 12] },
  'barbell-squat': { name: 'Barbell squat', kind: 'compound', repRange: [6, 8] },
  'hack-squat': { name: 'Hack squat', kind: 'compound', repRange: [8, 12] },
  'leg-press': { name: 'Leg press', kind: 'compound', repRange: [10, 12] },
  'romanian-deadlift': { name: 'Romanian deadlift', kind: 'compound', repRange: [8, 10] },
  'back-extension-45': { name: '45° back extension', kind: 'compound', repRange: [10, 15] },
  'dumbbell-lateral-raise': { name: 'Dumbbell lateral raise', kind: 'isolation', repRange: [12, 15] },
  'reverse-pec-deck': { name: 'Reverse pec deck', kind: 'isolation', repRange: [12, 15] },
  'cable-rear-delt-fly': { name: 'Cable rear-delt fly', kind: 'isolation', repRange: [12, 15] },
  'overhead-cable-triceps-extension': { name: 'Overhead cable triceps extension', kind: 'isolation', repRange: [10, 15] },
  'cable-triceps-pushdown': { name: 'Cable triceps pushdown', kind: 'isolation', repRange: [10, 15] },
  'incline-dumbbell-curl': { name: 'Incline dumbbell curl', kind: 'isolation', repRange: [10, 12] },
  'dumbbell-hammer-curl': { name: 'Dumbbell hammer curl', kind: 'isolation', repRange: [10, 12] },
  'seated-leg-curl': { name: 'Seated leg curl', kind: 'isolation', repRange: [10, 15] },
  'leg-extension': { name: 'Leg extension', kind: 'isolation', repRange: [12, 15] },
  'standing-calf-raise': { name: 'Standing calf raise', kind: 'isolation', repRange: [12, 15] },
  'cable-crunch': { name: 'Cable crunch', kind: 'isolation', repRange: [12, 15] },
  'hanging-knee-raise': { name: 'Hanging knee raise', kind: 'isolation', repRange: [10, 15], bodyweight: true },
} as const satisfies Record<string, Exercise>

export type ExerciseId = keyof typeof exercises
