import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Artist, type DiscItem, type RecordItem, type WishItem } from './db'

export function useLibrary() {
  const records = useLiveQuery(() => db.records.orderBy('addedAt').reverse().toArray(), [])
  const artists = useLiveQuery(() => db.artists.toArray(), [])
  const wishlist = useLiveQuery(() => db.wishlist.toArray(), [])
  return { records, artists, wishlist, ready: !!records && !!artists && !!wishlist }
}

export interface Completion {
  owned: DiscItem[]
  missing: DiscItem[]
  /** Titles whose vinyl availability is still being checked. */
  pending: number
  total: number
  ratio: number
  loaded: boolean
}

/** How much of an artist's vinyl discography (of the given kinds) the user owns. */
export function completion(artist: Artist | undefined, records: RecordItem[], kinds: DiscItem['kind'][] = ['album']): Completion {
  if (!artist || !artist.lastChecked) return { owned: [], missing: [], pending: 0, total: 0, ratio: 0, loaded: false }
  const mine = new Set(records.filter((r) => r.artistId === artist.id).map((r) => r.masterId))
  const items = artist.discography.filter((d) => kinds.includes(d.kind))
  const onVinyl = items.filter((d) => (d.vinyl ?? 0) > 0 || mine.has(d.masterId))
  const owned = onVinyl.filter((d) => mine.has(d.masterId))
  const missing = onVinyl.filter((d) => !mine.has(d.masterId))
  // Titles not classified yet may turn out to be albums: count them as "checking".
  const unclassified = artist.discography.filter((d) => d.kind === 'other' && d.vinyl === undefined)
  const pending = items.filter((d) => d.vinyl === undefined && !mine.has(d.masterId)).length + unclassified.length
  const total = onVinyl.length
  return { owned, missing, pending, total, ratio: total ? owned.length / total : 0, loaded: true }
}

export const wishByMaster = (w: WishItem[] = []) => new Map(w.map((x) => [x.masterId, x]))
