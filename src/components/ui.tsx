import type { CSSProperties, ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { animate, motion } from 'motion/react'
import { Star } from 'lucide-react'
import type { Difficulty } from '../lib/types.ts'
import { DIFF } from '../lib/game.ts'
import { trackById } from '../content/index.ts'

export { default as TrackIcon } from './TrackIcon.tsx'

export const colorVar = (c: string) => ({ '--c': c }) as CSSProperties
export const trackVar = (t: string) => colorVar(trackById[t].color)

export function Stars({ n, size = 14 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${n} trên 3 sao`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} size={size} className={i <= n ? 'fill-star text-star' : 'text-line'} />
      ))}
    </span>
  )
}

export const DiffTag = ({ d }: { d: Difficulty }) => <span className={`text-sm font-medium ${DIFF[d].cls}`}>{DIFF[d].label}</span>

export function Bar({ value, className = '', color = 'var(--brand)', label }: { value: number; className?: string; color?: string; label?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-raise ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} />
    </div>
  )
}

export function Ring({ value, size = 44, stroke = 4, color = 'var(--brand)', children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--raise)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: Math.max(0.001, Math.min(1, value)) }} transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  )
}

export function CountUp({ from = 0, to, delay = 0 }: { from?: number; to: number; delay?: number }) {
  const [n, setN] = useState(from)
  useEffect(() => {
    const c = animate(from, to, { duration: 0.9, delay, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [from, to, delay])
  return <span className="tabular-nums">{n.toLocaleString('vi-VN')}</span>
}

export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className={`mx-auto w-full px-4 pb-28 pt-6 md:px-8 md:pb-16 ${wide ? 'max-w-[1240px]' : 'max-w-[980px]'}`}>
      {children}
    </motion.div>
  )
}
