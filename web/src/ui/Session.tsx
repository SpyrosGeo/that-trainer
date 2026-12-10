import { useState } from 'react'
import { lastPerformance, progressionHint, type Records } from '../domain/history'
import { phaseFor, proposedSetCount } from '../domain/sets'
import type { CustomExercise, LoggedSet, Session as SessionRecord } from '../domain/types'
import { programWeek } from '../domain/week'
import { exercises, programs, type Exercise, type ExerciseId, type Phase, type Prescription } from '../program'
import { db, newId, remove, save } from '../store'
import { useLive } from './useLive'

const live = <T extends { deleted: boolean }>(rows: T[]) => rows.filter((r) => !r.deleted)
const catalog = Object.entries(exercises) as [ExerciseId, (typeof exercises)[ExerciseId]][]

/** Logs or edits one Session: Sets per Prescription, swaps, ad hoc Exercises, date, and Finish. */
export function Session({ user, sessionId, onClose }: { user: string; sessionId: string; onClose: () => void }) {
  const [choice, setChoice] = useState<Record<string, string>>({})
  const [added, setAdded] = useState<string[]>([])
  const data = useLive(async () => {
    const [enrollments, sessions, sets, customs] = await Promise.all([
      db.enrollments.toArray(),
      db.sessions.toArray(),
      db.sets.toArray(),
      db.custom_exercises.toArray(),
    ])
    return { enrollments: live(enrollments), sessions: live(sessions), sets: live(sets), customs: live(customs) }
  }, [])

  if (!data) return null
  const session = data.sessions.find((s) => s.id === sessionId)
  const enrollment = data.enrollments.find((e) => e.id === session?.enrollment)
  const program = programs.find((p) => p.id === enrollment?.programId)
  const workout = program?.workouts.find((w) => w.id === session?.workoutId)
  if (!session || !enrollment || !program || !workout)
    return (
      <p>
        This Session no longer exists. <button onClick={onClose}>Back</button>
      </p>
    )

  const week = programWeek(enrollment, session.date)
  const phase = phaseFor(program.phases, week)
  const sets = data.sets.filter((s) => s.session === session.id).sort((a, b) => a.order - b.order)
  // This Session's own Sets must not count as its "last performance" when it is edited after finishing.
  const history: Records = { ...data, sessions: data.sessions.filter((s) => s.id !== session.id) }
  const nextOrder = () => Math.max(-1, ...sets.map((s) => s.order)) + 1
  const update = (changes: Partial<SessionRecord>) => save(db, 'sessions', { ...session, ...changes }, user)

  // Consecutive Prescriptions with the same Superset label are shown together; Set counts may differ.
  const groups: Prescription[][] = []
  for (const p of workout.prescriptions) {
    const prev = groups.at(-1)
    if (p.superset && prev?.[0].superset === p.superset) prev.push(p)
    else groups.push([p])
  }
  const adHoc = [...new Set([...sets.filter((s) => !s.prescriptionId).map((s) => s.exerciseId), ...added])]

  const block = (exerciseId: string, prescription?: Prescription) => (
    <ExerciseBlock
      key={prescription?.id ?? exerciseId}
      user={user}
      sessionId={session.id}
      exerciseId={exerciseId}
      prescription={prescription}
      proposed={prescription ? proposedSetCount(prescription, program.phases, week, session.deload) : 0}
      phase={phase}
      sets={sets.filter((s) => s.prescriptionId === (prescription?.id ?? '') && s.exerciseId === exerciseId)}
      history={history}
      customs={data.customs}
      nextOrder={nextOrder}
      onSwap={prescription && ((id) => setChoice({ ...choice, [prescription.id]: id }))}
    />
  )

  const finish = async () => {
    const skipped = workout.prescriptions.filter((p) => !sets.some((s) => s.prescriptionId === p.id))
    const names = skipped.map((p) => exercises[p.exercises[0]].name).join(', ')
    if (skipped.length && !confirm(`No Sets logged for: ${names}. Finish and count them as skipped?`)) return
    await update({ status: 'completed' })
    onClose()
  }

  return (
    <section>
      <button onClick={onClose}>Back</button>
      <h2>{workout.name}</h2>
      <p>
        <label>
          Date{' '}
          <input type="date" required value={session.date} onChange={(e) => e.target.value && update({ date: e.target.value })} />
        </label>{' '}
        Week {week}
        {session.deload && ', Deload'}
      </p>

      {groups.map((group) => {
        const blocks = group.map((p) => {
          // The Exercise already logged for this Prescription wins, then the User's pick, then the default.
          const logged = sets.find((s) => s.prescriptionId === p.id)?.exerciseId
          return block(logged ?? choice[p.id] ?? p.exercises[0], p)
        })
        return group[0].superset ? (
          <fieldset key={group[0].id}>
            <legend>Superset {group[0].superset}</legend>
            {blocks}
          </fieldset>
        ) : (
          blocks
        )
      })}

      {adHoc.map((id) => block(id))}
      <AddExercise user={user} customs={data.customs} onAdd={(id) => setAdded([...added, id])} />

      <p>
        {session.status === 'in_progress' ? (
          <button onClick={finish}>Finish</button>
        ) : (
          <button onClick={onClose}>Done</button>
        )}
      </p>
    </section>
  )
}

const nameOf = (id: string, customs: readonly CustomExercise[]) =>
  exercises[id as ExerciseId]?.name ?? customs.find((c) => c.id === id)?.name ?? 'Deleted Exercise'

function ExerciseBlock(props: {
  user: string
  sessionId: string
  exerciseId: string
  prescription?: Prescription
  proposed: number
  phase: Phase
  sets: LoggedSet[]
  history: Records
  customs: readonly CustomExercise[]
  nextOrder: () => number
  onSwap?: (exerciseId: string) => void
}) {
  const { user, sessionId, exerciseId, prescription, sets, history, customs } = props
  const [extra, setExtra] = useState(0)
  const exercise: Exercise | undefined = exercises[exerciseId as ExerciseId]
  const last = lastPerformance(exerciseId, history)
  const drafts = Math.max(0, props.proposed - sets.length) + extra

  const log = async (values: SetValues) => {
    const set = { id: newId(), session: sessionId, exerciseId, prescriptionId: prescription?.id ?? '', order: props.nextOrder() }
    await save(db, 'sets', { ...set, ...values }, user)
    if (extra && sets.length >= props.proposed) setExtra(extra - 1)
  }

  return (
    <div>
      <h3>
        {props.onSwap && !sets.length ? (
          <ExerciseSelect value={exerciseId} preferred={prescription!.exercises} customs={customs} onChange={props.onSwap} />
        ) : (
          nameOf(exerciseId, customs)
        )}
      </h3>
      <p>
        <small>
          {exercise && `${exercise.repRange[0]}–${exercise.repRange[1]} reps, RIR ${props.phase.rir[exercise.kind]}`}
          {exercise?.bodyweight && ', Load is added weight'}
          {prescription?.rest && `, rest ${prescription.rest}`}
        </small>
      </p>
      <p>
        <small>
          Last: {last ? `${last.sets.map((s) => `${s.load}×${s.reps}`).join(', ')} (${last.session.date})` : 'none'}
        </small>
        {progressionHint(exerciseId, history) && (
          <strong> Every Set hit the top of the range last time: add Load.</strong>
        )}
      </p>
      {sets.map((s) => (
        <SetRow
          key={s.id}
          initial={s}
          onSave={(v) => save(db, 'sets', { ...s, ...v }, user)}
          onDelete={() => remove(db, 'sets', s.id)}
        />
      ))}
      {Array.from({ length: drafts }, (_, i) => {
        const before = last?.sets[sets.length + i] ?? last?.sets.at(-1)
        return <SetRow key={`draft-${sets.length + i}`} initial={before && { load: before.load, reps: before.reps, rir: null }} onSave={log} />
      })}
      <button onClick={() => setExtra(extra + 1)}>+ Set</button>
    </div>
  )
}

type SetValues = Pick<LoggedSet, 'load' | 'reps' | 'rir'>

const parse = (load: string, reps: string, rir: string): SetValues | undefined => {
  const values = { load: Number(load), reps: Number(reps), rir: rir.trim() === '' ? null : Number(rir) }
  const ok =
    load.trim() !== '' &&
    values.load >= 0 &&
    Number.isInteger(values.reps) &&
    values.reps >= 1 &&
    (values.rir === null || (Number.isInteger(values.rir) && values.rir >= 0))
  return ok ? values : undefined
}

/** A logged Set saves on blur; a draft (no `onDelete`) is saved with Log. */
function SetRow({ initial, onSave, onDelete }: { initial?: SetValues; onSave: (v: SetValues) => void; onDelete?: () => void }) {
  const [load, setLoad] = useState(initial ? String(initial.load) : '')
  const [reps, setReps] = useState(initial ? String(initial.reps) : '')
  const [rir, setRir] = useState(initial?.rir == null ? '' : String(initial.rir))
  const values = parse(load, reps, rir)
  const changed = values && (!initial || values.load !== initial.load || values.reps !== initial.reps || values.rir !== initial.rir)
  const commit = () => onDelete && changed && onSave(values)

  return (
    <p onBlur={commit}>
      <input aria-label="Load (kg)" inputMode="decimal" size={4} value={load} onChange={(e) => setLoad(e.target.value)} />
      {' kg × '}
      <input aria-label="Reps" inputMode="numeric" size={2} value={reps} onChange={(e) => setReps(e.target.value)} />
      {' RIR '}
      <input aria-label="RIR (optional)" inputMode="numeric" size={1} value={rir} onChange={(e) => setRir(e.target.value)} />{' '}
      {onDelete ? (
        <button aria-label="Delete Set" onClick={onDelete}>
          ✕
        </button>
      ) : (
        <button disabled={!values} onClick={() => values && onSave(values)}>
          Log
        </button>
      )}
    </p>
  )
}

function ExerciseSelect(props: {
  value: string
  preferred: readonly string[]
  customs: readonly CustomExercise[]
  onChange: (id: string) => void
}) {
  return (
    <select aria-label="Exercise" value={props.value} onChange={(e) => props.onChange(e.target.value)}>
      <optgroup label="Prescribed">
        {props.preferred.map((id) => (
          <option key={id} value={id}>
            {nameOf(id, props.customs)}
          </option>
        ))}
      </optgroup>
      <optgroup label="Swap for">
        {catalog
          .filter(([id]) => !props.preferred.includes(id))
          .map(([id, e]) => (
            <option key={id} value={id}>
              {e.name}
            </option>
          ))}
        {props.customs.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </optgroup>
    </select>
  )
}

/** Adds an ad hoc Exercise from the catalog or the User's Custom Exercises, or creates a Custom Exercise. */
function AddExercise({ user, customs, onAdd }: { user: string; customs: readonly CustomExercise[]; onAdd: (id: string) => void }) {
  const [pick, setPick] = useState('')
  const [name, setName] = useState('')

  const create = async () => {
    const id = newId()
    await save(db, 'custom_exercises', { id, name: name.trim() }, user)
    setName('')
    onAdd(id)
  }

  return (
    <details>
      <summary>Add an Exercise</summary>
      <p>
        <select aria-label="Exercise to add" value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Choose…</option>
          {catalog.map(([id, e]) => (
            <option key={id} value={id}>
              {e.name}
            </option>
          ))}
          {customs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>{' '}
        <button disabled={!pick} onClick={() => (onAdd(pick), setPick(''))}>
          Add
        </button>
      </p>
      <p>
        <input aria-label="New Custom Exercise name" placeholder="New Custom Exercise" value={name} onChange={(e) => setName(e.target.value)} />{' '}
        <button disabled={!name.trim()} onClick={create}>
          Create and add
        </button>
      </p>
    </details>
  )
}
