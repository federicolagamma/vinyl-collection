import { useLiveQuery } from 'dexie-react-hooks'
import { ExternalLink, PenLine, Repeat2, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../lib/db'
import { getMaster, type Master } from '../lib/discogs'
import { badgesFromFormat, euro, vinylColor } from '../lib/format'
import { compact, rarity, TIERS } from '../lib/rarity'
import { useUI } from '../lib/ui-state'
import { Switch } from './AddFlow'
import { Disc, Sleeve } from './Cover'
import { Tracklist } from './Tracklist'
import { Badge, Button, Sheet } from './ui'
import { useToast } from '../lib/toast'

export function RecordSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const rec = useLiveQuery(() => (id ? db.records.get(id) : undefined), [id])
  const [master, setMaster] = useState<Master>()
  const [confirm, setConfirm] = useState(false)
  const toast = useToast()
  const { openAdd } = useUI()
  const photo = rec?.photo
  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : undefined), [photo])
  useEffect(() => () => void (photoUrl && URL.revokeObjectURL(photoUrl)), [photoUrl])

  useEffect(() => {
    setMaster(undefined)
    setConfirm(false)
    if (rec?.masterId) getMaster(rec.masterId).then(setMaster).catch(() => {})
  }, [rec?.masterId, id])

  const v = rec?.variant
  const tier = rec ? rarity(rec) : undefined
  const color = vinylColor(v?.colorText)

  return (
    <Sheet open={!!id && !!rec} onClose={onClose} wide label="Record details">
      {rec && (
        <div className="overflow-x-hidden overflow-y-auto overscroll-contain">
          <div className="relative overflow-hidden px-6 pt-10 pb-8 sm:px-8">
            {rec.cover && <img src={rec.cover} alt="" className="absolute inset-0 h-full w-full scale-150 object-cover opacity-30 blur-3xl" />}
            <div className="relative flex flex-col items-center gap-8 sm:flex-row sm:items-end">
              <div className="group w-52 shrink-0 sm:w-60">
                <Sleeve src={photoUrl ?? rec.cover} title={rec.title} artist={rec.artistName} colorText={v?.colorText} />
              </div>
              <div className="min-w-0 text-center sm:pb-2 sm:text-left">
                <Link to={`/artist/${rec.artistId}`} onClick={onClose} className="text-sm text-mute hover:text-paper">
                  {rec.artistName}
                </Link>
                <h2 className="font-serif text-5xl leading-[.95]">{rec.title}</h2>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                  {tier !== undefined && (
                    <span className="rounded-full px-2 py-0.5 text-[10.5px] font-medium text-ink" style={{ background: TIERS[tier].color }}>
                      {TIERS[tier].label}
                    </span>
                  )}
                  {rec.autographed && <Badge strong>✍ Signed</Badge>}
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
                  {rec.condition && <Badge>{rec.condition}</Badge>}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-8 px-6 pb-8 sm:grid-cols-[1fr_1.1fr] sm:px-8">
            <div className="space-y-5">
              <dl className="divide-y divide-line rounded-2xl bg-white/3 text-sm ring-1 ring-white/6">
                {(
                  [
                    ['Pressing', v ? [v.format, v.country, v.year].filter(Boolean).join(' · ') : 'Not specified'],
                    ['Label', v?.label ? `${v.label}${v.catno ? ` — ${v.catno}` : ''}` : undefined],
                    ['Original release', rec.year],
                    ['Collectors', rec.have != null ? `${compact(rec.have)} have it · ${compact(rec.want ?? 0)} want it` : undefined],
                    ['On the market', rec.lowest != null ? `from ${euro(rec.lowest)} · ${rec.forSale ?? 0} for sale` : undefined],
                    ['Genres', rec.genres?.join(', ')],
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

              <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/3 px-4 py-3 ring-1 ring-white/6">
                <span className="flex items-center gap-2.5 text-sm">
                  <PenLine size={16} className="text-accent-2" /> Signed
                </span>
                <Switch on={rec.autographed} onChange={(on) => db.records.update(rec.id, { autographed: on })} />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium tracking-[.14em] text-faint uppercase">Paid</span>
                  <span className="relative block">
                    <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-faint">€</span>
                    <input
                      key={`p${rec.id}`}
                      inputMode="decimal"
                      defaultValue={rec.price != null ? String(rec.price) : ''}
                      placeholder="0.00"
                      onBlur={(e) => {
                        const v = e.target.value.trim().replace(',', '.')
                        db.records.update(rec.id, { price: v && !isNaN(Number(v)) ? Number(v) : undefined })
                      }}
                      className="input pl-8"
                    />
                  </span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium tracking-[.14em] text-faint uppercase">Bought on</span>
                  <input key={`d${rec.id}`} type="date" defaultValue={rec.purchasedAt} onChange={(e) => db.records.update(rec.id, { purchasedAt: e.target.value || undefined })} className="input" />
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['M', 'NM', 'VG+', 'VG', 'G'].map((c) => (
                  <button
                    key={c}
                    onClick={() => db.records.update(rec.id, { condition: rec.condition === c ? undefined : c })}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 transition ${rec.condition === c ? 'bg-paper text-ink ring-paper' : 'bg-white/4 text-mute ring-white/8'}`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <textarea
                defaultValue={rec.notes}
                key={rec.id}
                onBlur={(e) => db.records.update(rec.id, { notes: e.target.value.trim() || undefined })}
                rows={3}
                placeholder="Notes on this copy…"
                className="input resize-none"
              />

              <div className="flex flex-wrap gap-2">
                {rec.masterId && (
                  <Button
                    variant="soft"
                    onClick={async () => {
                      const old = rec
                      onClose()
                      await db.records.delete(old.id)
                      openAdd({ mode: 'collection', masterId: old.masterId })
                      toast({ text: 'Pick the right pressing', action: { label: 'Undo', run: () => db.records.put(old) } })
                    }}
                  >
                    <Repeat2 size={16} /> Change pressing
                  </Button>
                )}
                {!__DEMO__ && v && (
                  <a href={`https://www.discogs.com/release/${v.releaseId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-mute hover:bg-white/6 hover:text-paper">
                    <ExternalLink size={16} /> Discogs
                  </a>
                )}
                {confirm ? (
                  <Button
                    variant="soft"
                    className="!text-hi"
                    onClick={async () => {
                      await db.records.delete(rec.id)
                      onClose()
                      toast({ text: `${rec.title} removed`, action: { label: 'Undo', run: () => db.records.put(rec) } })
                    }}
                  >
                    <Trash2 size={16} /> Confirm
                  </Button>
                ) : (
                  <Button variant="ghost" onClick={() => setConfirm(true)}>
                    <Trash2 size={16} /> Remove
                  </Button>
                )}
              </div>
            </div>

            <Tracklist tracks={master?.tracklist} loading={!master && !!rec.masterId} />
          </div>
        </div>
      )}
    </Sheet>
  )
}
