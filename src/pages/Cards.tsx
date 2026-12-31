import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, CornerDownRight, Eye, RotateCcw, X } from 'lucide-react'
import { Link } from 'react-router'
import type { CardsLesson } from '../lib/types.ts'
import { unitById, unitPath } from '../content/index.ts'
import { useStore } from '../store.ts'
import { play } from '../lib/sound.ts'
import { burst } from '../lib/confetti.ts'
import { useReward } from '../components/Reward.tsx'
import Markdown, { CodeBlock } from '../components/Markdown.tsx'
import { TrackIcon } from '../components/ui.tsx'

/** Thẻ phỏng vấn: tự trả lời, lật lại để so, tự chấm. Thẻ chưa vững quay lại ở cuối. */
export default function Cards({ lesson }: { lesson: CardsLesson }) {
  const total = lesson.cards.length
  const { show } = useReward()
  const [queue, setQueue] = useState(() => lesson.cards.map((_, i) => i))
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [weak, setWeak] = useState<number[]>([])
  const [step, setStep] = useState(0)
  const [finished, setFinished] = useState(false)
  const answer = useRef<HTMLDivElement>(null)
  const card = lesson.cards[queue[0]]
  const known = finished ? total : total - queue.length

  useEffect(() => {
    useStore.getState().visit(lesson.id)
  }, [lesson.id])

  const flip = () => {
    setOpen(true)
    play('tap')
    setTimeout(() => answer.current?.focus({ preventScroll: true }), 60)
  }
  const rate = (ok: boolean, el?: Element | null) => {
    if (!open || finished) return
    if (ok) {
      play('pass')
      burst(el ?? document.querySelector('[data-known]'))
    } else if (!weak.includes(queue[0])) setWeak([...weak, queue[0]])
    const rest = queue.slice(1)
    if (!ok) rest.push(queue[0])
    if (!rest.length) {
      setFinished(true)
      const st = useStore.getState()
      st.submitted(lesson.id, { ok: true, passed: total, total, code: '' })
      // Tự chấm thật lòng không bị trừ sao: ôn hết bộ là đủ 3 sao
      show(st.complete(lesson.id, 3))
      return
    }
    setQueue(rest)
    setOpen(false)
    setNote('')
    setStep((n) => n + 1)
  }
  const again = (list: number[]) => {
    setQueue(list)
    setOpen(false)
    setNote('')
    setWeak([])
    setStep((n) => n + 1)
    setFinished(false)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('[role=dialog]') || finished) return
      const typing = (e.target as Element).matches?.('textarea')
      if (!open && e.key === 'Enter' && (e.ctrlKey || e.metaKey || !typing) && !(e.target as Element).matches?.('button, a')) { e.preventDefault(); flip() }
      else if (e.ctrlKey || e.metaKey || e.altKey) return
      else if (open && e.key === '1') rate(false)
      else if (open && e.key === '2') rate(true)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-[760px] flex-col px-4 py-5 md:py-8">
        <div className="mb-7 flex items-center gap-3">
          <Link to={unitPath(lesson.unitId)} className="grid size-9 shrink-0 place-items-center rounded-lg text-mute hover:bg-raise" aria-label="Thoát"><X size={20} /></Link>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-raise" role="progressbar" aria-valuenow={known} aria-valuemin={0} aria-valuemax={total} aria-label="Số thẻ đã vững">
            <motion.div className="h-full rounded-full bg-ok" animate={{ width: `${(known / total) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} />
          </div>
          <span className="text-sm tabular-nums text-mute">{known}/{total}</span>
        </div>
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-mute"><TrackIcon track={lesson.track} size={22} />{unitById.get(lesson.unitId)!.title}: {lesson.title}</p>

        {finished ? (
          <div className="grid flex-1 place-content-center justify-items-center gap-3 text-center">
            <h1 className="text-3xl font-extrabold">Bạn đã ôn hết bộ thẻ</h1>
            <p className="max-w-md text-mute">{weak.length ? `${weak.length} thẻ lúc đầu còn chưa vững. Ôn lại chúng vào ngày mai để nhớ lâu hơn.` : 'Thẻ nào bạn cũng nắm được ngay lần đầu.'}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <button className="btn btn-quiet" onClick={() => again(weak.length ? weak : lesson.cards.map((_, i) => i))}><RotateCcw size={16} />{weak.length ? `Ôn lại ${weak.length} thẻ chưa vững` : 'Ôn lại từ đầu'}</button>
              <Link to={unitPath(lesson.unitId)} className="btn btn-brand">Về lộ trình</Link>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.2 }}>
              <h1 className="sr-only">{lesson.title}</h1>
              {card.q.split('```').map((part, i) => i % 2 ? <CodeBlock key={i} code={part.slice(part.indexOf('\n') + 1).trimEnd()} info={part.slice(0, part.indexOf('\n'))} />
                : part.trim() && <p key={i} className="mb-4 text-2xl font-extrabold leading-snug">{part.trim().replaceAll('`', '')}</p>)}

              {!open ? (
                <>
                  <label className="block text-mute">
                    Nói to câu trả lời như đang ngồi trước người phỏng vấn, hoặc gõ vài ý chính.
                    <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={5} placeholder="Ý chính của bạn" className="mt-3 w-full resize-y rounded-xl border-2 border-line bg-panel p-4 text-ink outline-none placeholder:text-mute focus:border-brand" />
                  </label>
                  <button className="btn btn-brand mt-3 !min-h-11" onClick={flip}><Eye size={17} />Lật xem câu trả lời</button>
                </>
              ) : (
                <motion.div initial={{ opacity: 0, rotateX: -35, y: -14 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 20 }} style={{ transformPerspective: 1000, transformOrigin: 'top' }}>
                  {note.trim() && <div className="mb-3 rounded-xl border border-line px-5 py-3"><p className="text-sm font-semibold text-mute">Bạn đã viết</p><p className="whitespace-pre-wrap">{note.trim()}</p></div>}
                  <div ref={answer} tabIndex={-1} className="panel p-5 pb-2 outline-none"><Markdown text={card.a} /></div>
                  {card.follow.length > 0 && (
                    <div className="mt-3 rounded-xl bg-raise p-5">
                      <p className="mb-2 font-bold">Có thể bị hỏi tiếp</p>
                      <ul className="grid gap-2">{card.follow.map((f) => <li key={f} className="flex gap-2.5"><CornerDownRight size={17} className="mt-1 shrink-0 text-brand" />{f.replaceAll('`', '')}</li>)}</ul>
                    </div>
                  )}
                  <p className="mb-2 mt-5 font-semibold">So với câu trả lời của bạn thì sao?</p>
                  <div className="flex flex-wrap gap-3 pb-6">
                    <button className="btn btn-quiet !min-h-12 flex-1" onClick={() => rate(false)}><RotateCcw size={17} />Chưa vững, hỏi lại sau</button>
                    <button data-known className="btn !min-h-12 flex-1 bg-ok text-white hover:brightness-110 dark:text-[#04210e]" onClick={(e) => rate(true, e.currentTarget)}><Check size={18} />Nắm được</button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
