import { db } from './db'

const BASE = __DEMO__ ? '' : 'https://api.discogs.com'
const MIN = 60_000
export const HOUR = 3_600_000
export const DAY = 24 * HOUR

let token = ''
export const setToken = (t: string) => {
  token = t.trim()
}
export const hasToken = () => token.length > 0

export class ApiError extends Error {
  status: number
  constructor(status: number) {
    super(status === 401 ? 'Invalid Discogs token' : status === 429 ? 'Too many requests, try again shortly' : `Discogs error (${status})`)
    this.status = status
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/*
 * Discogs allows 25 requests/min without a token and 60 with one, over a moving
 * one-minute window. The rate headers are not exposed to browsers, so we count
 * ourselves. Background work (discography checks) leaves headroom for whatever
 * the user is doing right now.
 */
const stamps: number[] = []
const capacity = () => (token ? 55 : 23)

async function takeSlot(background: boolean) {
  for (;;) {
    const now = Date.now()
    while (stamps.length && now - stamps[0] > MIN) stamps.shift()
    const cap = background ? capacity() - 8 : capacity()
    if (stamps.length < cap) {
      stamps.push(now)
      return
    }
    await sleep(background ? 2000 : Math.max(250, MIN - (now - stamps[0]) + 50))
  }
}

const mem = new Map<string, { data: unknown; ts: number }>()
const inflight = new Map<string, Promise<unknown>>()

export type Params = Record<string, string | number | undefined>

type Get = <T>(path: string, params?: Params, opts?: { ttl?: number; background?: boolean }) => Promise<T>

/**
 * Every Discogs request goes through here. In the demo build the network code is left out entirely and
 * answers come from the sample catalogue in src/demo; in the real build the demo (and its cover art) is
 * left out, which is why the import sits inside the __DEMO__ branch.
 */
export const get: Get = __DEMO__ ? async (path, params = {}) => (await import('../demo/api')).demoGet(path, params) : liveGet

async function liveGet<T>(path: string, params: Params = {}, opts: { ttl?: number; background?: boolean } = {}): Promise<T> {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') qs.set(k, String(v))
  const url = `${BASE}${path}${qs.size ? `?${qs}` : ''}`
  // Authenticated responses include images, so keep them apart.
  const key = `${token ? 'a' : 'u'}|${url}`
  const ttl = opts.ttl ?? DAY

  const hit = mem.get(key)
  if (hit && Date.now() - hit.ts < ttl) return hit.data as T
  const row = await db.cache.get(key)
  if (row && Date.now() - row.ts < ttl) {
    mem.set(key, row)
    return row.data as T
  }
  const pending = inflight.get(key)
  if (pending) return pending as Promise<T>

  const p = (async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      await takeSlot(!!opts.background)
      let res: Response
      try {
        res = await fetch(url, { headers: token ? { Authorization: `Discogs token=${token}` } : {} })
      } catch (e) {
        if (row) return row.data as T // offline: stale is better than nothing
        throw e
      }
      if (res.status === 429) {
        await sleep(5000 * (attempt + 1))
        continue
      }
      if (!res.ok) {
        if (row && res.status >= 500) return row.data as T
        throw new ApiError(res.status)
      }
      const data = await res.json()
      const fresh = { key, data, ts: Date.now() }
      mem.set(key, fresh)
      db.cache.put(fresh).catch(() => {})
      return data as T
    }
    throw new ApiError(429)
  })().finally(() => inflight.delete(key))

  inflight.set(key, p)
  return p as Promise<T>
}

export async function pruneCache() {
  await db.cache.where('ts').below(Date.now() - 30 * DAY).delete()
}

/* ---------- Types (only the fields we use) ---------- */

export interface Image {
  type: string
  uri: string
  uri150: string
}

export interface SearchResult {
  id: number
  type: 'master' | 'release' | 'artist'
  title: string
  year?: string
  thumb: string
  cover_image: string
  format?: string[]
  master_id?: number
  community?: { want: number; have: number }
  label?: string[]
  country?: string
  catno?: string
}

interface SearchResponse {
  pagination: { page: number; pages: number; items: number }
  results: SearchResult[]
}

export interface Master {
  id: number
  title: string
  year: number
  main_release: number
  artists: { id: number; name: string; anv?: string }[]
  images?: Image[]
  genres?: string[]
  styles?: string[]
  tracklist?: Track[]
}

export interface Track {
  position: string
  title: string
  duration: string
  type_: string
}

export interface Version {
  id: number
  title: string
  label: string
  country: string
  format: string
  catno: string
  released: string
  thumb: string
  major_formats: string[]
  stats?: { community?: { in_collection: number; in_wantlist: number } }
}

export interface VersionsResponse {
  pagination: { page: number; pages: number; items: number }
  filters: { available: { country?: Record<string, number>; released?: Record<string, number> } }
  versions: Version[]
}

export interface Release {
  community?: { have: number; want: number }
  id: number
  title: string
  year: number
  country?: string
  released?: string
  master_id?: number
  notes?: string
  artists: { id: number; name: string }[]
  labels?: { name: string; catno: string }[]
  formats?: { name: string; qty: string; descriptions?: string[]; text?: string }[]
  images?: Image[]
  genres?: string[]
  uri?: string
  tracklist?: Track[]
}

export interface ArtistInfo {
  id: number
  name: string
  images?: Image[]
  profile?: string
}

/* ---------- Endpoints ---------- */

export const searchMasters = (q: string) =>
  get<SearchResponse>('/database/search', { q, type: 'master', per_page: 24 }, { ttl: DAY })

export const searchArtists = (q: string) =>
  get<SearchResponse>('/database/search', { q, type: 'artist', per_page: 4 }, { ttl: DAY })

export const searchDiscography = (artist: string, format: string, page: number, background = true) =>
  get<SearchResponse>('/database/search', { artist, type: 'master', format, per_page: 100, page }, { ttl: 12 * HOUR, background })

export interface ArtistRelease {
  id: number
  type: 'master' | 'release'
  role: string
  title: string
  artist: string
  year?: number
  thumb?: string
  format?: string
  main_release?: number
}

/** Discogs' own list of an artist's records, tied to the artist id (no homonyms). */
export const getArtistReleases = (id: number, page: number, background = true) =>
  get<{ pagination: { pages: number; items: number }; releases: ArtistRelease[] }>(
    `/artists/${id}/releases`,
    { sort: 'year', sort_order: 'asc', per_page: 100, page },
    { ttl: 12 * HOUR, background },
  )

export const getMaster = async (id: number, background = false): Promise<Master> =>
  id < 0 ? soloMaster(await getRelease(-id)) : get<Master>(`/masters/${id}`, {}, { ttl: 30 * DAY, background })

export const getRelease = (id: number) => get<Release>(`/releases/${id}`, {}, { ttl: 30 * DAY })

/** Same release, but refreshed weekly so have/want counts stay current. */
export const getReleaseFresh = (id: number) => get<Release>(`/releases/${id}`, {}, { ttl: 7 * DAY, background: true })

export const getMarketStats = (id: number) =>
  get<{ num_for_sale: number; lowest_price: { value: number; currency: string } | null; blocked_from_sale: boolean }>(
    `/marketplace/stats/${id}`,
    { curr_abbr: 'EUR' },
    { ttl: DAY, background: true },
  )

export const getArtist = (id: number) => get<ArtistInfo>(`/artists/${id}`, {}, { ttl: 14 * DAY })

export const getVersions = (masterId: number, page = 1, country?: string): Promise<VersionsResponse> =>
  masterId < 0
    ? soloVersions(masterId).then((r) => (country ? { ...r, versions: r.versions.filter((v) => v.country === country) } : r))
    : get<VersionsResponse>(
    `/masters/${masterId}/versions`,
    { format: 'Vinyl', per_page: 100, page, sort: 'released', sort_order: 'desc', country },
    { ttl: 3 * DAY },
  )

/** How many vinyl pressings exist for a title, plus a small cover. One cheap request. */
export async function vinylInfo(masterId: number, background = true) {
  if (masterId < 0) {
    const r = await soloVersions(masterId, background)
    return { count: r.pagination.items, thumb: r.versions[0]?.thumb || undefined, format: r.versions[0]?.format }
  }
  const r = await get<VersionsResponse>(`/masters/${masterId}/versions`, { format: 'Vinyl', per_page: 1 }, { ttl: 7 * DAY, background })
  return { count: r.pagination.items, thumb: r.versions[0]?.thumb || undefined, format: r.versions[0]?.format }
}

/* ---------- Records with no master yet ----------
 * A record that just came out often has only its pressings on Discogs, with no
 * master grouping them. We treat those pressings as an album of their own, whose
 * id is minus the id of its first pressing, so the rest of the app works as usual.
 */

export const isSolo = (masterId: number) => masterId < 0

const key = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]/g, '')
const plainName = (n: string) => n.replace(/\s\(\d+\)$/, '').replace(/\*$/, '').trim()
const splitFull = (full: string) => {
  const i = full.indexOf(' - ')
  return i < 0 ? { artist: '', title: full } : { artist: full.slice(0, i), title: full.slice(i + 3) }
}

function soloMaster(r: Release): Master {
  return { id: -r.id, title: r.title, year: r.year, main_release: r.id, artists: r.artists, images: r.images, genres: r.genres, tracklist: r.tracklist }
}

/** Vinyl pressings with no master, grouped by artist and title: one result per record. */
function groupSolo(results: SearchResult[]): SearchResult[] {
  const groups = new Map<string, SearchResult[]>()
  for (const r of results) {
    if (r.master_id || r.type !== 'release' || !r.format?.includes('Vinyl')) continue
    const { artist, title } = splitFull(r.title)
    const k = key(artist) + '|' + key(title)
    groups.set(k, [...(groups.get(k) ?? []), r])
  }
  return [...groups.values()].map((g) => {
    const first = g.reduce((a, b) => (b.id < a.id ? b : a))
    return { ...first, id: -first.id, type: 'master' as const, format: [...new Set(g.flatMap((r) => r.format ?? []))] }
  })
}

/** Search vinyl pressings that have no master yet. */
export const searchSolo = (params: Params, background = false) =>
  get<SearchResponse>('/database/search', { ...params, type: 'release', format: 'Vinyl', per_page: 50 }, { ttl: 12 * HOUR, background }).then((r) => groupSolo(r.results))

function versionOf(r: Release): Version {
  const vinyl = r.formats?.filter((f) => f.name === 'Vinyl') ?? []
  const format = vinyl
    .flatMap((f) => {
      const d = [...(f.descriptions ?? [])]
      if (Number(f.qty) > 1 && d.length) d[0] = `${f.qty}×${d[0]}`
      return [...d, f.text]
    })
    .filter(Boolean)
    .join(', ')
  return {
    id: r.id,
    title: r.title,
    label: r.labels?.[0]?.name ?? '',
    catno: r.labels?.[0]?.catno ?? '',
    country: r.country ?? '',
    format,
    released: r.released ?? String(r.year ?? ''),
    thumb: r.images?.[0]?.uri150 ?? '',
    major_formats: vinyl.length ? ['Vinyl'] : [],
    stats: r.community ? { community: { in_collection: r.community.have, in_wantlist: r.community.want } } : undefined,
  }
}

/** Every vinyl pressing of a record with no master: same artist, same title, no master. */
async function soloVersions(masterId: number, background = false): Promise<VersionsResponse> {
  const base = await getRelease(-masterId)
  const artist = plainName(base.artists[0]?.name ?? '')
  const res = await get<SearchResponse>('/database/search', { artist, release_title: base.title, type: 'release', format: 'Vinyl', per_page: 50 }, { ttl: 12 * HOUR, background }).catch(() => null)
  const ids = new Set<number>([base.id])
  for (const r of res?.results ?? []) if (!r.master_id && r.format?.includes('Vinyl') && key(splitFull(r.title).title) === key(base.title)) ids.add(r.id)
  const releases = await Promise.all([...ids].slice(0, 20).map((id) => (id === base.id ? base : getRelease(id).catch(() => null))))
  const versions = releases
    .filter((r): r is Release => !!r && !r.master_id && !!r.formats?.some((f) => f.name === 'Vinyl'))
    .map(versionOf)
    .sort((a, b) => b.released.localeCompare(a.released) || a.id - b.id)
  const country: Record<string, number> = {}
  for (const v of versions) if (v.country) country[v.country] = (country[v.country] ?? 0) + 1
  return { pagination: { page: 1, pages: 1, items: versions.length }, filters: { available: { country } }, versions }
}

export const testToken = __DEMO__
  ? async (_t: string): Promise<{ username: string }> => {
      throw new Error('Not available in the demo')
    }
  : liveTestToken

async function liveTestToken(t: string) {
  const res = await fetch(`${BASE}/oauth/identity`, { headers: { Authorization: `Discogs token=${t.trim()}` } })
  if (!res.ok) throw new ApiError(res.status)
  return (await res.json()) as { username: string }
}
