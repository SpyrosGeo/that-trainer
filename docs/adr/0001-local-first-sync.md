# Local-first storage with last-write-wins sync

Gyms often have no signal, so the app always reads and writes a local store on the device and syncs to the server in the background when online; the server holds the canonical copy and seeds new devices. Conflicts (the same User editing the same Set on two devices before either syncs) are resolved last-write-wins per Set, because a single person editing one Set concurrently is rare enough that real merging is not worth building.

## Considered Options

- **Online-first with offline fallback**: rejected; it makes the common no-signal case the fragile path.
- **CRDT / field-level merge**: rejected; complexity far outweighs the near-zero conflict rate for single-user data.
