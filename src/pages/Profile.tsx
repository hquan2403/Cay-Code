import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Download, Trash2, Upload } from 'lucide-react'
import { courses, lessons, lessonsOf } from '../content/index.ts'
import { achievements, levelOf, titleOf } from '../lib/game.ts'
import { exportData, liveStreak, useStore } from '../store.ts'
import { NamedIcon } from '../components/Reward.tsx'
import Heatmap from '../components/Heatmap.tsx'
import { Bar, CountUp, Page, Ring, TrackIcon } from '../components/ui.tsx'

export default function Profile() {
  const s = useStore()
  const file = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')
  const { level, into, need, pct } = levelOf(s.xp)
  const snap = { xp: s.xp, progress: s.progress, streak: s.streak.count, bestCombo: s.bestCombo, chests: s.chests, hour: 12 }
  const stars = Object.values(s.progress).reduce((t, p) => t + p.stars, 0)
  const got = Object.keys(s.unlocked).length
  const stats: [string, number][] = [
    ['XP', s.xp], ['bài đã xong', Object.keys(s.progress).length], ['sao', stars], ['ngày liên tiếp', liveStreak(s)], ['chuỗi dài nhất', s.streak.best], ['combo cao nhất', s.bestCombo],
  ]
  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }))
    a.download = 'cay-code-tien-do.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <Page wide>
      <section className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <Ring value={pct} size={132} stroke={11}><span className="block text-center"><b className="block text-5xl font-extrabold leading-none">{level}</b><span className="text-sm text-mute">cấp độ</span></span></Ring>
        <div className="min-w-56 flex-1">
          <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold leading-tight">{titleOf(level)}</h1>
          <p className="text-mute">Còn {need - into} XP nữa để lên cấp {level + 1}.</p>
        </div>
      </section>
      <dl className="mt-7 grid grid-cols-2 gap-y-5 border-y border-line py-5 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([label, n]) => <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-mute">{label}</dt><dd className="text-3xl font-extrabold"><CountUp to={n} /></dd></div>)}
      </dl>

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className="panel min-w-0 p-5"><h2 className="mb-3 text-lg font-bold">Lịch học</h2><Heatmap /></section>
        <section className="panel p-5">
          <h2 className="mb-4 text-lg font-bold">Theo chặng</h2>
          <ul className="grid gap-4">
            {courses.flatMap((c) => c.tracks).filter((t) => lessonsOf(t.id).length).map((t) => {
              const all = lessonsOf(t.id)
              const n = all.filter((l) => s.progress[l.id]).length
              return <li key={t.id} className="flex items-center gap-3"><TrackIcon track={t.id} size={30} /><div className="flex-1"><p className="mb-1 flex justify-between text-sm"><span>{t.name}</span><span className="tabular-nums text-mute">{n}/{all.length}</span></p><Bar value={n / all.length} color={t.color} label={t.name} /></div></li>
            })}
          </ul>
        </section>
      </div>

      <h2 className="mb-4 mt-10 text-xl font-extrabold">Huy hiệu <span className="font-normal text-mute">{got}/{achievements.length}</span></h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {achievements.map((a, i) => {
          const on = !!s.unlocked[a.id]
          const [n, goal] = a.test(snap)
          return (
            <motion.li key={a.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.025 }} className="flex flex-col items-center text-center">
              <motion.span whileHover={{ rotate: [0, -8, 8, 0], scale: 1.08 }} className={`relative mb-2 grid size-[84px] place-items-center ${on ? '' : 'opacity-55'}`}>
                <svg viewBox="0 0 84 84" className="absolute inset-0" aria-hidden>
                  <path d="M42 3 76 22.500v39L42 81 8 61.500v-39z" fill={on ? '#c98500' : 'var(--line)'} strokeLinejoin="round" stroke={on ? '#c98500' : 'var(--line)'} strokeWidth="4" />
                  <path d="M42 9 70 25v34L42 75 14 59V25z" fill={on ? '#ffc933' : 'var(--raise)'} />
                  {on && <path d="M42 9 70 25 14 59V25z" fill="#fff" opacity=".28" />}
                </svg>
                <NamedIcon name={a.icon} size={32} className={`relative ${on ? 'text-[#4a2f00]' : 'text-mute'}`} />
              </motion.span>
              <b className={on ? '' : 'text-mute'}>{a.name}</b>
              <span className="text-[13px] text-mute">{a.desc}</span>
              {!on && goal > 1 && <span className="mt-1.5 w-20"><Bar value={n / goal} className="!h-1.5" label={`${a.name}: ${n} trên ${goal}`} /><span className="text-[13px] tabular-nums text-mute">{Math.min(n, goal)}/{goal}</span></span>}
            </motion.li>
          )
        })}
      </ul>

      <section className="mt-12 border-t border-line pt-6">
        <h2 className="text-lg font-bold">Dữ liệu của bạn</h2>
        <p className="mb-4 mt-1 max-w-[68ch] text-mute">Tiến độ và code được lưu ngay trong trình duyệt này. Xóa dữ liệu trình duyệt là mất, nên thỉnh thoảng hãy tải một bản sao lưu.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-quiet" onClick={download}><Download size={16} />Tải bản sao lưu</button>
          <button className="btn btn-quiet" onClick={() => file.current!.click()}><Upload size={16} />Khôi phục từ file</button>
          <button className="btn btn-quiet text-hard" onClick={() => confirm(`Xóa toàn bộ XP, ngọc, đồ đã mua, tiến độ của ${lessons.length} bài và code đã viết? Không hoàn tác được.`) && s.resetAll()}><Trash2 size={16} />Xóa hết, học lại</button>
          <input ref={file} type="file" accept="application/json" className="hidden" aria-label="Chọn file sao lưu" onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) setNote(s.importData(await f.text()) ? 'Đã khôi phục tiến độ.' : 'File này không phải bản sao lưu của Cày Code.')
            e.target.value = ''
          }} />
        </div>
        <p role="status" className="mt-3 text-sm font-medium">{note}</p>
      </section>
    </Page>
  )
}
