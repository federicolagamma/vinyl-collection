import type { RecordItem } from './db'
import { LOCALE } from './format'

export type Tier = 0 | 1 | 2 | 3

export const TIERS: Record<Tier, { label: string; hint: string; color: string }> = {
  3: { label: 'Legendary', hint: 'fewer than 150 collectors', color: '#ffd9b8' },
  2: { label: 'Rare', hint: 'fewer than 750', color: '#ffa66b' },
  1: { label: 'Uncommon', hint: 'fewer than 3,000', color: '#e0662c' },
  0: { label: 'Common', hint: 'widely owned', color: '#8a3d1b' },
}

/**
 * Rarity of the exact pressing, from how many Discogs users own it.
 * A signature or a numbered / test pressing pushes it up one step.
 * undefined when we don't know the pressing.
 */
export function rarity(r: RecordItem): Tier | undefined {
  if (!r.variant || r.have == null) return undefined
  let t: number = r.have < 150 ? 3 : r.have < 750 ? 2 : r.have < 3000 ? 1 : 0
  const f = r.variant.format ?? ''
  if (r.autographed) t++
  if (/Numbered|Test Pressing/.test(f)) t++
  return Math.min(3, t) as Tier
}

/** Lots of people looking for it compared with how many have it. */
export const sought = (r: RecordItem) => r.have != null && r.want != null && r.want > r.have * 1.5 && r.want > 50

export const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString(LOCALE, { maximumFractionDigits: 1 })}k` : String(n))
