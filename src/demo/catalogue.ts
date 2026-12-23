/*
 * Sample catalogue for the demo build. Artists, titles, years and labels are
 * real; every id, catalogue number, community count and price is made up.
 * Cover art ships with the demo (src/demo/covers/<masterId>.jpg, from the
 * Cover Art Archive), so nothing is downloaded at run time; a title without
 * one falls back to a generated sleeve.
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
  A(1001, 'Kendrick Lamar', 'Hip Hop', 'Conscious', 'US'),
  A(1002, 'Nas', 'Hip Hop', 'Boom Bap', 'US'),
  A(1003, 'The Notorious B.I.G.', 'Hip Hop', 'Hardcore Hip-Hop', 'US'),
  A(1004, 'A Tribe Called Quest', 'Hip Hop', 'Jazzy Hip-Hop', 'US'),
  A(1005, 'Wu-Tang Clan', 'Hip Hop', 'Hardcore Hip-Hop', 'US'),
  A(1006, 'OutKast', 'Hip Hop', 'Conscious', 'US'),
  A(1007, 'MF DOOM', 'Hip Hop', 'Abstract', 'US'),
  A(1008, 'Tyler, The Creator', 'Hip Hop', 'Abstract', 'US'),
  A(1009, 'Mac Miller', 'Hip Hop', 'Conscious', 'US'),
  A(1010, 'J Dilla', 'Hip Hop', 'Instrumental', 'US'),
  A(1011, 'Lauryn Hill', 'Hip Hop', 'Neo Soul', 'US'),
  A(1012, 'Marracash', 'Hip Hop', 'Conscious', 'Italy'),
  A(1013, 'Guè', 'Hip Hop', 'Gangsta', 'Italy'),
  A(1014, 'Club Dogo', 'Hip Hop', 'Hardcore Hip-Hop', 'Italy'),
  A(1015, 'Fabri Fibra', 'Hip Hop', 'Hardcore Hip-Hop', 'Italy'),
  A(1016, 'Salmo', 'Hip Hop', 'Hardcore Hip-Hop', 'Italy'),
  A(1017, 'Sfera Ebbasta', 'Hip Hop', 'Trap', 'Italy'),
  A(1018, 'Lazza', 'Hip Hop', 'Trap', 'Italy'),
  A(1019, 'Sangue Misto', 'Hip Hop', 'Boom Bap', 'Italy'),
  A(1020, 'Noyz Narcos', 'Hip Hop', 'Horrorcore', 'Italy'),
  A(1021, 'Night Skinny', 'Hip Hop', 'Trap', 'Italy'),
  A(1022, 'Geolier', 'Hip Hop', 'Trap', 'Italy'),
]

/* Titles: [masterId, artistId, title, year, kind, original label, popularity 1–5] */
type Row = [number, number, string, number, Kind, string, number]
const ROWS: Row[] = [
  [2001, 1001, 'Section.80', 2011, 'album', 'Top Dawg Entertainment', 3],
  [2002, 1001, 'Good Kid, M.A.A.d City', 2012, 'album', 'Aftermath Entertainment', 5],
  [2003, 1001, 'To Pimp A Butterfly', 2015, 'album', 'Aftermath Entertainment', 5],
  [2004, 1001, 'DAMN.', 2017, 'album', 'Aftermath Entertainment', 4],
  [2005, 1001, 'GNX', 2024, 'album', 'Interscope Records', 4],
  [2011, 1002, 'Illmatic', 1994, 'album', 'Columbia', 5],
  [2012, 1002, 'It Was Written', 1996, 'album', 'Columbia', 3],
  [2013, 1002, 'Stillmatic', 2001, 'album', 'Columbia', 3],
  [2021, 1003, 'Ready To Die', 1994, 'album', 'Bad Boy Entertainment', 5],
  [2022, 1003, 'Life After Death', 1997, 'album', 'Bad Boy Entertainment', 4],
  [2031, 1004, 'The Low End Theory', 1991, 'album', 'Jive', 4],
  [2032, 1004, 'Midnight Marauders', 1993, 'album', 'Jive', 4],
  [2041, 1005, 'Enter The Wu-Tang (36 Chambers)', 1993, 'album', 'Loud Records', 5],
  [2051, 1006, 'ATLiens', 1996, 'album', 'LaFace Records', 3],
  [2052, 1006, 'Aquemini', 1998, 'album', 'LaFace Records', 4],
  [2053, 1006, 'Stankonia', 2000, 'album', 'LaFace Records', 4],
  [2061, 1007, 'Operation: Doomsday', 1999, 'album', "Fondle 'Em", 3],
  [2062, 1007, 'MM..FOOD', 2004, 'album', 'Rhymesayers Entertainment', 4],
  [2071, 1008, 'Flower Boy', 2017, 'album', 'Columbia', 4],
  [2072, 1008, 'IGOR', 2019, 'album', 'Columbia', 5],
  [2073, 1008, 'Call Me If You Get Lost', 2021, 'album', 'Columbia', 4],
  [2081, 1009, 'Swimming', 2018, 'album', 'Warner Bros. Records', 4],
  [2082, 1009, 'Circles', 2020, 'album', 'Warner Records', 4],
  [2091, 1010, 'Donuts', 2006, 'album', 'Stones Throw Records', 4],
  [2101, 1011, 'The Miseducation Of Lauryn Hill', 1998, 'album', 'Ruffhouse Records', 5],
  [2111, 1012, 'Marracash', 2008, 'album', 'Universal', 2],
  [2112, 1012, 'King Del Rap', 2011, 'album', 'Universal', 2],
  [2113, 1012, 'Persona', 2019, 'album', 'Island Records', 3],
  [2114, 1012, 'Noi, Loro, Gli Altri', 2021, 'album', 'Island Records', 3],
  [2115, 1012, 'È Finita La Pace', 2024, 'album', 'Island Records', 3],
  [2121, 1013, "Il Ragazzo D'Oro", 2011, 'album', 'Universal', 2],
  [2122, 1013, 'Vero', 2015, 'album', 'Def Jam Recordings', 2],
  [2123, 1013, 'Madreperla', 2023, 'album', 'Island Records', 3],
  [2131, 1014, 'Mi Fist', 2003, 'album', 'Vibrarecords', 2],
  [2132, 1014, 'Penna Capitale', 2006, 'album', 'Vibrarecords', 2],
  [2133, 1014, 'Club Dogo', 2024, 'album', 'Island Records', 2],
  [2141, 1015, 'Mr. Simpatia', 2004, 'album', 'Vibrarecords', 2],
  [2142, 1015, 'Tradimento', 2006, 'album', 'Universal', 2],
  [2151, 1016, 'Hellvisback', 2016, 'album', 'Sony Music', 2],
  [2152, 1016, 'Playlist', 2018, 'album', 'Epic', 3],
  [2161, 1017, 'Sfera Ebbasta', 2016, 'album', 'Def Jam Recordings', 2],
  [2162, 1017, 'Rockstar', 2018, 'album', 'Def Jam Recordings', 3],
  [2171, 1018, 'Re Mida', 2019, 'album', 'Island Records', 2],
  [2172, 1018, 'Sirio', 2022, 'album', 'Island Records', 3],
  [2181, 1019, 'SxM', 1994, 'album', 'Crime Squad', 2],
  [2191, 1020, 'Enemy', 2018, 'album', 'Universal', 2],
  [2201, 1021, 'Mattoni', 2019, 'album', 'Island Records', 2],
  [2211, 1022, 'Il Coraggio Dei Bambini', 2023, 'album', 'Columbia', 3],
]

const REISSUE_LABEL: Record<string, string> = {
  'Top Dawg Entertainment': 'Top Dawg Entertainment',
  'Aftermath Entertainment': 'Interscope Records',
  Columbia: 'Legacy',
  'Bad Boy Entertainment': 'Bad Boy Records',
  Jive: 'Legacy',
  'Loud Records': 'Legacy',
  'LaFace Records': 'Legacy',
  "Fondle 'Em": 'Metalface Records',
  'Ruffhouse Records': 'Columbia',
  Universal: 'Universal Music Italia',
  Vibrarecords: 'Universal Music Italia',
  'Def Jam Recordings': 'Island Records',
  'Sony Music': 'Epic',
  'Crime Squad': 'Universal Music Italia',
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
  const double = /Butterfly|Life After|Aquemini|Stankonia|Doomsday|MM\.\.FOOD|Swimming|Donuts|Miseducation|Persona|Noi, Loro/.test(title) && kind === 'album' ? 2 : 1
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

/* ---------- Covers ---------- */

/** Bundled cover art, by master id. Only the demo build imports this module. */
const ART = import.meta.glob<string>('./covers/*.jpg', { eager: true, query: '?url', import: 'default' })
const artFor = (masterId: number) => ART[`./covers/${masterId}.jpg`]

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const svgUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
const coverCache = new Map<string, string>()

/** The real sleeve of a sample title, or a generated one when the demo has none. */
export const sleeveFor = (m: DemoMaster, artist: string) => artFor(m.id) ?? coverFor(m.title, artist)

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
