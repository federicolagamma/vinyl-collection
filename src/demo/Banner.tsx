import { FlaskConical, RotateCcw, UserRound } from 'lucide-react'
import { useState } from 'react'

// Inside __DEMO__ so the real build never pulls the sample data in through Settings.
const reset = () => (__DEMO__ ? import('./boot').then((m) => m.resetDemo()) : Promise.resolve())

/** Two taps, so a stray click never wipes what the visitor tried out. */
export function ResetDemoButton({ className = '' }: { className?: string }) {
  const [sure, setSure] = useState(false)
  return (
    <button
      onClick={() => (sure ? void reset() : setSure(true))}
      onBlur={() => setSure(false)}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${sure ? 'bg-hi/15 text-hi ring-hi/40' : 'bg-white/6 text-paper ring-white/10 hover:bg-white/10'} ${className}`}
    >
      <RotateCcw size={13} /> {sure ? 'Tap again to reset' : 'Reset demo data'}
    </button>
  )
}

/** Shown on every page of the demo build. */
export function DemoBanner() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-3 sm:px-8 sm:pt-5">
      <div role="note" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-accent/8 px-4 py-2.5 text-sm ring-1 ring-accent/20">
        <FlaskConical size={16} className="shrink-0 text-accent-2" />
        <span className="font-medium text-accent-2">Demo — data is stored only in your browser</span>
        <span className="flex items-center gap-1.5 text-xs text-mute">
          <UserRound size={13} /> Signed in as Demo User
        </span>
        <ResetDemoButton className="ml-auto" />
      </div>
    </div>
  )
}
