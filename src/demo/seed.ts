/*
 * The demo's starting library: what a visitor sees on first load and after
 * "Reset demo data". Everything goes through the app's own store functions.
 */
import { db, uid, type Offer, type Priority, type RecordItem, type WishItem } from '../lib/db'
import { masterArtist, variantFromRelease } from '../lib/store'
import { cleanName } from '../lib/format'
import { demoMaster, demoRelease } from './api'
import { ARTISTS, getDemoMaster, portraitFor } from './catalogue'

/** [masterId, which pressing (0 = original), condition, price €, bought on, extra] */
type Owned = [number, number, string, number | undefined, string, { notes?: string; autographed?: boolean }?]

const OWNED: Owned[] = [
  [2002, 2, 'NM', 32, '2023-02-11', { notes: 'The one that started it all.' }],
  [2003, 0, 'VG+', 58, '2024-05-04', { notes: 'Original UK pressing, still in the shrink wrap with the blue sticker.' }],
  [2005, 2, 'NM', 41, '2023-11-25'],
  [2013, 3, 'M', 45, '2024-09-14'],
  [2014, 2, 'NM', 29.9, '2023-06-17'],
  [2015, 1, 'NM', 27, '2025-01-18'],
  [2021, 0, 'VG', 22, '2023-04-08', { notes: 'Flea market find, small seam split.' }],
  [2031, 2, 'NM', 24.5, '2023-08-26'],
  [2042, 2, 'NM', 38, '2024-02-03'],
  [2043, 2, 'M', 44, '2025-06-21'],
  [2052, 2, 'NM', 39, '2024-11-29'],
  [2051, 3, 'M', 52, '2025-03-15'],
  [2062, 3, 'NM', 36, '2023-12-16'],
  [2073, 2, 'NM', 31, '2023-03-18'],
  [2071, 0, 'VG', 64, '2025-08-09', { notes: 'Mono, from a record fair in Bologna.' }],
  [2081, 3, 'M', 48, '2024-07-06'],
  [2083, 2, 'NM', 35, '2025-10-11'],
  [2092, 3, 'M', 34, '2024-03-30', { autographed: true, notes: 'Signed at a record store signing.' }],
  [2101, 2, 'NM', 30, '2024-12-21'],
  [2111, 2, 'NM', 26, '2023-09-23'],
  [2121, 0, 'VG+', 47, '2025-04-26'],
  [2132, 2, 'NM', 28, '2024-06-08'],
  [2142, 3, 'M', 42, '2025-09-13'],
  [2151, 2, 'NM', 25, '2024-10-19'],
  [2161, 2, 'NM', undefined, '2023-07-01', { notes: 'A present.' }],
  [2172, 0, 'VG+', 55, '2025-11-22'],
]

/** [masterId, priority, pressing or -1 for any, dream, notes, offers [price, shop]] */
type Wanted = [number, Priority, number, boolean, string | undefined, [number, string][]]

const WANTED: Wanted[] = [
  [2004, 1, -1, false, 'Any decent copy.', [[27.5, 'Local record shop'], [24, 'Record fair, stall 12']]],
  [2012, 2, 2, false, undefined, [[29.99, 'Online shop']]],
  [2032, 2, -1, false, undefined, []],
  [2182, 1, 3, false, 'The coloured one if it comes back.', [[46, 'Second-hand market']]],
  [2113, 3, -1, false, undefined, []],
  [2082, 2, -1, false, undefined, [[33, 'Online shop']]],
  [2072, 1, 0, true, 'First UK mono pressing. One day.', [[420, 'Collector in Milan']]],
]

const DAY = 86_400_000

export async function seedDemo() {
  const now = Date.now()
  await db.transaction('rw', [db.artists, db.records, db.wishlist], async () => {
    await db.artists.bulkPut(ARTISTS.map((a) => ({ id: a.id, name: cleanName(a.name), raw: a.name, image: portraitFor(a.name), discography: [], lastChecked: 0, newIds: [] })))

    const records = OWNED.map<RecordItem>(([mid, which, condition, price, purchasedAt, extra = {}], i) => {
      const m = getDemoMaster(mid)!
      const p = m.pressings[Math.min(which, m.pressings.length - 1)]
      const master = demoMaster(m)
      const rel = demoRelease(m, p)
      const a = masterArtist(master)
      const added = new Date(purchasedAt).getTime() + 18 * 3_600_000
      return {
        id: uid(),
        masterId: m.id,
        artistId: a.id,
        artistName: a.name,
        title: m.title,
        year: m.year,
        cover: master.images?.[0]?.uri,
        variant: variantFromRelease(rel),
        genres: master.genres,
        autographed: !!extra.autographed,
        condition,
        price,
        purchasedAt,
        notes: extra.notes,
        have: p.have,
        want: p.want,
        lowest: p.lowest,
        forSale: p.forSale,
        statsAt: now,
        addedAt: Math.min(added, now - (OWNED.length - i) * 60_000),
      }
    })
    await db.records.bulkAdd(records)

    const wishes = WANTED.map<WishItem>(([mid, priority, which, dream, notes, offers], i) => {
      const m = getDemoMaster(mid)!
      const master = demoMaster(m)
      const a = masterArtist(master)
      return {
        id: uid(),
        masterId: m.id,
        artistId: a.id,
        artistName: a.name,
        title: m.title,
        year: m.year,
        cover: master.images?.[0]?.uri,
        variant: which >= 0 ? variantFromRelease(demoRelease(m, m.pressings[Math.min(which, m.pressings.length - 1)])) : undefined,
        priority,
        dream: dream || undefined,
        notes,
        offers: offers.map<Offer>(([price, shop], j) => ({ id: uid(), price, shop, addedAt: now - (i + j) * DAY })),
        addedAt: now - (WANTED.length - i) * 3 * DAY,
      }
    })
    await db.wishlist.bulkAdd(wishes)
  })
}
