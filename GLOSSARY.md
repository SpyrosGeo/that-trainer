# Fat Trainer

Tracks strength training against a fixed training guide: proposes the next workout, shows what was lifted last time, and records what was actually done.

## Language

**User**:
A person with an invited account who trains and logs their own Sessions. Users never see each other's data.
_Avoid_: Athlete, member, client, trainee

### The plan

**Program**:
A multi-week training guide made of Workouts, a Rotation, Phases and a progression rule.
_Avoid_: Plan, routine, guide (in code)

**Workout**:
One named template in a Program (e.g. A — Upper body), listing its Prescriptions in order.
_Avoid_: Day, training day, routine

**Rotation**:
The fixed order Workouts repeat in (A → B → C → A…). The proposed Workout is always the one after the latest-dated Completed Session, whatever the weekday. A back-dated Session fills in history: it does not move the Rotation past a later-dated one. A new Enrollment starts at the first Workout.
_Avoid_: Schedule, split

**Suggested Weekday**:
The weekday the Program recommends for a Workout (A = Monday). Advisory only; never decides which Workout is proposed.

**Prescription**:
An entry in a Workout: which Exercise, how many working Sets, and rest guidance. The Rep Range comes from the Exercise. May offer alternative Exercises (e.g. lat pulldown or pull-ups), one of which is chosen per Session.
_Avoid_: Slot, line item

**Rep Range**:
The minimum and maximum reps targeted per working Set of an Exercise (e.g. 6–8). Belongs to the Exercise, so it is the same in every Workout and Program.

**Superset**:
Two Prescriptions in a Workout performed alternately before resting. A display grouping only.
_Avoid_: Pairing, circuit

**Exercise**:
A distinct movement with its own load history (e.g. Seated leg curl). The same Exercise may appear in several Workouts and shares one history across them. Alternatives with non-comparable loads are separate Exercises. Each Exercise is either compound (several joints, e.g. squat) or isolation (one joint, e.g. leg curl), which sets its RIR Target.
_Avoid_: Movement, lift

**Custom Exercise**:
An Exercise a User creates for themselves (e.g. a substitute for a missing machine), visible only to them.
_Avoid_: Private exercise, user exercise

### Time

**Enrollment**:
One run of a Program by a User, from their chosen start date to its end. The User chooses the Program when starting the Enrollment. Restarting or switching Programs creates a new Enrollment. A switch keeps the start date, so the Program Week continues, while the Rotation restarts at the new Program's first Workout. Exercise history carries across Enrollments.
_Avoid_: Cycle (confused with Rotation), run, subscription

**Program Week**:
Which week of the Enrollment the User is in, counted from its start date (1–12). A date before the start date counts as week 1.

**Phase**:
A span of Program Weeks with its own rules (e.g. weeks 1–2: two working Sets per Prescription).
_Avoid_: Block, stage

**Deload**:
A week the user switches on manually, during which proposed Set counts are cut by about 40%. Sessions in it are marked as Deload.
_Avoid_: Recovery week, test week

### What happened

**Session**:
One dated performance of a Workout, recording what was actually done, which may differ from the Workout (swaps, additions, skips, different Set counts). Is either In Progress or Completed; its date can be set to the past.
_Avoid_: Workout (for the performed instance), log, training

**Completed Session**:
A Session the User has explicitly finished, even with skipped Prescriptions. Only Completed Sessions advance the Rotation; an unfinished one is resumed or discarded.
_Avoid_: Done, closed

**Set**:
One logged working set within a Session: load, reps and optionally RIR. Warm-up sets are not Sets.
_Avoid_: Rep set, entry

**Load**:
Weight lifted in a Set, in kg. For bodyweight Exercises, the added weight (0 = bodyweight only).
_Avoid_: Weight (ambiguous with bodyweight)

**RIR**:
Reps in reserve: how many more good reps were possible at the end of a Set.

**RIR Target**:
The RIR a Set should end at, set by the Phase and by whether the Exercise is compound or isolation. Display only.
_Avoid_: Intensity, effort level

**Progression Hint**:
A suggestion to increase Load for an Exercise, shown when every working Set of its last non-Deload Completed Session reached the top of the Rep Range (double progression). The User picks the new Load.
_Avoid_: Auto-progression, recommendation
