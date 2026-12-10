import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { db, pb, startSync } from './store'
import { App } from './ui/App'
import './ui/app.css'

startSync(pb, db) // idle until a User is logged in
// Extends the token on each open, so a User who trains weekly never has to sign in again.
if (pb.authStore.isValid && navigator.onLine) pb.collection('users').authRefresh().catch((e) => console.warn('auth refresh failed', e))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
