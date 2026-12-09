/// <reference path="../pb_data/types.d.ts" />

// Per-User collections from docs/PLAN.md. Record ids are generated on the client.
// Cross-record links (enrollment, session) are plain text, not relations: offline pushes can arrive in any order.

migrate(
  (app) => {
    // Helpers live inside the callback: PocketBase may run it without the file's top-level scope.
    const users = app.findCollectionByNameOrId('users')
    const OWNER = 'user = @request.auth.id'
    // The owner may not hand a record to someone else.
    const OWNER_UPDATE = `${OWNER} && (@request.body.user:isset = false || @request.body.user = @request.auth.id)`
    const ID = { type: 'text', required: true, min: 15, max: 15, pattern: '^[a-z0-9]+$' }

    /** Fields every synced record has. Numbers are not `required`, because PocketBase treats 0 as missing. */
    const synced = (fields) => [
      { name: 'user', type: 'relation', required: true, maxSelect: 1, cascadeDelete: true, collectionId: users.id },
      ...fields,
      { name: 'updatedAt', type: 'number', onlyInt: true }, // client ms timestamp, last-write-wins (ADR 0001)
      { name: 'deleted', type: 'bool' }, // tombstone
      { name: 'created', type: 'autodate', onCreate: true },
      { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }, // pull cursor
    ]

    const collection = (name, fields) =>
      new Collection({
        type: 'base',
        name,
        listRule: OWNER,
        viewRule: OWNER,
        createRule: OWNER,
        updateRule: OWNER_UPDATE,
        deleteRule: null, // deletes are tombstones
        fields: synced(fields),
        indexes: [`CREATE INDEX idx_${name}_user_updated ON ${name} (user, updated)`],
      })

    users.createRule = null // invite-only: the admin creates Users
    app.save(users)

    app.save(collection('custom_exercises', [{ name: 'name', type: 'text', required: true, max: 100 }]))

    app.save(
      collection('enrollments', [
        { name: 'programId', type: 'text', required: true, max: 50 },
        { name: 'startDate', type: 'text', required: true, pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
        { name: 'deloadWeeks', type: 'json', maxSize: 2000 },
        { name: 'createdAt', type: 'text', required: true, max: 30 }, // ISO; the newest Enrollment is current
      ]),
    )

    app.save(
      collection('sessions', [
        { name: 'enrollment', ...ID },
        { name: 'workoutId', type: 'text', required: true, max: 20 },
        { name: 'date', type: 'text', required: true, pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
        { name: 'status', type: 'select', required: true, maxSelect: 1, values: ['in_progress', 'completed'] },
        { name: 'deload', type: 'bool' },
      ]),
    )

    app.save(
      collection('sets', [
        { name: 'session', ...ID },
        { name: 'exerciseId', type: 'text', required: true, max: 50 },
        { name: 'prescriptionId', type: 'text', max: 80 }, // empty when added ad hoc
        { name: 'order', type: 'number', onlyInt: true, min: 0 },
        { name: 'load', type: 'number', min: 0 },
        { name: 'reps', type: 'number', onlyInt: true, min: 0 },
        { name: 'rir', type: 'json', maxSize: 10 }, // number or null: a number field can't tell 0 RIR from not recorded
      ]),
    )
  },
  (app) => {
    for (const name of ['sets', 'sessions', 'enrollments', 'custom_exercises']) {
      app.delete(app.findCollectionByNameOrId(name))
    }
    const users = app.findCollectionByNameOrId('users')
    users.createRule = ''
    app.save(users)
  },
)
