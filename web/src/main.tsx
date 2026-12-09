import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { db, pb, startSync } from './store'
import { App } from './ui/App'

startSync(pb, db) // idle until a User is logged in (Milestone 5)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
