import { phases, prescriptions } from './shared'
import type { Program } from './types'

/** Option A in docs/research/exercise-routine.md. */
export const recomp3day: Program = {
  id: 'recomp-3day',
  name: '3-day body recomposition',
  summary:
    '3 Workouts a week (Mon/Wed/Fri), about 40 min each. Suits limited time, the first 12 weeks back, high stress or poor sleep, or more cardio days.',
  weeks: 12,
  phases,
  workouts: [
    {
      id: 'a',
      name: 'Upper body',
      suggestedWeekday: 'Monday',
      prescriptions: prescriptions('a', [
        { exercises: ['barbell-bench-press', 'dumbbell-bench-press'], sets: 3, rest: '2–3 min' },
        { exercises: ['lat-pulldown', 'pull-ups'], sets: 3, rest: '2 min' },
        { exercises: ['incline-dumbbell-press'], sets: 3, superset: 'SS1' },
        { exercises: ['seated-cable-row'], sets: 3, rest: '90 s after pair', superset: 'SS1' },
        { exercises: ['dumbbell-lateral-raise'], sets: 3, superset: 'SS2' },
        { exercises: ['reverse-pec-deck', 'cable-rear-delt-fly'], sets: 3, rest: '60–90 s after pair', superset: 'SS2' },
        { exercises: ['overhead-cable-triceps-extension'], sets: 3, superset: 'SS3' },
        { exercises: ['incline-dumbbell-curl', 'dumbbell-hammer-curl'], sets: 3, rest: '60–90 s after pair', superset: 'SS3' },
      ]),
    },
    {
      id: 'b',
      name: 'Lower body + core',
      suggestedWeekday: 'Wednesday',
      prescriptions: prescriptions('b', [
        { exercises: ['barbell-squat', 'hack-squat'], sets: 3, rest: '2–3 min' },
        { exercises: ['romanian-deadlift'], sets: 3, rest: '2–3 min' },
        { exercises: ['leg-press'], sets: 2, rest: '2 min' },
        { exercises: ['seated-leg-curl'], sets: 3, rest: '90 s' },
        { exercises: ['standing-calf-raise'], sets: 3, superset: 'SS' },
        { exercises: ['cable-crunch'], sets: 3, rest: '60–90 s after pair', superset: 'SS' },
      ]),
    },
    {
      id: 'c',
      name: 'Full body',
      suggestedWeekday: 'Friday',
      prescriptions: prescriptions('c', [
        { exercises: ['hack-squat', 'leg-press'], sets: 3, rest: '2 min' },
        { exercises: ['machine-chest-press'], sets: 3, superset: 'SS1' },
        { exercises: ['chest-supported-row'], sets: 3, rest: '90 s after pair', superset: 'SS1' },
        { exercises: ['machine-shoulder-press'], sets: 2, superset: 'SS2' },
        { exercises: ['standing-calf-raise'], sets: 2, rest: '90 s after pair', superset: 'SS2' },
        { exercises: ['seated-leg-curl'], sets: 2, superset: 'SS3' },
        { exercises: ['leg-extension'], sets: 2, rest: '60–90 s after pair', superset: 'SS3' },
        { exercises: ['dumbbell-lateral-raise'], sets: 3, superset: 'SS4' },
        { exercises: ['hanging-knee-raise'], sets: 3, rest: '60 s after pair', superset: 'SS4' },
        { exercises: ['cable-triceps-pushdown'], sets: 2, superset: 'SS5' },
        { exercises: ['dumbbell-hammer-curl'], sets: 2, rest: '60 s after pair', superset: 'SS5' },
      ]),
    },
  ],
}
