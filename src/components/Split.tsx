import { useRef, useState, type PointerEvent, type ReactNode } from 'react'

/** Hai khung kéo được, nhớ tỉ lệ cho lần sau. Dưới 768px thì xếp chồng và cuộn bình thường. */
export default function Split({ id, dir, a, b, initial = 0.45 }: { id: string; dir: 'row' | 'col'; a: ReactNode; b: ReactNode; initial?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState(() => Number(localStorage.getItem('split-' + id)) || initial)
  const row = dir === 'row'
  const put = (v: number) => {
    const c = Math.min(0.8, Math.max(0.2, v))
    setPos(c)
    localStorage.setItem('split-' + id, String(c))
  }
  const move = (e: PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = box.current!.getBoundingClientRect()
    put(row ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height)
  }
  return (
    <div ref={box} className={`flex h-full min-h-0 min-w-0 ${row ? 'max-md:h-auto max-md:flex-col max-md:gap-2' : 'flex-col max-md:h-auto max-md:gap-2'}`}>
      <div className="min-h-0 min-w-0 shrink-0 max-md:!basis-auto" style={{ flexBasis: `calc(${pos * 100}% - 4px)` }}>{a}</div>
      <div
        role="separator" aria-orientation={row ? 'vertical' : 'horizontal'} aria-label="Kéo để đổi kích thước" tabIndex={0}
        className={`group relative shrink-0 touch-none max-md:hidden ${row ? 'w-2 cursor-col-resize' : 'h-2 cursor-row-resize'}`}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={move}
        onKeyDown={(e) => {
          const d = { ArrowLeft: -0.03, ArrowUp: -0.03, ArrowRight: 0.03, ArrowDown: 0.03 }[e.key]
          if (d) put(pos + d)
        }}
      >
        <span className={`absolute rounded bg-line transition-colors group-hover:bg-brand group-active:bg-brand ${row ? 'left-[3px] top-1/2 h-8 w-0.5 -translate-y-1/2' : 'left-1/2 top-[3px] h-0.5 w-8 -translate-x-1/2'}`} />
      </div>
      <div className="min-h-0 min-w-0 flex-1">{b}</div>
    </div>
  )
}
