import Dexie, { type Table } from 'dexie'

export type Kind = 'album' | 'ep' | 'single' | 'comp' | 'other'

/** One title in an artist's discography (a Discogs "master"). */
export interface DiscItem {
  masterId: number
  title: string
  year?: number
  kind: Kind
  thumb?: string
  /** Number of vinyl versions on Discogs. undefined = not checked yet. */
  vinyl?: number
  checkedAt?: number
  firstSeen: number
  /** Kind worked out from the pressings rather than from search. */
  classified?: boolean
}

export interface Artist {
  id: number
  name: string
  /** Discogs name with its homonym number, e.g. "Nirvana (2)". */
  raw?: string
  /** Version of the discography logic that built `discography`. */
  v?: number
  image?: string
  discography: DiscItem[]
  /** 0 = never loaded */
  lastChecked: number
  /** Master ids that appeared since the last check and the user hasn't seen. */
  newIds: number[]
}

/** The exact pressing the user owns or wants. */
export interface Variant {
  releaseId: number
  label?: string
  catno?: string
  country?: string
  year?: string
  format?: string
  /** Free text from Discogs, often the vinyl colour ("Red Translucent"). */
  colorText?: string
  thumb?: string
}

export interface RecordItem {
  id: string
  masterId?: number
  artistId: number
  artistName: string
  title: string
  year?: number
  cover?: string
  variant?: Variant
  autographed: boolean
  condition?: string
  price?: number
  purchasedAt?: string
  notes?: string
  photo?: Blob
  genres?: string[]
  addedAt: number
  /** Discogs community numbers for this exact pressing: how many own / want it. */
  have?: number
  want?: number
  /** Cheapest copy currently for sale on Discogs, in euro. */
  lowest?: number
  forSale?: number
  statsAt?: number
  /** Last local change, used by cloud sync. */
  updatedAt?: number
  /** Where the user's own photo lives in cloud storage. */
  photoPath?: string
}

export type Priority = 1 | 2 | 3

export interface WishItem {
  id: string
  masterId: number
  artistId: number
  artistName: string
  title: string
  year?: number
  cover?: string
  variant?: Variant
  priority: Priority
  notes?: string
  /** Places the user found it, to compare. */
  offers?: Offer[]
  /** A "dream" record: a pricey collector's piece, kept apart from the real shopping list. */
  dream?: boolean
  /** Older single-offer fields, read through offersOf(). */
  price?: number
  shop?: string
  addedAt: number
  updatedAt?: number
}

/** One place selling a wished-for record. */
export interface Offer {
  id: string
  /** Euro. */
  price?: number
  /** A shop, a market stall or a link. */
  shop?: string
  note?: string
  addedAt: number
}

/** A deletion waiting to be sent to the cloud. */
export interface Tombstone {
  id: string
  kind: 'record' | 'wish'
  ts: number
}

export interface CacheRow {
  key: string
  data: unknown
  ts: number
}

export interface Setting {
  key: string
  value: unknown
}

class VinylDB extends Dexie {
  records!: Table<RecordItem, string>
  wishlist!: Table<WishItem, string>
  artists!: Table<Artist, number>
  cache!: Table<CacheRow, string>
  settings!: Table<Setting, string>
  tombstones!: Table<Tombstone, string>

  constructor() {
    // The demo keeps its own database, so it never mixes with a real collection on the same site.
    super(__DEMO__ ? 'vinyl-collection-demo' : 'vinyl-collection')
    this.version(1).stores({
      records: 'id, masterId, artistId, addedAt',
      wishlist: 'id, masterId, artistId, priority, addedAt',
      artists: 'id, name',
      cache: 'key, ts',
      settings: 'key',
    })
    this.version(2)
      .stores({
        records: 'id, masterId, artistId, addedAt, updatedAt',
        wishlist: 'id, masterId, artistId, priority, addedAt, updatedAt',
        tombstones: 'id',
      })
      .upgrade(async (tx) => {
        await tx.table('records').toCollection().modify((r: RecordItem) => void (r.updatedAt ??= r.addedAt))
        await tx.table('wishlist').toCollection().modify((w: WishItem) => void (w.updatedAt ??= w.addedAt))
      })
  }
}

export const db = new VinylDB()

/*
 * Change tracking for cloud sync. Every local write stamps updatedAt and every
 * delete leaves a tombstone; writes that come *from* the cloud are marked so
 * they don't bounce back.
 */
const REMOTE = '__fromCloud'
type Tx = { [REMOTE]?: boolean }
export const markFromCloud = (tx: unknown) => void ((tx as Tx)[REMOTE] = true)
const fromCloud = (tx: unknown) => !!(tx as Tx)[REMOTE]

const listeners = new Set<() => void>()
export const onLocalChange = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
const changed = () => setTimeout(() => listeners.forEach((f) => f()), 0)

for (const [table, kind] of [
  [db.records, 'record'],
  [db.wishlist, 'wish'],
] as const) {
  const t = table as Table<RecordItem | WishItem, string>
  t.hook('creating', function (pk, obj, tx) {
    if (fromCloud(tx)) return
    obj.updatedAt = Date.now()
    this.onsuccess = () => {
      void db.tombstones.delete(String(pk)) // undo of a delete
      changed()
    }
  })
  t.hook('updating', function (_mods, _pk, _obj, tx) {
    if (fromCloud(tx)) return
    this.onsuccess = changed
    return { updatedAt: Date.now() }
  })
  t.hook('deleting', function (pk, _obj, tx) {
    if (fromCloud(tx)) return
    this.onsuccess = () => {
      setTimeout(() => void db.tombstones.put({ id: String(pk), kind, ts: Date.now() }).then(changed), 0)
    }
  })
}

export const uid = () => crypto.randomUUID()

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key)
  return (row?.value as T) ?? fallback
}

export const setSetting = (key: string, value: unknown) => db.settings.put({ key, value })
