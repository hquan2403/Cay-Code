import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, X } from 'lucide-react'
import { Link } from 'react-router'
import type { QuizLesson } from '../lib/types.ts'
import { unitById, unitPath } from '../content/index.ts'
import { useStore } from '../store.ts'
import { play } from '../lib/sound.ts'
import { burst } from '../lib/confetti.ts'
import { useReward } from '../components/Reward.tsx'
import { CodeBlock } from '../components/Markdown.tsx'
import { TrackIcon } from '../components/ui.tsx'

const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map(([, x]) => x)

/** Đáp án là code thì dùng phông đơn cách, để '' không bị nhìn thành một dấu nháy kép */
const isCode = (t: string) => /^['"`{[]/.test(t) || (!/[À-ỹ]/.test(t) && (!/\s/.test(t) || /[=(){}[\];<>]/.test(t)))

/** Trả lời sai thì câu đó quay lại ở cuối, đến khi đúng hết mới xong. */
export default function Quiz({ lesson }: { lesson: QuizLesson }) {
  const total = lesson.questions.length
  const { show } = useReward()
  const [bank] = useState(() => lesson.questions.map((q) => ({ ...q, options: shuffle(q.options) })))
  const [queue, setQueue] = useState(() => bank.map((_, i) => i))
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState(0)
  const [step, setStep] = useState(0)
  const [finished, setFinished] = useState(false)
  const next = useRef<HTMLButtonElement>(null)
  const q = bank[queue[0]]
  const right = picked !== null && q?.options[picked].correct
  const left = queue.length - (right ? 1 : 0)

  useEffect(() => {
    useStore.getState().visit(lesson.id)
  }, [lesson.id])

  const pick = (i: number, el?: Element | null) => {
    if (picked !== null || finished) return
    setPicked(i)
    if (q.options[i].correct) {
      play('pass')
      burst(el ?? document.querySelector(`[data-option="${i}"]`))
    } else {
      play('fail')
      setWrong((n) => n + 1)
    }
    setTimeout(() => next.current?.focus(), 60)
  }
  const go = () => {
    if (picked === null || finished) return
    const rest = queue.slice(1)
    if (!right) rest.push(queue[0])
    if (!rest.length) {
      setFinished(true)
      const stars = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1
      const st = useStore.getState()
      st.submitted(lesson.id, { ok: true, passed: total, total, code: '' })
      show(st.complete(lesson.id, stars))
      return
    }
    setQueue(rest)
    setPicked(null)
    setStep((n) => n + 1)
  }
  const again = () => {
    setQueue(shuffle(bank.map((_, i) => i)))
    setPicked(null)
    setWrong(0)
    setStep((n) => n + 1)
    setFinished(false)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const i = Number(e.key) - 1
      if (i >= 0 && i < (q?.options.length ?? 0) && !document.querySelector('[role=dialog]')) pick(i)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-[720px] flex-col px-4 py-5 md:py-8">
        <div className="mb-7 flex items-center gap-3">
          <Link to={unitPath(lesson.unitId)} className="grid size-9 shrink-0 place-items-center rounded-lg text-mute hover:bg-raise" aria-label="Thoát"><X size={20} /></Link>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-raise" role="progressbar" aria-valuenow={total - left} aria-valuemin={0} aria-valuemax={total} aria-label="Tiến độ">
            <motion.div className="h-full rounded-full bg-ok" animate={{ width: `${((total - left) / total) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} />
          </div>
          <span className="text-sm tabular-nums text-mute">{total - left}/{total}</span>
        </div>
        <p className="mb-3 flex items-center gap-2 text-sm font-medium text-mute"><TrackIcon track={lesson.track} size={22} />{unitById.get(lesson.unitId)!.title}</p>

        {finished ? (
          <div className="grid flex-1 place-content-center justify-items-center gap-3 text-center">
            <h1 className="text-3xl font-extrabold">Bạn đã trả lời đúng hết</h1>
            <p className="text-mute">{wrong ? `Có ${wrong} lần chọn sai. Làm lại không sai câu nào để lấy 3 sao.` : 'Không sai câu nào.'}</p>
            <div className="mt-2 flex gap-3"><button className="btn btn-quiet" onClick={again}>Làm lại</button><Link to={unitPath(lesson.unitId)} className="btn btn-brand">Về lộ trình</Link></div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.2 }}>
              <h1 className="sr-only">{lesson.title}</h1>
              <div className="mb-5">
                {q.q.split('```').map((part, i) => i % 2 ? <CodeBlock key={i} code={part.slice(part.indexOf('\n') + 1).trimEnd()} info={part.slice(0, part.indexOf('\n'))} />
                  : part.trim() && <p key={i} className="mb-3 text-xl font-bold leading-snug">{part.trim()}</p>)}
              </div>
              <div className="grid gap-2.5">
                {q.options.map((o, i) => {
                  const chosen = picked === i
                  const good = picked !== null && o.correct && (chosen || !right)
                  const bad = chosen && !o.correct
                  return (
                    <motion.button key={i} data-option={i} onClick={(e) => pick(i, e.currentTarget)} disabled={picked !== null}
                      animate={bad ? { x: [0, -9, 9, -6, 6, 0] } : good && chosen ? { scale: [1, 1.03, 1] } : {}}
                      className={`flex min-h-14 items-center gap-3.5 rounded-xl border-2 px-4 py-3 text-left font-medium transition-colors ${good ? 'border-ok bg-ok/12' : bad ? 'border-hard bg-hard/12' : picked !== null ? 'border-line opacity-55' : 'border-line bg-panel hover:border-brand'}`}>
                      <span className={`grid size-7 shrink-0 place-items-center rounded-md text-sm font-bold ${good ? 'bg-ok text-[#04210e]' : bad ? 'bg-hard text-white' : 'bg-raise'}`}>{good ? <Check size={17} strokeWidth={3} /> : bad ? <X size={17} strokeWidth={3} /> : i + 1}</span>
                      <code className={`min-w-0 whitespace-pre-wrap ${isCode(o.text) ? 'font-mono text-sm' : 'font-sans'}`}>{o.text.replaceAll('`', '')}</code>
                    </motion.button>
                  )
                })}
              </div>
              <div aria-live="polite">
                {picked !== null && (
                  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap items-center gap-4 rounded-xl bg-raise p-4">
                    <p className="min-w-52 flex-1"><b className={right ? 'text-ok' : 'text-hard'}>{right ? 'Đúng rồi! ' : 'Chưa đúng. '}</b>{q.explain.replaceAll('`', '')}{!right && ' Câu này sẽ quay lại ở cuối.'}</p>
                    <button ref={next} className="btn btn-brand !min-h-11" onClick={go}>Tiếp tục<ArrowRight size={17} /></button>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
