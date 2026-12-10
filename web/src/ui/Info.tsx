import { useId, useState } from 'react'
import { createPortal } from 'react-dom'

/** Plain-language explanations of the Program's terms, from GLOSSARY.md. */
const terms = {
  rir: [
    'RIR',
    'Reps in reserve: how many more good reps you could have done at the end of the Set. The target changes by Phase. Leave it blank if unsure.',
  ],
  repRange: ['Rep Range', 'The reps to aim for in every working Set of this Exercise, such as 6 to 8. It is the same in every Workout.'],
  deload: ['Deload', 'A lighter week you switch on yourself: proposed Set counts drop by about 40%. Sessions in it are marked Deload.'],
  superset: ['Superset', 'Two Exercises done alternately: a Set of one, then a Set of the other, then rest.'],
  week: [
    'Program Week',
    'Which week of the Program you are in, counted from your start date, which you can change in Settings. Phases of weeks set how many Sets you do and how hard.',
  ],
  progression: [
    'Progression Hint',
    'Every Set of your last non-Deload Session reached the top of the Rep Range, so add Load. You pick how much.',
  ],
} as const

/** An info button that opens a short explanation of a term. The panel is a native popover: tap outside or Esc closes it. */
export function Info({ term }: { term: keyof typeof terms }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [title, text] = terms[term]
  return (
    <>
      <button type="button" className={open ? 'info info--open' : 'info'} popoverTarget={id} aria-label={`What is ${title}?`}>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <circle cx="10" cy="10" r="8.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 9v5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="10" cy="6" r="1.1" fill="currentColor" />
        </svg>
      </button>
      {/* In the body, so the panel's heading and paragraph never land inside a <p> or a <legend>. */}
      {createPortal(
        <div id={id} popover="auto" className="explain" role="dialog" aria-labelledby={`${id}t`} onToggle={(e) => setOpen(e.newState === 'open')}>
          <h2 id={`${id}t`}>{title}</h2>
          <p>{text}</p>
          <button type="button" className="btn btn--block" popoverTarget={id} popoverTargetAction="hide">
            Close
          </button>
        </div>,
        document.body,
      )}
    </>
  )
}
