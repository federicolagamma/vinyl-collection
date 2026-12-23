import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { Track } from '../lib/discogs'

/** Songs of a title. With `preview`, only the first few until tapped open. */
export function Tracklist({ tracks, loading, preview, className = '' }: { tracks?: Track[]; loading?: boolean; preview?: number; className?: string }) {
  const [all, setAll] = useState(false)
  const list = (tracks ?? []).filter((t) => t.type_ === 'track')
  if (loading && !list.length) return <div className={`skeleton h-40 rounded-2xl ${className}`} />
  if (!list.length) return null
  const shown = preview && !all ? list.slice(0, preview) : list
  const hidden = list.length - shown.length

  return (
    <div className={className}>
      <p className="mb-2 flex items-baseline justify-between text-[11px] font-medium tracking-[.14em] text-faint uppercase">
        Tracklist <span className="tracking-normal normal-case">{list.length} {list.length === 1 ? 'track' : 'tracks'}</span>
      </p>
      <ol className="space-y-0.5 text-sm">
        {shown.map((t, i) => (
          <li key={i} className="flex gap-3 rounded-lg px-2 py-1.5 hover:bg-white/4">
            <span className="w-7 shrink-0 text-faint tabular-nums">{t.position || i + 1}</span>
            <span className="min-w-0 flex-1">{t.title}</span>
            <span className="text-faint tabular-nums">{t.duration}</span>
          </li>
        ))}
      </ol>
      {hidden > 0 && (
        <button onClick={() => setAll(true)} className="mt-1 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-mute hover:text-paper">
          <ChevronDown size={14} /> Show all ({hidden} more)
        </button>
      )}
    </div>
  )
}
