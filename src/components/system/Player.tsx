import { useEffect, useState } from 'react'
import { CircleCheck, CircleX, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import type { Trip } from '../../system/engine.ts'
import type { Glow, Move } from './parts.tsx'

export interface Playing { trip: Trip; name: string; i: number; auto: boolean }

/** Phát lại một chuyến đi từng chặng một. Trả về chặng đang chạy để tô sáng máy và đường nối. */
export function usePlayer() {
  const [now, setNow] = useState<Playing | null>(null)
  const start = (trip: Trip, name: string) => setNow({ trip, name, i: 0, auto: true })
  const go = (i: number, auto = false) => setNow((p) => p && { ...p, i: Math.max(0, Math.min(p.trip.steps.length, i)), auto })
  useEffect(() => {
    if (!now?.auto || now.i >= now.trip.steps.length) return
    const t = setTimeout(() => go(now.i + 1, true), 1150)
    return () => clearTimeout(t)
  }, [now])
  const step = now?.trip.steps[now.i]
  const moveOf = (a: string, b: string): Move | null => {
    if (!now || !step) return null
    const [x, y] = step.back ? [step.to, step.from] : [step.from, step.to]
    return x === a && y === b ? { key: now.i, back: step.back, bad: step.bad, say: step.say } : null
  }
  const glowOf = (id: string): Glow => {
    if (!now) return null
    if (step) return step.to === id ? (step.bad ? 'bad' : 'hot') : step.from === id ? 'hot' : null
    const end = now.trip.steps.at(-1)
    return !now.trip.ok && end?.[end.back ? 'from' : 'to'] === id ? 'bad' : null
  }
  return { now, start, go, stop: () => setNow(null), moveOf, glowOf }
}

export function PlayerBar({ player, nameOf }: { player: ReturnType<typeof usePlayer>; nameOf: (id: string) => string }) {
  const { now, go, stop } = player
  if (!now) return null
  const { trip, i, auto, name } = now
  const total = trip.steps.length
  const step = trip.steps[i]
  const btn = 'grid size-9 place-items-center rounded-lg hover:bg-raise disabled:opacity-40'
  return (
    <div className="panel flex items-center gap-3 p-2.5 shadow-xl" aria-live="polite">
      <div className="flex shrink-0">
        <button className={btn} aria-label="Lùi một chặng" disabled={!i} onClick={() => go(i - 1)}><SkipBack size={16} /></button>
        <button className={btn} aria-label={auto && step ? 'Tạm dừng' : 'Phát'} onClick={() => (step ? go(i, !auto) : go(0, true))}>{auto && step ? <Pause size={16} /> : <Play size={16} />}</button>
        <button className={btn} aria-label="Tới một chặng" disabled={!step} onClick={() => go(i + 1)}><SkipForward size={16} /></button>
      </div>
      <div className="min-w-0 flex-1 text-sm">
        {step ? (
          <>
            <p className="text-[13px] text-mute">{name}, chặng {i + 1}/{total}: {nameOf(step.from)} → {nameOf(step.to)}</p>
            <p className={`truncate font-mono text-[13px] font-semibold ${step.bad ? 'text-hard' : ''}`} title={step.say}>{step.say}</p>
          </>
        ) : (
          <p className="flex gap-2">
            {trip.ok ? <CircleCheck size={18} className="mt-0.5 shrink-0 text-ok" /> : <CircleX size={18} className="mt-0.5 shrink-0 text-hard" />}
            <span>{trip.status > 1 && <b className="mr-1.5 tabular-nums">{trip.status}</b>}{trip.why}{trip.ok && trip.ms > 0 && <span className="text-mute"> Khoảng {trip.ms.toLocaleString('vi-VN')} ms.</span>}</span>
          </p>
        )}
      </div>
      <button className={btn} aria-label="Đóng" onClick={stop}><X size={16} /></button>
    </div>
  )
}
