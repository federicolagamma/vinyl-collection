import { db, getSetting, setSetting, type Priority, type WishItem } from './db'
import { supabase } from './cloud'
import { offersOf } from './wish'

/** How the owner's link is set up. Kept locally and in the cloud as "setting:share". */
export interface ShareSettings {
  id: string
  /** Shown as "…'s wishlist". */
  name?: string
  dreams: boolean
  notes: boolean
}

export interface SharedOffer {
  price?: number
  shop?: string
  note?: string
}

export interface SharedItem {
  id: string
  title: string
  artist: string
  year?: number
  cover?: string
  /** Wanted pressing, e.g. "Red Translucent" or "Parlophone · UK · 2000". */
  version?: string
  priority: Priority
  dream?: boolean
  offers: SharedOffer[]
  notes?: string
  masterId: number
  releaseId?: number
}

export interface SharedList {
  v: 1
  name?: string
  items: SharedItem[]
  updated_at?: string
}

const slug = () => {
  const a = crypto.getRandomValues(new Uint8Array(18))
  const chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(a, (b) => chars[b % chars.length]).join('')
}

export const shareUrl = (id: string) => `${location.origin}/s/${id}`

export const getShare = () => getSetting<ShareSettings | undefined>('share', undefined)

function snapshot(wish: WishItem[], s: ShareSettings): SharedList {
  const items = wish
    .filter((w) => s.dreams || !w.dream)
    .map<SharedItem>((w) => ({
      id: w.id,
      title: w.title,
      artist: w.artistName,
      year: w.year,
      cover: w.cover,
      version: w.variant ? w.variant.colorText || [w.variant.label, w.variant.country, w.variant.year].filter(Boolean).join(' · ') : undefined,
      priority: w.priority,
      dream: w.dream || undefined,
      offers: offersOf(w).map((o) => ({ price: o.price, shop: o.shop, note: s.notes ? o.note : undefined })),
      notes: s.notes ? w.notes : undefined,
      masterId: w.masterId,
      releaseId: w.variant?.releaseId,
    }))
  return { v: 1, name: s.name?.trim() || undefined, items }
}

let lastSent = ''

/** Send the current wishlist to the link, if there is one and something changed. */
export async function publishShare(force = false) {
  if (!supabase) return
  const s = await getShare()
  if (!s) return
  const data = snapshot(await db.wishlist.toArray(), s)
  const key = s.id + JSON.stringify(data)
  if (!force && key === lastSent) return
  const { error } = await supabase.from('shares').upsert({ id: s.id, data, updated_at: new Date().toISOString() })
  if (error) throw friendly(error)
  lastSent = key
}

async function saveSettings(s: ShareSettings | undefined) {
  await setSetting('share', s)
  if (!supabase) return
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) return
  await supabase.from('items').upsert({ user_id: uid, id: 'setting:share', kind: 'setting', data: s ?? null, deleted: !s, client_updated_at: Date.now() }, { onConflict: 'user_id,id' })
}

export async function createShare(opts: Omit<ShareSettings, 'id'>) {
  const s: ShareSettings = { id: slug(), ...opts }
  await setSetting('share', s)
  try {
    await publishShare(true)
  } catch (e) {
    await setSetting('share', undefined)
    throw e
  }
  await saveSettings(s)
  return s
}

export async function updateShare(patch: Partial<Omit<ShareSettings, 'id'>>) {
  const s = await getShare()
  if (!s) return
  await saveSettings({ ...s, ...patch })
  await publishShare(true)
}

/** Turn the link off: whoever has it sees nothing any more. */
export async function stopShare() {
  const s = await getShare()
  if (!s) return
  if (supabase) {
    const { error } = await supabase.from('shares').delete().eq('id', s.id)
    if (error) throw friendly(error)
  }
  lastSent = ''
  await saveSettings(undefined)
}

/** Read a shared list. Works without signing in. */
export async function fetchShare(id: string): Promise<SharedList | null> {
  if (!supabase) throw new Error('Sharing isn’t available.')
  const { data, error } = await supabase.rpc('get_share', { share_id: id })
  if (error) throw friendly(error)
  return (data as SharedList | null) ?? null
}

function friendly(e: { message: string; code?: string }) {
  if (e.code === 'PGRST205' || e.code === 'PGRST202' || e.code === '42P01' || /could not find the (table|function)/i.test(e.message))
    return new Error('Sharing isn’t set up on Supabase yet: run supabase/share.sql in the SQL Editor.')
  return new Error(e.message)
}
