import { motion } from 'motion/react'
import { Flame, Info } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Art } from '../components/Cover'
import { Badge } from '../components/ui'
import { PRIORITY } from '../lib/priority'
import type { Priority, RecordItem, WishItem } from '../lib/db'
import { euro, LOCALE, shopLabel } from '../lib/format'
import { useLibrary } from '../lib/hooks'
import { compact, rarity, sought, TIERS, type Tier } from '../lib/rarity'
import { refreshRecordStats } from '../lib/store'
import { useUI } from '../lib/ui-state'
import { bestOffer, bestPrice, offersOf } from '../lib/wish'

const round = (n: number) => Math.round(n * 100) / 100

export default function Stats() {
  const { records, wishlist, ready } = useLibrary()
  const [updating, setUpdating] = useState(true)

  useEffect(() => {
    refreshRecordStats().finally(() => setUpdating(false))
  }, [])

  const s = useMemo(() => computeStats(records ?? []), [records])
  if (!ready) return null

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-36 sm:px-8 sm:pt-12">
      <header className="mb-8">
        <h1 className="font-serif text-6xl leading-[.9] tracking-tight sm:text-8xl">
          Sta<em className="text-accent-2">tistics</em>
        </h1>
        <p className="mt-3 flex items-center gap-2 text-sm text-mute">
          {updating ? 'Updating rarity and prices from Discogs…' : `${records!.length} ${records!.length === 1 ? 'record' : 'records'} analysed`}
        </p>
      </header>

      {records!.length === 0 ? (
        wishlist!.length ? (
          <WishlistCost wishlist={wishlist!} />
        ) : (
          <p className="py-16 text-center text-mute">Add a few records to see your statistics.</p>
        )
      ) : (
        <div className="space-y-12">
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="You've spent" value={euro(round(s.spent))} sub={s.priced < records!.length ? `on ${s.priced} of ${records!.length} records with a price` : 'on the whole collection'} accent />
            <Tile
              label="Estimated value"
              value={s.valued ? euro(round(s.value)) : '—'}
              sub={s.valued ? (s.both ? `${s.delta >= 0 ? '+' : '−'}${euro(Math.abs(round(s.delta)))} vs. what you paid` : `lowest price on Discogs · ${s.valued} ${s.valued === 1 ? 'record' : 'records'}`) : 'needs the exact pressing'}
              tone={s.both ? (s.delta >= 0 ? 'up' : 'down') : undefined}
            />
            <Tile label="Average price" value={s.priced ? euro(round(s.spent / s.priced)) : '—'} sub={s.maxRec ? `most expensive: ${s.maxRec.title}` : 'no prices entered'} />
            <Tile label="Rare or legendary" value={String(s.tiers[2] + s.tiers[3])} sub={`${s.tiers[3]} legendary`} />
          </section>

          {s.priced === 0 && (
            <Hint>
              To see how much you've spent, open a record in your collection and enter the <b>price paid</b>. New records ask for it when you add them.
            </Hint>
          )}

          {wishlist!.length > 0 && <WishlistCost wishlist={wishlist!} />}

          {s.priced > 0 && <MonthlyChart months={s.months} />}

          {s.byArtist.length > 0 && (
            <section>
              <SectionTitle title="Where the money goes" sub="spending by artist" />
              <ul className="space-y-3">
                {s.byArtist.map((a, i) => (
                  <li key={a.id}>
                    <Link to={`/artist/${a.id}`} className="block">
                      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate">{a.name}</span>
                        <span className="shrink-0 text-mute tabular-nums">
                          {euro(round(a.total))} · {a.count}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/5">
                        <motion.div
                          className="h-full rounded-full bg-accent"
                          initial={{ width: 0 }}
                          whileInView={{ width: `${(a.total / s.byArtist[0].total) * 100}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.8, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <RaritySection s={s} total={records!.length} />
        </div>
      )}
    </div>
  )
}

/* ---------------- wishlist ---------------- */

/** What the wishlist would cost, split by priority. Prices are the ones the user found. */
function WishlistCost({ wishlist: all }: { wishlist: WishItem[] }) {
  const { openWish } = useUI()
  const wishlist = all.filter((w) => !w.dream)
  const dreams = all.filter((w) => w.dream)
  const dreamPrices = dreams.map(bestPrice).filter((n): n is number => n != null)
  const dreamTotal = dreamPrices.reduce((n, x) => n + x, 0)
  const priced = wishlist.filter((w) => bestPrice(w) != null).map((w) => ({ ...w, price: bestPrice(w), shop: bestOffer(w)?.shop }))
  const total = priced.reduce((n, w) => n + w.price!, 0)
  const rows = ([1, 2, 3] as Priority[])
    .map((p) => {
      const items = wishlist.filter((w) => w.priority === p)
      const withPrice = priced.filter((w) => w.priority === p)
      return { p, count: items.length, priced: withPrice.length, total: withPrice.reduce((n, w) => n + w.price!, 0) }
    })
    .filter((r) => r.count)
  const max = Math.max(...rows.map((r) => r.total), 1)
  const missing = wishlist.length - priced.length
  const cheapest = [...priced].sort((a, b) => a.price! - b.price!).slice(0, 3)
  const offers = wishlist.reduce((n, w) => n + offersOf(w).length, 0)
  // How much comparing saved: most expensive minus cheapest offer, for records with 2+ prices.
  const saved = wishlist.reduce((n, w) => {
    const ps = offersOf(w).map((o) => o.price).filter((x): x is number => x != null)
    return ps.length > 1 ? n + Math.max(...ps) - Math.min(...ps) : n
  }, 0)

  return (
    <section>
      <SectionTitle title="To buy" sub="what it would take to get your wishlist" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Whole wishlist" value={priced.length ? euro(round(total)) : '—'} sub={priced.length ? (missing ? `${missing} ${missing === 1 ? 'record' : 'records'} still without a price` : wishlist.length === 1 ? 'at the best price found' : `all ${wishlist.length} records, at the best price`) : 'note the price you find them at'} accent />
        <Tile label="Dream records" value={dreamPrices.length ? euro(Math.round(dreamTotal)) : '—'} sub={dreams.length ? `${dreams.length} ${dreams.length === 1 ? 'dream' : 'dreams'}${dreamPrices.length < dreams.length ? ` · ${dreams.length - dreamPrices.length} without a price` : ''} · not counted above` : 'no dreams yet'} />
        <Tile label="Saved by comparing" value={saved ? euro(round(saved)) : '—'} sub={saved ? 'between the priciest offer and the best one' : `${offers} ${offers === 1 ? 'offer saved' : 'offers saved'}: add more to compare`} />
        <Tile
          label="Most urgent only"
          value={rows.find((r) => r.p === 1)?.priced ? euro(round(rows.find((r) => r.p === 1)!.total)) : '—'}
          sub={`${rows.find((r) => r.p === 1)?.count ?? 0} to get right away`}
        />
      </div>

      {priced.length > 0 && (
        <ul className="mt-6 space-y-3">
          {rows.map((r, i) => (
            <li key={r.p}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 truncate">
                  <span className="size-2 rounded-full" style={{ background: PRIORITY[r.p].color }} />
                  {PRIORITY[r.p].long}
                </span>
                <span className="shrink-0 text-mute tabular-nums">
                  {r.priced ? euro(round(r.total)) : '—'} · {r.priced}/{r.count} priced
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/5">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: PRIORITY[r.p].color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(r.total / max) * 100}%` }}
                  transition={{ duration: 0.8, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {cheapest.length > 0 && (
        <div className="mt-6">
          <p className="mb-3 text-[11px] font-medium tracking-[.14em] text-faint uppercase">Cheapest to pick up</p>
          <ul className="space-y-2">
            {cheapest.map((w) => (
              <li key={w.id}>
                <button onClick={() => openWish(w.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white/[.03] p-2.5 text-left ring-1 ring-white/6 transition active:scale-[.99] sm:hover:bg-white/[.06]">
                  <Art src={w.cover} title={w.title} artist={w.artistName} className="size-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{w.title}</p>
                    <p className="truncate text-xs text-mute">
                      {w.artistName}
                      {w.shop ? ` · ${shopLabel(w.shop)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm tabular-nums">{euro(w.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!priced.length && <div className="mt-4"><Hint>Open a wishlist record and note <b>the price you found</b> and <b>where</b>: you'll see here what it would take to get them all.</Hint></div>}
    </section>
  )
}

/* ---------------- numbers ---------------- */

function computeStats(records: RecordItem[]) {
  const priced = records.filter((r) => r.price != null)
  const spent = priced.reduce((n, r) => n + (r.price ?? 0), 0)
  const valuedRecs = records.filter((r) => r.lowest != null)
  const value = valuedRecs.reduce((n, r) => n + (r.lowest ?? 0), 0)
  const both = records.filter((r) => r.lowest != null && r.price != null)
  const delta = both.reduce((n, r) => n + (r.lowest! - r.price!), 0)
  const maxRec = priced.reduce<RecordItem | undefined>((m, r) => (!m || (r.price ?? 0) > (m.price ?? 0) ? r : m), undefined)

  // Last 12 months, oldest first.
  const now = new Date()
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString(LOCALE, { month: 'short' }), year: d.getFullYear(), month: d.getMonth(), total: 0, count: 0 }
  })
  for (const r of priced) {
    const d = r.purchasedAt ? new Date(r.purchasedAt) : new Date(r.addedAt)
    const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`)
    if (m) {
      m.total += r.price ?? 0
      m.count++
    }
  }

  const artists = new Map<number, { id: number; name: string; total: number; count: number }>()
  for (const r of priced) {
    const a = artists.get(r.artistId) ?? { id: r.artistId, name: r.artistName, total: 0, count: 0 }
    a.total += r.price ?? 0
    a.count++
    artists.set(r.artistId, a)
  }
  const byArtist = [...artists.values()].sort((a, b) => b.total - a.total).slice(0, 6)

  const tiers: Record<Tier, number> = { 0: 0, 1: 0, 2: 0, 3: 0 }
  const rated: { r: RecordItem; t: Tier }[] = []
  for (const r of records) {
    const t = rarity(r)
    if (t === undefined) continue
    tiers[t]++
    rated.push({ r, t })
  }
  const rarest = rated.sort((a, b) => b.t - a.t || (a.r.have ?? 0) - (b.r.have ?? 0)).slice(0, 6)
  const unknown = records.filter((r) => !r.variant).length
  const pending = records.filter((r) => r.variant && r.have == null).length

  return { spent, priced: priced.length, value, valued: valuedRecs.length, both: both.length, delta, maxRec, months, byArtist, tiers, rarest, unknown, pending, rated: rated.length }
}

type S = ReturnType<typeof computeStats>

/* ---------------- pieces ---------------- */

function Tile({ label, value, sub, accent, tone }: { label: string; value: string; sub: string; accent?: boolean; tone?: 'up' | 'down' }) {
  return (
    <div className={`rounded-3xl p-4 ring-1 sm:p-5 ${accent ? 'bg-accent/10 ring-accent/20' : 'bg-white/[.035] ring-white/6'}`}>
      <p className="text-xs text-mute">{label}</p>
      <p className="mt-1 truncate text-[26px] leading-tight font-light tabular-nums sm:text-3xl">{value}</p>
      <p className={`mt-1 line-clamp-2 text-[11px] leading-snug ${tone === 'up' ? 'text-ok' : tone === 'down' ? 'text-hi' : 'text-faint'}`}>{sub}</p>
    </div>
  )
}

function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-5">
      <h2 className="font-serif text-4xl leading-none">{title}</h2>
      {sub && <p className="mt-1 text-sm text-mute">{sub}</p>}
    </div>
  )
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-3 rounded-2xl bg-white/[.035] p-4 text-sm leading-relaxed text-mute ring-1 ring-white/6">
      <Info size={17} className="mt-0.5 shrink-0 text-accent-2" />
      <span>{children}</span>
    </p>
  )
}

/** Spending per month. One series, so no legend: the title names it. Tap a bar to read it. */
function MonthlyChart({ months }: { months: S['months'] }) {
  const last = months.length - 1
  const [sel, setSel] = useState(last)
  const max = Math.max(...months.map((m) => m.total), 1)
  const m = months[sel]
  const year = months.reduce((n, x) => n + x.total, 0)
  const H = 140

  return (
    <section>
      <SectionTitle title="Monthly spending" sub={`last 12 months · ${euro(round(year))}`} />
      <div className="rounded-3xl bg-white/[.035] p-4 ring-1 ring-white/6 sm:p-6">
        <div className="mb-4 flex items-baseline justify-between">
          <p className="text-sm text-mute capitalize">
            {new Date(m.year, m.month).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })}
          </p>
          <p className="text-right">
            <span className="text-2xl font-light tabular-nums">{euro(round(m.total))}</span>
            <span className="ml-2 text-xs text-faint">
              {m.count} {m.count === 1 ? 'record' : 'records'}
            </span>
          </p>
        </div>
        <div className="relative" style={{ height: H }} role="img" aria-label="Monthly spending chart">
          {/* recessive guide lines */}
          {[0.5, 1].map((f) => (
            <div key={f} className="absolute inset-x-0 border-t border-dashed border-white/6" style={{ bottom: H * f }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {months.map((x, i) => (
              <button
                key={x.key}
                onClick={() => setSel(i)}
                onMouseEnter={() => setSel(i)}
                className="group relative flex h-full flex-1 items-end justify-center"
                aria-label={`${x.label} ${x.year}: ${euro(round(x.total))}`}
              >
                <motion.span
                  className={`block w-full max-w-7 rounded-t-[4px] transition-colors ${i === sel ? 'bg-accent' : x.total ? 'bg-accent/45 group-hover:bg-accent/70' : 'bg-white/8'}`}
                  initial={{ height: 0 }}
                  animate={{ height: x.total ? Math.max(4, (x.total / max) * H) : 2 }}
                  transition={{ duration: 0.7, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2 flex gap-[2px] border-t border-white/10 pt-2">
          {months.map((x, i) => (
            <span key={x.key} className={`flex-1 text-center text-[10px] ${i === sel ? 'text-paper' : 'text-faint'}`}>
              {x.label.charAt(0).toUpperCase()}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

function RaritySection({ s, total }: { s: S; total: number }) {
  const { openRecord } = useUI()
  const order: Tier[] = [3, 2, 1, 0]
  return (
    <section>
      <SectionTitle title="Rarity" sub="how many Discogs collectors own the same pressing as you" />

      {s.rated > 0 ? (
        <>
          <div className="flex h-4 gap-[2px] overflow-hidden rounded-full" role="img" aria-label="Rarity distribution">
            {order
              .filter((t) => s.tiers[t])
              .map((t) => (
                <motion.div key={t} initial={{ flexGrow: 0 }} animate={{ flexGrow: s.tiers[t] }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} style={{ background: TIERS[t].color, flexBasis: 0 }} title={`${TIERS[t].label}: ${s.tiers[t]}`} />
              ))}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            {order.map((t) => (
              <li key={t} className="flex items-start gap-2.5">
                <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ background: TIERS[t].color }} />
                <span>
                  <span className="block text-sm">
                    {TIERS[t].label} <span className="text-mute tabular-nums">{s.tiers[t]}</span>
                  </span>
                  <span className="block text-[11px] text-faint">{TIERS[t].hint}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Hint>{s.pending ? 'Fetching rarity data, this takes a few seconds.' : 'Rarity is based on the exact pressing: pick the version of your records.'}</Hint>
      )}

      {s.unknown > 0 && s.rated > 0 && (
        <p className="mt-4 text-xs text-faint">
          {s.unknown} of {total} records have no pressing set: open them and tap “Change pressing” to include them.
        </p>
      )}

      {s.rarest.length > 0 && (
        <div className="mt-8">
          <p className="mb-3 text-[11px] font-medium tracking-[.14em] text-faint uppercase">Your rarest records</p>
          <ul className="space-y-2">
            {s.rarest.map(({ r, t }) => (
              <li key={r.id}>
                <button onClick={() => openRecord(r.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white/[.03] p-2.5 text-left ring-1 ring-white/6 transition active:scale-[.99] sm:hover:bg-white/[.06]">
                  <Art src={r.cover} title={r.title} artist={r.artistName} className="size-14 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.title}</p>
                    <p className="truncate text-xs text-mute">{r.artistName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-faint">
                      {compact(r.have ?? 0)} have it · {compact(r.want ?? 0)} want it
                      {r.lowest != null ? ` · from ${euro(r.lowest)}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="rounded-full px-2 py-0.5 text-[10.5px] font-medium text-ink" style={{ background: TIERS[t].color }}>
                      {TIERS[t].label}
                    </span>
                    {sought(r) && (
                      <Badge>
                        <Flame size={11} /> sought after
                      </Badge>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
