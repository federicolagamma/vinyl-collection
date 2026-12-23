import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import type { Priority } from '../lib/db'
import { PRIORITY } from '../lib/priority'
import { ToastCtx, type Toast } from '../lib/toast'

/* ---------- Sheet: bottom sheet on phones, centred panel on desktop ---------- */

export function Sheet({ open, onClose, children, wide = false, label }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean; label: string }) {
  const drag = useDragControls()
  const panel = useRef<HTMLDivElement>(null)
  // Phones: pull down from the grab bar or the sheet's header (not from buttons or fields).
  const grab = (e: RPointerEvent) => {
    if (window.innerWidth >= 640 || !panel.current) return
    const t = e.target as HTMLElement
    if (t.closest('input,textarea,select,button,a,label,[data-no-drag]')) return
    if (e.clientY - panel.current.getBoundingClientRect().top > 130) return
    drag.start(e)
  }
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={label}>
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className={`relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] select-none sm:select-auto pb-[env(safe-area-inset-bottom)] sm:pb-0 border border-line-2 bg-ink-2/95 shadow-2xl backdrop-blur-2xl sm:max-h-[86dvh] sm:rounded-[28px] ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'}`}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) onClose()
            }}
            ref={panel}
            onPointerDown={grab}
          >
            {/* Grab bar (phones) */}
            <div className="flex h-7 shrink-0 cursor-grab touch-none justify-center pt-2.5 sm:hidden" aria-hidden>
              <div className="h-1.5 w-11 rounded-full bg-white/25" />
            </div>
            <button onClick={onClose} className="absolute top-4 right-4 z-10 grid size-9 place-items-center rounded-full bg-white/6 text-mute transition hover:bg-white/12 hover:text-paper" aria-label="Close">
              <X size={18} />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/* ---------- Toasts ---------- */


export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const n = useRef(0)
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = ++n.current
    setItems((xs) => [...xs.slice(-2), { ...t, id }])
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 4200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-8">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="glass pointer-events-auto flex items-center gap-4 rounded-full py-2.5 pr-2.5 pl-5 text-sm shadow-xl"
            >
              <span>{t.text}</span>
              {t.action && (
                <button
                  onClick={() => {
                    t.action!.run()
                    setItems((xs) => xs.filter((x) => x.id !== t.id))
                  }}
                  className="rounded-full bg-white/10 px-3 py-1 font-medium text-accent-2 hover:bg-white/15"
                >
                  {t.action.label}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- Small pieces ---------- */

export function Ring({ value, size = 44, stroke = 4, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const done = value >= 1
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgb(255 255 255 / .08)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={done ? 'var(--color-ok)' : 'url(#ringGrad)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(1, value)) }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffb36b" />
            <stop offset="100%" stopColor="#ff7a3d" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-[11px] font-semibold tabular-nums">{children}</div>
    </div>
  )
}

export function Badge({ children, strong = false, tone }: { children: ReactNode; strong?: boolean; tone?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium tracking-wide whitespace-nowrap ${strong ? 'bg-accent/15 text-accent-2 ring-1 ring-accent/25' : 'bg-white/6 text-mute ring-1 ring-white/8'}`}
      style={tone ? { background: `${tone}22`, color: tone, boxShadow: `inset 0 0 0 1px ${tone}44` } : undefined}
    >
      {children}
    </span>
  )
}

export function PriorityPicker({ value, onChange, size = 'md' }: { value: Priority; onChange: (p: Priority) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="relative inline-flex rounded-full bg-white/5 p-0.5 ring-1 ring-white/8" role="radiogroup" aria-label="Priority">
      {([1, 2, 3] as Priority[]).map((p) => (
        <button
          key={p}
          role="radio"
          aria-checked={value === p}
          onClick={(e) => {
            e.stopPropagation()
            onChange(p)
          }}
          className={`relative rounded-full font-medium transition-colors ${size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'} ${value === p ? 'text-ink' : 'text-mute hover:text-paper'}`}
        >
          {value === p && <span className="absolute inset-0 rounded-full" style={{ background: PRIORITY[p].color }} />}
          <span className="relative">{PRIORITY[p].label}</span>
        </button>
      ))}
    </div>
  )
}

export function Button({ children, variant = 'primary', className = '', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' }) {
  const v =
    variant === 'primary'
      ? 'bg-paper text-ink hover:bg-white shadow-[0_8px_24px_-10px_rgba(255,255,255,.35)]'
      : variant === 'soft'
        ? 'bg-white/8 text-paper hover:bg-white/12 ring-1 ring-white/8'
        : 'text-mute hover:text-paper hover:bg-white/6'
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition active:scale-[.97] disabled:pointer-events-none disabled:opacity-40 ${v} ${className}`}
    >
      {children}
    </button>
  )
}

export function Spinner({ className = 'size-5' }: { className?: string }) {
  return (
    <div className={`${className} relative`}>
      <div className="disc spin-slow absolute inset-0 rounded-full" />
    </div>
  )
}
