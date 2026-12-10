import { useState } from 'react'
import { currentEnrollment, switchProgram } from '../domain/enrollment'
import { programs } from '../program'
import { db, logout, newId, pb, save, unpushedCount } from '../store'
import { ProgramPicker } from './Today'
import { useLive } from './useLive'

/** Enrollment start date, new Enrollment, switch Program, and logout. */
export function Settings({ user, email }: { user: string; email: string }) {
  const [picking, setPicking] = useState(false)
  const [target, setTarget] = useState('')
  const data = useLive(async () => {
    const enrollment = currentEnrollment((await db.enrollments.toArray()).filter((e) => !e.deleted))
    const inProgress = (await db.sessions.toArray()).some((s) => !s.deleted && s.status === 'in_progress')
    return { enrollment, inProgress }
  }, [])

  const onLogout = async () => {
    const unpushed = await unpushedCount(db)
    if (unpushed && !confirm(`${unpushed} changes haven't synced yet and will be lost. Log out anyway?`)) return
    await logout(pb, db)
  }

  if (!data) return null
  const { enrollment, inProgress } = data
  const program = programs.find((p) => p.id === enrollment?.programId)

  if (picking) return <ProgramPicker user={user} onDone={() => setPicking(false)} onCancel={() => setPicking(false)} />

  const switchTo = (programId: string) => {
    const target = programs.find((p) => p.id === programId)
    if (!enrollment || !target) return
    if (!confirm(`Switch to ${target.name}? The Program Week carries on and the Rotation restarts at ${target.workouts[0].name}.`))
      return
    save(db, 'enrollments', switchProgram(enrollment, programId, newId(), new Date().toISOString()), user)
    setTarget('')
  }

  return (
    <section className="screen">
      <h1>Settings</h1>
      {enrollment && program && (
        <div className="card">
          <h2>{program.name}</h2>
          <label className="field">
            Start date
            <input
              className="input"
              type="date"
              required
              value={enrollment.startDate}
              onChange={(e) => e.target.value && save(db, 'enrollments', { ...enrollment, startDate: e.target.value }, user)}
            />
          </label>
          {inProgress ? (
            // Today only resumes Sessions of the current Enrollment, so a new one would strand this Session.
            <p className="muted">Finish or discard the Session in progress before switching Program or starting a new Enrollment.</p>
          ) : (
            <>
              <div className="actions">
                <select className="select" aria-label="Program to switch to" value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">Switch Program to…</option>
                  {programs
                    .filter((p) => p.id !== program.id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
                <button type="button" className="btn" disabled={!target} onClick={() => switchTo(target)}>
                  Switch
                </button>
              </div>
              <button type="button" className="btn btn--block" onClick={() => setPicking(true)}>
                Start a new Enrollment
              </button>
            </>
          )}
        </div>
      )}
      <div className="card">
        <h2>Account</h2>
        <p className="status-line">
          <span>{email}</span>
          <button type="button" className="btn btn--ghost btn--danger" onClick={onLogout}>
            Log out
          </button>
        </p>
      </div>
    </section>
  )
}
