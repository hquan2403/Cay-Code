import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Gem, Snowflake } from 'lucide-react'
import type { Unit } from '../lib/types.ts'
import { useStore } from '../store.ts'
import { play } from '../lib/sound.ts'
import { celebrate } from '../lib/confetti.ts'
import { CountUp } from './ui.tsx'

/** Rương gỗ vẽ bằng SVG. Nắp là một nhóm riêng để xoay ra sau khi mở. */
export function ChestArt({ open, size = 200 }: { open: boolean; size?: number }) {
  return (
    <svg width={size} height={size * 0.9} viewBox="0 0 200 180" className="overflow-visible" aria-hidden>
      <ellipse cx="100" cy="166" rx="78" ry="9" fill="#0005" />
      {open && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <path d="M44 88 8 4h184l-36 84z" fill="#ffd84d" opacity=".22" />
          <path d="M62 88 48 14h104l-14 74z" fill="#fff0b0" opacity=".35" />
        </motion.g>
      )}
      <motion.g animate={open ? { y: -34, rotate: -9 } : { y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }} style={{ transformOrigin: '34px 88px' }}>
        <path d="M30 90V66c0-24 18-38 40-38h60c22 0 40 14 40 38v24z" fill="#a4562a" />
        <path d="M30 90V66c0-24 18-38 40-38h20v62z" fill="#bb6a36" />
        <path d="M54 90V32M146 90V32" stroke="#f2b632" strokeWidth="11" />
        <path d="M30 86h140" stroke="#f2b632" strokeWidth="9" />
        <path d="M46 48c4-7 12-11 22-12" stroke="#e39a63" strokeWidth="4" strokeLinecap="round" fill="none" />
      </motion.g>
      {open && <path d="M34 92h132v14H34z" fill="#3a1a08" />}
      {open && [[58, 92], [82, 86], [106, 90], [130, 87], [146, 94], [70, 96], [118, 97]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 9}l9 7-9 13-9-13z`} fill={i % 2 ? '#6cc7f0' : '#ffd84d'} />
      ))}
      <path d="M30 98h140v54a10 10 0 0 1-10 10H40a10 10 0 0 1-10-10z" fill="#8c4721" />
      <path d="M30 98h60v64H40a10 10 0 0 1-10-10z" fill="#a4562a" />
      <path d="M54 98v64M146 98v64" stroke="#d99a1e" strokeWidth="11" />
      <path d="M30 102h140" stroke="#f2b632" strokeWidth="9" />
      <rect x="84" y="86" width="32" height="38" rx="6" fill="#ffd84d" stroke="#a86f00" strokeWidth="3" />
      <circle cx="100" cy="101" r="5" fill="#5b3300" /><path d="M97.5 102h5l2 12h-9z" fill="#5b3300" />
    </svg>
  )
}

export default function Chest({ unit, close }: { unit: Unit; close: () => void }) {
  const [loot, setLoot] = useState<{ gems: number; freeze: boolean } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const open = () => {
    const r = useStore.getState().openChest(unit.id)
    if (!r) return close()
    setLoot(r)
    play('chest')
    setTimeout(() => celebrate(), 300)
  }
  useEffect(() => btn.current?.focus(), [loot])
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="chest-title" className="flex max-w-md flex-col items-center text-center text-white" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
        <motion.button onClick={loot ? undefined : open} aria-label="Rương phần thưởng" className="rounded-3xl" animate={loot ? {} : { rotate: [0, -4, 4, -4, 4, 0] }} transition={{ repeat: Infinity, repeatDelay: 1.1, duration: 0.6 }}>
          <ChestArt open={!!loot} size={240} />
        </motion.button>
        <h2 id="chest-title" className="mt-4 text-3xl font-extrabold leading-tight">{loot ? 'Phần thưởng của bạn' : unit.brief.length ? 'Dự án hoàn thành!' : 'Xong cả chương!'}</h2>
        <p className="mt-2 text-white/75">{unit.title}</p>
        {loot && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-5 flex flex-wrap justify-center gap-5 text-2xl font-extrabold">
            <span className="flex items-center gap-2 text-[#8bd8fa]"><Gem size={28} />+<CountUp to={loot.gems} delay={0.4} /></span>
            {loot.freeze && <span className="flex items-center gap-2"><Snowflake size={26} />+1 đóng băng chuỗi</span>}
          </motion.div>
        )}
        <button ref={btn} className="btn btn-brand mt-7 min-w-44" onClick={loot ? close : open}>{loot ? 'Nhận thưởng' : 'Mở rương'}</button>
      </motion.div>
    </motion.div>
  )
}
