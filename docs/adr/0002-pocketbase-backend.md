# PocketBase as the self-hosted backend

The app is self-hosted on a single Debian VM, so we use PocketBase (one Go binary: SQLite, auth with Google OAuth and email one-time codes, admin dashboard, JS SDK) behind the existing reverse proxy. Invite-only sign-up is done by creating Users in its dashboard. Swapping it out later means replacing auth, storage and the sync endpoint together.

## Considered Options

- **Self-hosted Supabase**: rejected; ~10-container Docker stack is heavy to run and maintain on a small VM.
- **Custom Node/TypeScript API + Postgres + auth library**: rejected; most code to write and own for no capability we need.
