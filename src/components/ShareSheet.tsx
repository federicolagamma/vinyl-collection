import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Copy, ExternalLink, Link2, Link2Off, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cloudEnabled } from '../lib/cloud'
import { db } from '../lib/db'
import { createShare, shareUrl, stopShare, updateShare, type ShareSettings } from '../lib/share'
import { Switch } from './AddFlow'
import { Button, Sheet, Spinner } from './ui'
import { useToast } from '../lib/toast'

/** Create, copy and turn off the public link to the wishlist. */
export function ShareSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const share = useLiveQuery(async () => ((await db.settings.get('share'))?.value as ShareSettings | undefined) ?? null, [])
  const count = useLiveQuery(() => db.wishlist.count(), [])
  const [name, setName] = useState('')
  const [dreams, setDreams] = useState(true)
  const [notes, setNotes] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [confirmOff, setConfirmOff] = useState(false)
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    setError('')
    setConfirmOff(false)
    if (share) {
      setName(share.name ?? '')
      setDreams(share.dreams)
      setNotes(share.notes)
    }
  }, [open, share])

  const run = async (f: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await f()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const url = share ? shareUrl(share.id) : ''
  const copy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  const nativeShare = () => navigator.share?.({ title: name ? `${name}’s wishlist` : 'My vinyl wishlist', url }).catch(() => {})

  const option = (key: 'dreams' | 'notes', label: string, hint: string, on: boolean, set: (v: boolean) => void) => (
    <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
      <span>
        <span className="block text-sm">{label}</span>
        <span className="block text-xs text-mute">{hint}</span>
      </span>
      <Switch
        on={on}
        onChange={(v) => {
          set(v)
          if (share) void run(() => updateShare(key === 'dreams' ? { dreams: v } : { notes: v }))
        }}
      />
    </label>
  )

  return (
    <Sheet open={open} onClose={onClose} label="Share the wishlist">
      <div className="overflow-x-hidden overflow-y-auto overscroll-contain px-6 pt-8 pb-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-accent/15 text-accent">
            <Share2 size={20} />
          </span>
          <div>
            <h2 className="font-serif text-3xl leading-none">Share your wishlist</h2>
            <p className="mt-1 text-sm text-mute">Anyone with the link sees the records, where to find them and for how much. No sign-in, and no way to edit.</p>
          </div>
        </div>

        {!cloudEnabled ? (
          <p className="text-sm text-mute">{__DEMO__ ? 'Public links aren’t available in the demo: it has no server to publish them to.' : 'Sharing needs cloud sync (Supabase) turned on.'}</p>
        ) : (
          <div className="space-y-5">
            {share && (
              <div className="rounded-2xl bg-ok/[.07] p-4 ring-1 ring-ok/25">
                <p className="mb-2 flex items-center gap-2 text-xs font-medium text-ok">
                  <Link2 size={14} /> Link active · updates by itself when you change the wishlist
                </p>
                <p className="truncate rounded-xl bg-black/30 px-3 py-2.5 font-mono text-[13px] text-paper/90 select-all" data-no-drag>
                  {url}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button onClick={copy}>
                    {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy link'}
                  </Button>
                  {'share' in navigator && (
                    <Button variant="soft" onClick={nativeShare}>
                      <Share2 size={16} /> Send
                    </Button>
                  )}
                  <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-mute hover:bg-white/6 hover:text-paper">
                    <ExternalLink size={16} /> Preview
                  </a>
                </div>
              </div>
            )}

            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium tracking-[.14em] text-faint uppercase">Your name (optional)</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => share && name.trim() !== (share.name ?? '') && run(() => updateShare({ name: name.trim() || undefined }))}
                placeholder="e.g. Alex"
                autoCapitalize="words"
                className="input"
              />
              <span className="mt-1 block text-xs text-faint">The title will be “{name.trim() || '…'}’s wishlist”.</span>
            </label>

            <div className="divide-y divide-line rounded-2xl bg-white/3 ring-1 ring-white/6">
              {option('dreams', 'Dream records', 'Show them in a separate section', dreams, setDreams)}
              {option('notes', 'Notes', 'Your notes on records and offers', notes, setNotes)}
            </div>

            {error && <p className="rounded-xl bg-hi/10 px-4 py-3 text-sm text-hi">{error}</p>}

            {!share ? (
              <Button onClick={() => run(() => createShare({ name: name.trim() || undefined, dreams, notes }))} disabled={busy || !count} className="w-full py-3.5 text-[15px]">
                {busy ? <Spinner /> : <Link2 size={18} />} {count ? 'Create link' : 'Your wishlist is empty'}
              </Button>
            ) : confirmOff ? (
              <div className="flex gap-2">
                <Button
                  variant="soft"
                  className="flex-1 !text-hi"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await stopShare()
                      toast({ text: 'Link turned off' })
                    })
                  }
                >
                  <Link2Off size={16} /> Yes, turn off
                </Button>
                <Button variant="ghost" onClick={() => setConfirmOff(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <button onClick={() => setConfirmOff(true)} className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm text-mute hover:text-hi">
                <Link2Off size={16} /> Turn off link
              </button>
            )}
            {confirmOff && <p className="text-center text-xs text-faint">Anyone with the link will no longer see anything. You can create a new one later, with a different address.</p>}
          </div>
        )}
      </div>
    </Sheet>
  )
}
