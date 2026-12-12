# PocketBase as the self-hosted backend

The app is self-hosted: PocketBase (one Go binary: SQLite, password auth, admin dashboard, JS SDK) runs on a Debian VM, and nginx on a Raspberry Pi serves the frontend and proxies `/api/` to it over the internal network. Invite-only sign-up is done by creating Users in its dashboard. Swapping it out later means replacing auth, storage and the sync endpoint together.

## Considered Options

- **Self-hosted Supabase**: rejected; ~10-container Docker stack is heavy to run and maintain on a small VM.
- **Custom Node/TypeScript API + Postgres + auth library**: rejected; most code to write and own for no capability we need.
