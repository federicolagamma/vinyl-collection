import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Camera, Check, ChevronDown, ExternalLink, Heart, KeyRound, Library, MapPin, PenLine, Search, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, type Priority } from '../lib/db'
import { getMaster, getRelease, getVersions, hasToken, vinylInfo, type Master, type Release, type SearchResult, type Version, type VersionsResponse } from '../lib/discogs'
import { badgesFromFormat, cleanName, mediaOf, splitTitle, vinylColor } from '../lib/format'
import { addRecord, addWish, ensureArtist, masterArtist } from '../lib/store'
import { smartSearch } from '../lib/search'
import type { AddMode, AddRequest } from '../lib/ui-state'
import { Art, Disc, Sleeve } from './Cover'
import { Tracklist } from './Tracklist'
import { Badge, Button, PriorityPicker, Sheet, Spinner } from './ui'
import { PRIORITY } from '../lib/priority'
import { useToast } from '../lib/toast'

type Step = { name: 'search' } | { name: 'versions'; masterId: number } | { name: 'details'; master: Master; release?: Release } | { name: 'done'; title: string; mode: AddMode }

const slide = {
  initial: (dir: number) => ({ x: dir * 40, opacity: 0 }),
  animate: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir * -40, opacity: 0 }),
}

export function AddFlow({ request, onClose, onOpenSettings }: { request: AddRequest | null; onClose: () => void; onOpenSettings: () => void }) {
  const [step, setStep] = useState<Step>({ name: 'search' })
  const [dir, setDir] = useState(1)
  const [mode, setMode] = useState<AddMode>('collection')

  useEffect(() => {
    if (!request) return
    setMode(request.mode)
    setDir(1)
    setStep(request.masterId ? { name: 'versions', masterId: request.masterId } : { name: 'search' })
  }, [request])

  const go = (s: Step, d = 1) => {
    setDir(d)
    setStep(s)
  }

  return (
    <Sheet open={!!request} onClose={onClose} wide label={mode === 'wishlist' ? 'Add to wishlist' : 'Add record'}>
      <div className="relative min-h-[86dvh] flex-1 overflow-hidden sm:min-h-[520px]">
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.div
            key={step.name + ('masterId' in step ? step.masterId : '')}
            custom={dir}
            variants={slide}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            className="absolute inset-0 flex flex-col"
          >
            {step.name === 'search' && <SearchStep mode={mode} onPick={(id) => go({ name: 'versions', masterId: id })} onArtist={onClose} onOpenSettings={onOpenSettings} />}
            {step.name === 'versions' && (
              <VersionsStep
                masterId={step.masterId}
                mode={mode}
                canGoBack={!request?.masterId}
                onBack={() => go({ name: 'search' }, -1)}
                onPick={(master, release) => go({ name: 'details', master, release })}
              />
            )}
            {step.name === 'details' && (
              <DetailsStep
                master={step.master}
                release={step.release}
                mode={mode}
                setMode={setMode}
                wishId={request?.wishId}
                dreamDefault={request?.dream}
                onBack={() => go({ name: 'versions', masterId: step.master.id }, -1)}
                onDone={(title, m) => {
                  go({ name: 'done', title, mode: m })
                  setTimeout(onClose, 1100)
                }}
              />
            )}
            {step.name === 'done' && <DoneStep title={step.title} mode={step.mode} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </Sheet>
  )
}

/* ---------------- Step 1: search ---------------- */

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

function SearchStep({ mode, onPick, onArtist, onOpenSettings }: { mode: AddMode; onPick: (masterId: number) => void; onArtist: () => void; onOpenSettings: () => void }) {
  const [q, setQ] = useState('')
  const dq = useDebounced(q.trim(), 350)
  const [results, setResults] = useState<SearchResult[]>([])
  const [artists, setArtists] = useState<SearchResult[]>([])
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const nav = useNavigate()

  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), 250)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (dq.length < 2) {
      setResults([])
      setArtists([])
      setState('idle')
      return
    }
    let live = true
    setState('loading')
    smartSearch(dq)
      .then(({ albums, artists }) => {
        if (!live) return
        setResults(albums)
        setArtists(artists)
        setState('idle')
      })
      .catch((e) => {
        if (!live) return
        setError(e.message)
        setState('error')
      })
    return () => {
      live = false
    }
  }, [dq])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="touch-none px-5 pt-2 pb-3 sm:touch-auto sm:px-7 sm:pt-7">
        <p className="mb-3 text-xs font-medium tracking-[.18em] text-faint uppercase">{mode === 'wishlist' ? 'New wish' : 'New record'}</p>
        <div className="relative">
          <Search className="absolute top-1/2 left-4 -translate-y-1/2 text-faint" size={20} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Artist, album or both…"
            className="w-full rounded-2xl bg-white/6 py-4 pr-12 pl-12 text-lg ring-1 ring-white/10 transition outline-none placeholder:text-faint focus:bg-white/8 focus:ring-accent/50"
          />
          {state === 'loading' && <Spinner className="absolute top-1/2 right-4 size-5 -translate-y-1/2" />}
        </div>
        {!__DEMO__ && !hasToken() && (
          <button onClick={onOpenSettings} className="mt-3 flex w-full items-center gap-2.5 rounded-xl bg-accent/8 px-3.5 py-2.5 text-left text-xs text-accent-2 ring-1 ring-accent/20 transition hover:bg-accent/12">
            <KeyRound size={15} className="shrink-0" />
            <span>Connect a free Discogs token to see all covers and search faster.</span>
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pb-8 sm:px-7">
        {state === 'error' && <p className="py-10 text-center text-sm text-hi">{error}</p>}

        {artists.length > 0 && (
          <div className="mb-5">
            <p className="mb-2 text-[11px] font-medium tracking-[.16em] text-faint uppercase">Artists</p>
            <div className="flex flex-wrap gap-2">
              {artists.map((a) => (
                <button
                  key={a.id}
                  onClick={async () => {
                    await ensureArtist(a.id, a.title)
                    onArtist()
                    nav(`/artist/${a.id}`)
                  }}
                  className="flex items-center gap-2.5 rounded-full bg-white/5 py-1.5 pr-4 pl-1.5 text-sm ring-1 ring-white/8 transition hover:bg-white/10"
                >
                  <Art src={a.thumb || undefined} title={cleanName(a.title)} rounded="rounded-full" className="size-8" />
                  {cleanName(a.title)}
                  {/\(\d+\)$/.test(a.title) && <span className="text-xs text-faint">{/\(\d+\)$/.exec(a.title)![0]}</span>}
                  <span className="text-xs text-faint">discography →</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {results.length > 0 && <p className="mb-2 text-[11px] font-medium tracking-[.16em] text-faint uppercase">Album</p>}
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          {results.map((r, i) => (
            <ResultCard key={r.id} r={r} index={i} onClick={() => onPick(r.id)} />
          ))}
        </div>

        {dq.length < 2 && (
          <div className="flex flex-col items-center py-14 text-center text-mute">
            <Disc className="mb-5 size-24 opacity-80" spinning />
            <p className="max-w-xs text-sm">Search for an album, then pick the exact pressing you own — coloured or signed ones too.</p>
            {__DEMO__ && <p className="mt-3 max-w-xs text-xs text-faint">Demo catalogue: try “Radiohead”, “Bowie”, “Kind of Blue” or “Björk”.</p>}
          </div>
        )}
        {dq.length >= 2 && state === 'idle' && results.length === 0 && <p className="py-12 text-center text-sm text-mute">No results for “{dq}”.</p>}
      </div>
    </div>
  )
}

function ResultCard({ r, index, onClick }: { r: SearchResult; index: number; onClick: () => void }) {
  const { artist, title } = splitTitle(r.title)
  const [thumb, setThumb] = useState(r.cover_image && !r.cover_image.endsWith('.gif') ? r.cover_image : '')
  // Without a token search results have no artwork; fetch a few lazily.
  useEffect(() => {
    if (thumb || index > 7) return
    let live = true
    vinylInfo(r.id, false)
      .then((v) => live && v.thumb && setThumb(v.thumb))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [r.id, index, thumb])
  const onVinyl = r.format?.includes('Vinyl')
  return (
    <motion.button
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 12) * 0.03 }}
      onClick={onClick}
      className="group text-left"
    >
      <div className="transition-transform duration-300 group-hover:-translate-y-1">
        <Art src={thumb || undefined} title={title} artist={cleanName(artist)} className="shadow-[0_14px_30px_-16px_rgba(0,0,0,.9)]" />
      </div>
      <p className="mt-2 line-clamp-2 text-sm leading-snug font-medium">{title}</p>
      <p className="truncate text-xs text-mute">
        {cleanName(artist)}
        {r.year ? ` · ${r.year}` : ''}
        {onVinyl ? '' : ''}
      </p>
    </motion.button>
  )
}

/* ---------------- Step 2: pick the exact pressing ---------------- */

function VersionsStep({ masterId, mode, canGoBack, onBack, onPick }: { masterId: number; mode: AddMode; canGoBack: boolean; onBack: () => void; onPick: (m: Master, r?: Release) => void }) {
  const [master, setMaster] = useState<Master>()
  const [data, setData] = useState<VersionsResponse>()
  const [versions, setVersions] = useState<Version[]>([])
  const [country, setCountry] = useState<string>()
  const [filter, setFilter] = useState('')
  const [special, setSpecial] = useState(false)
  const [open, setOpen] = useState<number>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    getMaster(masterId)
      .then(setMaster)
      .catch((e) => setError(e.message))
  }, [masterId])

  useEffect(() => {
    let live = true
    setBusy(true)
    getVersions(masterId, page, country)
      .then((r) => {
        if (!live) return
        setData((d) => (page === 1 ? r : { ...r, filters: d?.filters ?? r.filters }))
        setVersions((v) => (page === 1 ? r.versions : [...v, ...r.versions]))
      })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setBusy(false))
    return () => {
      live = false
    }
  }, [masterId, page, country])

  const [countries, setCountries] = useState<[string, number][]>([])
  useEffect(() => {
    if (!country && data?.filters.available.country) setCountries(Object.entries(data.filters.available.country).slice(0, 8))
  }, [data, country])

  const shown = useMemo(() => {
    const f = filter.trim().toLocaleLowerCase()
    return versions.filter((v) => {
      if (special && !badgesFromFormat(v.format).some((b) => b.strong)) return false
      if (!f) return true
      return `${v.format} ${v.label} ${v.catno} ${v.country} ${v.released}`.toLocaleLowerCase().includes(f)
    })
  }, [versions, filter, special])

  const artist = master ? masterArtist(master) : undefined
  const cover = master?.images?.[0]?.uri

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative overflow-hidden px-5 pt-2 pb-4 sm:px-7 sm:pt-6">
        {cover && <img src={cover} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-3xl" />}
        <div className="relative flex touch-none items-center gap-4 pr-10 sm:touch-auto">
          {canGoBack && (
            <button onClick={onBack} className="grid size-9 shrink-0 place-items-center rounded-full bg-white/8 hover:bg-white/14" aria-label="Back">
              <ArrowLeft size={18} />
            </button>
          )}
          <Art src={cover} title={master?.title ?? ''} className="size-16 shrink-0 shadow-lg sm:size-20" />
          <div className="min-w-0">
            <p className="truncate text-sm text-mute">{artist?.name ?? ' '}</p>
            <h2 className="truncate font-serif text-3xl leading-tight sm:text-4xl">{master?.title ?? 'Loading…'}</h2>
            <p className="text-xs text-faint">
              {master?.year ? `${master.year} · ` : ''}
              {data ? `${data.pagination.items} ${data.pagination.items === 1 ? 'vinyl version' : 'vinyl versions'}` : 'finding versions…'}
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex flex-col gap-2.5">
          <button
            disabled={!master}
            onClick={() => master && onPick(master)}
            className="flex items-center justify-between rounded-2xl bg-white/6 px-4 py-3 text-left ring-1 ring-white/10 transition hover:bg-white/10"
          >
            <span>
              <span className="block text-sm font-medium">{mode === 'wishlist' ? 'Any version' : 'Standard version / not sure'}</span>
              <span className="block text-xs text-mute">{mode === 'wishlist' ? 'Any pressing will do' : 'You can specify it later'}</span>
            </span>
            <ArrowLeft size={16} className="rotate-180 text-mute" />
          </button>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-faint" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter: label, cat. no., year…"
                className="w-full rounded-xl bg-white/5 py-2 pr-3 pl-9 text-sm ring-1 ring-white/8 outline-none placeholder:text-faint focus:ring-accent/40"
              />
            </div>
            <button
              onClick={() => setSpecial((s) => !s)}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium ring-1 transition ${special ? 'bg-accent/15 text-accent-2 ring-accent/30' : 'bg-white/5 text-mute ring-white/8 hover:text-paper'}`}
            >
              <Sparkles size={14} /> Special
            </button>
          </div>
          {countries.length > 1 && (
            <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 sm:-mx-7 sm:px-7">
              {[['', 0] as [string, number], ...countries].map(([c, n]) => (
                <button
                  key={c || 'all'}
                  onClick={() => {
                    setPage(1)
                    setCountry(c || undefined)
                  }}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs transition ${(country ?? '') === c ? 'bg-paper text-ink' : 'bg-white/5 text-mute hover:text-paper'}`}
                >
                  {c || 'All countries'}
                  {n ? <span className="ml-1 opacity-50">{n}</span> : null}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain border-t border-line px-3 pb-8 sm:px-5">
        <Tracklist tracks={master?.tracklist} loading={!master && !error} preview={4} className="border-b border-line px-2 pt-4 pb-3" />
        {versions.length > 0 && <p className="px-2 pt-4 pb-1 text-[11px] font-medium tracking-[.14em] text-faint uppercase">Vinyl versions</p>}
        {error && <p className="py-8 text-center text-sm text-hi">{error}</p>}
        {busy && versions.length === 0 && <VersionSkeleton />}
        {!busy && data && versions.length === 0 && <p className="py-10 text-center text-sm text-mute">Discogs lists no vinyl versions of this title.</p>}
        <ul className="divide-y divide-line">
          {shown.map((v) => (
            <VersionRow key={v.id} v={v} open={open === v.id} onToggle={() => setOpen((o) => (o === v.id ? undefined : v.id))} onPick={(r) => master && onPick(master, r)} />
          ))}
        </ul>
        {data && data.pagination.pages > page && (
          <div className="flex justify-center pt-4">
            <Button variant="soft" onClick={() => setPage((p) => p + 1)} disabled={busy}>
              {busy ? 'Loading…' : `Show more (${data.pagination.items - versions.length})`}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function VersionSkeleton() {
  return (
    <div className="space-y-3 py-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-2">
          <div className="skeleton size-14 rounded-md" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-1/2 rounded" />
            <div className="skeleton h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}

function VersionRow({ v, open, onToggle, onPick }: { v: Version; open: boolean; onToggle: () => void; onPick: (r: Release) => void }) {
  const [rel, setRel] = useState<Release>()
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!open || rel) return
    setLoading(true)
    getRelease(v.id)
      .then(setRel)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [open, rel, v.id])

  const color = rel ? rel.formats?.map((f) => f.text).filter(Boolean).join(' · ') : undefined
  const badges = badgesFromFormat(v.format, rel?.formats?.flatMap((f) => f.descriptions ?? []).join(', '))
  const have = v.stats?.community?.in_collection ?? 0

  const choose = async () => {
    if (rel) return onPick(rel)
    setLoading(true)
    try {
      onPick(await getRelease(v.id))
    } finally {
      setLoading(false)
    }
  }

  return (
    <li>
      <button onClick={onToggle} className={`flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition ${open ? 'bg-white/5' : 'hover:bg-white/3'}`}>
        <Art src={v.thumb || undefined} title={v.title} className="size-14 shrink-0" rounded="rounded-md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-medium">{mediaOf(v.format)}</span>
            {badges.slice(0, 3).map((b) => (
              <Badge key={b.label} strong={b.strong}>
                {b.label}
              </Badge>
            ))}
          </div>
          <p className="mt-0.5 truncate text-xs text-mute">
            {v.label}
            {v.catno && v.catno !== 'none' ? ` · ${v.catno}` : ''}
          </p>
          <p className="truncate text-xs text-faint">
            {v.country || '—'} · {v.released?.slice(0, 4) || 'n.d.'}
            {have > 50 ? ` · ${have > 999 ? `${(have / 1000).toFixed(1)}k` : have} collectors` : ''}
          </p>
        </div>
        <ChevronDown size={16} className={`shrink-0 text-faint transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <div className="space-y-3 px-2 pt-1 pb-4">
              {loading && !rel && <div className="skeleton h-24 rounded-xl" />}
              {rel && (
                <>
                  {color && (
                    <div className="flex items-center gap-2.5 text-sm">
                      <Disc color={vinylColor(color)} className="size-6" />
                      <span>{color}</span>
                    </div>
                  )}
                  {(rel.images?.length ?? 0) > 0 && (
                    <div className="no-scrollbar -mx-2 flex gap-2 overflow-x-auto px-2">
                      {rel.images!.slice(0, 8).map((im) => (
                        <img key={im.uri} src={im.uri150} alt="" className="size-24 shrink-0 rounded-lg object-cover ring-1 ring-white/10" loading="lazy" />
                      ))}
                    </div>
                  )}
                  {rel.notes && <p className="line-clamp-3 text-xs leading-relaxed text-mute">{rel.notes}</p>}
                </>
              )}
              <div className="flex items-center gap-2">
                <Button onClick={choose} disabled={loading && !rel} className="flex-1">
                  <Check size={16} /> This one
                </Button>
                {!__DEMO__ && (
                  <a href={`https://www.discogs.com/release/${v.id}`} target="_blank" rel="noreferrer" className="grid size-10 place-items-center rounded-full bg-white/6 text-mute hover:text-paper" aria-label="Open on Discogs">
                    <ExternalLink size={16} />
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

/* ---------------- Step 3: details ---------------- */

const CONDITIONS = ['M', 'NM', 'VG+', 'VG', 'G']

const toPrice = (s: string) => {
  const v = s.trim().replace(/\s|€/g, '').replace(',', '.')
  return v && !isNaN(Number(v)) ? Number(v) : undefined
}

function DetailsStep({
  master,
  release,
  mode,
  setMode,
  wishId,
  dreamDefault,
  onBack,
  onDone,
}: {
  master: Master
  release?: Release
  mode: AddMode
  setMode: (m: AddMode) => void
  wishId?: string
  dreamDefault?: boolean
  onBack: () => void
  onDone: (title: string, mode: AddMode) => void
}) {
  const autoSigned = !!release?.formats?.some((f) => f.descriptions?.includes('Autographed') || /autograph|signed/i.test(f.text ?? ''))
  const [autographed, setAutographed] = useState(autoSigned)
  const [condition, setCondition] = useState<string>()
  const [price, setPrice] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [photo, setPhoto] = useState<File>()
  const [priority, setPriority] = useState<Priority>(2)
  const [shop, setShop] = useState('')
  const [dream, setDream] = useState(!!dreamDefault)
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : undefined), [photo])
  useEffect(() => () => void (photoUrl && URL.revokeObjectURL(photoUrl)), [photoUrl])

  const artist = masterArtist(master)
  const cover = release?.images?.[0]?.uri ?? master.images?.[0]?.uri
  const colorText = release?.formats?.map((f) => f.text).filter(Boolean).join(' · ')
  const fmt = release?.formats?.flatMap((f) => [`${Number(f.qty) > 1 ? `${f.qty}×` : ''}${f.name}`, ...(f.descriptions ?? [])]).join(', ')
  const badges = badgesFromFormat(fmt)

  const save = async () => {
    setSaving(true)
    try {
      if (mode === 'collection') {
        await addRecord(
          { master, release },
          {
            autographed,
            condition,
            price: toPrice(price),
            purchasedAt: date || undefined,
            notes: notes.trim() || undefined,
            photo,
          },
        )
        if (wishId) await db.wishlist.delete(wishId)
      } else {
        await addWish({ master, release }, priority, notes.trim() || undefined, {
          dream: dream || undefined,
          offers: toPrice(price) != null || shop.trim() ? [{ id: Math.random().toString(36).slice(2, 10), price: toPrice(price), shop: shop.trim() || undefined, addedAt: Date.now() }] : undefined,
        })
      }
      navigator.vibrate?.([10, 40, 18])
      onDone(master.title, mode)
    } catch (e) {
      toast({ text: (e as Error).message })
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pt-5 pb-6 sm:px-7 sm:pt-6">
        <button onClick={onBack} className="mb-4 flex items-center gap-1.5 text-sm text-mute hover:text-paper">
          <ArrowLeft size={16} /> Change version
        </button>

        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <motion.div initial={{ scale: 0.9, rotate: -4, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }} className="w-44 shrink-0 sm:w-48">
            <div className="group">
              <Sleeve src={cover} title={master.title} artist={artist.name} colorText={colorText} />
            </div>
          </motion.div>
          <div className="min-w-0 text-center sm:text-left">
            <p className="text-sm text-mute">{artist.name}</p>
            <h2 className="font-serif text-4xl leading-none">{master.title}</h2>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
              {release ? (
                <>
                  <Badge>{[release.labels?.[0]?.name && cleanName(release.labels[0].name), release.country, release.released?.slice(0, 4)].filter(Boolean).join(' · ')}</Badge>
                  {badges.map((b) => (
                    <Badge key={b.label} strong={b.strong}>
                      {b.label}
                    </Badge>
                  ))}
                  {colorText && (
                    <Badge tone={vinylColor(colorText)?.startsWith('#') ? vinylColor(colorText) : undefined}>
                      <Disc color={vinylColor(colorText)} className="size-3" /> {colorText}
                    </Badge>
                  )}
                </>
              ) : (
                <Badge>{mode === 'wishlist' ? 'Any version' : 'Version not specified'}</Badge>
              )}
            </div>
          </div>
        </div>

        <div className="mt-7 inline-flex w-full rounded-2xl bg-white/5 p-1 ring-1 ring-white/8">
          {(['collection', 'wishlist'] as AddMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              disabled={!!wishId}
              className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition ${mode === m ? 'text-ink' : 'text-mute hover:text-paper'}`}
            >
              {mode === m && <motion.span layoutId="modePill" className="absolute inset-0 rounded-xl bg-paper" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
              <span className="relative flex items-center gap-2">
                {m === 'collection' ? <Library size={16} /> : <Heart size={16} />}
                {m === 'collection' ? 'I own it' : 'I want it'}
              </span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {mode === 'collection' ? (
            <motion.div key="c" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-5 space-y-5">
              <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/4 px-4 py-3.5 ring-1 ring-white/8">
                <span className="flex items-center gap-3">
                  <PenLine size={18} className="text-accent-2" />
                  <span>
                    <span className="block text-sm font-medium">Signed</span>
                    <span className="block text-xs text-mute">Autographed by the artist</span>
                  </span>
                </span>
                <Switch on={autographed} onChange={setAutographed} />
              </label>

              <Field label="Condition">
                <div className="flex flex-wrap gap-1.5">
                  {CONDITIONS.map((c) => (
                    <button key={c} onClick={() => setCondition((x) => (x === c ? undefined : c))} className={`rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 transition ${condition === c ? 'bg-paper text-ink ring-paper' : 'bg-white/4 text-mute ring-white/8 hover:text-paper'}`}>
                      {c}
                    </button>
                  ))}
                </div>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Price paid">
                  <div className="relative">
                    <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-faint">€</span>
                    <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" className="input pl-8" />
                  </div>
                </Field>
                <Field label="Bought on">
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
                </Field>
              </div>

              <Field label="Notes">
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Where you got it, memories, details of this copy…" className="input resize-none" />
              </Field>

              <Field label="Your photo (optional)">
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-white/15 px-4 py-3 text-sm text-mute transition hover:border-white/30 hover:text-paper">
                  {photoUrl ? <img src={photoUrl} alt="" className="size-12 rounded-lg object-cover" /> : <Camera size={18} />}
                  {photo ? 'Photo added — tap to change it' : 'Handy for signatures and unusual sleeves'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0])} />
                </label>
              </Field>
            </motion.div>
          ) : (
            <motion.div key="w" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-5 space-y-5">
              <label className={`flex cursor-pointer items-center justify-between rounded-2xl px-4 py-3.5 ring-1 transition ${dream ? 'dream-card ring-dream/40' : 'bg-white/4 ring-white/8'}`}>
                <span className="flex items-center gap-3">
                  <Sparkles size={18} className="text-dream" />
                  <span>
                    <span className="block text-sm font-medium">Dream record</span>
                    <span className="block text-xs text-mute">A collector’s piece, near impossible to find</span>
                  </span>
                </span>
                <Switch on={dream} onChange={setDream} />
              </label>
              {!dream && (
                <Field label="How much do you want it?">
                  <div className="flex items-center gap-3">
                    <PriorityPicker value={priority} onChange={setPriority} />
                    <span className="text-xs text-mute">{PRIORITY[priority].long}</span>
                  </div>
                </Field>
              )}
              <div className="grid grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] gap-3">
                <Field label="Found for">
                  <div className="relative" title="Add more offers from the record’s page">
                    <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-faint">€</span>
                    <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" className="input pl-8" />
                  </div>
                </Field>
                <Field label="Where">
                  <div className="relative">
                    <MapPin size={15} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-faint" />
                    <input value={shop} onChange={(e) => setShop(e.target.value)} placeholder="Shop or link" className="input pl-9" />
                  </div>
                </Field>
              </div>
              <p className="-mt-3 text-xs text-faint">You can add more shops and prices to compare later from the record’s page.</p>
              <Field label="Notes">
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="E.g. red pressing only, max €40…" className="input resize-none" />
              </Field>
            </motion.div>
          )}
        </AnimatePresence>

        <Tracklist tracks={release?.tracklist?.length ? release.tracklist : master.tracklist} preview={5} className="mt-7" />
      </div>

      <div className="border-t border-line bg-ink-2/80 px-5 py-4 sm:px-7">
        <Button onClick={save} disabled={saving} className="w-full py-3.5 text-[15px]">
          {saving ? <Spinner /> : mode === 'collection' ? <Library size={18} /> : <Heart size={18} />}
          {mode === 'collection' ? (wishId ? 'Move to collection' : 'Add to collection') : 'Add to wishlist'}
        </Button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-medium tracking-[.14em] text-faint uppercase">{label}</p>
      {children}
    </div>
  )
}

export function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={(e) => {
        e.preventDefault()
        onChange(!on)
      }}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-white/12'}`}
    >
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 35 }} className={`absolute top-1 size-5 rounded-full bg-white shadow ${on ? 'right-1' : 'left-1'}`} />
    </button>
  )
}

/* ---------------- Done ---------------- */

function DoneStep({ title, mode }: { title: string; mode: AddMode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-10 text-center">
      <motion.div initial={{ scale: 0.4, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }} className="relative size-36">
        <Disc className="h-full w-full" spinning />
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.25, type: 'spring', stiffness: 400, damping: 18 }} className="absolute inset-0 m-auto grid size-12 place-items-center rounded-full bg-ok text-ink">
          <Check size={26} strokeWidth={3} />
        </motion.div>
      </motion.div>
      <div>
        <p className="font-serif text-3xl">{title}</p>
        <p className="mt-1 text-sm text-mute">{mode === 'collection' ? 'is in your collection' : 'is in your wishlist'}</p>
      </div>
    </div>
  )
}
