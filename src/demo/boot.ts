/* Demo build only: local fonts, first-run sample data, reset. */
import '@fontsource-variable/geist/wght.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import { db, getSetting, setSetting } from '../lib/db'
import { seedDemo } from './seed'

const SEEDED = 'demo.seeded'
/** Bump when the sample catalogue changes, so returning visitors get the new one. */
const SEED_VERSION = 3

/** Fill the library with sample records the first time someone opens the demo. */
export async function startDemo() {
  const seeded = await getSetting<boolean | number>(SEEDED, false)
  if (seeded === SEED_VERSION) return
  // An older sample library points at titles that no longer exist: start over.
  if (seeded) await Promise.all([db.records, db.wishlist, db.artists, db.cache, db.tombstones].map((t) => t.clear()))
  await seedDemo()
  await setSetting(SEEDED, SEED_VERSION)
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
