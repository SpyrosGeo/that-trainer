/// <reference path="../pb_data/types.d.ts" />

// Last-write-wins guard (ADR 0001): refuse an update that is not newer than the stored record.
// The client treats the "stale record" error as "server already has a newer version" and pulls it.
onRecordUpdateRequest(
  (e) => {
    const incoming = e.requestInfo().body.updatedAt
    const stored = e.record.original().getInt('updatedAt')
    if (typeof incoming !== 'number' || incoming <= stored) {
      throw new BadRequestError('stale record')
    }
    e.next()
  },
  'custom_exercises',
  'enrollments',
  'sessions',
  'sets',
)
