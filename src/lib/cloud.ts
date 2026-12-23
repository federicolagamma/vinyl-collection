import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { db, getSetting, markFromCloud, onLocalChange, setSetting, type RecordItem, type WishItem } from './db'
import { setToken } from './discogs'
import { publishShare } from './share'
import { ensureArtist } from './store'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Cloud is on when the build has a Supabase project configured (never in the demo). */
export const cloudEnabled = !__DEMO__ && !!(url && key)
/** Never created in the demo build, which has no backend. */
export const supabase = !__DEMO__ && url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null

/* ---------- Session ---------- */

export function useSession() {
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({ session: null, loading: cloudEnabled })
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }))
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setState({ session, loading: false }))
    return () => data.subscription.unsubscribe()
  }, [])
  return state
}

/** Email + password. No email is ever sent; only users created in the Supabase dashboard exist. */
export async function signIn(email: string, password: string) {
  const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error(/invalid login credentials/i.test(error.message) ? 'Wrong email or password.' : /not confirmed/i.test(error.message) ? 'User not confirmed: in Supabase, tick “Auto Confirm User”.' : error.message)
}

/** Send what's left, then wipe this device so nothing stays behind. */
export async function signOut() {
  await sync().catch(() => {})
  await db.transaction('rw', [db.records, db.wishlist, db.artists, db.tombstones, db.settings], async (tx) => {
    markFromCloud(tx)
    await Promise.all([db.records.clear(), db.wishlist.clear(), db.artists.clear(), db.tombstones.clear(), db.settings.clear()])
  })
  setToken('')
  await supabase!.auth.signOut()
}

/* ---------- Sync status (for the UI) ---------- */

type Status = { state: 'idle' | 'syncing' | 'error' | 'offline'; last?: number; error?: string }
let status: Status = { state: 'idle' }
const subs = new Set<() => void>()
const setStatus = (s: Partial<Status>) => {
  status = { ...status, ...s }
  subs.forEach((f) => f())
}
export const useSyncStatus = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => status,
  )

/* ---------- Sync ---------- */

type Row = { user_id: string; id: string; kind: 'record' | 'wish' | 'setting'; data: unknown; deleted: boolean; client_updated_at: number; updated_at?: string }

let running = false
let again = false

export async function sync() {
  if (!supabase) return
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) return
  if (running) {
    again = true
    return
  }
  if (!navigator.onLine) return setStatus({ state: 'offline' })
  running = true
  setStatus({ state: 'syncing', error: undefined })
  try {
    await push(uid)
    await pull(uid)
    await publishShare().catch(() => {}) // the shared link follows the wishlist
    const last = Date.now()
    await setSetting('cloud.lastSync', last)
    setStatus({ state: 'idle', last })
  } catch (e) {
    setStatus({ state: navigator.onLine ? 'error' : 'offline', error: (e as Error).message })
  } finally {
    running = false
    if (again) {
      again = false
      void sync()
    }
  }
}

async function push(uid: string) {
  const since = await getSetting('cloud.pushedAt', 0)
  const [recs, wish, tombs] = await Promise.all([db.records.where('updatedAt').above(since).toArray(), db.wishlist.where('updatedAt').above(since).toArray(), db.tombstones.toArray()])
  const rows: Row[] = []
  let max = since

  for (const r of recs) {
    let photoPath = r.photoPath
    if (r.photo && !photoPath) {
      photoPath = `${uid}/${r.id}`
      const { error } = await supabase!.storage.from('photos').upload(photoPath, r.photo, { upsert: true, contentType: r.photo.type || 'image/jpeg' })
      if (error) throw error
      await db.transaction('rw', db.records, async (tx) => {
        markFromCloud(tx)
        await db.records.update(r.id, { photoPath })
      })
    }
    const { photo: _photo, ...data } = r
    rows.push({ user_id: uid, id: r.id, kind: 'record', data: { ...data, photoPath }, deleted: false, client_updated_at: r.updatedAt ?? 0 })
    max = Math.max(max, r.updatedAt ?? 0)
  }
  for (const w of wish) {
    rows.push({ user_id: uid, id: w.id, kind: 'wish', data: w, deleted: false, client_updated_at: w.updatedAt ?? 0 })
    max = Math.max(max, w.updatedAt ?? 0)
  }
  const sentTombs: string[] = []
  for (const t of tombs) {
    const back = t.kind === 'record' ? await db.records.get(t.id) : await db.wishlist.get(t.id)
    sentTombs.push(t.id)
    if (back) continue // deleted then restored
    rows.push({ user_id: uid, id: t.id, kind: t.kind, data: null, deleted: true, client_updated_at: t.ts })
    if (t.kind === 'record') await supabase!.storage.from('photos').remove([`${uid}/${t.id}`])
  }

  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase!.from('items').upsert(rows.slice(i, i + 200), { onConflict: 'user_id,id' })
    if (error) throw error
  }
  await setSetting('cloud.pushedAt', max)
  if (sentTombs.length) await db.tombstones.bulkDelete(sentTombs)
}

async function pull(uid: string) {
  let since = await getSetting('cloud.pulledAt', '1970-01-01T00:00:00Z')
  const artists = new Map<number, string>()
  const photos: RecordItem[] = []
  for (;;) {
    const { data, error } = await supabase!.from('items').select('*').eq('user_id', uid).gt('updated_at', since).order('updated_at').limit(500)
    if (error) throw error
    const rows = (data ?? []) as Row[]
    if (!rows.length) break

    await db.transaction('rw', db.records, db.wishlist, async (tx) => {
      markFromCloud(tx)
      for (const row of rows) {
        if (row.kind === 'setting') continue
        const table = row.kind === 'record' ? db.records : db.wishlist
        const local = (await table.get(row.id)) as (RecordItem & WishItem) | undefined
        // Last write wins; a newer unsent local edit is kept and pushed next time.
        if (local && (local.updatedAt ?? 0) > row.client_updated_at) continue
        if (row.deleted) {
          if (local) await table.delete(row.id)
          continue
        }
        const item = { ...(row.data as object), updatedAt: row.client_updated_at } as RecordItem & WishItem
        if (row.kind === 'record') {
          item.photo = local?.photo
          if (item.photoPath && !item.photo) photos.push(item)
        }
        await table.put(item)
        artists.set(item.artistId, item.artistName)
      }
    })

    for (const row of rows) {
      if (row.kind === 'setting' && row.id === 'setting:token' && !row.deleted) {
        const t = String(row.data ?? '')
        await setSetting('token', t)
        setToken(t)
      }
      if (row.kind === 'setting' && row.id === 'setting:share') await setSetting('share', row.deleted ? undefined : row.data)
    }
    since = rows[rows.length - 1].updated_at!
    await setSetting('cloud.pulledAt', since)
    if (rows.length < 500) break
  }

  // Rebuild what comes from Discogs anyway, and fetch photos, without blocking the sync.
  void (async () => {
    for (const [id, name] of artists) await ensureArtist(id, name).catch(() => {})
    for (const r of photos) {
      const { data } = await supabase!.storage.from('photos').download(r.photoPath!)
      if (!data) continue
      await db.transaction('rw', db.records, async (tx) => {
        markFromCloud(tx)
        await db.records.update(r.id, { photo: data })
      })
    }
  })()
}

/** Keep the Discogs token with the account, so a new phone is ready at once. */
export async function saveTokenToCloud(token: string) {
  if (!supabase) return
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) return
  await supabase.from('items').upsert({ user_id: uid, id: 'setting:token', kind: 'setting', data: token, deleted: !token, client_updated_at: Date.now() }, { onConflict: 'user_id,id' })
}

/* ---------- When to sync ---------- */

let started = false
export function startSync() {
  if (!supabase || started) return
  started = true
  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = () => {
    clearTimeout(timer)
    timer = setTimeout(() => void sync(), 1500)
  }
  onLocalChange(soon)
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') soon()
  })
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && soon())
  window.addEventListener('online', soon)
  setInterval(() => document.visibilityState === 'visible' && void sync(), 120_000)
  void getSetting<number | undefined>('cloud.lastSync', undefined).then((last) => last && setStatus({ last }))
}
