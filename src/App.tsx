import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { BarChart3, Heart, Library, Plus, Settings2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { AddFlow } from './components/AddFlow'
import { Login } from './components/Login'
import { cloudEnabled, useSession } from './lib/cloud'
import { Disc } from './components/Cover'
import { RecordSheet } from './components/RecordSheet'
import { WishSheet } from './components/WishSheet'
import { Settings } from './components/Settings'
import { ToastProvider } from './components/ui'
import { db } from './lib/db'
import { DemoBanner } from './demo/Banner'
import { UICtx, type AddRequest, type UI } from './lib/ui-state'
import ArtistPage from './pages/Artist'
import Collection from './pages/Collection'
import Stats from './pages/Stats'
import Shared from './pages/Shared'
import Wishlist from './pages/Wishlist'

export default function App() {
  return (
    // BASE_URL is "/" normally and "/<repo>/" on GitHub Pages.
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <ToastProvider>
        <Routes>
          {/* Public, read-only shared wishlist: no sign-in. Needs the cloud, so not in the demo. */}
          {!__DEMO__ && <Route path="/s/:id" element={<Shared />} />}
          <Route path="*" element={<Gate />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  )
}

/** With the cloud configured, nothing is shown until the owner signs in. */
function Gate() {
  const { session, loading } = useSession()
  // The demo signs everyone in as "Demo User": there is no account to check.
  if (!cloudEnabled) return <Shell />
  if (loading) return <div className="grid min-h-dvh place-items-center"><Disc className="size-16" spinning /></div>
  return session ? <Shell /> : <Login />
}

function Shell() {
  const [add, setAdd] = useState<AddRequest | null>(null)
  const [recordId, setRecordId] = useState<string | null>(null)
  const [wishId, setWishId] = useState<string | null>(null)
  const [settings, setSettings] = useState(false)
  const loc = useLocation()

  const ui = useMemo<UI>(
    () => ({
      openAdd: (r) => setAdd({ mode: r?.mode ?? (location.pathname.slice(import.meta.env.BASE_URL.length - 1).startsWith('/wishlist') ? 'wishlist' : 'collection'), masterId: r?.masterId, wishId: r?.wishId, dream: r?.dream }),
      openRecord: setRecordId,
      openWish: setWishId,
      openSettings: () => setSettings(true),
    }),
    [],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === 'n' && !typing && !e.metaKey && !e.ctrlKey)) {
        e.preventDefault()
        ui.openAdd()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ui])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [loc.pathname])

  // Home-screen shortcut "Add record"
  useEffect(() => {
    if (new URLSearchParams(location.search).get('add')) {
      history.replaceState(null, '', location.pathname)
      ui.openAdd()
    }
  }, [ui])

  const closeAdd = useCallback(() => setAdd(null), [])
  const closeRecord = useCallback(() => setRecordId(null), [])
  const closeWish = useCallback(() => setWishId(null), [])
  const closeSettings = useCallback(() => setSettings(false), [])

  return (
    <UICtx.Provider value={ui}>
      <TopBar onAdd={() => ui.openAdd()} onSettings={() => setSettings(true)} />
      <main className="sm:pt-16">
        {__DEMO__ && <DemoBanner />}
        <Routes>
          <Route path="/" element={<Collection />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/artist/:id" element={<ArtistPage />} />
          <Route path="*" element={<Collection />} />
        </Routes>
      </main>
      <BottomBar onAdd={() => ui.openAdd()} onSettings={() => setSettings(true)} />
      <AddFlow request={add} onClose={closeAdd} onOpenSettings={() => setSettings(true)} />
      <RecordSheet id={recordId} onClose={closeRecord} />
      <WishSheet id={wishId} onClose={closeWish} />
      <Settings open={settings} onClose={closeSettings} />
    </UICtx.Provider>
  )
}

function useCounts() {
  const records = useLiveQuery(() => db.records.count(), []) ?? 0
  const wishlist = useLiveQuery(() => db.wishlist.count(), []) ?? 0
  return { records, wishlist }
}

const TABS = [
  { to: '/', label: 'Collection', icon: Library, key: 'records' as const },
  { to: '/wishlist', label: 'Wishlist', icon: Heart, key: 'wishlist' as const },
  { to: '/stats', label: 'Stats', icon: BarChart3, key: undefined },
]

function TopBar({ onAdd, onSettings }: { onAdd: () => void; onSettings: () => void }) {
  const counts = useCounts()
  return (
    <>
      {/* phone: a solid bar, so nothing scrolls blurred under the clock */}
      <div className="sticky top-0 z-40 border-b border-line bg-ink/92 pt-[env(safe-area-inset-top)] backdrop-blur-xl sm:hidden">
        <div className="flex h-14 items-center px-4">
          <Logo />
        </div>
      </div>
      <header className="fixed inset-x-0 top-0 z-40 hidden h-16 border-b border-line bg-ink/70 backdrop-blur-2xl sm:block">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-8">
          <Logo />
          <nav className="absolute left-1/2 flex -translate-x-1/2 rounded-full bg-white/5 p-1 ring-1 ring-white/8">
            {TABS.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.to === '/'} className="relative">
                {({ isActive }) => (
                  <span className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition ${isActive ? 'text-ink' : 'text-mute hover:text-paper'}`}>
                    {isActive && <motion.span layoutId="tabPill" className="absolute inset-0 rounded-full bg-paper" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                    <t.icon size={15} className="relative" />
                    <span className="relative">{t.label}</span>
                    {t.key && <span className={`relative text-xs tabular-nums ${isActive ? 'text-ink/50' : 'text-faint'}`}>{counts[t.key]}</span>}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={onSettings} className="grid size-9 place-items-center rounded-full text-mute transition hover:bg-white/6 hover:text-paper" aria-label="Settings">
              <Settings2 size={18} />
            </button>
            <button onClick={onAdd} className="flex items-center gap-2 rounded-full bg-paper py-2 pr-2 pl-4 text-sm font-medium text-ink transition hover:bg-white active:scale-95">
              <Plus size={16} /> Add
              <kbd className="rounded-full bg-ink/8 px-2 py-0.5 font-sans text-[11px] text-ink/50">⌘K</kbd>
            </button>
          </div>
        </div>
      </header>
    </>
  )
}

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <Disc className="size-8" />
      <span className="text-[21px] font-semibold tracking-[-0.03em] text-paper">Vinyl Collection</span>
    </Link>
  )
}

function BottomBar({ onAdd, onSettings }: { onAdd: () => void; onSettings: () => void }) {
  const counts = useCounts()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),10px)] sm:hidden">
      <div className="glass mx-auto flex max-w-md items-center rounded-[28px] p-1.5 shadow-[0_20px_50px_-10px_rgba(0,0,0,.9)]">
        <Tab to="/" label="Collection" icon={Library} count={counts.records} />
        <Tab to="/wishlist" label="Wishlist" icon={Heart} count={counts.wishlist} />
        <div className="flex flex-1 justify-center">
          <button onClick={onAdd} className="grid size-[52px] place-items-center rounded-full bg-accent text-ink shadow-[0_10px_30px_-8px_rgba(255,122,61,.7)] transition active:scale-90" aria-label="Add record">
            <Plus size={26} strokeWidth={2.5} />
          </button>
        </div>
        <Tab to="/stats" label="Stats" icon={BarChart3} />
        <button onClick={onSettings} className="flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[10.5px] font-medium text-faint transition active:scale-95">
          <Settings2 size={21} />
          More
        </button>
      </div>
    </nav>
  )
}

function Tab({ to, label, icon: Icon, count = 0 }: { to: string; label: string; icon: typeof Library; count?: number }) {
  return (
    <NavLink to={to} end={to === '/'} className="flex-1">
      {({ isActive }) => (
        <span className={`flex flex-col items-center gap-0.5 py-1.5 text-[10.5px] font-medium transition active:scale-95 ${isActive ? 'text-paper' : 'text-faint'}`}>
          <span className="relative">
            <Icon size={21} strokeWidth={isActive ? 2.3 : 1.8} />
            {count > 0 && <span className="absolute -top-1.5 -right-3.5 min-w-4 rounded-full bg-accent/90 px-1 text-center text-[9px] leading-4 font-semibold text-ink tabular-nums">{count}</span>}
          </span>
          {label}
        </span>
      )}
    </NavLink>
  )
}
