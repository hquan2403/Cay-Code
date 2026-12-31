import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { ArrowRight, Check, Clock, Gift, Play, X } from 'lucide-react'
import { unitPath } from '../content/index.ts'
import { useCourse } from '../lib/useCourse.ts'
import type { CodeLesson, Unit } from '../lib/types.ts'
import { acceptedCode, useStore } from '../store.ts'
import { unitDone } from '../lib/game.ts'
import { useReward } from '../components/Reward.tsx'
import Preview, { type PreviewHandle } from '../components/Preview.tsx'
import EmptyCourse from '../components/EmptyCourse.tsx'
import ProjectArt from '../components/ProjectArt.tsx'
import { Page, TrackIcon, trackVar } from '../components/ui.tsx'

const lastStep = (u: Unit) => u.lessons.at(-1) as CodeLesson
const canTry = (u: Unit) => ['dom', 'jsx', 'tsx'].includes(lastStep(u).kind)

export default function Projects() {
  const course = useCourse()
  const { projects } = course
  const progress = useStore((s) => s.progress)
  const [demo, setDemo] = useState<Unit | null>(null)
  const built = projects.filter((u) => unitDone(u.id, progress)).length
  if (!course.lessons.length) return <Page><EmptyCourse course={course} /></Page>
  return (
    <Page wide>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <div className="max-w-[62ch]">
          <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold leading-tight">Dự án thực tế</h1>
          <p className="mt-2 text-mute">Mỗi dự án chia thành nhiều bước. Code bạn nộp ở bước trước được mang sang bước sau, nên đến cuối bạn có một sản phẩm do chính mình viết từ dòng đầu.</p>
        </div>
        {projects.length > 0 && <p className="tabular-nums text-mute"><b className="text-3xl font-extrabold text-ink">{built}</b>/{projects.length} đã hoàn thành</p>}
      </div>
      {!projects.length && <p className="panel p-10 text-center text-mute">Khóa {course.name} chưa có dự án nào.</p>}
      <ul className="grid gap-5 md:grid-cols-2">
        {projects.map((u, i) => <Card key={u.id} unit={u} i={i} wide={i === projects.length - 1 && projects.length % 2 === 1} onTry={() => setDemo(u)} />)}
      </ul>
      <AnimatePresence>{demo && <Demo key={demo.id} unit={demo} close={() => setDemo(null)} />}</AnimatePresence>
    </Page>
  )
}

function Card({ unit, i, wide, onTry }: { unit: Unit; i: number; wide: boolean; onTry: () => void }) {
  const progress = useStore((s) => s.progress)
  const opened = useStore((s) => s.chests.includes(unit.id))
  const { openChest } = useReward()
  const next = unit.lessons.find((l) => !progress[l.id])
  const n = unit.lessons.filter((l) => progress[l.id]).length
  const minutes = unit.lessons.reduce((t, l) => t + l.minutes, 0)
  return (
    <motion.li initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06, type: 'spring', stiffness: 220, damping: 24 }} style={trackVar(unit.track)} className={`panel group flex flex-col overflow-hidden ${wide ? 'md:col-span-2 md:flex-row' : ''}`}>
      <div className={`relative shrink-0 overflow-hidden ${wide ? 'md:w-1/2' : ''}`}>
        <ProjectArt id={unit.id} className={wide ? 'md:h-full' : ''} />
        {!next && <motion.span initial={{ scale: 2.4, opacity: 0, rotate: 0 }} animate={{ scale: 1, opacity: 1, rotate: -8 }} transition={{ delay: 0.4 + i * 0.06, type: 'spring', stiffness: 260, damping: 15 }} className="absolute right-4 top-4 flex items-center gap-1.5 rounded-md bg-[#147a39] px-3 py-1.5 font-extrabold text-white shadow-lg"><Check size={18} strokeWidth={3.5} />Hoàn thành</motion.span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="flex items-center gap-3 text-xl font-extrabold leading-tight"><TrackIcon track={unit.track} size={30} />{unit.title}</h2>
        <p className="mt-2 text-mute">{unit.summary}</p>
        <ul className="mb-5 mt-4 grid gap-1">{unit.brief.map((b) => <li key={b} className="flex gap-2.5"><Check size={16} className="track-text mt-1 shrink-0" />{b}</li>)}</ul>

        <div className="mt-auto">
          <p className="mb-1.5 flex justify-between text-sm tabular-nums text-mute"><span>{n}/{unit.lessons.length} bước</span><span className="flex items-center gap-1.5"><Clock size={14} />khoảng {(minutes / 60).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ</span></p>
          <ol className="-my-1.5 mb-3 flex gap-1.5">
            {unit.lessons.map((l) => (
              <li key={l.id} className="flex-1">
                <Link to={`/hoc/${l.id}`} title={l.title} aria-label={`${l.title}${progress[l.id] ? ', đã xong' : ''}`} className="group/step block py-2">
                  <span className={`block h-2 rounded-full transition-transform group-hover/step:scale-y-150 ${progress[l.id] ? '' : l === next ? 'bg-mute' : 'bg-line'}`} style={progress[l.id] ? { background: 'var(--c)' } : undefined} />
                </Link>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-2.5">
            {next ? <Link to={`/hoc/${next.id}`} className="btn btn-brand">{n ? 'Làm tiếp' : 'Bắt đầu'}<ArrowRight size={17} /></Link>
              : !opened ? <button className="btn btn-brand shine" onClick={() => openChest(unit.id)}><Gift size={17} />Mở rương</button>
              : <Link to={`/hoc/${lastStep(unit).id}`} className="btn btn-quiet">Xem lại code</Link>}
            {canTry(unit) && <button className="btn btn-quiet" onClick={onTry}><Play size={14} className="fill-current" />{next ? 'Dùng thử thành phẩm' : 'Chạy sản phẩm của bạn'}</button>}
            <Link to={unitPath(unit.id)} className="ml-auto text-sm font-medium text-mute underline decoration-line underline-offset-4 hover:text-ink">Chi tiết</Link>
          </div>
        </div>
      </div>
    </motion.li>
  )
}

/** Chạy bản hoàn chỉnh: code của người học nếu đã xong, không thì code mẫu của bước cuối */
function Demo({ unit, close }: { unit: Unit; close: () => void }) {
  const last = lastStep(unit)
  const mine = acceptedCode(last.id)
  const preview = useRef<PreviewHandle>(null)
  const x = useRef<HTMLButtonElement>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let open = true
    void preview.current!.run({ code: mine ?? last.solution, html: last.html, kind: last.kind, server: acceptedCode(last.serverFrom) || last.server })
      .then((r) => open && r.error && setError(r.error.message))
    const back = document.activeElement
    x.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', esc)
    return () => {
      open = false
      removeEventListener('keydown', esc)
      if (back instanceof HTMLElement) back.focus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-3 md:p-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && close()}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="demo-title" className="panel flex h-full max-h-[720px] w-full max-w-[860px] flex-col overflow-hidden shadow-2xl" initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 16 }} transition={{ type: 'spring', stiffness: 280, damping: 26 }}>
        <div className="flex items-center gap-3 border-b border-line py-2.5 pl-4 pr-2.5">
          <TrackIcon track={unit.track} size={26} />
          <h2 id="demo-title" className="min-w-0 flex-1 font-bold leading-tight">{unit.title}<span className="block text-sm font-normal text-mute">{mine ? 'Đang chạy code của bạn' : 'Bản mẫu, đây là thứ bạn sẽ tự viết được'}</span></h2>
          <button ref={x} className="grid size-11 shrink-0 place-items-center rounded-lg text-mute hover:bg-raise" onClick={close} aria-label="Đóng"><X size={20} /></button>
        </div>
        {error && <p role="alert" className="border-b border-line px-4 py-2 text-hard">{error}</p>}
        <div className="min-h-0 flex-1"><Preview ref={preview} onLog={() => {}} onRuntimeError={(e) => setError(e.message)} onStealFocus={() => {}} /></div>
      </motion.div>
    </motion.div>
  )
}
