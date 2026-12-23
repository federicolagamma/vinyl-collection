import { AnimatePresence, motion } from 'motion/react'
import { Heart, Library, MapPin, Plus, Share2, Sparkles, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Art, Disc } from '../components/Cover'
import { ShareSheet } from '../components/ShareSheet'
import { Badge, Button, PriorityPicker } from '../components/ui'
import { PRIORITY } from '../lib/priority'
import { useToast } from '../lib/toast'
import { db, type Priority, type WishItem } from '../lib/db'
import { euro, shopLabel } from '../lib/format'
import { useLibrary } from '../lib/hooks'
import { useUI } from '../lib/ui-state'
import { bestOffer, bestPrice, offersOf } from '../lib/wish'

export default function Wishlist() {
  const { wishlist, ready } = useLibrary()
  const { openAdd } = useUI()
  const [only, setOnly] = useState<Priority | 0 | 'dream'>(0)
  const [sharing, setSharing] = useState(false)
  const shared = useLiveQuery(async () => !!(await db.settings.get('share'))?.value, [])

  const real = useMemo(() => (wishlist ?? []).filter((w) => !w.dream), [wishlist])
  const dreams = useMemo(() => (wishlist ?? []).filter((w) => w.dream).sort((a, b) => (bestPrice(b) ?? 0) - (bestPrice(a) ?? 0) || b.addedAt - a.addedAt), [wishlist])

  const groups = useMemo(() => {
    if (only === 'dream') return []
    const list = [...real].sort((a, b) => a.priority - b.priority || b.addedAt - a.addedAt)
    return ([1, 2, 3] as Priority[]).map((p) => ({ p, items: list.filter((w) => w.priority === p) })).filter((g) => g.items.length && (!only || g.p === only))
  }, [real, only])

  // Dream records stay out of the shopping total: they are a different kind of money.
  const toBuy = useMemo(() => {
    const prices = real.map(bestPrice).filter((n): n is number => n != null)
    return { priced: prices.length, total: Math.round(prices.reduce((n, x) => n + x, 0) * 100) / 100 }
  }, [real])

  if (!ready) return null

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-32 sm:px-8 sm:pt-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-6xl leading-[.9] tracking-tight sm:text-8xl">
            Wish<em className="text-accent-2">list</em>
          </h1>
          <p className="mt-4 text-mute">
            {wishlist!.length ? `${real.length} ${real.length === 1 ? 'record' : 'records'} to hunt down` : 'What you want, in order of urgency.'}
            {dreams.length > 0 && <span className="dream-text"> · {dreams.length} {dreams.length === 1 ? 'dream' : 'dreams'}</span>}
          </p>
          {toBuy.priced > 0 && (
            <p className="mt-1 text-sm text-mute">
              You need <span className="font-medium text-paper tabular-nums">{euro(toBuy.total)}</span>
              {toBuy.priced < real.length ? ` · ${real.length - toBuy.priced} without a price` : ' to get them all'}
            </p>
          )}
          {wishlist!.length > 0 && <p className="mt-1 text-xs text-faint sm:hidden">Tap a record for price, shop and tracklist · swipe left to delete</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="soft" onClick={() => openAdd({ mode: 'wishlist' })}>
            <Plus size={16} /> Add
          </Button>
          {wishlist!.length > 0 && (
            <Button variant={shared ? 'soft' : 'ghost'} onClick={() => setSharing(true)} className={shared ? '!text-ok' : ''}>
              <Share2 size={16} /> {shared ? 'Shared' : 'Share'}
            </Button>
          )}
        </div>
      </header>
      <ShareSheet open={sharing} onClose={() => setSharing(false)} />

      {wishlist!.length > 0 && (
        <div className="no-scrollbar mb-8 flex gap-2 overflow-x-auto">
          {([0, 1, 2, 3] as const).map((p) => {
            const n = p ? real.filter((w) => w.priority === p).length : wishlist!.length
            return (
              <button key={p} onClick={() => setOnly(p)} className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm ring-1 transition ${only === p ? 'bg-paper text-ink ring-paper' : 'bg-white/4 text-mute ring-white/8 hover:text-paper'}`}>
                {p ? <span className="size-2 rounded-full" style={{ background: PRIORITY[p].color }} /> : null}
                {p ? PRIORITY[p].long : 'All'}
                <span className="opacity-50">{n}</span>
              </button>
            )
          })}
          <button onClick={() => setOnly('dream')} className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm ring-1 transition ${only === 'dream' ? 'dream-pill text-ink ring-transparent' : 'bg-white/4 text-mute ring-white/8 hover:text-paper'}`}>
            <Sparkles size={14} className={only === 'dream' ? '' : 'text-dream'} /> Dreams
            <span className="opacity-50">{dreams.length}</span>
          </button>
        </div>
      )}

      {wishlist!.length === 0 && (
        <div className="flex flex-col items-center py-20 text-center text-mute">
          <div className="relative mb-6 size-28">
            <Disc className="h-full w-full opacity-60" />
            <Heart className="absolute inset-0 m-auto text-accent" size={28} fill="currentColor" />
          </div>
          <p className="max-w-sm">Add records from search, or tap the heart on any album you’re missing on an artist’s page.</p>
        </div>
      )}

      <div className="space-y-12">
        {groups.map((g) => (
          <section key={g.p}>
            <div className="mb-4 flex items-center gap-3">
              <span className="size-2.5 rounded-full" style={{ background: PRIORITY[g.p].color, boxShadow: `0 0 16px ${PRIORITY[g.p].color}` }} />
              <h2 className="font-serif text-3xl">{PRIORITY[g.p].long}</h2>
              <span className="text-sm text-mute">{g.items.length}</span>
            </div>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {g.items.map((w) => (
                  <WishRow key={w.id} w={w} />
                ))}
              </AnimatePresence>
            </ul>
          </section>
        ))}
        {(only === 0 || only === 'dream') && <Dreams items={dreams} />}
      </div>
    </div>
  )
}

/** Collector's pieces: big covers, shown like a little exhibition. */
function Dreams({ items }: { items: WishItem[] }) {
  const { openAdd, openWish } = useUI()
  const total = items.map(bestPrice).filter((n): n is number => n != null).reduce((n, x) => n + x, 0)
  return (
    <section className="dream-card -mx-4 rounded-none px-4 py-8 ring-1 ring-dream/15 sm:mx-0 sm:rounded-[2rem] sm:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2.5 font-serif text-4xl leading-none">
            <Sparkles size={22} className="text-dream" />
            <span>
              Dream <em className="dream-text">records</em>
            </span>
          </h2>
          <p className="mt-2 text-sm text-mute">{items.length ? (total ? `Getting them all would take ${euro(Math.round(total))}. Someday.` : 'Collector’s pieces, next to impossible.') : 'Rare, pricey collector’s pieces: the ones you dream of but can hardly ever find.'}</p>
        </div>
        <Button variant="soft" onClick={() => openAdd({ mode: 'wishlist', dream: true })}>
          <Plus size={16} /> Add a dream
        </Button>
      </div>
      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((w, i) => {
            const best = bestOffer(w)
            return (
              <motion.li key={w.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <button onClick={() => openWish(w.id)} className="group block w-full text-left">
                  <div className="relative rounded-xl p-[2px] transition group-active:scale-[.98]" style={{ background: 'linear-gradient(135deg, #d6b4ff66, #ffd59a55, #9fe3ff55)' }}>
                    <Art src={w.cover} title={w.title} artist={w.artistName} className="aspect-square w-full" rounded="rounded-[10px]" />
                  </div>
                  <p className="mt-2.5 truncate text-sm font-medium">{w.title}</p>
                  <p className="truncate text-xs text-mute">{w.artistName}</p>
                  <p className="mt-1 truncate text-xs">
                    {best?.price != null ? <span className="dream-text font-medium tabular-nums">{euro(best.price)}</span> : <span className="text-faint">price unknown</span>}
                    {w.variant?.colorText && <span className="text-faint"> · {w.variant.colorText}</span>}
                  </p>
                </button>
              </motion.li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function WishRow({ w }: { w: WishItem }) {
  const { openAdd, openWish } = useUI()
  const toast = useToast()
  const offers = offersOf(w)
  const best = bestOffer(w)
  const remove = async () => {
    navigator.vibrate?.(12)
    await db.wishlist.delete(w.id)
    toast({ text: 'Removed from wishlist', action: { label: 'Undo', run: () => db.wishlist.add(w) } })
  }
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -80 }}
      transition={{ type: 'spring', stiffness: 400, damping: 36 }}
      className="relative overflow-hidden rounded-2xl"
    >
      {/* revealed when swiping left on phones */}
      <div className="absolute inset-0 flex items-center justify-end rounded-2xl bg-hi/80 pr-6 text-ink sm:hidden">
        <Trash2 size={20} />
      </div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.6, right: 0 }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -110) remove()
        }}
        className="group relative flex items-center gap-4 rounded-2xl bg-ink-3 p-2.5 pr-3 ring-1 ring-white/6 transition-colors sm:gap-5 sm:bg-white/[.03] sm:p-3 sm:pr-4 sm:hover:bg-white/[.06]"
      >
      <button onClick={() => openWish(w.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left sm:gap-5" aria-label={`Open ${w.title}`}>
        <div className="relative shrink-0">
          <Art src={w.cover} title={w.title} artist={w.artistName} className="size-16 sm:size-20" />
          <span className="absolute -top-1 -left-1 size-3 rounded-full ring-2 ring-ink" style={{ background: PRIORITY[w.priority].color }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-mute">{w.artistName}</p>
          <p className="truncate font-medium sm:text-lg">{w.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {best?.price != null && <span className="rounded-full bg-ok/12 px-2 py-0.5 text-[11px] font-medium text-ok tabular-nums">{euro(best.price)}</span>}
            {(best ?? offers[0])?.shop && (
              <span className="flex max-w-[11rem] items-center gap-1 truncate text-xs text-mute">
                <MapPin size={11} className="shrink-0" />
                <span className="truncate">{shopLabel((best ?? offers[0]).shop!)}</span>
              </span>
            )}
            {offers.length > 1 && <span className="text-[11px] text-faint">+{offers.length - 1} {offers.length === 2 ? 'option' : 'options'}</span>}
            {w.variant && <Badge strong>{w.variant.colorText ?? [w.variant.label, w.variant.country, w.variant.year].filter(Boolean).join(' · ')}</Badge>}
            {!offers.length && w.year && <span className="text-xs text-faint">{w.year}</span>}
            {w.notes && <span className="hidden truncate text-xs text-mute italic sm:inline">“{w.notes}”</span>}
          </div>
        </div>
      </button>
      <div className="hidden sm:block">
        <PriorityPicker size="sm" value={w.priority} onChange={(p) => db.wishlist.update(w.id, { priority: p })} />
      </div>
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
        <button
          onClick={() => openAdd({ mode: 'collection', masterId: w.masterId, wishId: w.id })}
          className="flex items-center gap-1.5 rounded-full bg-paper px-3 py-2 text-xs font-medium text-ink transition hover:bg-white active:scale-95"
          title="Bought it: pick the pressing and move it to your collection"
        >
          <Library size={14} /> <span className="hidden sm:inline">Bought</span>
        </button>
        <button
          onClick={() => {
            const next = ((w.priority % 3) + 1) as Priority
            db.wishlist.update(w.id, { priority: next })
          }}
          className="rounded-full px-3 py-1.5 text-[11px] font-medium sm:hidden"
          style={{ color: PRIORITY[w.priority].color, background: `${PRIORITY[w.priority].color}1f` }}
        >
          {PRIORITY[w.priority].label}
        </button>
        <button
          onClick={remove}
          className="hidden size-8 place-items-center rounded-full text-faint opacity-0 transition group-hover:opacity-100 hover:bg-white/8 hover:text-hi sm:grid"
          aria-label="Remove"
        >
          <Trash2 size={15} />
        </button>
      </div>
      </motion.div>
    </motion.li>
  )
}
