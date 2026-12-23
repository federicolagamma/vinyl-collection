/* Demo build only: local fonts, first-run sample data, reset. */
import '@fontsource-variable/geist/wght.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import { db, getSetting, setSetting } from '../lib/db'
import { seedDemo } from './seed'

const SEEDED = 'demo.seeded'

/** Fill the library with sample records the first time someone opens the demo. */
export async function startDemo() {
  if (await getSetting(SEEDED, false)) return
  await seedDemo()
  await setSetting(SEEDED, true)
}

/** Wipe everything this browser holds for the demo and start again from the sample data. */
export async function resetDemo() {
  await db.delete()
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('vinyl.')) localStorage.removeItem(k)
  } catch {
    /* private mode */
  }
  location.reload()
}
