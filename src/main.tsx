import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { getSetting } from './lib/db'
import { pruneCache, setToken } from './lib/discogs'
import { refreshFollowed, refreshRecordStats } from './lib/store'
import { startSync } from './lib/cloud'

// iOS ignores user-scalable=no: block pinch-zoom ourselves so the app feels native.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false })
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) e.preventDefault()
  },
  { passive: false },
)

async function boot() {
  // Demo build: local fonts and sample data, loaded only there.
  if (__DEMO__) await (await import('./demo/boot')).startDemo()
  setToken(__DEMO__ ? '' : await getSetting('token', ''))
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  // Ask the browser not to evict the collection when space is low.
  navigator.storage?.persist?.().catch(() => {})
  startSync()
  void pruneCache()
  // Look for new releases quietly once the UI has settled.
  setTimeout(() => {
    void refreshFollowed().then(() => refreshRecordStats())
  }, 4000)

  // Installable app: works offline and opens from the home screen.
  // Not in the demo: it lives in a sub-folder of a shared domain and should never cache across visits.
  if (!__DEMO__ && 'serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }
}

void boot()
