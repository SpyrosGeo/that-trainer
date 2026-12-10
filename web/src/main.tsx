import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { db, pb, startSync } from './store'
import { App } from './ui/App'
import './ui/app.css'

startSync(pb, db) // idle until a User is logged in; also refreshes the token on each open

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
