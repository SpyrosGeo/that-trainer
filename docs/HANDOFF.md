# Handoff: Fat Trainer — backend deployed on the VM, next: admin settings, Pi frontend, phone checks

## Where things stand
- Repo `/home/thatguy/Projects/that-trainer`, branch `main`, pushed to `origin` (`github.com:SpyrosGeo/that-trainer`). Milestones 1 to 6 are done, plus a UI restyle, a UI/UX fix pass and a code review fix pass. Milestone 7 is dropped from v1. Milestone 8 (deploy) is in progress: PocketBase runs on the VM. 54 tests pass. User's rule: never commit unless explicitly asked; the user commits straight to `main`.
- A grilling + domain-modeling session settled the design. User answered "yes to all" in the final round, but never explicitly confirmed the closing summary. Treat the design as accepted unless they object.
- Source guide: `~/Downloads/3_day_body_recomposition_program.pdf` (4 pages). Read it with the Read tool.

## Artifacts (read these first, don't re-derive)
- `GLOSSARY.md`: canonical domain language (Program, Workout, Rotation, Prescription, Rep Range, Superset, Exercise, Custom Exercise, Enrollment, Program Week, Phase, Deload, Session, Completed Session, Set, Load, RIR, Progression Hint, User). Use these terms exactly. Avoid "Day" for a Workout.
- `docs/adr/0001-local-first-sync.md`: local-first storage, last-write-wins per Set.
- `docs/adr/0002-pocketbase-backend.md`: PocketBase on a self-hosted Debian VM, frontend on a Raspberry Pi.
- `docs/PLAN.md`: build plan and milestones.

## Decisions NOT captured in the glossary or ADRs
- Stack: React + TypeScript PWA (mobile-first, offline) talking to PocketBase. Hosting (decided 2026-12-12): nginx on a Raspberry Pi serves `web/dist/` over https and proxies `/api/` to PocketBase on the VM's internal IP; the user handles nginx, TLS and the machines. The browser never calls the internal IP (mixed content, unreachable off the LAN). `npm run build` now writes to `web/dist/`, not `pb/pb_public/`.
- Auth: invite-only (admin creates Users in the PocketBase dashboard), email and password only (switched from Google OAuth plus email OTP, so the server holds no Gmail or Google secrets). The admin sets each password and resets forgotten ones in the dashboard.
- v1 ships two Programs, a 3-day and a 4-day, each kept as a data file in the repo. The User picks one when starting an Enrollment. Switching Programs mid-run creates a new Enrollment that copies the old one's start date and Deload weeks, so the Program Week continues (no repeat of the weeks 1–2 Phase) and the Rotation restarts at the new Program's first Workout. Exercise history carries over because Exercises share stable ids across Programs. No program editor, no PDF import.
- The 3-day Program is the improved version (Option A in `docs/research/exercise-routine.md`), not the PDF as written. The 4-day Program is Option B.
- The 4-day Program comes from `docs/research/exercise-routine.md` (in progress).
- Exercises have stable ids. History attaches to the Exercise, not to the Prescription. Editing the Program file changes only future proposals.
- Phases: weeks 1–2 propose 2 Sets per Prescription (Prescriptions already at 2 stay at 2). Weeks 3+ use the full counts. Past week 12: prompt to start a new Enrollment, but still allow logging under the week 7–12 rules.
- Deload: manual weekly switch, about 40% cut, rounded down, minimum 1 Set.
- Progression Hint: ignore Deload Sessions. Compare against the Set count proposed that week, so in weeks 1–2, 2 Sets at the top of the range count as complete. RIR is ignored for the hint. The User types the new Load (no auto-increment, because increments depend on equipment).
- "Lat pulldown or pull-ups" is one Prescription with two alternative Exercises and separate histories. Pull-ups log added Load (0 = bodyweight).
- Supersets are a display grouping only. No rest timer in v1.
- Out of v1: cardio, nutrition, bodyweight, waist, photos, warm-up logging.
- Backup: the daily `pb_data/` backup (Milestone 8). JSON export and import were dropped from v1 on 2026-12-12; add both together later, if ever.

## Milestone 1 done: Program data in `web/src/program/`
Decisions made with the user while encoding it:
- The Rep Range belongs to the Exercise, not the Prescription, so the Progression Hint has one target everywhere. This settled three conflicts in the research: Hack squat is 8–12, Leg press 10–12 and Romanian deadlift 8–10, even where they appear as alternatives.
- Each Exercise is compound or isolation. Each Phase gives a display-only RIR Target per kind (research §4.2). The Phases are weeks 1–2 (cap 2 Sets), 3–6 and 7+.
- Each Prescription has display-only rest text. In a Superset, only the second member carries it ("after pair").
- Deload trigger text (research §4.5) shows next to the Deload toggle.
- No "focused, don't rush" flag.
- The Deload cut stays at 40%, as agreed before.
- A Prescription's id is `<workoutId>.<default exerciseId>`, unique within its Program.

## Milestone 2 done: domain logic in `web/src/domain/`, 36 tests passing
Decisions made with the user:
- Enrollments get `createdAt`; the newest is the current one (a switch copies the start date, so that can't decide it).
- A Session dated before the start date counts as Program Week 1.

Decisions taken without asking (flag them if the user objects):
- The Rotation and `lastPerformance` go by Session date, not by when the Session was logged. Equal dates fall back to input order, because no completion time is stored (a `shortcut:` comment marks this in `enrollment.ts`).
- The hint fires when at least the proposed Set count was done, so an extra Set doesn't block it.
- `programComplete` reads the Program's own `weeks` instead of a fixed 12.

## Milestone 3 done: scaffold
- `web/`: Vite 8, React 19, `vite-plugin-pwa`, TypeScript 7, Vitest 5. `npm run dev` starts PocketBase and Vite together; `npm test`, `npm run typecheck` and `npm run build` all pass. `src/ui/App.tsx` is a placeholder that lists the Programs and checks `/api/health`.
- `pb/pocketbase.sh`: runs PocketBase 0.40.6, downloading it to `pb/.bin/` on first use after checking its SHA-256. Local data is in `pb/pb_data/` (gitignored). Create the local admin with `pb/pocketbase.sh superuser upsert EMAIL PASSWORD`.
- `pb/pb_migrations/1765300000_init.js`: the four collections. Checked against a scratch database: public sign-up refused, other Users' records hidden, records can't be created for or handed to another User, hard delete refused, `rir` 0 and null kept apart, and rollback then re-apply works.
- The PWA icon is SVG only, so iOS has no home-screen icon. PNG icons are needed before deploy (a `shortcut:` comment in `vite.config.ts`).
- `npm audit` shows 4 moderate issues in build-time dependencies of Workbox (`glob`, `minimatch`). Nothing in the shipped app.

## Milestone 4 done: local store and sync
- `web/src/store/`: `db.ts` (Dexie, one table per collection plus `meta` for pull cursors), `write.ts` (`save`/`remove`, which mark records dirty), `sync.ts` (`push`, `pull`, `startSync`), `index.ts` (the `pb` and `db` singletons). `main.tsx` starts sync; it stays idle until someone logs in.
- `pb/pb_hooks/lww.pb.js`: the last-write-wins guard.
- `LoggedSet.rir` is now `number | null`.
- `pb/pocketbase.sh` takes `PB_DATA` to use another data folder; the sync test uses that.
- 41 tests pass. The sync test needs the PocketBase binary (downloaded on first run) and port 8190 free.

## Milestone 5 done: auth (email and password)
- `pb/pb_migrations/1765400000_auth.js`: password auth on, email OTP and OAuth2 off. Checked on a scratch server: auth-methods lists password only, and `request-otp` answers 403.
- `web/src/ui/Login.tsx`: email and password form.
- `web/src/store/auth.ts`: `logout` clears the token and every Dexie table; the UI warns first when there are unpushed changes (`unpushedCount`). `claimDevice` runs before each sync and wipes local data owned by another User (covers a token that expired and a different User signing in).
- `App.tsx` keeps a User with an expired token in the app while offline, so logging is never locked out; online, it shows Login. `main.tsx` refreshes the token on each open (default lifetime is 7 days).
- Gotcha: `pocketbase serve` has `--automigrate` on by default, so any collection change made in the dashboard or by a test is written to `pb_migrations/`. The sync test now passes `--automigrate=false`. Check `git status` in `pb/pb_migrations/` after using the dashboard.
- 44 tests pass; typecheck and build pass.

## Milestone 6 done: screens in `web/src/ui/`
- `Today.tsx`: Program picker, Deload toggle, Session start.
- `Session.tsx`: logs Sets per Prescription with last performance, Progression Hint and RIR Target; swaps, ad hoc and Custom Exercises, date edits, Finish. Consecutive Prescriptions with the same Superset label show together, and their Set counts may differ.
- `History.tsx`: Sessions newest first, opens one for editing. `Settings.tsx`: start date, switch Program, new Enrollment, logout.
- 45 tests pass; typecheck passes. Screens not yet checked by hand in a browser.

## UI restyle: Console theme (Hallmark), commit `d621a41`
- Hallmark skill in `.claude/skills/hallmark/`; its build log is `.hallmark/log.json`. The design is an app screen in the dealt Console theme: dark graphite, one amber accent, Host Grotesk with Atkinson Hyperlegible Mono for measured numbers.
- `web/src/ui/tokens.css` (theme tokens), `base.css` (Floor defaults), `app.css` (the app; its first lines are the Hallmark stamp, critique and waivers). Every colour goes through a token. Fonts are self-hosted in `web/public/fonts/`.
- PNG icons now exist (`icon-192`, `icon-512`, `icon-maskable-512`, `apple-touch-icon`), so the Milestone 3 iOS icon gap is closed.
- Check with `node .claude/skills/hallmark/scripts/sloplint.mjs web/src/ui/app.css web/src/ui/*.tsx --genre modern-minimal --scope app`. It is clean, with one waiver (24b, the info button's tap area).

## UI/UX fixes from a Hallmark audit, commit `a0d3e29`
The full list is ticked in `docs/PLAN.md`, § UI/UX fixes. Behaviour worth knowing:
- Routing is in the hash (`#today`, `#history`, `#settings`, `#session/<id>`), in `App.tsx`. Opening a Session pushes a history entry; tabs replace theirs, so the back gesture goes from a Session to its tab, and from a tab out of the app. A reload on a Session falls back to Today on Back.
- Load accepts a decimal comma. `parse`, `formatDate` and `today` are tested in `web/src/ui/Session.test.ts` (the date helpers now live in `web/src/ui/date.ts`).
- Deleting a Set has a 5-second Undo (it re-saves the tombstoned record). Invalid inputs show `aria-invalid`. Logging a Set moves focus to the next draft row.
- A Session holds the screen wake lock; this needs a secure context, so it does nothing over a plain-http LAN address.
- Dates show as "Thu 10 Dec" (fixed `en-GB`). The topbar shows "N unsynced" while changes wait to push.

## Label colours and info popovers, commit `7b4283f`
- Colour by meaning: amber is a target to hit now (rep range, RIR target, rest, Set counts, the Week chip), cool is what was recorded (Last), green is Deload.
- `web/src/ui/Info.tsx`: an info button that opens a native `popover` explaining one of 6 terms (RIR, Rep Range, Deload, Superset, Program Week, Progression Hint). The copy is rewritten from `GLOSSARY.md`; keep the two in step. The Reps and RIR icons show on the first Exercise only.

## Code review fixes, commits `db26f14`, `a1ee757`, `7ae600d`
Two reviews of the whole codebase, each finding checked against the code. The list is ticked in `docs/PLAN.md`, § Code review fixes. Behaviour worth knowing:
- `dirty` is now 0, 1 or 2. 2 means the server refused the record (400 or 403); it is not retried until edited again. The topbar shows "N failed to sync" in red, and logout counts failed records as lost. `syncBacklog` in `store/auth.ts` gives both counts. There is no screen to fix a failed record yet.
- The LWW hook (`pb/pb_hooks/lww.pb.js`) lets superuser (dashboard) edits through, and refuses an `updatedAt` more than a day ahead with "clock ahead", on create and update. A phone with a clock that far ahead will see every write fail.
- Tokens last 30 days (`pb/pb_migrations/1765500000_token_duration.js`; applies on the next `serve` or `migrate up`). `startSync` refreshes the token on open, on return to the foreground and on reconnect. `App` re-renders on `online`, `offline` and foreground, so an expired token shows Login when online.
- A logged Set row is keyed `id:updatedAt`, so a pulled edit remounts it; it saves once when focus leaves the row. Drafts have stable keys, so Sets can be logged in any order.
- "Last" and the Progression Hint come from the latest Session with the Exercise in any Workout, but keep one Prescription's Sets: the asked one's if present, else the first logged. This handles Workout D, where leg press is both hack squat's alternative and its own Prescription.
- `isDeload(enrollment, date)` in `domain/week.ts`. Toggling Deload also updates that week's in-progress Session; a Session's date edit recomputes its flag. Completed Sessions keep theirs otherwise.
- The GLOSSARY Rotation line now says the proposed Workout follows the latest-dated Completed Session (a back-dated Session doesn't move it). User confirmed.
- The store exports `live` (drops tombstones); every screen uses it. Discard tombstones the Session and its Sets in one transaction.
- Program Week is calendar-based, from the start date. To test Week 2+, move the start date back in Settings; finishing Workouts only advances the Rotation.
- Left for later: query speed with years of history (live queries load every Set), and a 404-then-create per new record on push (`shortcut:` comment in `sync.ts`).

## Milestone 8 in progress: deploy, 2026-12-12
- The VM: Debian 12, x86_64, `192.168.88.64`, ssh alias `trainer-vm` in `~/.ssh/config` (key `~/.ssh/id_ed25519_bitbucket`, reused from Bitbucket). User `thatguy` has sudo with a password, so Claude can't run root steps there; the user runs them (`! <command>` in the session).
- The VM has no `curl`, `unzip`, `rsync` or Docker.
- `deploy/deploy.sh [ssh-host]` (default `trainer-vm`), run from this machine: downloads and checksum-verifies the pinned binary locally, copies it with `pb_migrations/`, `pb_hooks/` and the unit over ssh, then one `sudo` step installs to `/opt/pocketbase`, creates the `pocketbase` system user, and enables and restarts the service. `pb_data/` is never touched; pending migrations apply on restart. Re-run it for each backend update.
- `deploy/pocketbase.service`: `serve --http=0.0.0.0:8090 --automigrate=false` as user `pocketbase`, `ProtectSystem=strict`, writes only to `/opt/pocketbase/pb_data` (mode 700).
- Checked after the deploy: `/api/health` answers, the service is active and enabled, password auth only, public sign-up refused (403), anonymous `sessions` list empty. Not checked: that `lww.pb.js` loaded (needs a logged-in write; `thatguy` can't read the journal without sudo).
- The superuser exists (the user created it). Its email and password are the user's; never ask for them.
- Admin settings for the dashboard (`http://192.168.88.64:8090/_/`), given to the user, not confirmed done: application URL = the Pi's https address, trusted proxy header `X-Forwarded-For`, rate limits on, auto backups with cron `0 3 * * *` keeping about 7 (built in; writes to `pb_data/backups` on the same disk, so copying them off the VM is open), superuser MFA last, then the two Users with `verified` on. The app uses no batch API.
- Port 8090 is open to the whole LAN; no firewall installed on the VM yet.
- The Pi: the user sets up nginx and TLS. Copy `web/dist/` (from `npm run build`) to its root with `try_files $uri /index.html`, and proxy `location /api/` to `http://192.168.88.64:8090` with `X-Forwarded-For`. Don't proxy `/_/`. No realtime/SSE is used, so no `proxy_buffering off` needed.
- A VM with 512 MB to 1 GB RAM and 1 vCPU is enough for two Users.

## Testing on a phone
- `cd web && npm run dev -- --host`, then open the printed `Network:` address on the same Wi-Fi. Open port 5173 in the firewall if needed.
- Plain http on a LAN address is not a secure context: no wake lock, no service worker. For those, use `adb reverse tcp:5173 tcp:5173` and `http://localhost:5173` on Android, or HTTPS.

## Next session focus
1. Confirm the admin settings above are done, then firewall the VM's port 8090 to the Pi and the admin's machine.
2. The Pi: nginx serving `web/dist/` and proxying `/api/`; then log in from the phone over https (untested).
3. Check the LWW hook on the VM: log a Set, edit it on a second device, confirm the newer write wins.
4. The manual check from Milestone 4: two browser profiles, and DevTools offline mode.
5. Check the screens by hand on a phone, as none of the UI work has been seen rendered yet: the focus move after Log on iOS, logging drafts out of order, the Undo bar over the last card, the "N unsynced" flash after each save, the info popovers.
6. Test one restore of a PocketBase backup, and decide where backups are copied off the VM.
7. Run `npm run dev` once so the token-duration migration applies to local data.

## Suggested skills
- `domain-modeling`: update `GLOSSARY.md` and ADRs as Exercise-level terms come up (e.g. compound vs isolation).
- `grilling`: for any new modeling choices. Ask in numbered rounds with a recommended answer for each.
- `tdd`: when writing the business logic (rotation, phases, deload, progression hint).
- `codebase-design`: if shaping the module boundary between Program data and the proposal logic.
