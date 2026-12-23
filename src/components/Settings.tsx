import { Check, Download, ExternalLink, KeyRound, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getSetting, setSetting } from '../lib/db'
import { setToken, testToken } from '../lib/discogs'
import { exportData, importData, refreshFollowed } from '../lib/store'
import { cloudEnabled, saveTokenToCloud, signOut, supabase, sync, useSyncStatus } from '../lib/cloud'
import { Cloud, CloudOff, LogOut, RefreshCw } from 'lucide-react'
import { LOCALE } from '../lib/format'
import { Button, Sheet, Spinner } from './ui'
import { useToast } from '../lib/toast'
import { ResetDemoButton } from '../demo/Banner'
import { FlaskConical } from 'lucide-react'

export function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [token, setTok] = useState('')
  const [user, setUser] = useState<string>()
  const [state, setState] = useState<'idle' | 'testing' | 'error'>('idle')
  const [msg, setMsg] = useState('')
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    getSetting('token', '').then(setTok)
    getSetting<string | undefined>('discogsUser', undefined).then(setUser)
  }, [open])

  const save = async () => {
    setState('testing')
    try {
      if (token.trim()) {
        const id = await testToken(token)
        setUser(id.username)
        await setSetting('discogsUser', id.username)
      } else {
        setUser(undefined)
        await setSetting('discogsUser', undefined)
      }
      await setSetting('token', token.trim())
      setToken(token)
      void saveTokenToCloud(token.trim())
      setState('idle')
      toast({ text: token.trim() ? 'Discogs connected' : 'Token removed' })
      void refreshFollowed()
    } catch (e) {
      setState('error')
      setMsg((e as Error).message)
    }
  }

  const download = async () => {
    const blob = new Blob([await exportData()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `vinyl-collection-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <Sheet open={open} onClose={onClose} label="Settings">
      <div className="overflow-x-hidden overflow-y-auto overscroll-contain px-6 pt-8 pb-8 sm:px-8">
        <h2 className="font-serif text-4xl">Settings</h2>

        {__DEMO__ ? (
          <DemoSection />
        ) : (
          <>
        <section className="mt-7">
          <h3 className="flex items-center gap-2 font-medium">
            <KeyRound size={17} className="text-accent-2" /> Discogs connection
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-mute">
            Vinyl Collection gets its data on every record ever released from Discogs. It works without a token, but with a free personal token you see every cover in search results and requests are more than twice as fast.
          </p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-mute">
            <li>
              Sign in to Discogs and open{' '}
              <a className="inline-flex items-center gap-1 text-accent-2 underline-offset-2 hover:underline" href="https://www.discogs.com/settings/developers" target="_blank" rel="noreferrer">
                Settings → Developers <ExternalLink size={12} />
              </a>
            </li>
            <li>
              In the <b className="text-paper">Personal access token</b> section, press “Generate new token”.
            </li>
            <li>Copy the code that appears and paste it below. There’s no need to create an application or use “Consumer Key / Secret”.</li>
          </ol>
          <div className="mt-4 flex gap-2">
            <input type="password" value={token} onChange={(e) => setTok(e.target.value)} placeholder="Your personal token" className="input flex-1 font-mono" autoComplete="off" />
            <Button onClick={save} disabled={state === 'testing'}>
              {state === 'testing' ? <Spinner /> : <Check size={16} />} Save
            </Button>
          </div>
          {user && state !== 'error' && <p className="mt-2 text-sm text-ok">Connected as {user}</p>}
          {state === 'error' && <p className="mt-2 text-sm text-hi">{msg}</p>}
          <p className="mt-2 text-xs text-faint">The token stays on this device only.</p>
        </section>

        <CloudSection />
          </>
        )}

        <section className="mt-9">
          <h3 className="font-medium">File backup</h3>
          <p className="mt-2 text-sm text-mute">An extra copy, to keep wherever you like.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="soft" onClick={download}>
              <Download size={16} /> Export
            </Button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-mute ring-1 ring-white/8 transition hover:bg-white/6 hover:text-paper">
              <Upload size={16} /> Import
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  try {
                    const r = await importData(await f.text())
                    toast({ text: `Imported ${r.records} ${r.records === 1 ? 'record' : 'records'} and ${r.wishlist} wishlist ${r.wishlist === 1 ? 'item' : 'items'}` })
                  } catch (err) {
                    toast({ text: (err as Error).message })
                  }
                  e.target.value = ''
                }}
              />
            </label>
          </div>
        </section>
      </div>
    </Sheet>
  )
}

/** Demo build: no token, no cloud, just where the data lives and how to start over. */
function DemoSection() {
  return (
    <section className="mt-7">
      <h3 className="flex items-center gap-2 font-medium">
        <FlaskConical size={17} className="text-accent-2" /> Demo mode
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-mute">
        Signed in as <span className="text-paper">Demo User</span>. Search, pressings, prices and rarity come from a small built-in sample catalogue, so the demo never contacts any outside service and needs no API token.
      </p>
      <p className="mt-2 text-sm leading-relaxed text-mute">Everything you add or change is stored only in this browser. Reset to start again from the sample collection.</p>
      <ResetDemoButton className="mt-4 !px-4 !py-2 !text-sm" />
    </section>
  )
}

function CloudSection() {
  const st = useSyncStatus()
  const [email, setEmail] = useState<string>()
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    supabase?.auth.getUser().then(({ data }) => setEmail(data.user?.email))
  }, [])

  if (!cloudEnabled)
    return (
      <section className="mt-9">
        <h3 className="flex items-center gap-2 font-medium">
          <CloudOff size={17} className="text-mute" /> Cloud not set up
        </h3>
        <p className="mt-2 text-sm text-mute">Your data stays on this device only until you connect Supabase.</p>
      </section>
    )

  const when = st.last ? new Date(st.last).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'never'
  return (
    <section className="mt-9">
      <h3 className="flex items-center gap-2 font-medium">
        <Cloud size={17} className="text-accent-2" /> Cloud backup
      </h3>
      <p className="mt-2 text-sm text-mute">
        Signed in as <span className="text-paper">{email ?? '…'}</span>. Your collection and wishlist save automatically and stay the same on all your devices.
      </p>
      <p className={`mt-2 text-sm ${st.state === 'error' ? 'text-hi' : 'text-faint'}`}>
        {st.state === 'syncing' ? 'Syncing…' : st.state === 'offline' ? 'Offline: will save as soon as you’re back online' : st.state === 'error' ? `Error: ${st.error}` : `Last saved: ${when}`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="soft" onClick={() => void sync()} disabled={st.state === 'syncing'}>
          <RefreshCw size={16} className={st.state === 'syncing' ? 'animate-spin' : ''} /> Sync now
        </Button>
        {leaving ? (
          <Button variant="soft" className="!text-hi" onClick={() => void signOut()}>
            <LogOut size={16} /> Sign out and erase from this device
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => setLeaving(true)}>
            <LogOut size={16} /> Sign out
          </Button>
        )}
      </div>
    </section>
  )
}
