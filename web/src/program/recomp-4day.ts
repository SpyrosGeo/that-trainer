import { phases, prescriptions } from './shared'
import type { Program } from './types'

/** Option B in docs/research/exercise-routine.md. */
export const recomp4day: Program = {
  id: 'recomp-4day',
  name: '4-day upper/lower',
  summary:
    '4 Workouts a week (Mon/Tue/Thu/Fri), about 38 min each. Suits reliable 4 gym days, good recovery after a first block, and muscle gain as the priority.',
  weeks: 12,
  phases,
  workouts: [
    {
      id: 'a',
      name: 'Upper 1 (heavier)',
      suggestedWeekday: 'Monday',
      prescriptions: prescriptions('a', [
        { exercises: ['barbell-bench-press', 'dumbbell-bench-press'], sets: 3, rest: '2–3 min' },
        { exercises: ['lat-pulldown', 'pull-ups'], sets: 3, rest: '2 min' },
        { exercises: ['seated-cable-row'], sets: 3, superset: 'SS1' },
        { exercises: ['machine-shoulder-press'], sets: 3, rest: '90 s after pair', superset: 'SS1' },
        { exercises: ['dumbbell-lateral-raise'], sets: 3, superset: 'SS2' },
        { exercises: ['overhead-cable-triceps-extension'], sets: 3, rest: '60–90 s after pair', superset: 'SS2' },
        { exercises: ['machine-chest-press'], sets: 2, superset: 'SS3' },
        { exercises: ['incline-dumbbell-curl', 'dumbbell-hammer-curl'], sets: 3, rest: '60–90 s after pair', superset: 'SS3' },
      ]),
    },
    {
      id: 'b',
      name: 'Lower 1 (squat + hinge)',
      suggestedWeekday: 'Tuesday',
      prescriptions: prescriptions('b', [
        { exercises: ['barbell-squat', 'hack-squat'], sets: 3, rest: '2–3 min' },
        { exercises: ['romanian-deadlift'], sets: 3, rest: '2–3 min' },
        { exercises: ['leg-extension'], sets: 3, superset: 'SS1' },
        { exercises: ['seated-leg-curl'], sets: 3, rest: '90 s after pair', superset: 'SS1' },
        { exercises: ['standing-calf-raise'], sets: 3, superset: 'SS2' },
        { exercises: ['cable-crunch'], sets: 3, rest: '60–90 s after pair', superset: 'SS2' },
      ]),
    },
    {
      id: 'c',
      name: 'Upper 2 (hypertrophy)',
      suggestedWeekday: 'Thursday',
      prescriptions: prescriptions('c', [
        { exercises: ['incline-dumbbell-press'], sets: 3, rest: '2 min' },
        { exercises: ['chest-supported-row'], sets: 3, rest: '2 min' },
        { exercises: ['machine-chest-press'], sets: 3, superset: 'SS1' },
        { exercises: ['lat-pulldown', 'pull-ups'], sets: 3, rest: '90 s after pair', superset: 'SS1' },
        { exercises: ['dumbbell-lateral-raise'], sets: 3, superset: 'SS2' },
        { exercises: ['reverse-pec-deck', 'cable-rear-delt-fly'], sets: 3, rest: '60–90 s after pair', superset: 'SS2' },
        { exercises: ['cable-triceps-pushdown'], sets: 3, superset: 'SS3' },
        { exercises: ['dumbbell-hammer-curl'], sets: 3, rest: '60–90 s after pair', superset: 'SS3' },
      ]),
    },
    {
      id: 'd',
      name: 'Lower 2 (machines)',
      suggestedWeekday: 'Friday',
      prescriptions: prescriptions('d', [
        { exercises: ['hack-squat', 'leg-press'], sets: 3, rest: '2 min' },
        { exercises: ['leg-press'], sets: 3, rest: '2 min' },
        { exercises: ['seated-leg-curl'], sets: 3, superset: 'SS1' },
        { exercises: ['back-extension-45', 'romanian-deadlift'], sets: 2, rest: '90 s after pair', superset: 'SS1' },
        { exercises: ['standing-calf-raise'], sets: 3, superset: 'SS2' },
        { exercises: ['hanging-knee-raise'], sets: 3, rest: '60 s after pair', superset: 'SS2' },
      ]),
    },
  ],
}
