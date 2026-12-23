import { useLiveQuery } from 'dexie-react-hooks'
import { ExternalLink, Library, Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../lib/db'
import { getMarketStats, getMaster, getRelease, type Master, type Release } from '../lib/discogs'
import { badgesFromFormat, vinylColor } from '../lib/format'
import { useUI } from '../lib/ui-state'
import { Disc, Sleeve } from './Cover'
import { Switch } from './AddFlow'
import { Offers } from './Offers'
import { Tracklist } from './Tracklist'
import { Badge, Button, PriorityPicker, Sheet } from './ui'
import { PRIORITY } from '../lib/priority'
import { useToast } from '../lib/toast'

/** Everything about one wished-for record: where and for how much you found it, and its songs. */
export function WishSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const w = useLiveQuery(() => (id ? db.wishlist.get(id) : undefined), [id])
  const [master, setMaster] = useState<Master>()
  const [release, setRelease] = useState<Release>()
  const [market, setMarket] = useState<{ lowest?: number; forSale: number }>()
  const [loading, setLoading] = useState(false)
  const { openAdd } = useUI()
  const toast = useToast()

  const releaseId = w?.variant?.releaseId
  useEffect(() => {
    setMaster(undefined)
    setRelease(undefined)
    setMarket(undefined)
    if (!w?.masterId) return
    let live = true
    setLoading(true)
    Promise.all([getMaster(w.masterId).catch(() => undefined), releaseId ? getRelease(releaseId).catch(() => undefined) : undefined])
      .then(([m, r]) => {
        if (!live) return
        setMaster(m)
        setRelease(r)
      })
      .finally(() => live && setLoading(false))
    if (releaseId)
      getMarketStats(releaseId)
        .then((s) => live && setMarket({ lowest: s.lowest_price?.value, forSale: s.num_for_sale }))
        .catch(() => {})
    return () => {
      live = false
    }
  }, [w?.masterId, releaseId])

  const v = w?.variant
  const color = vinylColor(v?.colorText)
  const tracks = release?.tracklist?.length ? release.tracklist : master?.tracklist
  // The demo's sample records don't exist on Discogs: no link there.
  const marketUrl = !__DEMO__ && w && (v ? `https://www.discogs.com/sell/release/${v.releaseId}?currency=EUR` : w.masterId < 0 ? `https://www.discogs.com/sell/release/${-w.masterId}?currency=EUR` : `https://www.discogs.com/sell/list?master_id=${w.masterId}&format=Vinyl&currency=EUR`)

  const remove = async () => {
    if (!w) return
    await db.wishlist.delete(w.id)
    onClose()
    toast({ text: `${w.title} removed from wishlist`, action: { label: 'Undo', run: () => db.wishlist.put(w) } })
  }

  return (
    <Sheet open={!!id && !!w} onClose={onClose} wide label="Wishlist record details">
      {w && (
        <div className="overflow-x-hidden overflow-y-auto overscroll-contain">
          <div className="relative overflow-hidden px-6 pt-10 pb-8 sm:px-8">
            {w.cover && <img src={w.cover} alt="" className="absolute inset-0 h-full w-full scale-150 object-cover opacity-30 blur-3xl" />}
            <div className="relative flex flex-col items-center gap-8 sm:flex-row sm:items-end">
              <div className="group w-52 shrink-0 sm:w-60">
                <Sleeve src={w.cover} title={w.title} artist={w.artistName} colorText={v?.colorText} />
              </div>
              <div className="min-w-0 text-center sm:pb-2 sm:text-left">
                <Link to={`/artist/${w.artistId}`} onClick={onClose} className="text-sm text-mute hover:text-paper">
                  {w.artistName}
                </Link>
                <h2 className="font-serif text-5xl leading-[.95]">{w.title}</h2>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                  {w.dream ? (
                    <span className="dream-pill flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium text-ink">
                      <Sparkles size={11} /> Dream record
                    </span>
                  ) : (
                    <span className="rounded-full px-2 py-0.5 text-[10.5px] font-medium text-ink" style={{ background: PRIORITY[w.priority].color }}>
                      {PRIORITY[w.priority].long}
                    </span>
                  )}
                  {v?.colorText && (
                    <Badge tone={color?.startsWith('#') ? color : undefined}>
                      <Disc color={color} className="size-3" /> {v.colorText}
                    </Badge>
                  )}
                  {badgesFromFormat(v?.format).map((b) => (
                    <Badge key={b.label} strong={b.strong}>
                      {b.label}
                    </Badge>
                  ))}
                  {!v && <Badge>Any pressing</Badge>}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-8 px-6 pb-8 sm:grid-cols-[1fr_1.1fr] sm:px-8">
            <div className="space-y-5">
              <label className={`flex cursor-pointer items-center justify-between rounded-2xl px-4 py-3 ring-1 transition ${w.dream ? 'dream-card ring-dream/40' : 'bg-white/3 ring-white/6'}`}>
                <span className="flex items-center gap-3">
                  <Sparkles size={18} className="text-dream" />
                  <span>
                    <span className="block text-sm font-medium">Dream record</span>
                    <span className="block text-xs text-mute">Collector’s piece, next to impossible</span>
                  </span>
                </span>
                <Switch on={!!w.dream} onChange={(on) => db.wishlist.update(w.id, { dream: on || undefined })} />
              </label>

              {!w.dream && (
                <div>
                  <p className="mb-2 text-[11px] font-medium tracking-[.14em] text-faint uppercase">How badly you want it</p>
                  <PriorityPicker value={w.priority} onChange={(p) => db.wishlist.update(w.id, { priority: p })} />
                </div>
              )}

              <Offers key={w.id} w={w} market={market} />

              <dl className="divide-y divide-line rounded-2xl bg-white/3 text-sm ring-1 ring-white/6">
                {(
                  [
                    ['Pressing', v ? [v.format, v.country, v.year].filter(Boolean).join(' · ') : 'Any'],
                    ['Label', v?.label ? `${v.label}${v.catno ? ` — ${v.catno}` : ''}` : undefined],
                    ['Original release', w.year],
                    ['On Discogs', market && market.lowest == null ? 'none for sale right now' : undefined],
                  ] as const
                )
                  .filter(([, val]) => val)
                  .map(([k, val]) => (
                    <div key={k} className="flex justify-between gap-6 px-4 py-3">
                      <dt className="shrink-0 text-mute">{k}</dt>
                      <dd className="text-right">{val}</dd>
                    </div>
                  ))}
              </dl>

              <textarea
                key={`n${w.id}`}
                defaultValue={w.notes}
                onBlur={(e) => db.wishlist.update(w.id, { notes: e.target.value.trim() || undefined })}
                rows={2}
                placeholder="Notes: red vinyl only, max €40…"
                className="input resize-none"
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    onClose()
                    openAdd({ mode: 'collection', masterId: w.masterId, wishId: w.id })
                  }}
                >
                  <Library size={16} /> I bought it
                </Button>
                {marketUrl && (
                  <a href={marketUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-mute hover:bg-white/6 hover:text-paper">
                    <ExternalLink size={16} /> For sale on Discogs
                  </a>
                )}
                <Button variant="ghost" onClick={remove}>
                  <Trash2 size={16} /> Remove
                </Button>
              </div>
            </div>

            <Tracklist tracks={tracks} loading={loading} />
          </div>
        </div>
      )}
    </Sheet>
  )
}
