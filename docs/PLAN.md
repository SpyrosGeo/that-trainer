# Build Plan

Implements the design in `GLOSSARY.md`, `docs/adr/` and `docs/HANDOFF.md`. Terms below are glossary terms.

## Layout

```
web/                     Vite + React + TypeScript PWA
  src/program/           Program data file(s) — the catalog of Exercises lives here
  src/domain/            pure business logic, no I/O, unit-tested
  src/store/             local store (IndexedDB) + sync
  src/ui/                screens
pb/
  pocketbase.sh          runs the pinned PocketBase, downloading it (checksum-verified) on first use
  pb_migrations/         collection schema (JS migrations)
  pb_hooks/              server-side last-write-wins guard
deploy/                  systemd unit, deploy.sh (copies PocketBase, migrations and hooks to the VM over ssh)
```

Production is split across two machines. nginx on a Raspberry Pi serves the built PWA (`web/dist/`) over https and proxies `/api/` to PocketBase on a VM's internal IP, so the browser sees one origin and the app calls `/api` like in dev. The PocketBase admin (`/_/`) is not proxied; reach it on the LAN at `http://<vm-ip>:8090/_/`.

## Data model

Catalog Exercises, Workouts, Prescriptions and Phases live in the Program data file, not the database. Only per-User data goes in PocketBase. All record ids are generated on the client (PocketBase 15-char format), so records can be created offline. Every synced record has `updatedAt` (client time in ms), `deleted` (tombstone), and PocketBase's `created` and `updated` autodates (`updated` is the pull cursor). Links between records (`enrollment`, `session`) are plain text, not relations, because offline pushes can arrive in any order. `rir` is JSON so that "not recorded" (null) differs from 0.

| Collection | Fields |
|---|---|
| `users` | built-in auth collection |
| `custom_exercises` | `user`, `name` |
| `enrollments` | `user`, `programId`, `startDate`, `deloadWeeks` (list of Program Week numbers), `createdAt` (the newest Enrollment is the current one), `updatedAt`, `deleted` |
| `sessions` | `user`, `enrollment`, `workoutId`, `date`, `status` (`in_progress`/`completed`), `deload` (bool), `updatedAt`, `deleted` |
| `sets` | `user`, `session`, `exerciseId` (catalog slug or custom exercise id), `prescriptionId` (empty when added ad hoc), `order`, `load`, `reps`, `rir` (optional), `updatedAt`, `deleted` |

API rules on every collection: `user = @request.auth.id`, and an update may not change `user`. Hard deletes are refused; deletes are tombstones. Sign-up is disabled, and Users are created by the admin. Schema: `pb/pb_migrations/1765300000_init.js`.

## Domain logic (`web/src/domain/`) (done)

These are pure functions with Vitest tests (`npm test` in `web/`). They take non-tombstoned records; callers drop tombstones first with the store's `live`.

- `programWeek(enrollment, date)` (`week.ts`): returns 1…n. A date before the start counts as week 1; past the end it keeps counting.
- `programComplete(program, enrollment, date)` (`week.ts`): true when the Program Week is above `program.weeks`.
- `proposedSetCount(prescription, phases, week, deload)` (`sets.ts`): applies the Phase's Set cap, then the Deload cut (keep 60%, floor, minimum 1). `phaseFor(phases, week)` also gives the Phase for RIR Target display.
- `currentEnrollment(enrollments)` (`enrollment.ts`): the newest by `createdAt`.
- `proposedWorkout(program, enrollment, sessions)` (`enrollment.ts`): returns the Workout after the latest-dated Completed Session in that Enrollment, so a back-dated Session does not move the Rotation. The first Workout is returned when there is none.
- `switchProgram(current, programId, id, createdAt)` (`enrollment.ts`): a new Enrollment that keeps `startDate` and `deloadWeeks`.
- `lastPerformance(exerciseId, records)` (`history.ts`): returns the Session and Sets from the latest-dated Completed Session containing that Exercise, across all Workouts and Enrollments.
- `progressionHint(exerciseId, records)` (`history.ts`): true when, in the last non-Deload Completed Session with that Exercise, at least that Session's proposed Set count was done and every Set reached the top of the Exercise's Rep Range. False for ad hoc Sets and Custom Exercises.

`web/src/program/programs.test.ts` checks the Program files: unique ids, catalog Exercises only, Supersets as adjacent pairs, and rest text placement.

## Sync (`web/src/store/`), per ADR 0001 (done)

- Store data locally with Dexie (IndexedDB). The UI reads and writes only Dexie.
- **Push:** records with a local `dirty` flag are upserted to PocketBase. This runs on app start, on the `online` event, and after each write, debounced.
- **Pull:** fetch records with `updated > lastPulledAt`. Apply a remote record only if its `updatedAt` is newer than the local one.
- **Server guard:** `pb/pb_hooks/lww.pb.js` rejects an update whose `updatedAt` is not newer than the stored one with `stale record`. The client then clears its dirty flag and pull brings down the newer version.
- Push upserts by trying an update, then a create on 404. A record edited while its push was in flight stays dirty. Pull uses `updated >=` the cursor, so records saved in the cursor's millisecond aren't skipped.
- Sync also runs when the app returns to the foreground. A local write's `updatedAt` is never below the previous version + 1, so a clock that stepped back still saves.
- `src/store/sync.test.ts` runs two devices against a real PocketBase (scratch data, port 8190): copy, conflicting offline edits in both push orders, tombstones, seeding a new device, and User isolation.
- shortcut: client clocks decide LWW, so a badly skewed phone clock can lose edits; upgrade to server-assigned versions if that happens.

## Screens (`web/src/ui/`)

1. **Login**: email and password through the PocketBase JS SDK.
2. **Today**: shows Week N of 12, the proposed Workout and its Suggested Weekday, and a Deload toggle for the current week. It also shows a banner to resume or discard an in-progress Session, and a "Program complete, start a new Enrollment" prompt.
3. **Session**: lists Prescriptions in order, grouped visually by Superset. Each one shows an alternative picker where relevant, the last performance, the Progression Hint, and Set rows (load, reps, RIR) pre-filled with the proposed count. It supports swap, add (catalog or Custom Exercise), skip and Finish, and the date can be edited.
4. **History**: lists Sessions; tapping one opens it for editing, including its date.
5. **Settings**: Enrollment start date, new Enrollment (with a Program picker: 3-day or 4-day), switch Program, logout.

A User with no Enrollment sees the Program picker before Today. Picking a Program creates the Enrollment. Switch Program creates a new Enrollment with the other `programId`, copying `startDate` and `deloadWeeks`, so the Program Week continues and the Rotation restarts at Workout A. The latest Enrollment is the current one.

## Milestones

Do them in order, with each one working before starting the next.

1. **Program data** (done): Options A and B from `docs/research/exercise-routine.md` are in `web/src/program/`: `exercises.ts` (shared catalog with stable slugs, Rep Range and compound/isolation per Exercise), `shared.ts` (Phases with RIR Targets, Deload trigger text, Prescription id helper), `recomp-3day.ts`, `recomp-4day.ts`, and `index.ts` (the Programs offered in the picker).
2. **Domain logic** (done): the functions above, test-first. No UI yet.
3. **Scaffold** (done): Vite + React + TS + `vite-plugin-pwa`, and PocketBase locally with migrations. `npm run dev` in `web/` runs both; Vite proxies `/api` and `/_` to PocketBase, so dev is same-origin like production. `npm run build` writes to `web/dist/`.
4. **Local store and sync** (done): Dexie schema, push and pull, and the LWW hook, covered by the two-device test. A manual check with two browser profiles and DevTools offline mode waits for Login (Milestone 5).
5. **Auth** (done): email and password only, so no SMTP or OAuth secrets. The admin creates each User with a password and resets forgotten ones by hand.
6. **Screens** (done): Today, then Session, History and Settings.
7. **Export and import** (dropped from v1, 2026-12-12): the daily `pb_data/` backup in Milestone 8 covers data loss. Add both together in a later version, if ever; export alone isn't worth it.
8. **Deploy**: the user sets up nginx and the machines. Copy `web/dist/` to the Pi's nginx root (`try_files $uri /index.html`, `location /api/` proxied to `http://<vm-ip>:8090` with `X-Forwarded-For`). On the VM: a systemd unit for PocketBase with `pb_migrations/` and `pb_hooks/`, port 8090 firewalled to the Pi and the admin's machine, and a daily backup of `pb_data/`.

## UI/UX fixes (Hallmark audit, 2026-12-10)

Plain edits in the existing Console system. After each batch: `npm run typecheck` and `npm test`, then a review. At the end: `sloplint --scope app`.

- [x] **A. Bugs**
  - `--color-accent-edge` and `--color-cool-edge` referred to themselves, so chip and Log borders fell back to the text colour.
  - Load accepts a decimal comma (`62,5`), as locale keypads type one; `parse` is tested in `ui/Session.test.ts`.
  - Logging a Set moves focus to the next draft's Load, so the keyboard stays up.
- [x] **B. Session screen**
  - A non-empty invalid input is marked `aria-invalid`, on logged and draft rows.
  - Deleting a Set shows "Set N deleted" with Undo for 5 s; leaving the Session lets the delete stand.
  - Hash routing (`#today`, `#history`, `#settings`, `#session/<id>`): the back gesture and a reload keep the screen.
  - During a Session the topbar holds Back instead of the wordmark.
  - The screen wake lock is held while a Session is open, and taken again on return to the foreground.
  - "2 of 3" beside each Exercise name ("2 Sets" ad hoc); a Set row is a `role="group"`; the swap select leaves the `h3`.
- [x] **C. Other screens**
  - Dates read "Thu 10 Dec" (`en-GB`, year only when not the current one) in History, the resume notice and Last.
  - History's empty state has a "Go to Today" button.
  - Switch Program: the select picks, a Switch button confirms.
  - The topbar shows "N unsynced" when changes wait to push, hidden during a Session.

## Code review fixes (2026-12-10)

From a two-reviewer pass over the whole codebase, each finding verified. After each batch: `npm run typecheck` and `npm test`, a review, then a commit (pushed once at the end).

- [x] **A. Data safety**
  - A logged Set row remounts when its record changes, so a pulled edit is never overwritten by stale inputs; a row saves once, when focus leaves it.
  - Drafts have stable keys, so Sets can be logged in any order.
  - A record the server rejects is marked failed (`dirty: 2`) instead of retried forever; the topbar shows "N failed to sync". Custom Exercise names are capped at 100, as on the server.
  - The token is refreshed on foreground and on reconnect, and lasts 30 days; the app re-renders on `online`/`offline`, so an expired token shows Login.
  - Discard tombstones the Session and its Sets in one transaction.
  - The LWW hook lets superuser edits through and refuses an `updatedAt` more than a day ahead ("clock ahead").
- [x] **B. Domain**
  - Last performance and the Progression Hint still come from the latest Session with the Exercise, in any Workout, but keep only one Prescription's Sets: the asked one's if present, else the first logged.
  - Toggling Deload updates that week's in-progress Session; a Session's date edit recomputes its Deload flag.
  - Today shows each alternative's Rep Range when they differ.
  - "Program complete" offers no new Enrollment while a Session is in progress.
  - GLOSSARY: the Rotation follows the latest-dated Completed Session.
- [x] **C. Tidy**
  - One tombstone filter in the store; `today` and `formatDate` in `ui/date.ts`, `today()` without `en-CA`.
  - Nits: `pocketbase.sh` cleanup, `<Session key>`, Settings naming, `db.ts` and migration comments, a `shortcut:` on the upsert.
  - Tests: a rejected record does not block the rest, "clock ahead", per-Prescription Last, the Deload rules, `today()`.

## Done when

- A fresh User logs in on a phone, picks a Program, sees Workout A in Week 1 with 2 Sets per Prescription, logs it offline, finishes, and sees B proposed.
- The same Sessions appear on a second device after reconnecting.
- In a later Session, the last performance shows for every Exercise, including one shared across Workouts, and the Progression Hint fires per the rule.
- Domain tests pass.
