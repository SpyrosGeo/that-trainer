/// <reference path="../pb_data/types.d.ts" />

// Auth per docs/PLAN.md: email and password only. The admin creates each User and sets their password.
// No email OTP or OAuth2, so the server needs no SMTP or Google secrets.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    users.passwordAuth.enabled = true
    users.otp.enabled = false
    users.oauth2.enabled = false
    app.save(users)
  },
  () => {}, // left as is on purpose: rolling back must not switch email OTP or OAuth2 back on
)
