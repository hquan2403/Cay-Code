import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useSearchParams } from 'react-router'
import { ArrowRight, Check, Blocks, CircleQuestionMark, MessagesSquare, Mountain, Clock, ExternalLink, Gift, Hammer, Lightbulb, Target, X } from 'lucide-react'
import { coreOf, phasesOf, unitById, unitsOf } from '../content/index.ts'
import type { Course, Unit } from '../lib/types.ts'
import { useCourse } from '../lib/useCourse.ts'
import { currentLesson, useStore } from '../store.ts'
import { unitDone } from '../lib/game.ts'
import { useReward } from '../components/Reward.tsx'
import EmptyCourse from '../components/EmptyCourse.tsx'
import ProjectArt from '../components/ProjectArt.tsx'
import { ChestArt } from '../components/Chest.tsx'
import { Bar, DiffTag, Page, Ring, Stars, TrackIcon, trackVar } from '../components/ui.tsx'

const minutes = (u: Unit) => u.lessons.reduce((t, l) => t + l.minutes, 0)
const hours = (m: number) => (m < 60 ? `${m} phút` : `${(m / 60).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ`)
const STEP = 138
const WAVE = [0, 1, 0, -1]

export default function Roadmap() {
  const course = useCourse()
  return course.lessons.length ? <Journey course={course} /> : <Page><EmptyCourse course={course} /></Page>
}

function Journey({ course }: { course: Course }) {
  const { tracks } = course
  const [params, setParams] = useSearchParams()
  const progress = useStore((s) => s.progress)
  const current = useStore((s) => currentLesson(s, course))!
  const asked = params.get('chuong')
  const track = ((params.get('chang') ?? (asked && unitById.get(asked)?.track)) || current.track)
  const t = tracks.find((x) => x.id === track) ?? tracks[0]
  const list = unitsOf(t.id)
  const fallback = (list.find((u) => u.id === current.unitId) ?? list.find((u) => !unitDone(u.id, progress)) ?? list[0])?.id
  const selected = unitById.get(asked && unitById.get(asked)?.track === t.id ? asked : fallback)
  const [sheet, setSheet] = useState(!!asked)
  const pick = (id: string) => {
    setParams({ chang: t.id, chuong: id }, { replace: true })
    setSheet(true)
  }
  const core = coreOf(t.id)
  const doneIn = core.filter((l) => progress[l.id]).length
  const main = list.filter((u) => !u.later)
  const phases = phasesOf(course)
  const go = (id: string) => { setParams({ chang: id }, { replace: true }); setSheet(false) }
  // Màn hình hẹp: cuộn ngang tới giai đoạn đang xem
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[data-mine=true]')
    if (el) bar.current!.scrollLeft = el.offsetLeft - 16
  }, [t.id])

  return (
    <div style={trackVar(t.id)}>
      <div className="border-b border-line bg-panel">
        <div className="mx-auto max-w-[1240px] px-4 pt-7 md:px-8">
          <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold leading-tight">{course.roadmap}</h1>
          <p className="mt-2 max-w-[68ch] text-mute">{phases.length > 1 ? 'Mới bắt đầu thì đi từ trái sang phải, hết giai đoạn này mới sang giai đoạn kia.' : 'Đi lần lượt từ trên xuống nếu bạn mới bắt đầu.'} Đã biết phần nào thì nhảy thẳng tới phần sau, không bài nào bị khóa.</p>
          <div ref={bar} className={`-mx-4 mt-5 flex snap-x gap-3 overflow-x-auto px-4 pb-5 md:-mx-8 md:px-8 ${phases.length > 1 ? 'lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-0 lg:overflow-visible lg:px-0' : ''}`} role="tablist" aria-label="Các chặng">
            {phases.map((p, i) => {
              const total = p.tracks.flatMap(coreOf)
              const mine = p.tracks.includes(t.id)
              return (
                <div key={p.name} data-mine={mine} className={`shrink-0 snap-center lg:px-4 lg:first:pl-0 lg:last:pr-0 lg:[&:not(:first-child)]:border-l lg:border-line ${phases.length > 1 ? 'w-[268px] lg:w-auto' : 'flex'}`}>
                  {p.name && (
                    <div className="mb-2 px-2 lg:min-h-[92px]">
                      <p className={`text-sm font-semibold ${mine ? 'text-brand' : 'text-mute'}`}>Giai đoạn {i + 1}, khoảng {Math.round(total.reduce((m, l) => m + l.minutes, 0) / 60)} giờ</p>
                      <p className="text-[17px] font-extrabold leading-tight">{p.name}</p>
                      <p className="mt-1 text-sm leading-snug text-mute">{p.goal}</p>
                    </div>
                  )}
                  {p.tracks.map((id) => {
                    const x = tracks.find((y) => y.id === id)!
                    const core = coreOf(id)
                    const n = core.filter((l) => progress[l.id]).length
                    const on = id === t.id
                    return (
                      <button key={id} role="tab" aria-selected={on} onClick={() => go(id)} className="group relative flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left">
                        {on && <motion.span layoutId="track-tab" className="absolute inset-0 rounded-xl bg-raise" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
                        <TrackIcon track={id} size={40} className="relative transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
                        <span className="relative min-w-0 flex-1"><b className="block leading-tight">{x.name}</b><span className="text-[13px] tabular-nums text-mute">{n}/{core.length} bài</span></span>
                        {n === core.length && n > 0 && <Check size={18} strokeWidth={3} className="relative mr-1 text-ok" aria-label="Đã xong" />}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1240px] gap-8 px-4 pb-28 pt-7 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div>
          <div className="flex items-start gap-5">
            <motion.span key={t.id} className="shrink-0 max-sm:hidden" initial={{ scale: 0.6, rotate: -14 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}><TrackIcon track={t.id} size={88} /></motion.span>
            <div><h2 className="mb-1 text-2xl font-extrabold leading-tight">{t.name}</h2><p className="max-w-[60ch]">{t.about}</p></div>
          </div>
          {!!t.needs?.length && (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-mute">Nên học trước:
              {t.needs.map((id) => <button key={id} onClick={() => go(id)} className="flex min-h-8 items-center gap-1.5 rounded-lg bg-raise py-1 pl-1.5 pr-2.5 font-semibold text-ink hover:bg-line"><TrackIcon track={id} size={20} />{tracks.find((x) => x.id === id)?.name}</button>)}
            </p>
          )}
          {!list.length && <p className="panel mt-5 p-6 text-mute">Chặng này đang được soạn.</p>}
          {selected && <>
          <p className="mb-3 mt-4 text-sm text-mute">{main.length} chương, khoảng {hours(main.reduce((n, u) => n + minutes(u), 0))} học và thực hành{main.length < list.length ? `, thêm ${list.length - main.length} chương để dành` : ''}.</p>
          <Bar value={doneIn / Math.max(1, core.length)} color={t.color} label={`Tiến độ ${t.name}`} />
          <Snake key={t.id} list={list} selected={selected.id} current={current.unitId} pick={pick} color={t.color} />
          </>}
        </div>
        <div className="max-lg:hidden">
          <div className="sticky top-5 max-h-[calc(100vh-92px)] overflow-y-auto rounded-xl">{selected && <Detail key={selected.id} unit={selected} />}</div>
        </div>
      </div>

      <AnimatePresence>
        {sheet && selected && (
          <motion.div className="fixed inset-0 z-40 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && setSheet(false)}>
            <motion.div className="absolute inset-x-0 bottom-0 max-h-[86%] overflow-y-auto rounded-t-2xl bg-panel" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}>
              <button className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-lg bg-raise" onClick={() => setSheet(false)} aria-label="Đóng"><X size={20} /></button>
              <Detail unit={selected} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Con đường uốn lượn nối các chương. Đoạn đã học được tô màu của chặng. */
function Snake({ list, selected, current, pick, color }: { list: Unit[]; selected: string; current: string; pick: (id: string) => void; color: string }) {
  const progress = useStore((s) => s.progress)
  const chests = useStore((s) => s.chests)
  const { openChest } = useReward()
  const here = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(480)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const size = new ResizeObserver(([e]) => setW(e.contentRect.width))
    size.observe(box.current!)
    return () => size.disconnect()
  }, [])
  const amp = Math.min(96, w * 0.17)
  const cx = w < 520 ? 62 + amp : w * 0.3
  const pt = list.map((_, i) => ({ x: cx + WAVE[i % 4] * amp, y: 64 + i * STEP }))
  const seg = (a: { x: number; y: number }, b: { x: number; y: number }) => `M${a.x} ${a.y}C${a.x} ${a.y + STEP / 2} ${b.x} ${b.y - STEP / 2} ${b.x} ${b.y}`
  let stage = ''

  return (
    <div ref={box} className="relative mt-4" style={{ height: list.length * STEP + 20 }}>
      <svg className="absolute inset-0 size-full" aria-hidden>
        {pt.slice(1).map((b, i) => {
          const full = unitDone(list[i].id, progress)
          return (
            <g key={i} fill="none" strokeLinecap="round">
              {!list[i + 1].later && <path d={seg(pt[i], b)} stroke="var(--line)" strokeWidth="12" />}
              {list[i + 1].later ? <path d={seg(pt[i], b)} stroke="var(--line)" strokeWidth="4" strokeDasharray="1 13" /> : full ? <motion.path d={seg(pt[i], b)} stroke={color} strokeWidth="12" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: i * 0.12 }} />
                : <path d={seg(pt[i], b)} stroke="var(--panel)" strokeWidth="2.5" strokeDasharray="2 11" />}
            </g>
          )
        })}
      </svg>
      {list.map((u, i) => {
        const n = u.lessons.filter((l) => progress[l.id]).length
        const full = n === u.lessons.length
        const now = u.id === current
        const newStage = u.stage !== stage
        stage = u.stage
        return (
          <motion.div key={u.id} ref={now ? here : undefined} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05, type: 'spring', stiffness: 260, damping: 18 }} className="absolute flex items-center" style={{ left: pt[i].x - 38, top: pt[i].y - 38, width: w - pt[i].x + 38 }}>
            <button onClick={() => pick(u.id)} aria-pressed={selected === u.id} className="group flex min-w-0 items-center gap-4 text-left">
              <span className="relative shrink-0">
                {now && !full && <span className="animate-ring absolute inset-0 rounded-full" style={{ border: `4px solid ${color}` }} />}
                <Ring value={n / u.lessons.length} size={76} stroke={7} color={color}>
                  <span className="grid size-14 place-items-center rounded-full text-xl font-extrabold transition-transform group-hover:scale-110" style={full || now ? { background: color, color: '#141210' } : { background: 'var(--raise)' }}>
                    {full ? <Check size={28} strokeWidth={3.5} /> : u.later ? <Mountain size={25} /> : u.brief.length ? <Blocks size={26} /> : i + 1}
                  </span>
                </Ring>
              </span>
              <span className={`min-w-0 rounded-lg px-3 py-1.5 transition-colors group-hover:bg-raise ${selected === u.id ? 'bg-raise' : 'bg-bg'}`}>
                {newStage && <span className="track-text block text-[13px] font-bold">{u.stage}</span>}
                <span className="block font-bold leading-snug">{u.title}</span>
                <span className="text-[13px] tabular-nums text-mute">{n}/{u.lessons.length} {u.brief.length ? 'bước' : 'bài'}, {hours(minutes(u))}</span>
              </span>
            </button>
            {full && !chests.includes(u.id) && (
              <button onClick={() => openChest(u.id)} aria-label={`Mở rương ${u.title}`} className="animate-bob ml-1 shrink-0"><ChestArt open={false} size={54} /></button>
            )}
          </motion.div>
        )
      })}
    </div>
  )
}

function Detail({ unit }: { unit: Unit }) {
  const progress = useStore((s) => s.progress)
  const opened = useStore((s) => s.chests.includes(unit.id))
  const { openChest } = useReward()
  const next = unit.lessons.find((l) => !progress[l.id])
  const all = unitsOf(unit.track)
  const before = all[all.indexOf(unit) - 1]
  const isProject = unit.brief.length > 0
  const word = isProject ? 'dự án' : 'chương'
  const h = 'mb-2 mt-6 flex items-center gap-2 font-bold'
  return (
    <motion.article initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} className="panel group overflow-hidden p-6 max-lg:border-0" aria-label={unit.title}>
      {isProject && <div className="-mx-6 -mt-6 mb-5"><ProjectArt id={unit.id} /></div>}
      <p className="track-text text-sm font-bold">{unit.stage}</p>
      <h2 className="mt-1 pr-12 text-2xl font-extrabold leading-tight lg:pr-0">{unit.title}</h2>
      <p className="mt-2 text-mute">{unit.summary}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {next ? <Link to={`/hoc/${next.id}`} className="btn btn-brand">{next === unit.lessons[0] ? `Bắt đầu ${word}` : 'Học tiếp'}<ArrowRight size={17} /></Link>
          : opened ? <span className="flex items-center gap-2 font-bold text-ok"><Check size={20} />Đã hoàn thành {word}</span>
          : <button className="btn btn-brand shine" onClick={() => openChest(unit.id)}><Gift size={18} />Mở rương</button>}
        <span className="flex items-center gap-1.5 text-sm text-mute"><Clock size={15} />{hours(minutes(unit))}</span>
        {before && !unit.later && <span className="text-sm text-mute">Nên học trước: {before.title}</span>}
      </div>

      {unit.later && <p className="mt-4 flex gap-3 rounded-lg bg-raise px-4 py-3"><Mountain size={20} className="track-text mt-0.5 shrink-0" /><span><b>Chương để dành, chưa cần học ngay.</b> Nên quay lại: {unit.later[0].toLowerCase() + unit.later.slice(1)}</span></p>}

      {isProject && (
        <>
          <h3 className={h}><Blocks size={18} className="track-text" />Thành phẩm</h3>
          <ul className="grid gap-1.5">{unit.brief.map((b) => <li key={b} className="flex gap-2.5"><Check size={17} className="track-text mt-1 shrink-0" />{b}</li>)}</ul>
        </>
      )}

      <h3 className={h}><Target size={18} className="text-ok" />Học xong bạn sẽ</h3>
      <ul className="grid gap-1.5">{unit.goals.map((g) => <li key={g} className="flex gap-2.5"><Check size={17} className="mt-1 shrink-0 text-ok" />{g}</li>)}</ul>

      <h3 className={h}>{isProject ? 'Các bước' : 'Các bài trong chương'}</h3>
      <ol className="overflow-hidden rounded-lg border border-line">
        {unit.lessons.map((l) => {
          const p = progress[l.id]
          return (
            <li key={l.id} className="border-b border-line last:border-0">
              <Link to={`/hoc/${l.id}`} className="flex min-h-11 items-center gap-3 px-3 py-2 hover:bg-raise">
                <span className={`grid size-6 shrink-0 place-items-center rounded-full ${p ? 'bg-ok text-[#04210e]' : 'border-2 border-line'}`}>{p ? <Check size={14} strokeWidth={3.5} /> : l.type === 'quiz' ? <CircleQuestionMark size={14} className="text-mute" /> : l.type === 'cards' && <MessagesSquare size={13} className="text-mute" />}</span>
                <span className="min-w-0 flex-1 font-medium">{l.title}</span>
                {p ? <Stars n={p.stars} /> : l.type === 'code' ? <DiffTag d={l.difficulty} /> : <span className="text-sm text-mute">{l.type === 'quiz' ? 'Trắc nghiệm' : 'Thẻ phỏng vấn'}</span>}
              </Link>
            </li>
          )
        })}
      </ol>

      <h3 className={h}><Lightbulb size={18} className="text-star" />{isProject ? 'Cách làm' : 'Cách học chương này'}</h3>
      <ul className="grid list-disc gap-1.5 pl-5 marker:text-mute">{unit.guide.map((g) => <li key={g}>{g}</li>)}</ul>

      <h3 className={h}><Hammer size={18} className="track-text" />Tự làm thêm</h3>
      <p>{unit.project}</p>

      <h3 className={h}>Đọc thêm</h3>
      <ul className="grid gap-1.5">
        {unit.docs.map((d) => <li key={d.url}><a href={d.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 underline decoration-line underline-offset-4 hover:decoration-brand">{d.label}<ExternalLink size={14} className="text-mute" /></a></li>)}
      </ul>
    </motion.article>
  )
}
