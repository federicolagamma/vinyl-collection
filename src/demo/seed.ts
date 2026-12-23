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
  [2002, 1, 'NM', 29, '2023-02-11', { notes: 'The one that started it all.' }],
  [2011, 2, 'NM', 27, '2023-03-18'],
  [2113, 2, 'M', 40, '2023-04-08', { autographed: true, notes: 'Signed at the instore in Milano.' }],
  [2101, 2, 'NM', 30, '2023-06-17'],
  [2201, 1, 'NM', undefined, '2023-07-01', { notes: 'A present.' }],
  [2031, 2, 'NM', 30, '2023-08-26'],
  [2122, 1, 'NM', 28, '2023-09-23'],
  [2003, 1, 'NM', 38, '2023-11-25'],
  [2131, 1, 'NM', 32, '2023-12-16', { notes: 'The reissue: the 2003 original costs a fortune.' }],
  [2072, 2, 'M', 39, '2024-02-03'],
  [2041, 3, 'M', 45, '2024-03-30'],
  [2141, 1, 'NM', 30, '2024-05-04'],
  [2021, 0, 'VG+', 85, '2024-06-08', { notes: 'Original 1994 US pressing, from a record fair in Bologna.' }],
  [2162, 2, 'M', 34, '2024-07-06'],
  [2091, 1, 'NM', 32, '2024-09-14'],
  [2052, 2, 'NM', 36, '2024-11-29'],
  [2114, 1, 'NM', 35, '2024-12-21'],
  [2004, 2, 'M', 42, '2025-01-18'],
  [2181, 2, 'NM', 29, '2025-03-15', { notes: 'Italian rap history, 1994.' }],
  [2071, 1, 'NM', 31, '2025-04-26'],
  [2151, 1, 'NM', 27, '2025-06-21'],
  [2062, 1, 'NM', 34, '2025-08-09'],
  [2115, 2, 'M', 39, '2025-10-11'],
  [2081, 2, 'M', 48, '2026-02-14'],
  [2111, 1, 'NM', 26, '2026-05-23'],
  [2172, 2, 'M', 36, '2026-09-12'],
]

/** [masterId, priority, pressing or -1 for any, dream, notes, offers [price, shop]] */
type Wanted = [number, Priority, number, boolean, string | undefined, [number, string][]]

const WANTED: Wanted[] = [
  [2005, 1, -1, false, 'Any decent copy.', [[29.99, 'Online shop'], [32, 'Local record shop']]],
  [2022, 2, 2, false, undefined, [[38, 'Online shop']]],
  [2032, 2, -1, false, undefined, []],
  [2123, 1, 2, false, 'The coloured one if it comes back.', [[42, 'Second-hand market']]],
  [2053, 3, -1, false, undefined, []],
  [2191, 2, -1, false, undefined, [[30, 'Record fair, stall 12']]],
  [2061, 1, 0, true, "Original Fondle 'Em pressing. One day.", [[450, 'Collector in Milan']]],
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
