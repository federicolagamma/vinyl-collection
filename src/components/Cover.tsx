import { useMemo, useState } from 'react'
import { hashHue, initials, vinylColor } from '../lib/format'

/** Album artwork with a graceful generated fallback. */
export function Art({ src, title, artist, className = '', rounded = 'rounded-[6px]', dim = false }: { src?: string; title: string; artist?: string; className?: string; rounded?: string; dim?: boolean }) {
  // Track state per URL so a cached image that loads instantly is never hidden.
  const [loadedSrc, setLoadedSrc] = useState<string>()
  const [failedSrc, setFailedSrc] = useState<string>()
  const ok = !!src && failedSrc !== src
  const loaded = ok && loadedSrc === src
  const hue = hashHue(`${artist}${title}`)
  return (
    <div className={`relative aspect-square overflow-hidden ${rounded} ${className}`} style={{ background: `linear-gradient(135deg, hsl(${hue} 35% 22%), hsl(${(hue + 40) % 360} 30% 12%))` }}>
      {!ok || !loaded ? (
        <div className="absolute inset-0 flex flex-col justify-end p-[9%]">
          <span className="font-serif text-[clamp(14px,2.4vw,30px)] leading-none text-white/70">{initials(title) || '♪'}</span>
          {artist && <span className="mt-1 truncate text-[10px] tracking-wide text-white/40 uppercase">{artist}</span>}
        </div>
      ) : null}
      {ok && (
        <img
          src={src}
          alt=""
          loading="lazy"
          draggable={false}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,filter] duration-500 ${loaded ? 'opacity-100' : 'opacity-0'} ${dim ? 'grayscale-[85%] brightness-[.55] group-hover:grayscale-0 group-hover:brightness-100' : ''}`}
        />
      )}
      <div className={`pointer-events-none absolute inset-0 ${rounded} ring-1 ring-white/10 ring-inset`} />
    </div>
  )
}

/** The record itself; tinted when we know it's a coloured pressing. */
export function Disc({ color, label = '#ff7a3d', className = '', spinning = false }: { color?: string; label?: string; className?: string; spinning?: boolean }) {
  const style = useMemo(() => {
    const s: Record<string, string> = { '--label': label }
    if (color) {
      if (color.startsWith('conic')) {
        s.background = `radial-gradient(circle, ${label} 0 17%, #0d0c0b 17.5% 19%, transparent 19.5%), repeating-radial-gradient(circle, rgb(255 255 255 / .06) 0 1px, transparent 1px 3px), ${color}`
      } else {
        s['--vinyl'] = color
        s['--vinyl-edge'] = color
      }
    }
    return s as React.CSSProperties
  }, [color, label])
  return <div className={`disc relative aspect-square rounded-full ${spinning ? 'spin-slow' : ''} ${className}`} style={style} />
}

/**
 * Sleeve + record. On hover the record slides out of the sleeve,
 * in the colour of the pressing when Discogs tells us.
 */
export function Sleeve({
  src,
  title,
  artist,
  colorText,
  dim,
  badge,
  className = '',
}: {
  src?: string
  title: string
  artist?: string
  colorText?: string
  dim?: boolean
  badge?: React.ReactNode
  className?: string
}) {
  const color = vinylColor(colorText)
  return (
    <div className={`group/sleeve relative hover:z-10 ${className}`}>
      <div className="absolute inset-[4%] isolate transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover/sleeve:translate-x-[30%] group-hover/sleeve:rotate-[25deg]">
        <Disc color={color} className="h-full w-full" />
      </div>
      <div className="relative z-[2] shadow-[0_18px_40px_-18px_rgba(0,0,0,.9)] transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover/sleeve:-translate-x-[4%] group-hover/sleeve:-rotate-1">
        <Art src={src} title={title} artist={artist} dim={dim} />
        {badge && <div className="absolute top-1.5 left-1.5 flex gap-1">{badge}</div>}
      </div>
    </div>
  )
}
