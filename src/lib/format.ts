import type { Kind } from './db'

/** Locale for every date, number and currency shown in the UI. */
export const LOCALE = 'en-GB'

/** Discogs disambiguates homonyms with "(2)" and marks name variations with "*". */
export const cleanName = (n: string) => n.replace(/\s\(\d+\)$/, '').replace(/\*$/, '').trim()

/** Search results are titled "Artist - Title". */
export function splitTitle(full: string) {
  const i = full.indexOf(' - ')
  if (i < 0) return { artist: '', title: full }
  return { artist: full.slice(0, i), title: full.slice(i + 3) }
}

export function kindOf(formats: string[] = []): Kind | null {
  const f = new Set(formats)
  if (f.has('Unofficial Release')) return null
  if (f.has('Compilation') || f.has('Box Set')) return 'comp'
  if (f.has('Album')) return 'album'
  if (f.has('Mini-Album') || f.has('EP')) return 'ep'
  if (f.has('Single') || f.has('Maxi-Single') || f.has('7"')) return 'single'
  return 'other'
}

export const KIND_LABEL: Record<Kind, string> = {
  album: 'Album',
  ep: 'EP',
  single: 'Singles',
  comp: 'Compilations',
  other: 'Other',
}

const NOTABLE: Record<string, string> = {
  Autographed: 'Signed',
  'Limited Edition': 'Limited',
  Numbered: 'Numbered',
  'Picture Disc': 'Picture disc',
  'Deluxe Edition': 'Deluxe',
  'Special Edition': 'Special',
  'Club Edition': 'Club',
  'Record Store Day': 'RSD',
  'Test Pressing': 'Test pressing',
  'White Label': 'White label',
  'Box Set': 'Box set',
  Promo: 'Promo',
  Reissue: 'Reissue',
  Remastered: 'Remastered',
  Repress: 'Repress',
  'Half-Speed Mastered': 'Half-speed',
  Misprint: 'Misprint',
  Shape: 'Shaped',
}

const STRONG = new Set(['Signed', 'Limited', 'Numbered', 'Picture disc', 'Deluxe', 'Special', 'RSD', 'Test pressing', 'Club', 'Shaped'])

/** Turn "2×LP, Album, Limited Edition, Reissue" into readable badges. */
export function badgesFromFormat(format = '', extra = '') {
  const parts = `${format}, ${extra}`.split(',').map((s) => s.trim())
  const out: { label: string; strong: boolean }[] = []
  for (const p of parts) {
    const label = NOTABLE[p]
    if (label && !out.some((b) => b.label === label)) out.push({ label, strong: STRONG.has(label) })
  }
  return out.sort((a, b) => Number(b.strong) - Number(a.strong))
}

/** Media size from the format string, e.g. "2×LP", "7\"". */
export function mediaOf(format = '') {
  const first = format.split(',')[0]?.trim() ?? ''
  return first || 'LP'
}

const COLORS: [RegExp, string][] = [
  [/clear|transparent|crystal/i, 'rgba(230,236,240,.55)'],
  [/splatter|marble|swirl|galaxy|smoke/i, 'conic-gradient(#ff7a3d,#7fb8ff,#ffd166,#ff7a3d)'],
  [/red|crimson|scarlet|rosso/i, '#c8262c'],
  [/orange|arancio/i, '#e8732a'],
  [/yellow|gold|giallo|mustard/i, '#e3b53b'],
  [/green|verde|olive|mint/i, '#3f9b5b'],
  [/blue|navy|cyan|azure|blu/i, '#2d64c8'],
  [/purple|violet|lilac|lavender|viola/i, '#7a4bc2'],
  [/pink|magenta|rosa/i, '#e05a9c'],
  [/white|bianco|bone|cream/i, '#e9e4dc'],
  [/silver|grey|gray|grigio/i, '#9aa0a6'],
  [/brown|bronze|coke bottle/i, '#7a5236'],
]

/** Best guess of the record's colour from Discogs' free-text format field. */
export function vinylColor(text?: string): string | undefined {
  if (!text) return undefined
  for (const [re, c] of COLORS) if (re.test(text)) return c
  return undefined
}

export function hashHue(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h % 360
}

export const initials = (s: string) =>
  s
    .replace(/^the\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

/** Sort key that ignores a leading "The". */
export const sortKey = (name: string) => name.replace(/^the\s+/i, '').toLocaleLowerCase(LOCALE)

export const firstLetter = (name: string) => {
  const c = sortKey(name).charAt(0).toUpperCase()
  return /[A-Z]/.test(c) ? c : '#'
}

export const euro = (n?: number) => (n == null ? '' : n.toLocaleString(LOCALE, { style: 'currency', currency: 'EUR' }))

/** "https://www.ebay.it/itm/123" → "ebay.it"; plain text stays as it is. */
export const shopLabel = (s: string) => {
  const t = s.trim()
  if (!/^(https?:\/\/|www\.)/i.test(t)) return t
  try {
    return new URL(/^https?:/i.test(t) ? t : `https://${t}`).hostname.replace(/^www\./, '')
  } catch {
    return t
  }
}
