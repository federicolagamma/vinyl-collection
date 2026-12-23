import { offersOf } from './wish'
import { db, uid, type Artist, type DiscItem, type Kind, type Priority, type RecordItem, type Variant, type WishItem } from './db'
import { DAY, getArtist, getArtistReleases, getMarketStats, getMaster, getRelease, getReleaseFresh, searchDiscography, vinylInfo, type ArtistRelease, type Master, type Release } from './discogs'
import { cleanName, kindOf, splitTitle } from './format'

/* ---------- Artists & discographies ---------- */

export async function ensureArtist(id: number, fallbackName?: string): Promise<Artist> {
  const existing = await db.artists.get(id)
  if (existing) return existing
  let name = fallbackName ? cleanName(fallbackName) : ''
  let raw: string | undefined
  let image: string | undefined
  try {
    const info = await getArtist(id)
    raw = info.name
    name = cleanName(info.name)
    const imgs = info.images?.filter((i) => i.uri) ?? []
    image = imgs.find((i) => i.type === 'primary')?.uri ?? imgs[0]?.uri
  } catch {
    /* name from the record is good enough */
  }
  const a: Artist = { id, name: name || 'Unknown artist', raw, image, discography: [], lastChecked: 0, newIds: [] }
  await db.artists.put(a)
  return a
}

/** Bump when the discography logic changes, so saved artists get rebuilt. */
const DISCO_V = 3
/** Above this many pages Discogs' own list is too long to read in full (huge catalogues). */
const MAX_RELEASE_PAGES = 6

const loading = new Map<number, Promise<void>>()

/**
 * Build an artist's discography.
 *
 * 1. Discogs' list of the artist's records is the truth: it's tied to the
 *    artist id, so homonyms ("Nirvana" vs "Nirvana (2)") never mix, and it
 *    includes joint records where the artist is a main credit.
 * 2. Format searches tell us which titles are albums, EPs, singles…
 * 3. Titles the searches didn't classify are classified from their first
 *    vinyl pressing ("LP, Album" → album, '7", Single' → single).
 *
 * For giant catalogues (thousands of entries) step 1 is skipped and the
 * searches are matched on the exact Discogs name instead.
 */
export function loadDiscography(artistId: number, opts: { force?: boolean; background?: boolean } = {}) {
  const running = loading.get(artistId)
  if (running) return running
  const p = (async () => {
    let artist = await db.artists.get(artistId)
    if (!artist) return
    const upToDate = artist.v === DISCO_V && artist.lastChecked && Date.now() - artist.lastChecked < DAY
    if (!opts.force && upToDate) {
      void checkVinyl(artistId)
      return
    }
    const bg = opts.background ?? true
    if (!artist.raw) {
      const info = await getArtist(artistId).catch(() => null)
      if (info) {
        await db.artists.update(artistId, { raw: info.name })
        artist = { ...artist, raw: info.name }
      }
    }
    const raw = (artist.raw ?? artist.name).replace(/\*$/, '').toLocaleLowerCase()
    const prev = new Map(artist.discography.map((d) => [d.masterId, d]))
    const now = Date.now()
    const found = new Map<number, DiscItem>()
    const firstLoad = !artist.lastChecked || artist.v !== DISCO_V

    // 1. The artist's own list.
    let official: Map<number, { title: string; year?: number; thumb?: string }> | null = new Map()
    const solo: ArtistRelease[] = []
    let page = 1
    let pages = 1
    do {
      const res = await getArtistReleases(artistId, page, bg)
      pages = res.pagination.pages
      if (pages > MAX_RELEASE_PAGES) {
        official = null
        break
      }
      for (const r of res.releases) {
        if (r.role !== 'Main') continue
        if (r.type === 'master') official.set(r.id, { title: r.title.trim(), year: r.year || undefined, thumb: r.thumb || undefined })
        else if (/vinyl|\blp\b/i.test(r.format ?? '')) solo.push(r)
      }
      page++
    } while (page <= pages)
    // New records often have vinyl pressings but no master yet: one entry per title,
    // with the id of its first pressing, negated (see isSolo in discogs.ts).
    if (official) {
      const byTitle = new Map<string, ArtistRelease>()
      for (const r of solo) {
        const k = r.title.trim().toLocaleLowerCase()
        const had = byTitle.get(k)
        if (!had || r.id < had.id) byTitle.set(k, r)
      }
      for (const r of byTitle.values()) official.set(-r.id, { title: r.title.trim(), year: r.year || undefined, thumb: r.thumb || undefined })
    }

    const add = (id: number, title: string, year: number | undefined, kind: Kind, thumb?: string) => {
      const old = prev.get(id)
      found.set(id, {
        masterId: id,
        title,
        year,
        kind,
        thumb: thumb ?? old?.thumb,
        vinyl: old?.vinyl,
        checkedAt: old?.checkedAt,
        firstSeen: old?.firstSeen ?? now,
      })
    }

    // 2. Classify with format searches.
    const passes: [string, Kind, number][] = [
      ['Album', 'album', 3],
      ['LP', 'album', 2], // many LPs aren't tagged "Album" (Tha Supreme – 23 6451)
      ['EP', 'ep', 1],
      ['Compilation', 'comp', 1],
      ['Single', 'single', 2],
    ]
    for (const [format, fallback, maxPages] of passes) {
      let pg = 1
      let total = 1
      do {
        const res = await searchDiscography(artist.name, format, pg, bg).catch(() => null)
        if (!res) break
        total = Math.min(res.pagination.pages, maxPages)
        for (const r of res.results) {
          if (found.has(r.id)) continue
          if (official ? !official.has(r.id) : !creditedArtists(splitTitle(r.title).artist).includes(raw)) continue
          const detected = kindOf(r.format)
          if (!detected) continue // unofficial / bootleg
          const kind: Kind = detected === 'comp' || detected === 'ep' ? detected : format === 'LP' && detected === 'single' ? 'single' : fallback
          const cover = r.cover_image && !r.cover_image.endsWith('.gif') ? r.cover_image : undefined
          add(r.id, official?.get(r.id)?.title ?? splitTitle(r.title).title, Number(r.year) || official?.get(r.id)?.year, kind, cover)
        }
        pg++
      } while (pg <= total)
      if (format === 'LP' && firstLoad) {
        // Show albums straight away on the first load.
        await db.artists.update(artistId, { discography: sortDisc([...found.values()]), lastChecked: now, v: DISCO_V })
        void checkVinyl(artistId, ['album'], bg)
      }
    }

    // 3. Everything else from the official list, classified later from its pressings.
    if (official)
      for (const [id, o] of official) {
        if (found.has(id)) continue
        const old = prev.get(id)
        add(id, o.title, o.year, old && old.kind !== 'other' && old.classified ? old.kind : 'other', o.thumb)
        const item = found.get(id)!
        if (old?.classified) item.classified = true
      }

    const thisYear = new Date().getFullYear()
    const fresh = !firstLoad
      ? [...found.values()].filter((d) => !prev.has(d.masterId) && (d.kind === 'album' || d.kind === 'ep' || d.kind === 'other') && (!d.year || d.year >= thisYear - 1)).map((d) => d.masterId)
      : []

    await db.artists.update(artistId, {
      discography: sortDisc([...found.values()]),
      lastChecked: now,
      v: DISCO_V,
      newIds: [...new Set([...(firstLoad ? [] : artist.newIds), ...fresh])],
    })
    void checkVinyl(artistId, ['album', 'ep', 'other'], bg)
  })().finally(() => loading.delete(artistId))
  loading.set(artistId, p)
  return p
}

/** "A, B & C" → ["a", "b", "c"], keeping Discogs' homonym numbers ("Nirvana (2)"). */
export const creditedArtists = (who: string) =>
  who
    .split(/\s*(?:,|&|\/|\bfeat\.?|\bft\.|\bvs\.?|\bwith\b)\s*/i)
    .map((n) => n.trim().replace(/\*$/, '').toLocaleLowerCase())
    .filter(Boolean)

/** Kind of a title from its first vinyl pressing, e.g. "LP, Album" or '7", Single'. */
function kindFromPressing(format = ''): Kind {
  const f = format.split(',').map((x) => x.trim())
  if (f.includes('Comp') || f.includes('Compilation')) return 'comp'
  if (f.includes('Album') || f.some((x) => /^(\d+×)?LP$/.test(x))) return 'album'
  if (f.includes('EP') || f.includes('Mini-Album')) return 'ep'
  return 'single'
}

const sortDisc = (d: DiscItem[]) => d.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999))

const checking = new Set<string>()

/** Ask Discogs how many vinyl pressings each title has (and classify unknown ones). Runs quietly. */
export async function checkVinyl(artistId: number, kinds: Kind[] = ['album', 'ep', 'other'], background = true) {
  const artist = await db.artists.get(artistId)
  if (!artist) return
  const want = new Set<Kind>([...kinds, 'other'])
  const stale = artist.discography.filter((d) => want.has(d.kind) && (d.vinyl === undefined || !d.checkedAt || Date.now() - d.checkedAt > 14 * DAY))
  for (const d of stale) {
    const key = `${artistId}:${d.masterId}`
    if (checking.has(key)) continue
    checking.add(key)
    try {
      const info = await vinylInfo(d.masterId, background)
      // The first pressing's photo is often a white label: prefer the album cover.
      let cover = d.thumb
      if (!cover && info.count > 0) {
        try {
          const m = await getMaster(d.masterId, background)
          cover = m.images?.find((i) => i.type === 'primary')?.uri ?? m.images?.[0]?.uri
        } catch {
          /* fall back to the pressing photo */
        }
      }
      await db.artists
        .where('id')
        .equals(artistId)
        .modify((a) => {
          const item = a.discography.find((x) => x.masterId === d.masterId)
          if (!item) return
          item.vinyl = info.count
          item.checkedAt = Date.now()
          if (!item.thumb) item.thumb = cover ?? info.thumb
          if (item.kind === 'other' && info.count > 0) {
            item.kind = kindFromPressing(info.format)
            item.classified = true
          }
        })
    } catch {
      /* try again next time */
    } finally {
      checking.delete(key)
    }
  }
}

/** Once a day, look for new releases by every artist the user collects or wants. */
export async function refreshFollowed() {
  const [recs, wish] = await Promise.all([db.records.toArray(), db.wishlist.toArray()])
  const ids = new Set([...recs.map((r) => r.artistId), ...wish.map((w) => w.artistId)])
  for (const id of ids) {
    const a = await db.artists.get(id)
    if (!a) continue
    if (a.lastChecked && Date.now() - a.lastChecked < DAY) continue
    try {
      await loadDiscography(id, { background: true })
    } catch {
      /* offline or rate limited: next launch */
    }
  }
}

export const markSeen = (artistId: number) => db.artists.update(artistId, { newIds: [] })

/* ---------- Building records from Discogs data ---------- */

export function variantFromRelease(r: Release): Variant {
  const f = r.formats ?? []
  const vinyl = f.filter((x) => x.name === 'Vinyl')
  const main = vinyl.length ? vinyl : f
  const qty = main.reduce((n, x) => n + (Number(x.qty) || 1), 0)
  const desc = [...new Set(main.flatMap((x) => x.descriptions ?? []))]
  const format = `${qty > 1 ? `${qty}×` : ''}${desc.join(', ')}`
  const colorText = [...new Set(main.map((x) => x.text).filter(Boolean))].join(' · ') || undefined
  return {
    releaseId: r.id,
    label: r.labels?.[0]?.name ? cleanName(r.labels[0].name) : undefined,
    catno: r.labels?.[0]?.catno,
    country: r.country,
    year: r.released?.slice(0, 4) || (r.year ? String(r.year) : undefined),
    format,
    colorText,
    thumb: r.images?.[0]?.uri150,
  }
}

const bestImage = (m?: { images?: { type: string; uri: string }[] }) => m?.images?.find((i) => i.type === 'primary')?.uri ?? m?.images?.[0]?.uri

export interface Picked {
  master: Master
  release?: Release
}

export function masterArtist(m: Master) {
  const a = m.artists[0]
  return { id: a.id, name: cleanName(a.name) }
}

export async function addRecord(p: Picked, extra: Pick<RecordItem, 'autographed' | 'condition' | 'price' | 'purchasedAt' | 'notes' | 'photo'>) {
  const a = masterArtist(p.master)
  await ensureArtist(a.id, a.name)
  const rec: RecordItem = {
    id: uid(),
    masterId: p.master.id,
    artistId: a.id,
    artistName: a.name,
    title: p.master.title,
    year: p.master.year || undefined,
    cover: bestImage(p.release) ?? bestImage(p.master),
    variant: p.release ? variantFromRelease(p.release) : undefined,
    genres: p.master.genres,
    addedAt: Date.now(),
    ...extra,
  }
  if (p.release?.community) {
    rec.have = p.release.community.have
    rec.want = p.release.community.want
  }
  await db.records.add(rec)
  void loadDiscography(a.id)
  void refreshRecordStats([rec.id])
  return rec
}

export async function addWish(p: Picked, priority: Priority = 2, notes?: string, extra: Pick<WishItem, 'offers' | 'dream'> = {}) {
  const a = masterArtist(p.master)
  await ensureArtist(a.id, a.name)
  const existing = await db.wishlist.where('masterId').equals(p.master.id).first()
  if (existing && !p.release) {
    const patch: Partial<WishItem> = { ...(notes ? { notes } : {}), ...(extra.dream ? { dream: true } : {}) }
    if (extra.offers?.length) Object.assign(patch, { offers: [...offersOf(existing), ...extra.offers], price: undefined, shop: undefined })
    if (Object.keys(patch).length) await db.wishlist.update(existing.id, patch)
    return existing
  }
  const w: WishItem = {
    id: uid(),
    masterId: p.master.id,
    artistId: a.id,
    artistName: a.name,
    title: p.master.title,
    year: p.master.year || undefined,
    cover: bestImage(p.release) ?? bestImage(p.master),
    variant: p.release ? variantFromRelease(p.release) : undefined,
    priority,
    notes,
    ...extra,
    addedAt: Date.now(),
  }
  await db.wishlist.add(w)
  void loadDiscography(a.id)
  return w
}

/** One-tap wishlist from an artist page: only the master id is known. */
export async function quickWish(masterId: number, priority: Priority = 2) {
  const master = await getMaster(masterId)
  return addWish({ master }, priority)
}

export async function pick(masterId: number, releaseId?: number): Promise<Picked> {
  const [master, release] = await Promise.all([getMaster(masterId), releaseId ? getRelease(releaseId) : Promise.resolve(undefined)])
  return { master, release }
}

/* ---------- Rarity & market value ---------- */

let statsRunning: Promise<void> | null = null

/** Refresh how rare each pressing is and what it sells for. Weekly, in the background. */
export function refreshRecordStats(ids?: string[]) {
  if (statsRunning && !ids) return statsRunning
  const run = (async () => {
    const all = ids ? await db.records.bulkGet(ids) : await db.records.toArray()
    for (const r of all) {
      if (!r?.variant) continue
      if (!ids && r.statsAt && Date.now() - r.statsAt < 7 * DAY) continue
      try {
        const [rel, market] = await Promise.all([getReleaseFresh(r.variant.releaseId), getMarketStats(r.variant.releaseId).catch(() => null)])
        await db.records.update(r.id, {
          have: rel.community?.have,
          want: rel.community?.want,
          lowest: market?.lowest_price?.value ?? undefined,
          forSale: market?.num_for_sale,
          statsAt: Date.now(),
        })
      } catch {
        /* next time */
      }
    }
  })()
  if (!ids) statsRunning = run.finally(() => (statsRunning = null))
  return run
}

/* ---------- Backup ---------- */

export async function exportData() {
  const [records, wishlist, artists] = await Promise.all([db.records.toArray(), db.wishlist.toArray(), db.artists.toArray()])
  const strip = records.map(({ photo: _photo, ...r }) => r)
  return JSON.stringify({ app: 'vinyl-collection', version: 1, exportedAt: new Date().toISOString(), records: strip, wishlist, artists }, null, 2)
}

export async function importData(json: string) {
  const data = JSON.parse(json)
  if (data.app !== 'vinyl-collection') throw new Error('This file is not a Vinyl Collection backup')
  await db.transaction('rw', db.records, db.wishlist, db.artists, async () => {
    await db.artists.bulkPut(data.artists ?? [])
    await db.records.bulkPut(data.records ?? [])
    await db.wishlist.bulkPut(data.wishlist ?? [])
  })
  return { records: data.records?.length ?? 0, wishlist: data.wishlist?.length ?? 0 }
}
