import { useEffect, useRef } from 'react'
import { useStore } from '../store.ts'
import { addDays, dayKey } from '../lib/game.ts'

const SHADE = ['var(--raise)', '32%', '55%', '78%', '100%']
const level = (xp: number) => (xp === 0 ? 0 : xp < 40 ? 1 : xp < 90 ? 2 : xp < 180 ? 3 : 4)
const fill = (n: number) => (n ? `color-mix(in oklab, var(--ok) ${SHADE[n]}, var(--raise))` : SHADE[0])

/** Lịch học 26 tuần gần nhất, mỗi cột là một tuần bắt đầu từ thứ Hai */
export default function Heatmap({ weeks = 26 }: { weeks?: number }) {
  const days = useStore((s) => s.days)
  const today = dayKey()
  const wd = (new Date().getDay() + 6) % 7
  const start = addDays(today, -(weeks - 1) * 7 - wd)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => void (box.current!.scrollLeft = 9999), [])
  let month = ''
  return (
    <div>
      <div ref={box} className="overflow-x-auto pb-1">
        <div className="flex min-w-max gap-[3px]">
          <div className="mr-1.5 grid grid-rows-[18px_repeat(7,13px)] gap-[3px] text-[13px] leading-[13px] text-mute">
            <span /><span>T2</span><span /><span>T4</span><span /><span>T6</span><span /><span>CN</span>
          </div>
          {Array.from({ length: weeks }, (_, w) => {
            const first = addDays(start, w * 7)
            const m = first.slice(5, 7)
            const label = m !== month && w < weeks - 1 ? `Th${Number(m)}` : ''
            month = m
            return (
              <div key={w} className="grid grid-cols-[13px] grid-rows-[18px_repeat(7,13px)] gap-[3px]">
                <span className="whitespace-nowrap text-[13px] leading-[14px] text-mute">{label}</span>
                {Array.from({ length: 7 }, (_, d) => {
                  const k = addDays(first, d)
                  if (k > today) return <span key={d} />
                  const s = days[k]
                  const [y, mo, da] = k.split('-')
                  return <span key={d} title={`${da}/${mo}/${y}: ${s ? `${s.solved} bài, ${s.xp} XP` : 'không học'}`} className={`rounded-[3px] ${k === today ? 'ring-1 ring-brand' : ''}`} style={{ background: fill(level(s?.xp ?? 0)) }} />
                })}
              </div>
            )
          })}
        </div>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-mute">Ít {[0, 1, 2, 3, 4].map((n) => <span key={n} className="size-3 rounded-[3px]" style={{ background: fill(n) }} />)} Nhiều</p>
    </div>
  )
}
