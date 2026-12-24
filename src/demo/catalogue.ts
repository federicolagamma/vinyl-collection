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
  A(1001, '22simba', 'Hip Hop', 'Trap', 'Italy'),
  A(1002, 'Lazza', 'Hip Hop', 'Trap', 'Italy'),
  A(1003, 'Sfera Ebbasta', 'Hip Hop', 'Trap', 'Italy'),
  A(1004, 'Shiva', 'Hip Hop', 'Trap', 'Italy'),
  A(1005, 'Tony Boy', 'Hip Hop', 'Trap', 'Italy'),
  A(1006, 'Drake', 'Hip Hop', 'Pop Rap', 'Canada'),
  A(1007, 'Polo G', 'Hip Hop', 'Drill', 'US'),
  A(1008, 'Lil Baby', 'Hip Hop', 'Trap', 'US'),
  A(1009, 'XXXTentacion', 'Hip Hop', 'Cloud Rap', 'US'),
  A(1010, '21 Savage', 'Hip Hop', 'Trap', 'US'),
  A(1011, 'Gunna', 'Hip Hop', 'Trap', 'US'),
  A(1012, 'Migos', 'Hip Hop', 'Trap', 'US'),
  A(1013, 'Future', 'Hip Hop', 'Trap', 'US'),
]

/* Titles: [masterId, artistId, title, year, kind, original label, popularity 1–5] */
type Row = [number, number, string, number, Kind, string, number]
const ROWS: Row[] = [
  [2001, 1001, 'Isolamento Di Gruppo', 2024, 'ep', 'Warner Music Italy', 1],
  [2002, 1001, 'La Cura', 2025, 'album', 'Universal Music', 2],
  [2003, 1001, 'Miria', 2026, 'album', 'Universal Music', 2],
  [2011, 1002, 'Zzala', 2017, 'album', 'Epic', 2],
  [2012, 1002, 'Re Mida', 2019, 'album', '333 Mob', 3],
  [2013, 1002, 'Sirio', 2022, 'album', 'Island Records', 4],
  [2014, 1002, 'Locura', 2024, 'album', 'Island Records', 3],
  [2021, 1003, 'XDVR', 2015, 'album', 'Roccia Music', 2],
  [2022, 1003, 'Sfera Ebbasta', 2016, 'album', 'Def Jam Recordings', 2],
  [2023, 1003, 'Rockstar', 2018, 'album', 'Def Jam Recordings', 4],
  [2024, 1003, 'Famoso', 2020, 'album', 'Island Records', 3],
  [2025, 1003, 'X2VR', 2023, 'album', 'Island Records', 3],
  [2031, 1004, 'Dolce Vita', 2021, 'album', 'Sony Music', 2],
  [2032, 1004, 'Milano Demons', 2022, 'album', 'Sony Music', 3],
  [2033, 1004, 'Milano Angels', 2024, 'album', 'Sony Music', 2],
  [2034, 1004, 'Vangelo', 2026, 'album', 'Milano Ovest', 2],
  [2041, 1005, 'Umile', 2023, 'album', 'Atlantic', 2],
  [2042, 1005, 'Nostalgia', 2024, 'album', 'Atlantic', 2],
  [2043, 1005, 'Uforia', 2025, 'album', 'Atlantic', 2],
  [2051, 1006, 'Take Care', 2011, 'album', 'Cash Money Records', 5],
  [2052, 1006, 'Nothing Was The Same', 2013, 'album', 'Cash Money Records', 4],
  [2053, 1006, 'Views', 2016, 'album', 'Cash Money Records', 4],
  [2054, 1006, 'Scorpion', 2018, 'album', 'Cash Money Records', 4],
  [2055, 1006, 'Certified Lover Boy', 2021, 'album', 'OVO Sound', 3],
  [2056, 1006, 'For All The Dogs', 2023, 'album', 'OVO Sound', 3],
  [2061, 1007, 'Die A Legend', 2019, 'album', 'Columbia', 3],
  [2062, 1007, 'The Goat', 2020, 'album', 'Columbia', 3],
  [2063, 1007, 'Hall Of Fame', 2021, 'album', 'Columbia', 3],
  [2071, 1008, 'Harder Than Ever', 2018, 'album', 'Quality Control Music', 3],
  [2072, 1008, 'My Turn', 2020, 'album', 'Quality Control Music', 4],
  [2073, 1008, "It's Only Me", 2022, 'album', 'Quality Control Music', 3],
  [2081, 1009, '17', 2017, 'album', 'Bad Vibes Forever', 4],
  [2082, 1009, '?', 2018, 'album', 'Bad Vibes Forever', 5],
  [2083, 1009, 'Skins', 2018, 'album', 'Bad Vibes Forever', 3],
  [2091, 1010, 'Issa Album', 2017, 'album', 'Slaughter Gang', 3],
  [2092, 1010, 'I Am > I Was', 2018, 'album', 'Slaughter Gang', 4],
  [2093, 1010, 'Savage Mode II', 2020, 'album', 'Slaughter Gang', 4],
  [2094, 1010, 'American Dream', 2024, 'album', 'Slaughter Gang', 3],
  [2101, 1011, 'Drip Or Drown 2', 2019, 'album', '300 Entertainment', 3],
  [2102, 1011, 'Wunna', 2020, 'album', '300 Entertainment', 3],
  [2103, 1011, 'DS4Ever', 2022, 'album', '300 Entertainment', 3],
  [2104, 1011, 'A Gift & A Curse', 2023, 'album', 'YSL Records', 2],
  [2111, 1012, 'Culture', 2017, 'album', 'Quality Control Music', 4],
  [2112, 1012, 'Culture II', 2018, 'album', 'Quality Control Music', 3],
  [2113, 1012, 'Culture III', 2021, 'album', 'Quality Control Music', 2],
  [2121, 1013, 'DS2', 2015, 'album', 'Epic', 4],
  [2122, 1013, 'HNDRXX', 2017, 'album', 'Epic', 3],
  [2123, 1013, 'I Never Liked You', 2022, 'album', 'Epic', 3],
  [2124, 1013, "We Don't Trust You", 2024, 'album', 'Freebandz', 3],
]

const REISSUE_LABEL: Record<string, string> = {
  'Universal Music': 'Universal Music Italia',
  '333 Mob': 'Island Records',
  'Roccia Music': 'Island Records',
  'Def Jam Recordings': 'Island Records',
  'Milano Ovest': 'Sony Music',
  Atlantic: 'Warner Music Italy',
  'Cash Money Records': 'Republic Records',
  'OVO Sound': 'Republic Records',
  'Quality Control Music': 'Motown',
  'Bad Vibes Forever': 'Empire',
  'Slaughter Gang': 'Epic',
  'YSL Records': '300 Entertainment',
  Freebandz: 'Republic Records',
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
  const double = /^(Take Care|Nothing Was The Same|Views|Scorpion|Certified Lover Boy|For All The Dogs|Sirio|Locura|Culture( II)?|DS2|HNDRXX|We Don't Trust You)$/.test(title) && kind === 'album' ? 2 : 1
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
    year: Math.min(2026, Math.max(year + 1, 2014 + Math.floor(rnd() * 10))),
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
      year: Math.max(year, 2016 + Math.floor(rnd() * 9)),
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
