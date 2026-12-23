/*
 * Stand-in for the Discogs API in the demo build. It answers the same paths
 * with the same shapes, from the sample catalogue, without any network call.
 */
import { ApiError, type ArtistInfo, type ArtistRelease, type Master, type Params, type Release, type SearchResult, type Version, type VersionsResponse } from '../lib/discogs'
import { ARTISTS, MASTERS, coverFor, getDemoArtist, getDemoMaster, getDemoPressing, portraitFor, type DemoMaster, type DemoPressing } from './catalogue'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean)
const flat = (s: string) => fold(s).replace(/[^a-z0-9]/g, '')

/** Like Discogs: every word of the query must start a word of the text (or be inside it, glued). */
function matches(query: string, text: string) {
  const q = words(query)
  if (!q.length) return true
  const t = words(text)
  const f = flat(text)
  return q.every((w) => t.some((x) => x.startsWith(w)) || (w.length > 3 && f.includes(w)))
}

const artistName = (m: DemoMaster) => getDemoArtist(m.artistId)!.name
const cover = (m: DemoMaster) => coverFor(m.title, artistName(m))

/** Format list as search returns it: ["Vinyl", "LP", "Album", ...]. */
function formatList(m: DemoMaster) {
  return [...new Set(['Vinyl', ...m.pressings.flatMap((p) => p.descriptions)])]
}

function searchResult(m: DemoMaster): SearchResult {
  const all = m.pressings.reduce((n, p) => ({ have: n.have + p.have, want: n.want + p.want }), { have: 0, want: 0 })
  return {
    id: m.id,
    type: 'master',
    title: `${artistName(m)} - ${m.title}`,
    year: String(m.year),
    thumb: cover(m),
    cover_image: cover(m),
    format: formatList(m),
    master_id: m.id,
    community: all,
    label: [m.pressings[0].label],
    country: m.pressings[0].country,
    catno: m.pressings[0].catno,
  }
}

const FORMAT_KINDS: Record<string, DemoMaster['kind'][]> = {
  Album: ['album'],
  LP: ['album'],
  EP: ['ep'],
  Compilation: ['comp'],
  Single: ['single'],
}

function page<T>(items: T[], params: Params) {
  const per = Number(params.per_page ?? 50)
  const pg = Number(params.page ?? 1)
  return { pagination: { page: pg, pages: Math.max(1, Math.ceil(items.length / per)), items: items.length }, slice: items.slice((pg - 1) * per, pg * per) }
}

function search(params: Params) {
  const type = String(params.type ?? '')
  const q = String(params.q ?? '')
  if (type === 'artist') {
    const found = ARTISTS.filter((a) => matches(q, a.name)).map<SearchResult>((a) => ({ id: a.id, type: 'artist', title: a.name, thumb: portraitFor(a.name), cover_image: portraitFor(a.name) }))
    const { pagination, slice } = page(found, params)
    return { pagination, results: slice }
  }
  // Every sample title has a master, so there are no master-less pressings to find.
  if (type !== 'master') return { pagination: { page: 1, pages: 1, items: 0 }, results: [] }
  let found = MASTERS
  if (params.artist) found = found.filter((m) => fold(artistName(m)) === fold(String(params.artist)))
  if (q) found = found.filter((m) => matches(q, `${artistName(m)} ${m.title}`))
  const kinds = FORMAT_KINDS[String(params.format ?? '')]
  if (kinds) found = found.filter((m) => kinds.includes(m.kind))
  const { pagination, slice } = page(found, params)
  return { pagination, results: slice.map(searchResult) }
}

const image = (uri: string) => ({ type: 'primary', uri, uri150: uri })

function master(m: DemoMaster): Master {
  const a = getDemoArtist(m.artistId)!
  return {
    id: m.id,
    title: m.title,
    year: m.year,
    main_release: m.pressings[0].id,
    artists: [{ id: a.id, name: a.name }],
    images: [image(cover(m))],
    genres: [a.genre],
    styles: [a.style],
  }
}

const formatText = (p: DemoPressing) => [p.qty > 1 ? `${p.qty}×${p.descriptions[0]}` : p.descriptions[0], ...p.descriptions.slice(1), p.text].filter(Boolean).join(', ')

function version(m: DemoMaster, p: DemoPressing): Version {
  return {
    id: p.id,
    title: m.title,
    label: p.label,
    country: p.country,
    format: formatText(p),
    catno: p.catno,
    released: String(p.year),
    thumb: cover(m),
    major_formats: ['Vinyl'],
    stats: { community: { in_collection: p.have, in_wantlist: p.want } },
  }
}

function versions(m: DemoMaster, params: Params): VersionsResponse {
  const country: Record<string, number> = {}
  for (const p of m.pressings) country[p.country] = (country[p.country] ?? 0) + 1
  const list = m.pressings
    .filter((p) => !params.country || p.country === params.country)
    .sort((a, b) => b.year - a.year)
    .map((p) => version(m, p))
  const { pagination, slice } = page(list, params)
  return { pagination, filters: { available: { country } }, versions: slice }
}

function release(m: DemoMaster, p: DemoPressing): Release {
  const a = getDemoArtist(m.artistId)!
  return {
    id: p.id,
    title: m.title,
    year: p.year,
    country: p.country,
    released: String(p.year),
    master_id: m.id,
    artists: [{ id: a.id, name: a.name }],
    labels: [{ name: p.label, catno: p.catno }],
    formats: [{ name: 'Vinyl', qty: String(p.qty), descriptions: p.descriptions, text: p.text }],
    images: [image(cover(m))],
    genres: [a.genre],
    community: { have: p.have, want: p.want },
  }
}

function artistReleases(id: number, params: Params) {
  const list = MASTERS.filter((m) => m.artistId === id)
    .sort((a, b) => a.year - b.year)
    .map<ArtistRelease>((m) => ({ id: m.id, type: 'master', role: 'Main', title: m.title, artist: artistName(m), year: m.year, thumb: cover(m), main_release: m.pressings[0].id }))
  const { pagination, slice } = page(list, params)
  return { pagination, releases: slice }
}

function route(path: string, params: Params): unknown {
  let m: RegExpMatchArray | null
  if (path === '/database/search') return search(params)
  if ((m = path.match(/^\/artists\/(\d+)\/releases$/))) return artistReleases(Number(m[1]), params)
  if ((m = path.match(/^\/artists\/(\d+)$/))) {
    const a = getDemoArtist(Number(m[1]))
    if (a) return { id: a.id, name: a.name, images: [image(portraitFor(a.name))] } satisfies ArtistInfo
  }
  if ((m = path.match(/^\/masters\/(\d+)\/versions$/))) {
    const mm = getDemoMaster(Number(m[1]))
    if (mm) return versions(mm, params)
  }
  if ((m = path.match(/^\/masters\/(\d+)$/))) {
    const mm = getDemoMaster(Number(m[1]))
    if (mm) return master(mm)
  }
  if ((m = path.match(/^\/releases\/(\d+)$/))) {
    const hit = getDemoPressing(Number(m[1]))
    if (hit) return release(hit.master, hit.pressing)
  }
  if ((m = path.match(/^\/marketplace\/stats\/(\d+)$/))) {
    const hit = getDemoPressing(Number(m[1]))
    if (hit) return { num_for_sale: hit.pressing.forSale, lowest_price: { value: hit.pressing.lowest, currency: 'EUR' }, blocked_from_sale: false }
  }
  throw new ApiError(404)
}

/** Same contract as the real get(): resolves with the parsed body or throws ApiError. */
export async function demoGet<T>(path: string, params: Params = {}): Promise<T> {
  await sleep(60 + Math.random() * 120) // feels like a network, without one
  return structuredClone(route(path, params)) as T
}

export { release as demoRelease, master as demoMaster }
