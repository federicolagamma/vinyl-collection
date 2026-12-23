import { searchArtists, searchDiscography, searchMasters, searchSolo, type SearchResult } from './discogs'
import { cleanName, splitTitle } from './format'
import { creditedArtists } from './store'

/** "23 6451" and "236451", "AC/DC" and "acdc", "Beyoncé" and "beyonce" all match. */
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]/g, '')

const words = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

export interface SmartResults {
  albums: SearchResult[]
  artists: SearchResult[]
}

/**
 * Discogs only matches whole words, so "tha supreme 236451" finds nothing.
 * We also spot the artist in the query, list everything they released and
 * match the rest of the query against those titles, ignoring spaces and
 * punctuation. Results from both are merged, best matches first.
 */
export async function smartSearch(q: string): Promise<SmartResults> {
  // Discogs can't find "tha supreme" inside "tha supreme 236451": also try the
  // query without its last / first words, so "artist title" and "title artist" both work.
  const w = q.trim().split(/\s+/)
  const variants = [...new Set([q.trim(), w.slice(0, -1).join(' '), w.slice(0, -2).join(' '), w.slice(1).join(' ')])].filter((v) => v.length > 1).slice(0, 4)
  // Records that just came out may have no master yet, only pressings: search those too.
  const [direct, solo, ...found] = await Promise.all([searchMasters(q).catch(() => null), searchSolo({ q }).catch(() => []), ...variants.map((v) => searchArtists(v).catch(() => null))])
  const nq = norm(q)
  const candidates = new Map<number, SearchResult>()
  for (const f of found) for (const a of f?.results ?? []) candidates.set(a.id, a)

  // Artists whose whole name appears in the query, longest name first.
  const artists = [...candidates.values()]
    .map((a) => ({ a, n: norm(cleanName(a.title)) }))
    .filter(({ n }) => n.length > 1 && (nq.includes(n) || n.includes(nq)))
    .sort((x, y) => y.n.length - x.n.length)
    .map(({ a }) => a)

  let fromArtist: SearchResult[] = []
  const main = artists.find((a) => nq.includes(norm(cleanName(a.title))))
  if (main) {
    const name = cleanName(main.title)
    const rest = nq.replace(norm(name), '')
    const restWords = words(q).filter((w) => !words(name).includes(w))
    const pages = await Promise.all([
      ...[searchDiscography(name, 'Vinyl', 1, false), searchDiscography(name, '', 1, false)].map((p) => p.catch(() => null)),
      searchSolo({ artist: name }).then((results) => ({ results }), () => null),
    ])
    const seen = new Set<number>()
    for (const page of pages)
      for (const r of page?.results ?? []) {
        if (seen.has(r.id)) continue
        seen.add(r.id)
        const { artist, title } = splitTitle(r.title)
        if (!creditedArtists(artist).includes(main.title.replace(/\*$/, '').toLocaleLowerCase())) continue
        if (r.format?.includes('Unofficial Release')) continue
        const nt = norm(title)
        const hit = !rest || nt.includes(rest) || rest.includes(nt) || restWords.every((w) => nt.includes(w))
        if (hit) fromArtist.push(r)
      }
    // Without a title in the query, show their records newest first.
    if (!rest) fromArtist.sort((a, b) => Number(b.year ?? 0) - Number(a.year ?? 0))
  }

  // Merge and rank: exact title, then the recognised artist, then vinyl first.
  const all = new Map<number, SearchResult>()
  for (const r of [...fromArtist, ...(direct?.results ?? []), ...solo]) if (!all.has(r.id)) all.set(r.id, r)
  const score = (r: SearchResult) => {
    const { artist, title } = splitTitle(r.title)
    const nt = norm(title)
    const na = norm(artist)
    let s = 0
    if (nq === norm(artist + title) || nq === nt) s += 100
    else if (nq.includes(nt) && nt.length > 2) s += 60
    if (main && creditedArtists(artist).includes(main.title.replace(/\*$/, '').toLocaleLowerCase())) s += 40
    else if (na && nq.includes(na)) s += 20
    if (r.format?.includes('Vinyl')) s += 10
    if (r.format?.includes('Unofficial Release')) s -= 50
    return s
  }
  const order = [...all.values()]
  const rank = new Map(order.map((r, i) => [r.id, score(r) - i * 0.01])) // stable
  order.sort((a, b) => rank.get(b.id)! - rank.get(a.id)!)

  return { albums: order.slice(0, 30), artists: artists.slice(0, 3) }
}
