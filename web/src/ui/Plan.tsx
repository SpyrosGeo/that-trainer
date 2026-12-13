import { proposedSetCount } from '../domain/sets'
import { exercises, type Phase, type Workout } from '../program'

/** A Workout's Prescriptions with the Set count proposed for `week`. */
export function Plan({ workout, phases, week, deload }: { workout: Workout; phases: readonly Phase[]; week: number; deload: boolean }) {
  return (
    <ul className="plan">
      {workout.prescriptions.map((p, i) => {
        // Alternatives can differ ("6-8 or 8-12"); equal ranges show once.
        const ranges = [...new Set(p.exercises.map((e) => exercises[e].repRange.join('-')))].join(' or ')
        // The second member of a Superset sits under the first without a rule between them.
        const paired = !!p.superset && workout.prescriptions[i - 1]?.superset === p.superset
        return (
          <li key={p.id} className={paired ? 'paired' : undefined}>
            <span className="name">
              {p.exercises.map((e) => exercises[e].name).join(' or ')}
              {p.superset && !paired && <span className="chip">Superset {p.superset}</span>}
            </span>
            <span className="measured target">
              {proposedSetCount(p, phases, week, deload)} × {ranges}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
