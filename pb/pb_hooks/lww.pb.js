/// <reference path="../pb_data/types.d.ts" />

// Last-write-wins guard (ADR 0001): refuse an update that is not newer than the stored record.
// The client treats the "stale record" error as "server already has a newer version" and pulls it.
// A timestamp more than a day ahead of the server ("clock ahead") would freeze the record against every later
// edit, so it is refused on create and update; the client marks it failed. Superuser (dashboard) edits pass.
// Handlers can't see this file's top-level scope, so each one repeats its checks.
onRecordUpdateRequest(
  (e) => {
    if (e.hasSuperuserAuth()) return e.next()
    const incoming = e.requestInfo().body.updatedAt
    const stored = e.record.original().getInt('updatedAt')
    if (typeof incoming !== 'number' || incoming <= stored) throw new BadRequestError('stale record')
    if (incoming > Date.now() + 86400000) throw new BadRequestError('clock ahead')
    e.next()
  },
  'custom_exercises',
  'enrollments',
  'sessions',
  'sets',
)

onRecordCreateRequest(
  (e) => {
    if (e.hasSuperuserAuth()) return e.next()
    const incoming = e.requestInfo().body.updatedAt
    if (typeof incoming === 'number' && incoming > Date.now() + 86400000) throw new BadRequestError('clock ahead')
    e.next()
  },
  'custom_exercises',
  'enrollments',
  'sessions',
  'sets',
)
