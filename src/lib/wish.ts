import { db, type Offer, type WishItem } from './db'

const newId = () => Math.random().toString(36).slice(2, 10)

/** All offers of a wish, including the single price/shop saved by older versions. */
export function offersOf(w: WishItem): Offer[] {
  if (w.offers) return w.offers
  if (w.price != null || w.shop) return [{ id: 'legacy', price: w.price, shop: w.shop, addedAt: w.addedAt }]
  return []
}

/** The cheapest offer with a price. */
export function bestOffer(w: WishItem): Offer | undefined {
  return offersOf(w)
    .filter((o) => o.price != null)
    .sort((a, b) => a.price! - b.price!)[0]
}

export const bestPrice = (w: WishItem) => bestOffer(w)?.price

async function save(w: WishItem, offers: Offer[]) {
  await db.wishlist.update(w.id, { offers, price: undefined, shop: undefined })
}

export const addOffer = (w: WishItem, o: Omit<Offer, 'id' | 'addedAt'>) => save(w, [...offersOf(w), { ...o, id: newId(), addedAt: Date.now() }])
export const updateOffer = (w: WishItem, id: string, patch: Partial<Offer>) => save(w, offersOf(w).map((o) => (o.id === id ? { ...o, ...patch } : o)))
export const removeOffer = (w: WishItem, id: string) => save(w, offersOf(w).filter((o) => o.id !== id))

export const isLink = (s?: string) => !!s && /^(https?:\/\/|www\.)\S+$/i.test(s.trim())
export const href = (s: string) => (/^https?:\/\//i.test(s.trim()) ? s.trim() : `https://${s.trim()}`)
export const toPrice = (s: string) => {
  const v = s.trim().replace(/\s|€/g, '').replace(',', '.')
  return v && !isNaN(Number(v)) ? Number(v) : undefined
}
