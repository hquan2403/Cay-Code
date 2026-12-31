import { Link } from 'react-router'
import { ArrowRight, CalendarCheck, Check, CircleQuestionMark, Clock, Flame, Gem, Gift, Snowflake, Target } from 'lucide-react'
import { coreOf, phasesOf, unitById } from '../content/index.ts'
import type { Course, TrackInfo, Unit } from '../lib/types.ts'
import { useCourse } from '../lib/useCourse.ts'
import { currentLesson, liveStreak, useStore } from '../store.ts'
import { addDays, baseXp, dailyLesson, dayKey, emptyDay, levelOf, questsFor, titleOf, unitDone } from '../lib/game.ts'
import { useReward } from '../components/Reward.tsx'
import Field from '../components/Field.tsx'
import EmptyCourse from '../components/EmptyCourse.tsx'
import ProjectArt from '../components/ProjectArt.tsx'
import Heatmap from '../components/Heatmap.tsx'
import { Bar, DiffTag, Page, Ring, TrackIcon, trackVar } from '../components/ui.tsx'

const DAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

const COUNT = ['', 'Chặng', 'Hai chặng', 'Ba chặng', 'Bốn chặng', 'Năm chặng', 'Sáu chặng', 'Bảy chặng', 'Tám chặng', 'Chín chặng', 'Mười chặng', 'Mười một chặng', 'Mười hai chặng']

export default function Home() {
  const course = useCourse()
  if (course.lessons.length) return <Dashboard course={course} />
  return (
    <>
      <section className="overflow-hidden bg-[var(--land)]"><Field course={course} now={0} done={course.tracks.map(() => 0)} /></section>
      <Page><EmptyCourse course={course} /></Page>
    </>
  )
}

function Dashboard({ course }: { course: Course }) {
  const { tracks, lessons, units, projects } = course
  const s = useStore()
  const { openChest } = useReward()
  const phases = phasesOf(course)
  const today = dayKey()
  const day = s.days[today] ?? emptyDay
  const lesson = currentLesson(s, course)!
  const unit = unitById.get(lesson.unitId)!
  const done = tracks.map((t) => coreOf(t.id).filter((l) => s.progress[l.id]).length / Math.max(1, coreOf(t.id).length))
  const ti = tracks.findIndex((t) => t.id === lesson.track)
  const total = lessons.filter((l) => s.progress[l.id]).length
  const streak = liveStreak(s)
  const quests = questsFor(today)
  const daily = dailyLesson(today, (id) => !!s.progress[id] && s.progress[id].at !== today, course)
  const { level, into, need, pct } = levelOf(s.xp)
  const chests = units.filter((u) => unitDone(u.id, s.progress) && !s.chests.includes(u.id))
  // Ưu tiên dự án đang làm dở, rồi tới dự án chưa làm
  const share = (u: Unit) => { const n = u.lessons.filter((l) => s.progress[l.id]).length / u.lessons.length; return n === 1 ? -1 : n }
  const showcase = [...projects].sort((a, b) => share(b) - share(a)).slice(0, 3)
  const goalMet = day.xp >= s.dailyGoal

  return (
    <>
      <section className="overflow-hidden bg-[var(--land)] text-white">
        <div className="mx-auto grid max-w-[1320px] items-center px-4 md:px-8 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-6 xl:pl-[72px]">
          <div className="relative z-10 pb-2 pt-8 lg:py-10">
            <p className="flex items-center gap-2.5 font-semibold text-[#d5efc4]"><TrackIcon track={lesson.track} size={30} />{unit.title}</p>
            <h1 className="mt-3 text-[clamp(2rem,4.4vw,3.1rem)] font-extrabold leading-[1.08] tracking-[-0.02em] text-balance">{total ? lesson.title : 'Mỗi ngày cày một luống code'}</h1>
            <p className="mt-4 max-w-[42ch] text-[17px] leading-relaxed text-white/85">
              {total ? `Bạn đã xong ${total} trên ${lessons.length} bài. Xong bài này, thửa ${tracks[ti].name} xanh thêm một chút.` : `${tracks.length > 1 ? `Mỗi thửa ruộng là một chặng, từ ${tracks[0].name} tới ${tracks.at(-1)!.name}. ` : ''}Xong bài nào, cây mọc lên ở đó.`}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to={`/hoc/${lesson.id}`} className="btn btn-brand shine !min-h-12 !px-6 !text-base">{total ? 'Học tiếp' : 'Học bài đầu tiên'}<ArrowRight size={19} /></Link>
              <Link to={`/${course.id}/lo-trinh`} className="btn !min-h-12 border-2 border-white/35 !px-5 !text-base hover:border-white">Xem lộ trình</Link>
            </div>
            <p className="mt-4 flex items-center gap-4 text-sm text-white/80"><span className="flex items-center gap-1.5"><Clock size={15} />{lesson.minutes} phút</span><span className="font-bold text-[#ffd98a]">+{baseXp(lesson)} XP</span></p>
          </div>
          <div className="max-lg:-mx-4 max-lg:md:-mx-8 lg:-mr-6"><Field course={course} now={ti} done={done} /></div>
        </div>
      </section>

      <Page wide>
        {chests.length > 0 && (
          <button className="shine mb-5 flex w-full items-center gap-4 rounded-xl bg-star p-4 text-left font-bold text-[#2a1c00]" onClick={() => openChest(chests[0].id)}>
            <Gift size={28} className="animate-bob" /><span className="flex-1">Bạn có {chests.length} rương chưa mở: {chests[0].title}</span>Mở ngay
          </button>
        )}
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="panel p-5">
            <div className="flex items-center gap-4">
              <Flame size={52} className={streak ? 'animate-flicker fill-brand text-brand' : 'text-line'} />
              <div><p className="text-3xl font-extrabold leading-none">{streak} ngày</p><p className="mt-1 text-sm text-mute">{day.solved ? 'Hôm nay đã giữ lửa.' : streak ? 'Học một bài để giữ chuỗi.' : 'Học một bài để thắp lửa.'}</p></div>
            </div>
            <ol className="mt-5 flex justify-between">
              {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((k) => {
                const [y, m, d] = k.split('-').map(Number)
                const on = !!s.days[k]?.solved
                return (
                  <li key={k} className={`grid justify-items-center gap-1.5 text-[13px] ${k === today ? 'font-bold' : 'text-mute'}`}>
                    <span className={`grid size-8 place-items-center rounded-full ${on ? 'bg-brand text-brand-ink' : 'bg-raise'}`}>{on && <Check size={17} strokeWidth={3} />}</span>{DAYS[new Date(y, m - 1, d).getDay()]}
                  </li>
                )
              })}
            </ol>
            <p className="mt-4 flex items-center gap-2 text-sm text-mute"><Snowflake size={16} className="text-gem" />{s.freezes} lượt đóng băng chuỗi</p>
          </section>

          <section className="panel p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Target size={20} className="text-ok" />Nhiệm vụ hôm nay</h2>
            <ul className="grid gap-3.5">
              {quests.map((q) => {
                const n = Math.min(day[q.stat], q.goal)
                return (
                  <li key={q.id}>
                    <p className="mb-1.5 flex justify-between text-sm"><span className={n >= q.goal ? 'text-ok' : ''}>{q.label}</span><span className="flex items-center gap-1 font-semibold tabular-nums"><Gem size={13} className="text-gem" />{n >= q.goal ? 'Đã nhận' : q.gems}</span></p>
                    <Bar value={n / q.goal} color="var(--ok)" label={q.label} />
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="panel flex flex-col p-5">
            <div className="flex items-center gap-5">
              <Ring value={day.xp / s.dailyGoal} size={92} stroke={9} color={goalMet ? 'var(--ok)' : 'var(--brand)'}>
                <span className="block text-center"><b className="block text-xl leading-none">{day.xp}</b><span className="text-[13px] text-mute">/{s.dailyGoal} XP</span></span>
              </Ring>
              <div>
                <h2 className="text-lg font-bold">{goalMet ? 'Đạt mục tiêu ngày!' : 'Mục tiêu hôm nay'}</h2>
                <label className="mt-1 block text-sm text-mute">Mức{' '}
                  <select className="rounded-md bg-raise px-1.5 py-1 font-medium text-ink" value={s.dailyGoal} onChange={(e) => s.set({ dailyGoal: Number(e.target.value) })}>
                    <option value={30}>nhẹ nhàng, 30 XP</option><option value={60}>đều đặn, 60 XP</option><option value={120}>nghiêm túc, 120 XP</option><option value={200}>hết mình, 200 XP</option>
                  </select>
                </label>
              </div>
            </div>
            <div className="mt-auto pt-4">
              <p className="mb-1.5 flex justify-between text-sm"><b>Cấp {level}, {titleOf(level)}</b><span className="tabular-nums text-mute">{into}/{need}</span></p>
              <Bar value={pct} label="Tiến độ lên cấp" />
            </div>
          </section>
        </div>

        <h2 className="mb-1 mt-9 text-xl font-extrabold">{COUNT[tracks.length] ?? 'Các chặng'} của bạn</h2>
        {phases.map((p, n) => (
          <section key={p.name} className="grid gap-x-7 gap-y-3 border-line py-6 lg:grid-cols-[210px_minmax(0,1fr)] [&:not(:last-of-type)]:border-b">
            <div>
              {p.name && <p className="text-sm font-semibold text-mute">Giai đoạn {n + 1}</p>}
              <h3 className="text-lg font-extrabold leading-tight">{p.name}</h3>
              <p className="mt-1.5 text-sm text-mute">{p.goal}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              {p.tracks.map((id) => { const i = tracks.findIndex((t) => t.id === id); return <TrackCard key={id} course={course} track={tracks[i]} done={done[i]} /> })}
            </div>
          </section>
        ))}

        {projects.length > 0 && <>
        <div className="mb-3 mt-9 flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-extrabold">Dự án thực tế</h2>
          <Link to={`/${course.id}/du-an`} className="flex items-center gap-1.5 font-semibold text-brand hover:underline">Xem cả {projects.length} dự án<ArrowRight size={16} /></Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-3">
          {showcase.map((u) => {
            const n = u.lessons.filter((l) => s.progress[l.id]).length
            return (
              <li key={u.id}>
                <Link to={`/hoc/${(u.lessons.find((l) => !s.progress[l.id]) ?? u.lessons[0]).id}`} className="panel group block h-full overflow-hidden transition-transform hover:-translate-y-1">
                  <ProjectArt id={u.id} />
                  <span className="block p-4"><b className="flex items-center gap-2.5 leading-tight"><TrackIcon track={u.track} size={24} />{u.title}</b><span className="mt-1.5 block text-sm tabular-nums text-mute">{n ? `${n}/${u.lessons.length} bước đã xong` : `${u.lessons.length} bước`}</span></span>
                </Link>
              </li>
            )
          })}
        </ul>
        </>}

        <div className="mt-9 grid gap-5 lg:grid-cols-[1fr_1.7fr]">
          <section className="panel flex flex-col p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarCheck size={20} className="text-brand" />Thử thách ngày {today.split('-').reverse().slice(0, 2).join('/')}</h2>
            <p className="mt-3 text-xl font-extrabold leading-tight">{daily.title}</p>
            <p className="mt-1 flex gap-3 text-sm">{daily.type === 'code' ? <DiffTag d={daily.difficulty} /> : <CircleQuestionMark size={16} />}<span className="text-mute">{unitById.get(daily.unitId)!.title}</span></p>
            <Link to={`/hoc/${daily.id}`} className="btn btn-quiet mt-auto self-start max-lg:mt-4">{s.progress[daily.id] ? 'Làm lại' : 'Nhận thử thách'}<ArrowRight size={16} /></Link>
          </section>
          <section className="panel min-w-0 p-5">
            <h2 className="mb-3 text-lg font-bold">Lịch học <span className="font-normal text-mute">{total}/{lessons.length} bài đã xong</span></h2>
            <Heatmap />
          </section>
        </div>
      </Page>
    </>
  )
}

function TrackCard({ course, track: t, done }: { course: Course; track: TrackInfo; done: number }) {
  const n = coreOf(t.id).length
  return (
    <Link to={`/${course.id}/lo-trinh?chang=${t.id}`} style={trackVar(t.id)} className="panel group flex flex-col items-start p-4 transition-transform hover:-translate-y-1">
      <TrackIcon track={t.id} size={52} className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
      <h4 className="mt-3 text-[17px] font-bold">{t.name}</h4>
      <p className="mb-4 text-sm text-mute">{t.tagline}</p>
      <div className="mt-auto w-full"><Bar value={done} color={t.color} label={t.name} /><p className="mt-2 text-sm tabular-nums text-mute">{Math.round(done * n)}/{n} bài</p></div>
    </Link>
  )
}
