import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Check, ExternalLink, Heart, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Art, Sleeve } from '../components/Cover'
import { Badge, Button, Spinner } from '../components/ui'
import { PRIORITY } from '../lib/priority'
import { useToast } from '../lib/toast'
import { db, type DiscItem, type Kind, type WishItem } from '../lib/db'
import { KIND_LABEL } from '../lib/format'
import { completion, wishByMaster } from '../lib/hooks'
import { checkVinyl, ensureArtist, loadDiscography, markSeen, quickWish } from '../lib/store'
import { useUI } from '../lib/ui-state'

const KINDS: Kind[] = ['album', 'ep', 'single', 'comp']

export default function ArtistPage() {
  const id = Number(useParams().id)
  const artist = useLiveQuery(() => db.artists.get(id), [id])
  const liveRecords = useLiveQuery(() => db.records.where('artistId').equals(id).toArray(), [id])
  const records = useMemo(() => liveRecords ?? [], [liveRecords])
  const wishlist = useLiveQuery(() => db.wishlist.toArray(), [])
  const [kinds, setKinds] = useState<Kind[]>(['album'])
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const { openAdd, openRecord } = useUI()

  useEffect(() => {
    window.scrollTo({ top: 0 })
    let live = true
    ensureArtist(id)
      .then(() => loadDiscography(id, { background: false }))
      .catch((e) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [id])

  useEffect(() => {
    if (!artist?.newIds.length) return
    const t = setTimeout(() => markSeen(id), 6000)
    return () => clearTimeout(t)
  }, [artist?.newIds.length, id])

  useEffect(() => {
    if (artist?.lastChecked) void checkVinyl(id, kinds, false)
  }, [kinds, id, artist?.lastChecked])

  const c = useMemo(() => completion(artist, records, kinds), [artist, records, kinds])
  const albums = useMemo(() => completion(artist, records, ['album']), [artist, records])
  const wish = useMemo(() => wishByMaster(wishlist), [wishlist])
  const noVinyl = artist?.discography.filter((d) => kinds.includes(d.kind) && d.vinyl === 0 && !records.some((r) => r.masterId === d.masterId)) ?? []
  const counts = useMemo(() => Object.fromEntries(KINDS.map((k) => [k, artist?.discography.filter((d) => d.kind === k).length ?? 0])), [artist])

  const hero = records[0]?.cover ?? artist?.image
  const refresh = async () => {
    setRefreshing(true)
    setError('')
    try {
      await loadDiscography(id, { force: true, background: false })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="pb-32">
      <section className="relative overflow-hidden">
        {hero && <motion.img key={hero} initial={{ opacity: 0 }} animate={{ opacity: 0.45 }} transition={{ duration: 1 }} src={hero} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover blur-[80px] saturate-150" />}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink/40 to-ink" />
        <div className="relative mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-8 sm:pt-24">
          <Link to="/" className="mb-8 inline-flex items-center gap-1.5 text-sm text-mute hover:text-paper">
            <ArrowLeft size={16} /> Collection
          </Link>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
            <Art src={artist?.image || records[0]?.cover || artist?.discography.find((d) => d.kind === 'album' && d.thumb)?.thumb} title={artist?.name ?? ''} rounded="rounded-full" className="size-28 shrink-0 shadow-2xl ring-4 ring-ink/50 sm:size-36" />
            <div className="min-w-0 flex-1">
              <p className="mb-1 text-xs font-medium tracking-[.2em] text-mute uppercase">Artist</p>
              <h1 className="font-serif text-6xl leading-[.9] tracking-tight break-words sm:text-8xl">{artist?.name ?? ' '}</h1>
              <div className="mt-5 max-w-xl">
                {albums.loaded ? (
                  <>
                    <div className="mb-2 flex items-baseline justify-between text-sm">
                      <span>
                        You own <b className="font-semibold">{albums.owned.length}</b> of <b className="font-semibold">{albums.total}</b> {albums.total === 1 ? 'album' : 'albums'} released on vinyl
                      </span>
                      <span className="text-mute tabular-nums">{Math.round(albums.ratio * 100)}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/8">
                      <motion.div className="h-full rounded-full bg-gradient-to-r from-accent-2 to-accent" initial={{ width: 0 }} animate={{ width: `${albums.ratio * 100}%` }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-mute">
                    <Spinner className="size-4" /> Fetching the discography from Discogs…
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="soft" onClick={refresh} disabled={refreshing} title="Check for new releases">
                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Refresh
              </Button>
              {!__DEMO__ && (
                <a href={`https://www.discogs.com/artist/${id}`} target="_blank" rel="noreferrer" className="grid size-10 place-items-center rounded-full bg-white/8 text-mute ring-1 ring-white/8 hover:text-paper" aria-label="Open on Discogs">
                  <ExternalLink size={16} />
                </a>
              )}
            </div>
          </div>
          {error && <p className="mt-4 text-sm text-hi">{error}</p>}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="no-scrollbar -mx-4 mb-10 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {KINDS.map((k) => {
            const on = kinds.includes(k)
            return (
              <button
                key={k}
                onClick={() => setKinds((ks) => (on ? (ks.length > 1 ? ks.filter((x) => x !== k) : ks) : [...ks, k]))}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm ring-1 transition ${on ? 'bg-paper text-ink ring-paper' : 'bg-white/4 text-mute ring-white/8 hover:text-paper'}`}
              >
                {on && <Check size={14} />}
                {KIND_LABEL[k]}
                <span className="opacity-50">{counts[k]}</span>
              </button>
            )
          })}
        </div>

        {records.length > 0 && (
          <section className="mb-14">
            <SectionTitle title="In your collection" count={records.length} />
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {records
                .sort((a, b) => (a.year ?? 0) - (b.year ?? 0))
                .map((r, i) => (
                  <motion.button key={r.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} onClick={() => openRecord(r.id)} className="group text-left">
                    <Sleeve src={r.cover} title={r.title} artist={r.artistName} colorText={r.variant?.colorText} badge={r.autographed ? <Badge strong>✍ Signed</Badge> : undefined} />
                    <p className="mt-3 truncate text-sm font-medium">{r.title}</p>
                    <p className="truncate text-xs text-mute">{[r.year, r.variant?.colorText ?? r.variant?.label].filter(Boolean).join(' · ')}</p>
                  </motion.button>
                ))}
            </div>
          </section>
        )}

        <section>
          <SectionTitle title="Missing" count={c.missing.length} hint={c.loaded && c.total > 0 && c.missing.length === 0 && !c.pending ? 'You have everything released on vinyl ✦' : c.pending ? `Checking which exist on vinyl… (${c.pending})` : undefined} />
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            <AnimatePresence>
              {c.missing.map((d) => (
                <MissingCard key={d.masterId} d={d} wish={wish.get(d.masterId)} isNew={!!artist?.newIds.includes(d.masterId)} onOwn={() => openAdd({ mode: 'collection', masterId: d.masterId })} />
              ))}
            </AnimatePresence>
            {Array.from({ length: Math.min(c.pending, 6) }, (_, i) => (
              <div key={`p${i}`}>
                <div className="skeleton aspect-square rounded-[6px]" />
                <div className="skeleton mt-3 h-3 w-2/3 rounded" />
              </div>
            ))}
          </div>
          {noVinyl.length > 0 && (
            <details className="mt-10 text-sm text-mute">
              <summary className="cursor-pointer hover:text-paper">{noVinyl.length} {noVinyl.length === 1 ? 'title was' : 'titles were'} never released on vinyl</summary>
              <ul className="mt-3 columns-1 gap-8 sm:columns-3">
                {noVinyl.map((d) => (
                  <li key={d.masterId} className="py-1">
                    {d.title} <span className="text-faint">{d.year}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      </div>
    </div>
  )
}

function SectionTitle({ title, count, hint }: { title: string; count?: number; hint?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <h2 className="font-serif text-4xl">{title}</h2>
      {!!count && <span className="text-sm text-mute tabular-nums">{count}</span>}
      {hint && <span className="text-sm text-mute">{hint}</span>}
    </div>
  )
}

function MissingCard({ d, wish, isNew, onOwn }: { d: DiscItem; wish?: WishItem; isNew: boolean; onOwn: () => void }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const toggleWish = async () => {
    if (wish) {
      await db.wishlist.delete(wish.id)
      toast({ text: 'Removed from wishlist', action: { label: 'Undo', run: () => db.wishlist.add(wish) } })
      return
    }
    setBusy(true)
    try {
      const w = await quickWish(d.masterId, 2)
      toast({ text: `${d.title} added to wishlist`, action: { label: 'High priority', run: () => db.wishlist.update(w.id, { priority: 1 }) } })
    } catch (e) {
      toast({ text: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="group">
      <div className="relative">
        <button onClick={onOwn} className="block w-full" aria-label={`Choose a pressing of ${d.title}`}>
          <Art src={d.thumb} title={d.title} dim={!wish} className="transition-transform duration-300 group-hover:-translate-y-1" />
        </button>
        {isNew && (
          <span className="absolute top-2 left-2">
            <Badge strong>New</Badge>
          </span>
        )}
        <button
          onClick={toggleWish}
          disabled={busy}
          aria-label={wish ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-2 bottom-2 grid size-10 place-items-center rounded-full shadow-lg backdrop-blur-md transition active:scale-90 ${wish ? 'text-ink' : 'bg-black/50 text-paper hover:bg-black/70'}`}
          style={wish ? { background: PRIORITY[wish.priority].color } : undefined}
        >
          {busy ? <Spinner className="size-4" /> : <Heart size={18} fill={wish ? 'currentColor' : 'none'} />}
        </button>
      </div>
      <p className="mt-3 truncate text-sm font-medium">{d.title}</p>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs text-mute">
          {d.year ?? 'n.d.'}
          {d.vinyl ? ` · ${d.vinyl} ${d.vinyl === 1 ? 'pressing' : 'pressings'}` : ''}
        </p>
        <button onClick={onOwn} className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium text-accent-2 opacity-100 transition hover:bg-accent/10 sm:opacity-0 sm:group-hover:opacity-100">
          I have it
        </button>
      </div>
    </motion.div>
  )
}
