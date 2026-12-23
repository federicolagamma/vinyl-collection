import { motion } from 'motion/react'
import { ArrowUpRight, Link2Off, MapPin, Sparkles, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Art, Disc } from '../components/Cover'
import { PRIORITY } from '../lib/priority'
import type { Priority } from '../lib/db'
import { euro, LOCALE, shopLabel } from '../lib/format'
import { fetchShare, type SharedItem, type SharedList, type SharedOffer } from '../lib/share'
import { href, isLink } from '../lib/wish'

const best = (i: SharedItem) => i.offers.filter((o) => o.price != null).sort((a, b) => a.price! - b.price!)[0]
const sortedOffers = (i: SharedItem) => [...i.offers].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
const byPrice = (a: SharedItem, b: SharedItem) => (best(a)?.price ?? Infinity) - (best(b)?.price ?? Infinity)

/** The public, read-only page behind a shared link. No sign-in needed. */
export default function Shared() {
  const { id = '' } = useParams()
  const [list, setList] = useState<SharedList | null>()
  const [error, setError] = useState('')
  const [sort, setSort] = useState<'priority' | 'price'>('priority')

  useEffect(() => {
    fetchShare(id)
      .then(setList)
      .catch((e) => setError((e as Error).message))
  }, [id])

  useEffect(() => {
    document.title = list?.name ? `${list.name}’s wishlist` : 'Vinyl wishlist'
  }, [list])

  const real = useMemo(() => (list?.items ?? []).filter((i) => !i.dream), [list])
  const dreams = useMemo(() => (list?.items ?? []).filter((i) => i.dream).sort(byPrice), [list])
  const total = real.reduce((n, i) => n + (best(i)?.price ?? 0), 0)
  const priced = real.filter((i) => best(i)).length

  const sections = useMemo(() => {
    if (sort === 'price') return [{ key: 'all', title: 'Cheapest first', items: [...real].sort(byPrice) }]
    return ([1, 2, 3] as Priority[])
      .map((p) => ({ key: String(p), p, title: PRIORITY[p].long, items: real.filter((i) => i.priority === p).sort(byPrice) }))
      .filter((s) => s.items.length)
  }, [real, sort])

  if (error || list === null)
    return (
      <Center>
        <Link2Off size={28} className="mb-4 text-faint" />
        <p className="font-serif text-3xl">{error ? 'Something went wrong' : 'Link not active'}</p>
        <p className="mt-2 max-w-xs text-sm text-mute">{error || 'This wishlist is no longer shared, or the link is wrong.'}</p>
      </Center>
    )
  if (!list)
    return (
      <Center>
        <Disc className="size-16" spinning />
      </Center>
    )

  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-4 pt-[max(env(safe-area-inset-top),20px)] pb-16 sm:px-8">
      <header className="pt-6 pb-8 sm:pt-12">
        <p className="flex items-center gap-2 text-xs font-medium tracking-[.14em] text-faint uppercase">
          <Disc className="size-4" /> Vinyl wishlist
        </p>
        <h1 className="mt-4 font-serif text-5xl leading-[.95] tracking-tight sm:text-7xl">
          {list.name ? (
            <>
              <em className="text-accent-2">{list.name}</em>’s wishlist
            </>
          ) : (
            <>
              Wish<em className="text-accent-2">list</em>
            </>
          )}
        </h1>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-3xl bg-white/[.035] p-4 ring-1 ring-white/6">
            <p className="text-xs text-mute">Records</p>
            <p className="mt-1 text-3xl font-light tabular-nums">{real.length}</p>
            <p className="mt-0.5 text-[11px] text-faint">{dreams.length ? `+ ${dreams.length} ${dreams.length === 1 ? 'dream' : 'dreams'}` : 'to find'}</p>
          </div>
          <div className="rounded-3xl bg-accent/10 p-4 ring-1 ring-accent/20">
            <p className="text-xs text-mute">To get them all</p>
            <p className="mt-1 truncate text-3xl font-light tabular-nums">{priced ? euro(Math.round(total * 100) / 100) : '—'}</p>
            <p className="mt-0.5 text-[11px] text-faint">{priced < real.length ? `${real.length - priced} without a price` : 'at the best price'}</p>
          </div>
        </div>

        {real.length > 1 && (
          <div className="mt-6 inline-flex rounded-full bg-white/5 p-1 ring-1 ring-white/8">
            {(
              [
                ['priority', 'By priority'],
                ['price', 'By price'],
              ] as const
            ).map(([k, label]) => (
              <button key={k} onClick={() => setSort(k)} className={`relative rounded-full px-4 py-1.5 text-sm transition ${sort === k ? 'text-ink' : 'text-mute hover:text-paper'}`}>
                {sort === k && <motion.span layoutId="sortPill" className="absolute inset-0 rounded-full bg-paper" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="space-y-10">
        {sections.map((s) => (
          <section key={s.key}>
            <div className="mb-3 flex items-center gap-2.5">
              {'p' in s && s.p && <span className="size-2.5 rounded-full" style={{ background: PRIORITY[s.p].color, boxShadow: `0 0 14px ${PRIORITY[s.p].color}` }} />}
              <h2 className="font-serif text-3xl">{s.title}</h2>
              <span className="text-sm text-mute">{s.items.length}</span>
            </div>
            <ul className="space-y-3">
              {s.items.map((i, n) => (
                <Item key={i.id} i={i} n={n} showPriority={sort === 'price'} />
              ))}
            </ul>
          </section>
        ))}

        {dreams.length > 0 && (
          <section className="dream-card -mx-4 px-4 py-8 ring-1 ring-dream/15 sm:mx-0 sm:rounded-[2rem] sm:px-6">
            <h2 className="flex items-center gap-2.5 font-serif text-3xl">
              <Sparkles size={20} className="text-dream" />
              <span>
                Dream <em className="dream-text">records</em>
              </span>
            </h2>
            <p className="mt-1 mb-5 text-sm text-mute">Collector’s pieces, next to impossible to find.</p>
            <ul className="space-y-3">
              {dreams.map((i, n) => (
                <Item key={i.id} i={i} n={n} dream />
              ))}
            </ul>
          </section>
        )}

        {list.items.length === 0 && <p className="py-12 text-center text-mute">This wishlist is empty, for now.</p>}
      </div>

      <footer className="mt-14 text-center text-xs text-faint">
        {list.updated_at && <p>Updated {new Date(list.updated_at).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
        <p className="mt-1 flex items-center justify-center gap-1.5">
          <Disc className="size-3" /> Vinyl Collection
        </p>
      </footer>
    </div>
  )
}

function Item({ i, n, showPriority, dream }: { i: SharedItem; n: number; showPriority?: boolean; dream?: boolean }) {
  const b = best(i)
  const offers = sortedOffers(i)
  const discogs = i.releaseId ? `https://www.discogs.com/sell/release/${i.releaseId}?currency=EUR` : i.masterId < 0 ? `https://www.discogs.com/sell/release/${-i.masterId}?currency=EUR` : `https://www.discogs.com/sell/list?master_id=${i.masterId}&format=Vinyl&currency=EUR`

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(n, 10) * 0.03, ease: [0.22, 1, 0.36, 1] }}
      className={`overflow-hidden rounded-3xl ring-1 ${dream ? 'bg-black/20 ring-dream/20' : 'bg-white/[.035] ring-white/6'}`}
    >
      <div className="flex items-center gap-4 p-3 pr-4">
        <Art src={i.cover} title={i.title} artist={i.artist} className="size-20 shrink-0 shadow-lg sm:size-24" rounded="rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-mute">{i.artist}</p>
          <p className="font-medium leading-snug sm:text-lg">{i.title}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-faint">
            {showPriority && (
              <span className="flex items-center gap-1" style={{ color: PRIORITY[i.priority].color }}>
                <span className="size-1.5 rounded-full" style={{ background: PRIORITY[i.priority].color }} /> {PRIORITY[i.priority].label}
              </span>
            )}
            {i.year && <span>{i.year}</span>}
            {i.version ? <span className="rounded-full bg-white/8 px-2 py-0.5 text-paper/80">{i.version}</span> : <span>any pressing</span>}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className={`text-xl font-light tabular-nums ${dream ? 'dream-text' : ''}`}>{b?.price != null ? euro(b.price) : '—'}</p>
          {b && offers.length > 1 && <p className="text-[10.5px] text-faint">best</p>}
        </div>
      </div>

      {i.notes && <p className="px-4 pb-3 text-sm text-mute italic">“{i.notes}”</p>}

      <div className="border-t border-line">
        {offers.length ? (
          <ul className="divide-y divide-line">
            {offers.map((o, k) => (
              <OfferLine key={k} o={o} top={offers.length > 1 && o === b} />
            ))}
          </ul>
        ) : (
          <a href={discogs} target="_blank" rel="noreferrer" className="flex items-center justify-between px-4 py-3 text-sm text-mute hover:bg-white/4 hover:text-paper">
            <span>Price unknown · search Discogs</span>
            <ArrowUpRight size={16} />
          </a>
        )}
      </div>
    </motion.li>
  )
}

function OfferLine({ o, top }: { o: SharedOffer; top: boolean }) {
  const url = isLink(o.shop) ? href(o.shop!) : undefined
  const body = (
    <>
      <span className="w-20 shrink-0 tabular-nums">{o.price != null ? euro(o.price) : '—'}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 truncate">
          <MapPin size={13} className="shrink-0 text-faint" />
          <span className="truncate">{o.shop ? shopLabel(o.shop) : 'No shop given'}</span>
          {top && (
            <span className="ml-1 flex shrink-0 items-center gap-1 rounded-full bg-ok/12 px-1.5 py-0.5 text-[10px] font-medium text-ok">
              <Trophy size={10} /> best
            </span>
          )}
        </span>
        {o.note && <span className="block truncate text-xs text-mute">{o.note}</span>}
      </span>
      {url && <ArrowUpRight size={16} className="shrink-0 text-mute" />}
    </>
  )
  const cls = `flex items-center gap-3 px-4 py-3 text-sm ${top ? 'bg-ok/[.05]' : ''}`
  return <li>{url ? <a href={url} target="_blank" rel="noreferrer" className={`${cls} hover:bg-white/4`}>{body}</a> : <div className={cls}>{body}</div>}</li>
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">{children}</div>
}
