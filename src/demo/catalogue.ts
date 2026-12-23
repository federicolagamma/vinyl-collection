/*
 * Sample catalogue for the demo build. Artists, titles, years and labels are
 * real; every id, catalogue number, community count and price is made up.
 * Covers are generated SVGs (colour + initials): no image is downloaded.
 */
import { hashHue, initials } from '../lib/format'
import type { Kind } from '../lib/db'

export interface DemoArtist {
  id: number
  name: string
  genre: string
  style: string
  country: string
}

export interface DemoPressing {
  id: number
  country: string
  year: number
  label: string
  catno: string
  /** Discogs-style format descriptions, e.g. ["LP", "Album", "Reissue"]. */
  descriptions: string[]
  qty: number
  /** Free text, usually the vinyl colour. */
  text?: string
  have: number
  want: number
  lowest: number
  forSale: number
}

export interface DemoMaster {
  id: number
  artistId: number
  title: string
  year: number
  kind: Kind
  pressings: DemoPressing[]
}

const A = (id: number, name: string, genre: string, style: string, country: string): DemoArtist => ({ id, name, genre, style, country })

export const ARTISTS: DemoArtist[] = [
  A(1001, 'Pink Floyd', 'Rock', 'Prog Rock', 'UK'),
  A(1002, 'Radiohead', 'Electronic', 'Alternative Rock', 'UK'),
  A(1003, 'Fleetwood Mac', 'Rock', 'Soft Rock', 'US'),
  A(1004, 'Miles Davis', 'Jazz', 'Modal', 'US'),
  A(1005, 'Daft Punk', 'Electronic', 'French House', 'France'),
  A(1006, 'Kendrick Lamar', 'Hip Hop', 'Conscious', 'US'),
  A(1007, 'Amy Winehouse', 'Funk / Soul', 'Soul', 'UK'),
  A(1008, 'The Beatles', 'Rock', 'Pop Rock', 'UK'),
  A(1009, 'David Bowie', 'Rock', 'Glam', 'UK'),
  A(1010, 'Arctic Monkeys', 'Rock', 'Indie Rock', 'UK'),
  A(1011, 'Lauryn Hill', 'Hip Hop', 'Neo Soul', 'US'),
  A(1012, 'Nirvana', 'Rock', 'Grunge', 'US'),
  A(1013, 'Joni Mitchell', 'Folk, World, & Country', 'Folk Rock', 'US'),
  A(1014, 'Massive Attack', 'Electronic', 'Trip Hop', 'UK'),
  A(1015, 'Tame Impala', 'Rock', 'Psychedelic Rock', 'Australia'),
  A(1016, 'Marvin Gaye', 'Funk / Soul', 'Soul', 'US'),
  A(1017, 'Portishead', 'Electronic', 'Trip Hop', 'UK'),
  A(1018, 'Lucio Battisti', 'Pop', 'Prog Rock', 'Italy'),
  A(1019, 'Björk', 'Electronic', 'Art Pop', 'UK'),
]

/* Titles: [masterId, artistId, title, year, kind, original label, popularity 1–5] */
type Row = [number, number, string, number, Kind, string, number]
const ROWS: Row[] = [
  [2001, 1001, 'Meddle', 1971, 'album', 'Harvest', 3],
  [2002, 1001, 'The Dark Side Of The Moon', 1973, 'album', 'Harvest', 5],
  [2003, 1001, 'Wish You Were Here', 1975, 'album', 'Harvest', 5],
  [2004, 1001, 'Animals', 1977, 'album', 'Harvest', 4],
  [2005, 1001, 'The Wall', 1979, 'album', 'Harvest', 5],
  [2011, 1002, 'My Iron Lung', 1994, 'ep', 'Parlophone', 2],
  [2012, 1002, 'The Bends', 1995, 'album', 'Parlophone', 4],
  [2013, 1002, 'OK Computer', 1997, 'album', 'Parlophone', 5],
  [2014, 1002, 'Kid A', 2000, 'album', 'Parlophone', 4],
  [2015, 1002, 'In Rainbows', 2007, 'album', 'XL Recordings', 4],
  [2021, 1003, 'Rumours', 1977, 'album', 'Warner Bros. Records', 5],
  [2022, 1003, 'Tusk', 1979, 'album', 'Warner Bros. Records', 3],
  [2031, 1004, 'Kind Of Blue', 1959, 'album', 'Columbia', 5],
  [2032, 1004, 'Bitches Brew', 1970, 'album', 'Columbia', 4],
  [2041, 1005, 'Homework', 1997, 'album', 'Virgin', 4],
  [2042, 1005, 'Discovery', 2001, 'album', 'Virgin', 5],
  [2043, 1005, 'Random Access Memories', 2013, 'album', 'Columbia', 5],
  [2051, 1006, 'Good Kid, M.A.A.d City', 2012, 'album', 'Aftermath Entertainment', 4],
  [2052, 1006, 'To Pimp A Butterfly', 2015, 'album', 'Aftermath Entertainment', 5],
  [2053, 1006, 'DAMN.', 2017, 'album', 'Aftermath Entertainment', 4],
  [2061, 1007, 'Frank', 2003, 'album', 'Island Records', 3],
  [2062, 1007, 'Back To Black', 2006, 'album', 'Island Records', 5],
  [2071, 1008, 'Revolver', 1966, 'album', 'Parlophone', 5],
  [2072, 1008, "Sgt. Pepper's Lonely Hearts Club Band", 1967, 'album', 'Parlophone', 5],
  [2073, 1008, 'Abbey Road', 1969, 'album', 'Apple Records', 5],
  [2081, 1009, 'The Rise And Fall Of Ziggy Stardust And The Spiders From Mars', 1972, 'album', 'RCA Victor', 5],
  [2082, 1009, 'Low', 1977, 'album', 'RCA Victor', 3],
  [2083, 1009, 'Blackstar', 2016, 'album', 'ISO Records', 4],
  [2091, 1010, "Whatever People Say I Am, That's What I'm Not", 2006, 'album', 'Domino', 3],
  [2092, 1010, 'AM', 2013, 'album', 'Domino', 5],
  [2101, 1011, 'The Miseducation Of Lauryn Hill', 1998, 'album', 'Ruffhouse Records', 5],
  [2111, 1012, 'Nevermind', 1991, 'album', 'DGC', 5],
  [2112, 1012, 'Hormoaning', 1992, 'ep', 'DGC', 1],
  [2113, 1012, 'In Utero', 1993, 'album', 'DGC', 4],
  [2114, 1012, 'MTV Unplugged In New York', 1994, 'album', 'DGC', 4],
  [2121, 1013, 'Blue', 1971, 'album', 'Reprise Records', 4],
  [2122, 1013, 'Court And Spark', 1974, 'album', 'Asylum Records', 3],
  [2131, 1014, 'Blue Lines', 1991, 'album', 'Wild Bunch Records', 4],
  [2132, 1014, 'Mezzanine', 1998, 'album', 'Virgin', 4],
  [2141, 1015, 'Lonerism', 2012, 'album', 'Modular Recordings', 3],
  [2142, 1015, 'Currents', 2015, 'album', 'Interscope Records', 4],
  [2151, 1016, "What's Going On", 1971, 'album', 'Tamla', 5],
  [2161, 1017, 'Dummy', 1994, 'album', 'Go! Beat', 4],
  [2171, 1018, 'Il Mio Canto Libero', 1972, 'album', 'Numero Uno', 3],
  [2172, 1018, 'Anima Latina', 1974, 'album', 'Numero Uno', 3],
  [2181, 1019, 'Post', 1995, 'album', 'One Little Indian', 3],
  [2182, 1019, 'Homogenic', 1997, 'album', 'One Little Indian', 3],
]

const REISSUE_LABEL: Record<string, string> = {
  Harvest: 'Pink Floyd Records',
  Parlophone: 'XL Recordings',
  'Warner Bros. Records': 'Rhino Records',
  Columbia: 'Legacy',
  Virgin: 'Parlophone',
  'Island Records': 'Island Records',
  'Apple Records': 'Apple Records',
  'RCA Victor': 'Parlophone',
  DGC: 'Geffen Records',
  Tamla: 'Motown',
  'Numero Uno': 'Sony Music',
  'Go! Beat': 'Universal Music Group',
}

const COLOURS = ['Red Translucent', 'Clear', 'Blue Marbled', 'Yellow', 'White', 'Green', 'Orange', 'Purple Splatter']

/** A tiny deterministic random generator, so every visitor sees the same catalogue. */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function pressingsOf(r: Row, artist: DemoArtist): DemoPressing[] {
  const [mid, , title, year, kind, label, pop] = r
  const rnd = rng(mid)
  const code = title.replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase().padEnd(3, 'X')
  const media = kind === 'ep' ? ['12"', 'EP'] : ['LP', 'Album']
  const double = /Wall|Unplugged|Bitches|Random|Pimp|Blackstar|Sgt/.test(title) && kind === 'album' ? 2 : 1
  const out: DemoPressing[] = []
  const add = (p: Omit<DemoPressing, 'id' | 'qty'>) => out.push({ ...p, id: mid * 10 + out.length + 1, qty: double })
  const scale = [0, 400, 1500, 5000, 14000, 30000][pop]

  // The original pressing: scarcer and pricier the older it is.
  const age = Math.max(0, 2026 - year)
  add({
    country: artist.country,
    year,
    label,
    catno: `${code} ${1000 + Math.floor(rnd() * 8999)}`,
    descriptions: [...media],
    have: Math.round(scale * (0.15 + rnd() * 0.3)),
    want: Math.round(scale * (0.3 + rnd() * 0.6)),
    lowest: Math.round((14 + age * (0.6 + rnd() * 1.4) + pop * 4) * 100) / 100,
    forSale: Math.round(5 + rnd() * 120),
  })
  // A US or European release of the same year for older records.
  if (year < 2000) {
    const country = artist.country === 'US' ? 'Europe' : 'US'
    add({
      country,
      year,
      label,
      catno: `${code}-${100 + Math.floor(rnd() * 899)}`,
      descriptions: [...media],
      have: Math.round(scale * (0.1 + rnd() * 0.2)),
      want: Math.round(scale * (0.1 + rnd() * 0.2)),
      lowest: Math.round((10 + age * (0.3 + rnd() * 0.6)) * 100) / 100,
      forSale: Math.round(3 + rnd() * 60),
    })
  }
  // A modern 180 g reissue that everybody owns.
  add({
    country: 'Europe',
    year: Math.max(year + 1, 2014 + Math.floor(rnd() * 10)),
    label: REISSUE_LABEL[label] ?? label,
    catno: `${code}LP${Math.floor(rnd() * 90) + 10}`,
    descriptions: [...media, 'Reissue', 'Remastered'],
    text: '180 Gram',
    have: Math.round(scale * (0.8 + rnd() * 0.8)),
    want: Math.round(scale * (0.1 + rnd() * 0.2)),
    lowest: Math.round((19 + rnd() * 14 + double * 6) * 100) / 100,
    forSale: Math.round(40 + rnd() * 400),
  })
  // A limited coloured edition for the popular ones.
  if (pop >= 3) {
    add({
      country: rnd() > 0.5 ? 'UK' : 'US',
      year: 2016 + Math.floor(rnd() * 9),
      label: REISSUE_LABEL[label] ?? label,
      catno: `${code}LPX${Math.floor(rnd() * 900) + 100}`,
      descriptions: [...media, 'Limited Edition', 'Reissue', ...(rnd() > 0.6 ? ['Numbered'] : [])],
      text: COLOURS[Math.floor(rnd() * COLOURS.length)],
      have: Math.round(80 + rnd() * scale * 0.06),
      want: Math.round(120 + rnd() * scale * 0.1),
      lowest: Math.round((35 + rnd() * 60) * 100) / 100,
      forSale: Math.round(1 + rnd() * 25),
    })
  }
  return out
}

const artistById = new Map(ARTISTS.map((a) => [a.id, a]))

export const MASTERS: DemoMaster[] = ROWS.map((r) => ({
  id: r[0],
  artistId: r[1],
  title: r[2],
  year: r[3],
  kind: r[4],
  pressings: pressingsOf(r, artistById.get(r[1])!),
}))

export const getDemoArtist = (id: number) => artistById.get(id)
const masterById = new Map(MASTERS.map((m) => [m.id, m]))
export const getDemoMaster = (id: number) => masterById.get(id)
const pressingById = new Map(MASTERS.flatMap((m) => m.pressings.map((p) => [p.id, { master: m, pressing: p }] as const)))
export const getDemoPressing = (id: number) => pressingById.get(id)

/* ---------- Generated covers ---------- */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const svgUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
const coverCache = new Map<string, string>()

/** Square placeholder sleeve: two-tone colour from the title, big initials, artist name. */
export function coverFor(title: string, artist: string, variant = '') {
  const k = `${title}|${artist}|${variant}`
  const hit = coverCache.get(k)
  if (hit) return hit
  const hue = (hashHue(artist + title) + hashHue(variant) * (variant ? 1 : 0)) % 360
  const name = artist.length > 26 ? `${artist.slice(0, 25)}…` : artist
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 55% 46%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360} 50% 18%)"/></linearGradient></defs>` +
    `<rect width="300" height="300" fill="url(#g)"/>` +
    `<circle cx="232" cy="68" r="96" fill="hsl(${(hue + 180) % 360} 60% 60%)" opacity=".18"/>` +
    `<text x="24" y="226" font-family="Georgia, 'Times New Roman', serif" font-size="96" fill="#fff" fill-opacity=".92">${esc(initials(title) || '♪')}</text>` +
    `<text x="26" y="266" font-family="Helvetica, Arial, sans-serif" font-size="15" letter-spacing="2" fill="#fff" fill-opacity=".7">${esc(name.toUpperCase())}</text>` +
    `</svg>`
  const uri = svgUri(svg)
  coverCache.set(k, uri)
  return uri
}

/** Round placeholder portrait for an artist. */
export function portraitFor(name: string) {
  const hue = hashHue(name)
  return svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">` +
      `<rect width="300" height="300" fill="hsl(${hue} 30% 26%)"/>` +
      `<text x="150" y="182" text-anchor="middle" font-family="Georgia, serif" font-size="110" fill="#fff" fill-opacity=".85">${esc(initials(name))}</text>` +
      `</svg>`,
  )
}
