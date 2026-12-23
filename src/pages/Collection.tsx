import { motion } from 'motion/react'
import { ArrowRight, Grid3x3, LayoutList, Plus, Search, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Art, Disc, Sleeve } from '../components/Cover'
import { Badge, Button, Ring } from '../components/ui'
import type { Artist, RecordItem } from '../lib/db'
import { firstLetter, LOCALE, sortKey } from '../lib/format'
import { completion, useLibrary } from '../lib/hooks'
import { useUI } from '../lib/ui-state'

type Sort = 'az' | 'recent' | 'complete'

export default function Collection() {
  const { records, artists, wishlist, ready } = useLibrary()
  const { openAdd } = useUI()
  const [q, setQ] = useState('')
  const [view, setView] = useState<'artists' | 'grid'>(() => (localStorage.getItem('vinyl.view') as 'artists' | 'grid') || 'artists')
  const [sort, setSort] = useState<Sort>('az')

  const setViewSaved = (v: 'artists' | 'grid') => {
    setView(v)
    try {
      localStorage.setItem('vinyl.view', v)
    } catch {
      /* private mode */
    }
  }

  const filtered = useMemo(() => {
    const n = q.trim().toLocaleLowerCase()
    return (records ?? []).filter((r) => !n || `${r.artistName} ${r.title} ${r.variant?.label ?? ''} ${r.variant?.colorText ?? ''}`.toLocaleLowerCase().includes(n))
  }, [records, q])

  const groups = useMemo(() => {
    const byArtist = new Map<number, RecordItem[]>()
    for (const r of filtered) byArtist.set(r.artistId, [...(byArtist.get(r.artistId) ?? []), r])
    const amap = new Map((artists ?? []).map((a) => [a.id, a]))
    const list = [...byArtist.entries()].map(([id, recs]) => {
      const artist = amap.get(id)
      const c = completion(artist, records ?? [])
      return { id, name: artist?.name ?? recs[0].artistName, artist, recs: recs.sort((a, b) => (a.year ?? 0) - (b.year ?? 0)), c, latest: Math.max(...recs.map((r) => r.addedAt)) }
    })
    if (sort === 'az') list.sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name), LOCALE))
    if (sort === 'recent') list.sort((a, b) => b.latest - a.latest)
    if (sort === 'complete') list.sort((a, b) => b.c.ratio - a.c.ratio || b.recs.length - a.recs.length)
    return list
  }, [filtered, artists, records, sort])

  const news = useMemo(() => {
    const out: { artist: Artist; masterId: number; title: string; year?: number; thumb?: string }[] = []
    for (const a of artists ?? []) for (const id of a.newIds) {
      const d = a.discography.find((x) => x.masterId === id)
      if (d) out.push({ artist: a, masterId: id, title: d.title, year: d.year, thumb: d.thumb })
    }
    return out
  }, [artists])

  const letters = useMemo(() => [...new Set(groups.map((g) => firstLetter(g.name)))], [groups])
  const totalMissing = groups.reduce((n, g) => n + g.c.missing.length, 0)

  if (!ready) return null

  if (records!.length === 0) return <EmptyState onAdd={() => openAdd()} />

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-32 sm:px-8 sm:pt-12">
      <header className="mb-8">
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="font-serif text-6xl leading-[.9] tracking-tight sm:text-8xl">
          Your <em className="text-accent-2">collection</em>
        </motion.h1>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
          <Stat n={records!.length} label={records!.length === 1 ? 'record' : 'records'} />
          <Stat n={groups.length} label={groups.length === 1 ? 'artist' : 'artists'} />
          <Stat n={wishlist!.length} label="on wishlist" to="/wishlist" />
          {totalMissing > 0 && <Stat n={totalMissing} label={totalMissing === 1 ? 'missing album' : 'missing albums'} />}
        </motion.div>
      </header>

      {news.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-accent-2">
            <Sparkles size={16} /> New releases from your artists
          </h2>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:-mx-8 sm:px-8">
            {news.map((n) => (
              <Link key={n.masterId} to={`/artist/${n.artist.id}`} className="glass flex w-72 shrink-0 items-center gap-3 rounded-2xl p-2.5 pr-4 transition hover:bg-white/8">
                <Art src={n.thumb} title={n.title} className="size-14 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{n.title}</p>
                  <p className="truncate text-xs text-mute">
                    {n.artist.name}
                    {n.year ? ` · ${n.year}` : ''}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="sticky top-[calc(env(safe-area-inset-top)+3.5rem)] z-20 -mx-4 mb-6 px-4 py-3 backdrop-blur-xl sm:-mx-8 sm:px-8 sm:top-16" style={{ background: 'linear-gradient(to bottom, rgb(11 10 9 / .92), rgb(11 10 9 / .7))' }}>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your collection" className="w-full rounded-full bg-white/6 py-2.5 pr-4 pl-10 text-sm ring-1 ring-white/8 outline-none placeholder:text-faint focus:ring-accent/40" />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="hidden rounded-full bg-white/6 px-4 py-2.5 text-sm ring-1 ring-white/8 outline-none sm:block" aria-label="Sort">
            <option value="az">A → Z</option>
            <option value="recent">Recently added</option>
            <option value="complete">Most complete</option>
          </select>
          <div className="flex rounded-full bg-white/6 p-1 ring-1 ring-white/8">
            {(
              [
                ['artists', LayoutList, 'By artist'],
                ['grid', Grid3x3, 'Covers'],
              ] as const
            ).map(([v, Icon, label]) => (
              <button key={v} onClick={() => setViewSaved(v)} aria-label={label} title={label} className={`relative grid size-8 place-items-center rounded-full transition ${view === v ? 'text-ink' : 'text-mute hover:text-paper'}`}>
                {view === v && <motion.span layoutId="viewPill" className="absolute inset-0 rounded-full bg-paper" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                <Icon size={16} className="relative" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {view === 'grid' ? (
        <CoverGrid records={filtered} />
      ) : (
        <div className="relative">
          {sort === 'az' && letters.length > 4 && <LetterRail letters={letters} />}
          <div className="space-y-12 lg:pr-10">
            {groups.map((g, i) => {
              const letter = firstLetter(g.name)
              const showLetter = sort === 'az' && (i === 0 || firstLetter(groups[i - 1].name) !== letter)
              return (
                <div key={g.id}>
                  {showLetter && (
                    <div id={`letter-${letter}`} className="mb-6 flex scroll-mt-36 items-center gap-4">
                      <span className="font-serif text-4xl text-faint">{letter}</span>
                      <span className="h-px flex-1 bg-line" />
                    </div>
                  )}
                  <ArtistShelf group={g} index={i} />
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function Stat({ n, label, to }: { n: number; label: string; to?: string }) {
  const inner = (
    <>
      <span className="text-3xl font-light tabular-nums">{n}</span>
      <span className="ml-2 text-sm text-mute">{label}</span>
    </>
  )
  return to ? (
    <Link to={to} className="transition hover:opacity-80">
      {inner}
    </Link>
  ) : (
    <div>{inner}</div>
  )
}

function ArtistShelf({ group: g, index }: { group: { id: number; name: string; recs: RecordItem[]; c: ReturnType<typeof completion> }; index: number }) {
  const { openRecord } = useUI()
  const missing = g.c.missing
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay: Math.min(index, 3) * 0.04, ease: [0.22, 1, 0.36, 1] }}>
      <Link to={`/artist/${g.id}`} className="group mb-4 flex items-center gap-4">
        {g.c.loaded && g.c.total > 0 && !g.c.pending ? (
          <Ring value={g.c.ratio}>
            {g.c.owned.length}/{g.c.total}
          </Ring>
        ) : (
          <div className="grid size-11 place-items-center rounded-full bg-white/5 text-xs text-mute ring-1 ring-white/8">{g.recs.length}</div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-serif text-3xl leading-none transition group-hover:text-accent-2 sm:text-4xl">{g.name}</h3>
          <p className="mt-1 text-xs text-mute">
            {g.recs.length} {g.recs.length === 1 ? 'record' : 'records'}
            {g.c.loaded && !g.c.pending && g.c.total > 0 && (missing.length ? ` · ${missing.length} ${missing.length === 1 ? 'album' : 'albums'} missing` : ' · discography complete ✦')}
            {(!g.c.loaded || g.c.pending > 0) && ' · checking the discography…'}
          </p>
        </div>
        <ArrowRight size={18} className="text-faint transition group-hover:translate-x-1 group-hover:text-paper" />
      </Link>

      <div className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 pt-1 pb-4 sm:-mx-8 sm:gap-6 sm:px-8">
        {g.recs.map((r) => (
          <button key={r.id} onClick={() => openRecord(r.id)} className="group w-36 shrink-0 text-left sm:w-44">
            <Sleeve src={r.cover} title={r.title} artist={r.artistName} colorText={r.variant?.colorText} badge={r.autographed ? <Badge strong>✍ Signed</Badge> : undefined} />
            <p className="mt-3 truncate text-sm font-medium">{r.title}</p>
            <p className="truncate text-xs text-mute">{[r.year, r.variant?.colorText ?? r.variant?.label].filter(Boolean).join(' · ') || ' '}</p>
          </button>
        ))}
        {missing.length > 0 && (
          <Link to={`/artist/${g.id}`} className="group w-36 shrink-0 sm:w-44">
            <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[6px] border border-dashed border-white/15 transition group-hover:border-accent/50">
              <div className="absolute inset-0 grid grid-cols-2 opacity-25 blur-[1px] grayscale transition group-hover:opacity-40">
                {missing.slice(0, 4).map((m) => (
                  <Art key={m.masterId} src={m.thumb} title={m.title} rounded="" />
                ))}
              </div>
              <div className="relative text-center">
                <p className="font-serif text-4xl">+{missing.length}</p>
                <p className="text-xs text-mute">to complete</p>
              </div>
            </div>
          </Link>
        )}
      </div>
    </motion.section>
  )
}

function CoverGrid({ records }: { records: RecordItem[] }) {
  const { openRecord } = useUI()
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {records.map((r, i) => (
        <motion.button key={r.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 18) * 0.025 }} onClick={() => openRecord(r.id)} className="group text-left">
          <Sleeve src={r.cover} title={r.title} artist={r.artistName} colorText={r.variant?.colorText} badge={r.autographed ? <Badge strong>✍</Badge> : undefined} />
          <p className="mt-3 truncate text-sm font-medium">{r.title}</p>
          <p className="truncate text-xs text-mute">{r.artistName}</p>
        </motion.button>
      ))}
    </div>
  )
}

function LetterRail({ letters }: { letters: string[] }) {
  return (
    <nav className="fixed top-1/2 right-3 z-10 hidden -translate-y-1/2 flex-col items-center gap-0.5 lg:flex" aria-label="Alphabetical index">
      {letters.map((l) => (
        <button key={l} onClick={() => document.getElementById(`letter-${l}`)?.scrollIntoView({ behavior: 'smooth' })} className="grid size-6 place-items-center rounded-full text-[11px] font-medium text-faint transition hover:bg-white/10 hover:text-paper">
          {l}
        </button>
      ))}
    </nav>
  )
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="mx-auto flex min-h-[80dvh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }} className="relative mb-10 size-56">
        <div className="absolute inset-0 translate-x-14">
          <Disc className="h-full w-full" spinning />
        </div>
        <div className="absolute inset-0 rounded-md bg-gradient-to-br from-accent to-[#b8461a] shadow-2xl ring-1 ring-white/20">
          <div className="absolute bottom-5 left-5 text-left">
            <p className="font-serif text-4xl leading-none text-ink">Vinyl Collection</p>
            <p className="text-xs font-medium tracking-[.2em] text-ink/60 uppercase">Side A</p>
          </div>
        </div>
      </motion.div>
      <h1 className="font-serif text-5xl leading-none sm:text-6xl">Start your collection</h1>
      <p className="mt-4 text-mute">Add your first record: search for it, pick the exact pressing you own and the app does the rest, including telling you what you're missing.</p>
      <Button onClick={onAdd} className="mt-8 px-6 py-3.5 text-base">
        <Plus size={18} /> Add a record
      </Button>
    </div>
  )
}
