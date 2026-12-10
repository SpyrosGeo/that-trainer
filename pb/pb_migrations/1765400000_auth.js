/// <reference path="../pb_data/types.d.ts" />

// Auth per docs/PLAN.md: Google OAuth2 and email one-time codes. No passwords.
// The Google client id and secret and the SMTP settings are entered in the admin dashboard, never here.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    users.passwordAuth.enabled = false
    users.otp.enabled = true
    users.oauth2.enabled = true
    app.save(users)
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    users.passwordAuth.enabled = true
    users.otp.enabled = false
    users.oauth2.enabled = false
    app.save(users)
  },
)
