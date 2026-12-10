/// <reference path="../pb_data/types.d.ts" />

// Auth tokens last 30 days instead of 7, so a User who trains weekly is never one missed week from signing in again.
// The app also refreshes the token on every open and reconnect.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    users.authToken.duration = 30 * 24 * 60 * 60
    app.save(users)
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    users.authToken.duration = 7 * 24 * 60 * 60
    app.save(users)
  },
)
