import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BookOpen, Check, ChevronLeft, ChevronRight, Clock, Eye, History, KeyRound, Lightbulb, Lock, RotateCcw, X } from 'lucide-react'
import { Link } from 'react-router'
import type { CodeLesson as Lesson } from '../lib/types.ts'
import type { ExecResult } from '../runner/exec.ts'
import { nextLesson, prevLesson, unitById, unitPath } from '../content/index.ts'
import { DIFF } from '../lib/game.ts'
import { extOf } from '../lib/monaco.ts'
import { play } from '../lib/sound.ts'
import { useStore } from '../store.ts'
import { readBoard } from '../system/engine.ts'
import { useReward } from '../components/Reward.tsx'
import Lab from '../components/Lab.tsx'
import Markdown, { CodeBlock } from '../components/Markdown.tsx'
import Split from '../components/Split.tsx'
import { DiffTag, Stars, TrackIcon } from '../components/ui.tsx'

const Builder = lazy(() => import('../components/system/Builder.tsx'))
/** Sơ đồ chỉ để xem, vẫn gửi thử request được */
function Drawing({ lesson, code }: { lesson: Lesson; code: string }) {
  const board = useMemo(() => readBoard(lesson.setup), [lesson.setup])
  return <div className="mb-4 h-[420px] overflow-hidden rounded-lg border border-line"><Suspense><Builder value={code} board={board} readOnly /></Suspense></div>
}

type Tab = 'learn' | 'hints' | 'solution' | 'history'

export default function CodeLesson({ lesson }: { lesson: Lesson }) {
  const { id } = lesson
  const unit = unitById.get(lesson.unitId)!
  const s = useStore()
  const { show } = useReward()
  const [tab, setTab] = useState<Tab>('learn')
  const [fails, setFails] = useState(0)
  const shown = s.hints[id] ?? 0
  const peeked = !!s.peeked[id]
  const done = s.progress[id]
  const subs = s.submissions[id] ?? []
  const prev = prevLesson(id)
  const next = nextLesson(id)
  const earn = peeked ? 1 : shown ? 2 : 3

  useEffect(() => {
    useStore.getState().visit(id)
    document.title = `${lesson.title} · Cày Code`
    return () => void (document.title = 'Cày Code')
  }, [id, lesson.title])

  const party = useRef(0)
  useEffect(() => () => { clearTimeout(party.current); party.current = 0 }, [])
  const onResult = (r: ExecResult, code: string) => {
    const ok = !r.error && r.tests.length > 0 && r.tests.every((t) => t.ok)
    const st = useStore.getState()
    st.submitted(id, { ok, passed: r.tests.filter((t) => t.ok).length, total: r.tests.length, code })
    if (!ok) return setFails((n) => n + 1)
    setFails(0)
    const stars = st.peeked[id] ? 1 : st.hints[id] ? 2 : 3
    if (party.current) return
    // Ghi tiến độ ngay, còn bảng thưởng thì đợi các dấu tích hiện xong. Rời trang sớm cũng không mất bài
    const reward = st.complete(id, stars)
    party.current = window.setTimeout(() => { party.current = 0; show(reward) }, r.tests.length * 90 + 350)
  }

  const tabs: [Tab, string, typeof Eye][] = [
    ['learn', 'Bài học', BookOpen], ['hints', `Gợi ý (${shown}/${lesson.hints.length})`, Lightbulb], ['solution', 'Lời giải', KeyRound], ['history', 'Lịch sử', History],
  ]
  const nav = 'grid size-8 place-items-center rounded-md text-mute hover:bg-raise hover:text-ink'

  const left = (
    <section className="panel flex h-full flex-col overflow-hidden" aria-label="Bài học">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line pl-3 pr-2">
        <TrackIcon track={lesson.track} size={22} />
        <Link to={unitPath(unit.id)} className="min-w-0 flex-1 truncate text-sm font-medium text-mute hover:text-ink">{unit.title}</Link>
        <span className="text-[13px] tabular-nums text-mute">{lesson.index + 1}/{unit.lessons.length}</span>
        {prev && <Link className={nav} to={`/hoc/${prev.id}`} aria-label={`Bài trước: ${prev.title}`}><ChevronLeft size={18} /></Link>}
        {next && <Link className={nav} to={`/hoc/${next.id}`} aria-label={`Bài sau: ${next.title}`}><ChevronRight size={18} /></Link>}
      </div>
      <div className="flex h-10 shrink-0 items-stretch overflow-x-auto border-b border-line px-1" role="tablist">
        {tabs.map(([t, label, Icon]) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative flex shrink-0 items-center gap-1.5 px-2.5 text-sm font-medium ${tab === t ? 'text-ink' : 'text-mute hover:text-ink'}`}>
            <Icon size={15} className={t === 'hints' && fails >= 2 && !shown ? 'animate-flicker text-star' : ''} />{label}
            {tab === t && <motion.span layoutId="lesson-tab" className="absolute inset-x-2.5 bottom-0 h-0.5 bg-brand" />}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5" key={tab}>
        {tab === 'learn' && (
          <>
            <h1 className="flex items-start gap-3 text-2xl font-extrabold leading-tight">
              <span className="flex-1">{lesson.title}</span>
              {done && <Check size={24} className="mt-0.5 text-ok" aria-label="Đã hoàn thành" />}
            </h1>
            <p className="mb-5 mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mute">
              <DiffTag d={lesson.difficulty} /><span className="flex items-center gap-1.5"><Clock size={14} />{lesson.minutes} phút</span>
              <span className="font-semibold text-brand">+{DIFF[lesson.difficulty].xp} XP</span>{done && <Stars n={done.stars} />}
            </p>
            <Markdown text={lesson.theory} />
            <div className="mt-6 rounded-xl border-2 border-brand/50 bg-brand/8 p-4 pb-1">
              <h2 className="mb-2 text-lg font-bold">Đến lượt bạn</h2>
              <Markdown text={lesson.task} />
            </div>
          </>
        )}

        {tab === 'hints' && (
          <>
            <h2 className="text-xl font-extrabold">Gợi ý</h2>
            <p className="mb-4 mt-1 text-mute">Mở gợi ý thì bài này còn tối đa 2 sao. Bạn luôn có thể làm lại để lấy đủ 3 sao.</p>
            <ol className="grid gap-3">
              <AnimatePresence initial={false}>
                {lesson.hints.slice(0, shown).map((h, i) => (
                  <motion.li key={i} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden rounded-xl bg-bg">
                    <div className="flex gap-3 p-4 pb-0.5"><Lightbulb size={19} className="mt-0.5 shrink-0 text-star" /><p className="mb-3.5 min-w-0 break-words">{h}</p></div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
            {shown < lesson.hints.length ? (
              <button className="btn btn-brand mt-4" onClick={() => { s.useHint(id); play('tap') }}><Lightbulb size={16} />Mở gợi ý {shown + 1}</button>
            ) : (
              <p className="mt-4 text-mute">Đã hết gợi ý. Vẫn kẹt? Xem thẻ Lời giải, đọc hiểu rồi tự gõ lại.</p>
            )}
          </>
        )}

        {tab === 'solution' && (peeked || (done && done.stars === 3) ? (
          <>
            <h2 className="mb-1 text-xl font-extrabold">Lời giải tham khảo</h2>
            <p className="mb-4 text-mute">Đây chỉ là một cách. Đọc cho hiểu, đóng lại, rồi tự gõ.</p>
            {lesson.kind === 'system' ? <Drawing lesson={lesson} code={lesson.solution} /> : <CodeBlock code={lesson.solution} info={extOf[lesson.kind]} />}
          </>
        ) : (
          <div className="grid h-full place-content-center justify-items-center text-center">
            <Lock size={44} className="mb-3 text-mute" />
            <h2 className="text-xl font-extrabold">Bạn muốn xem lời giải?</h2>
            <p className="mb-5 mt-2 max-w-xs text-mute">Bài này sẽ còn tối đa 1 sao, một nửa XP, và combo về 0. {shown < lesson.hints.length && `Bạn vẫn còn ${lesson.hints.length - shown} gợi ý chưa mở.`}</p>
            <div className="flex gap-3">
              {shown < lesson.hints.length && <button className="btn btn-brand" onClick={() => setTab('hints')}>Xem gợi ý trước</button>}
              <button className="btn btn-quiet" onClick={() => s.peek(id)}>Vẫn xem lời giải</button>
            </div>
          </div>
        ))}

        {tab === 'history' && (
          <>
            <h2 className="mb-3 text-xl font-extrabold">Các lần nộp</h2>
            {!subs.length && <p className="text-mute">Chưa có lần nộp nào. Bấm Nộp bài để chấm thử.</p>}
            {subs.map((x) => (
              <details key={x.at} className="mb-2 rounded-lg bg-bg">
                <summary className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm">
                  {x.ok ? <Check size={17} className="text-ok" /> : <X size={17} className="text-hard" />}
                  <b className={x.ok ? 'text-ok' : 'text-hard'}>{x.ok ? 'Đạt' : x.total ? `${x.passed}/${x.total}` : 'Lỗi'}</b>
                  <time className="ml-auto text-mute">{new Date(x.at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</time>
                </summary>
                <div className="px-3 pb-0.5">{lesson.kind === 'system' ? <Drawing lesson={lesson} code={x.code} /> : <CodeBlock code={x.code} info={extOf[lesson.kind]} />}</div>
              </details>
            ))}
          </>
        )}
      </div>

      <footer className="flex h-10 shrink-0 items-center gap-2 border-t border-line px-4 text-sm text-mute">
        {done && done.stars < 3 && earn < 3 ? (
          <button className="flex items-center gap-1.5 font-semibold text-brand" onClick={() => s.set({ hints: { ...s.hints, [id]: 0 }, peeked: { ...s.peeked, [id]: false } })}>
            <RotateCcw size={14} />Làm lại để lấy 3 sao
          </button>
        ) : (
          <>Nộp đúng bây giờ được <Stars n={earn} /></>
        )}
        {s.combo > 1 && <motion.b key={s.combo} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="ml-auto text-brand">Combo x{s.combo}</motion.b>}
      </footer>
    </section>
  )
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full p-2">
      <Split id="lesson" dir="row" initial={0.42} a={left} b={<Lab id={id} kind={lesson.kind} starter={lesson.starter} html={lesson.html} setup={lesson.setup} lesson={lesson} onResult={onResult} />} />
    </motion.div>
  )
}
