import { AnimatePresence, motion } from 'motion/react'
import { Check, ExternalLink, MapPin, Plus, Trash2, Trophy } from 'lucide-react'
import { useState } from 'react'
import type { Offer, WishItem } from '../lib/db'
import { euro, shopLabel } from '../lib/format'
import { addOffer, href, isLink, offersOf, removeOffer, toPrice, updateOffer } from '../lib/wish'
import { Button } from './ui'

const priceText = (n?: number) => (n != null ? String(n) : '')

/** Every place the record was found, cheapest first, so they are easy to compare. */
export function Offers({ w, market }: { w: WishItem; market?: { lowest?: number; forSale: number } }) {
  const offers = [...offersOf(w)].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || a.addedAt - b.addedAt)
  const best = offers.find((o) => o.price != null)?.price
  const [open, setOpen] = useState<string>()
  const [adding, setAdding] = useState(offers.length === 0)

  return (
    <div>
      <p className="mb-2 flex items-baseline justify-between text-[11px] font-medium tracking-[.14em] text-faint uppercase">
        Where you found it
        {offers.length > 1 && <span className="tracking-normal normal-case">{offers.length} options</span>}
      </p>

      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {offers.map((o) => (
            <OfferRow key={o.id} w={w} o={o} best={best} open={open === o.id} onToggle={() => setOpen((x) => (x === o.id ? undefined : o.id))} />
          ))}
        </AnimatePresence>
      </ul>

      {market?.lowest != null && (
        <p className="mt-2 px-1 text-xs text-faint">
          On Discogs from {euro(market.lowest)} · {market.forSale} for sale
          {best != null && market.lowest < best ? ' · cheaper there' : ''}
        </p>
      )}

      <AnimatePresence initial={false} mode="wait">
        {adding ? (
          <NewOffer key="form" w={w} first={offers.length === 0} onDone={() => setAdding(false)} />
        ) : (
          <motion.button
            key="btn"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setAdding(true)}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 py-3 text-sm text-mute transition hover:border-white/30 hover:text-paper"
          >
            <Plus size={16} /> Add another option
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

function OfferRow({ w, o, best, open, onToggle }: { w: WishItem; o: Offer; best?: number; open: boolean; onToggle: () => void }) {
  const isBest = o.price != null && o.price === best
  const diff = o.price != null && best != null ? o.price - best : undefined
  const url = isLink(o.shop) ? href(o.shop!) : undefined

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      className={`overflow-hidden rounded-2xl ring-1 ${isBest ? 'bg-ok/[.07] ring-ok/25' : 'bg-white/3 ring-white/6'}`}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <button onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="w-20 shrink-0">
            <span className="block text-lg leading-tight font-light tabular-nums">{o.price != null ? euro(o.price) : '—'}</span>
            {isBest ? (
              <span className="flex items-center gap-1 text-[10.5px] font-medium text-ok">
                <Trophy size={11} /> Best
              </span>
            ) : diff ? (
              <span className="text-[10.5px] text-faint tabular-nums">+{euro(Math.round(diff * 100) / 100)}</span>
            ) : null}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 truncate text-sm">
              <MapPin size={13} className="shrink-0 text-faint" />
              <span className="truncate">{o.shop ? shopLabel(o.shop) : 'Where?'}</span>
            </span>
            {o.note && <span className="block truncate text-xs text-mute">{o.note}</span>}
          </span>
        </button>
        {url && (
          <a href={url} target="_blank" rel="noreferrer" className="grid size-9 shrink-0 place-items-center rounded-full bg-white/6 text-mute hover:text-paper" aria-label="Open link">
            <ExternalLink size={15} />
          </a>
        )}
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <div className="space-y-2 border-t border-line px-4 pt-3 pb-4">
              <OfferFields
                price={priceText(o.price)}
                shop={o.shop ?? ''}
                note={o.note ?? ''}
                onPrice={(v) => updateOffer(w, o.id, { price: toPrice(v) })}
                onShop={(v) => updateOffer(w, o.id, { shop: v.trim() || undefined })}
                onNote={(v) => updateOffer(w, o.id, { note: v.trim() || undefined })}
                commitOnBlur
              />
              <div className="flex justify-between">
                <button onClick={onToggle} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-mute hover:text-paper">
                  <Check size={14} /> Done
                </button>
                <button onClick={() => removeOffer(w, o.id)} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-mute hover:text-hi">
                  <Trash2 size={14} /> Delete option
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}

function NewOffer({ w, first, onDone }: { w: WishItem; first: boolean; onDone: () => void }) {
  const [price, setPrice] = useState('')
  const [shop, setShop] = useState('')
  const [note, setNote] = useState('')
  const ok = toPrice(price) != null || shop.trim()

  const add = async () => {
    if (!ok) return
    await addOffer(w, { price: toPrice(price), shop: shop.trim() || undefined, note: note.trim() || undefined })
    setPrice('')
    setShop('')
    setNote('')
    onDone()
  }

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 space-y-2 rounded-2xl bg-white/3 p-3 ring-1 ring-white/8">
      <OfferFields price={price} shop={shop} note={note} onPrice={setPrice} onShop={setShop} onNote={setNote} />
      <div className="flex gap-2">
        <Button onClick={add} disabled={!ok} className="flex-1">
          <Plus size={16} /> {first ? 'Save' : 'Add option'}
        </Button>
        {!first && (
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </motion.div>
  )
}

/** Price + where + note. Controlled for a new offer, saved on blur for an existing one. */
function OfferFields(p: { price: string; shop: string; note: string; onPrice: (v: string) => void; onShop: (v: string) => void; onNote: (v: string) => void; commitOnBlur?: boolean }) {
  const bind = (value: string, set: (v: string) => void) => (p.commitOnBlur ? { defaultValue: value, onBlur: (e: React.FocusEvent<HTMLInputElement>) => set(e.target.value) } : { value, onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(e.target.value) })
  return (
    <>
      <div className="grid grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] gap-2">
        <span className="relative block">
          <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-faint">€</span>
          <input inputMode="decimal" placeholder="Price" aria-label="Price" className="input pl-8" {...bind(p.price, p.onPrice)} />
        </span>
        <span className="relative block">
          <MapPin size={15} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-faint" />
          <input placeholder="Shop or link" aria-label="Where" className="input pl-9" {...bind(p.shop, p.onShop)} />
        </span>
      </div>
      <input placeholder="Note: used, €8 shipping, condition…" aria-label="Note" className="input text-sm" {...bind(p.note, p.onNote)} />
    </>
  )
}
