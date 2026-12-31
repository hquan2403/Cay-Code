import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Check, Search, Shuffle } from 'lucide-react'
import { unitById } from '../content/index.ts'
import { useCourse } from '../lib/useCourse.ts'
import type { Difficulty } from '../lib/types.ts'
import { baseXp, DIFF } from '../lib/game.ts'
import { useStore } from '../store.ts'
import EmptyCourse from '../components/EmptyCourse.tsx'
import { DiffTag, Page, Ring, Stars, TrackIcon } from '../components/ui.tsx'

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')

export default function Problems() {
  const course = useCourse()
  const { lessons, tracks } = course
  const progress = useStore((s) => s.progress)
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [track, setTrack] = useState('')
  const [diff, setDiff] = useState<Difficulty | 'quiz' | 'cards' | ''>('')
  const [status, setStatus] = useState<'' | 'todo' | 'done' | 'improve'>('')

  const list = useMemo(() => lessons.filter((l) => {
    const p = progress[l.id]
    return (!track || l.track === track) && (!diff || (l.type === 'code' ? l.difficulty : l.type) === diff) &&
      (!status || (status === 'todo' ? !p : status === 'done' ? !!p : !!p && p.stars < 3)) &&
      (!q || fold(`${l.title} ${unitById.get(l.unitId)!.title}`).includes(fold(q)))
  }), [lessons, q, track, diff, status, progress])

  const code = lessons.filter((l) => l.type === 'code')
  const select = 'min-h-11 rounded-lg border border-line bg-panel px-3 text-[15px] outline-none focus:border-brand'
  const random = () => {
    const open = list.filter((l) => !progress[l.id] && !unitById.get(l.unitId)!.brief.length)
    const from = open.length ? open : list
    if (from.length) nav(`/hoc/${from[Math.floor(Math.random() * from.length)].id}`)
  }

  if (!lessons.length) return <Page><EmptyCourse course={course} /></Page>
  return (
    <Page wide>
      <div className="mb-6 flex flex-wrap items-center gap-x-10 gap-y-5">
        <h1 className="mr-auto text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold leading-tight">Bài tập</h1>
        {(['easy', 'medium', 'hard'] as const).map((d) => {
          const all = code.filter((l) => l.difficulty === d)
          const n = all.filter((l) => progress[l.id]).length
          return (
            <div key={d} className="flex items-center gap-3">
              <Ring value={all.length ? n / all.length : 0} color={`var(--${d})`} size={46} stroke={5} />
              <span><DiffTag d={d} /><b className="block leading-tight tabular-nums">{n}<span className="font-normal text-mute">/{all.length}</span></b></span>
            </div>
          )
        })}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <label className="relative min-w-52 flex-1">
          <Search size={17} className="absolute left-3 top-3.5 text-mute" /><span className="sr-only">Tìm bài</span>
          <input id="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm bài, không cần gõ dấu" className={`${select} w-full pl-10`} />
        </label>
        <select id="f-track" aria-label="Chặng" className={select} value={track} onChange={(e) => setTrack(e.target.value)}><option value="">Mọi chặng</option>{tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <select id="f-diff" aria-label="Độ khó" className={select} value={diff} onChange={(e) => setDiff(e.target.value as Difficulty)}><option value="">Mọi độ khó</option>{Object.entries(DIFF).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}<option value="quiz">Trắc nghiệm</option>{lessons.some((l) => l.type === 'cards') && <option value="cards">Thẻ phỏng vấn</option>}</select>
        <select id="f-status" aria-label="Trạng thái" className={select} value={status} onChange={(e) => setStatus(e.target.value as 'todo')}><option value="">Mọi trạng thái</option><option value="todo">Chưa làm</option><option value="done">Đã xong</option><option value="improve">Chưa đủ 3 sao</option></select>
        <button className="btn btn-quiet !min-h-11" onClick={random}><Shuffle size={16} />Chọn giúp tôi</button>
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full border-collapse text-left">
          <thead className="text-sm text-mute"><tr className="border-b border-line">
            <th className="w-12 py-3 pl-4 font-medium"><span className="sr-only">Trạng thái</span></th><th className="py-3 font-medium">Tên bài</th>
            <th className="py-3 font-medium max-md:hidden">Chương</th><th className="w-24 py-3 pr-3 font-medium">Độ khó</th><th className="w-20 py-3 font-medium max-sm:hidden">Sao</th><th className="w-20 py-3 pr-4 text-right font-medium max-sm:hidden">XP</th>
          </tr></thead>
          <tbody>
            {list.map((l) => {
              const p = progress[l.id]
              return (
                <tr key={l.id} className="cursor-pointer odd:bg-bg/45 hover:bg-raise" onClick={() => nav(`/hoc/${l.id}`)}>
                  <td className="py-3 pl-4">{p && <Check size={18} strokeWidth={3} className="text-ok" aria-label="Đã xong" />}</td>
                  <td className="py-2.5 pr-3"><Link to={`/hoc/${l.id}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-3 font-medium hover:text-brand"><TrackIcon track={l.track} size={24} />{l.title}</Link></td>
                  <td className="py-2.5 pr-3 text-sm text-mute max-md:hidden">{unitById.get(l.unitId)!.title}</td>
                  <td className="py-2.5 pr-3">{l.type === 'code' ? <DiffTag d={l.difficulty} /> : <span className="text-sm text-mute">{l.type === 'quiz' ? 'Quiz' : 'Thẻ'}</span>}</td>
                  <td className="py-2.5 max-sm:hidden">{p && <Stars n={p.stars} />}</td>
                  <td className="py-2.5 pr-4 text-right text-sm tabular-nums text-mute max-sm:hidden">{baseXp(l)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!list.length && <p className="p-10 text-center text-mute">Không có bài nào khớp. Thử bỏ bớt bộ lọc.</p>}
      </div>
    </Page>
  )
}
