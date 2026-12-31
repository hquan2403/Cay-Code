import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import * as Icons from 'lucide-react'
import { ArrowRight, Flame, Gem, Gift, Snowflake, Star, Target, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { currentLesson, useStore, type Reward } from '../store.ts'
import { courseOf, lessonById, nextLesson, unitById } from '../content/index.ts'
import { levelOf, titleOf } from '../lib/game.ts'
import { celebrate } from '../lib/confetti.ts'
import { play } from '../lib/sound.ts'
import { Bar, CountUp } from './ui.tsx'
import Chest from './Chest.tsx'

const Ctx = createContext<{ show: (r: Reward) => void; openChest: (unitId: string) => void }>(null!)
export const useReward = () => useContext(Ctx)

export const NamedIcon = ({ name, ...p }: { name: string; size?: number; className?: string }) => {
  const I = (Icons as unknown as Record<string, Icons.LucideIcon>)[name] ?? Star
  return <I {...p} />
}

export function RewardProvider({ children }: { children: ReactNode }) {
  const [reward, setReward] = useState<Reward | null>(null)
  const [chest, setChest] = useState<string | null>(null)
  const { pathname } = useLocation()
  // Bấm Back lúc bảng thưởng đang mở thì đóng nó theo trang cũ
  useEffect(() => {
    setReward(null)
    setChest(null)
  }, [pathname])
  const show = useCallback((r: Reward) => setReward(r), [])
  const openChest = useCallback((id: string) => setChest(id), [])
  return (
    <Ctx value={{ show, openChest }}>
      {children}
      <AnimatePresence>
        {reward && !chest && <RewardModal key={reward.lessonId + reward.xpAfter} r={reward} close={() => setReward(null)} openChest={(id) => { setReward({ ...reward, chestUnit: undefined }); setChest(id) }} />}
      </AnimatePresence>
      <AnimatePresence>{chest && <Chest unit={unitById.get(chest)!} close={() => setChest(null)} />}</AnimatePresence>
    </Ctx>
  )
}

const cheered = new WeakSet<object>()
const PRAISE = ['Chuẩn không cần chỉnh!', 'Gọn gàng quá!', 'Máy chạy, tim cũng chạy!', 'Một bước gần đích hơn!', 'Code này đáng khung treo tường!', 'Bộ não vừa lên đời!']

function RewardModal({ r, close, openChest }: { r: Reward; close: () => void; openChest: (id: string) => void }) {
  const nav = useNavigate()
  const main = useRef<HTMLButtonElement>(null)
  const [praise] = useState(() => PRAISE[Math.floor(Math.random() * PRAISE.length)])
  // Mở rương xong quay lại bảng này thì không ăn mừng lần nữa
  const [seen] = useState(() => ({ done: cheered.has(r.lines) }))
  const from = levelOf(r.xpBefore)
  const to = levelOf(r.xpAfter)
  const up = to.level > from.level
  const track = lessonById.get(r.lessonId)!.track
  // Hết đường thì chỉ về bài còn dở, nếu còn
  const next = nextLesson(r.lessonId) ?? (() => { const s = useStore.getState(); const l = currentLesson(s, courseOf(track)); return l && !s.progress[l.id] ? l : undefined })()
  const goal = useStore((s) => s.dailyGoal)

  useEffect(() => {
    if (seen.done) return
    seen.done = true
    cheered.add(r.lines)
    play('win')
    celebrate()
    for (let i = 0; i < r.stars; i++) setTimeout(() => play('star'), 420 + i * 190)
    if (up) setTimeout(() => { play('level'); celebrate() }, 1500)
    if (r.newAchievements.length || r.newQuests.length) setTimeout(() => play('coin'), up ? 2500 : 1700)
  }, [r, up, seen])
  useEffect(() => {
    const t = setTimeout(() => main.current?.focus(), 350)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [close])

  const go = () => {
    if (r.chestUnit) return openChest(r.chestUnit)
    close()
    nav(next ? `/hoc/${next.id}` : '/thanh-tich')
  }
  const pop = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.75 + i * 0.09 } })

  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/65 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && close()}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="reward-title" className="panel relative w-full max-w-[460px] p-6 text-center shadow-2xl sm:p-8" initial={{ scale: 0.7, y: 50 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 16 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
        <button className="absolute right-3 top-3 grid size-9 place-items-center rounded-lg text-mute hover:bg-raise" onClick={close} aria-label="Đóng"><X size={18} /></button>

        <div className="mb-3 flex h-20 items-end justify-center gap-1">
          {[1, 2, 3].map((i) => (
            <motion.span key={i} initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: (i - 2) * 12 }} transition={{ delay: 0.3 + i * 0.19, type: 'spring', stiffness: 320, damping: 12 }} style={{ marginBottom: i === 2 ? 14 : 0 }}>
              <Star size={i === 2 ? 62 : 48} strokeWidth={1.5} className={i <= r.stars ? 'fill-star text-[#c98500]' : 'fill-raise text-line'} />
            </motion.span>
          ))}
        </div>
        <h2 id="reward-title" className="text-2xl font-extrabold leading-tight">{praise}</h2>
        <p className="mt-1 text-mute">{lessonById.get(r.lessonId)!.title}</p>

        <div className="mt-5 flex items-center justify-center gap-6">
          <div className="text-4xl font-extrabold text-brand">+<CountUp to={r.xp} delay={0.5} /> <span className="text-xl">XP</span></div>
          {r.gems > 0 && <div className="flex items-center gap-2 text-2xl font-extrabold text-gem"><Gem size={24} />+<CountUp to={r.gems} delay={0.8} /></div>}
        </div>
        {r.lines.length > 0 && (
          <ul className="mx-auto mt-3 max-w-[300px] text-sm text-mute">
            {r.lines.map((l, i) => (
              <motion.li key={l.label} {...pop(i)} className="flex justify-between py-0.5"><span>{l.label}</span><span className="font-semibold text-ink">+{l.xp}</span></motion.li>
            ))}
          </ul>
        )}

        <motion.div {...pop(3)} className="mt-5 rounded-xl bg-bg p-4 text-left">
          <div className="mb-2 flex items-baseline justify-between text-sm">
            <span className="font-bold">Cấp {to.level} <span className="font-normal text-mute">{titleOf(to.level)}</span></span>
            <span className="tabular-nums text-mute">{to.into}/{to.need} XP</span>
          </div>
          <Bar value={to.pct} label="Tiến độ lên cấp" />
          {up && (
            <motion.p initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.5, type: 'spring', stiffness: 300, damping: 12 }} className="mt-3 rounded-lg bg-brand py-2 text-center text-lg font-extrabold text-brand-ink">
              Lên cấp {to.level}!
            </motion.p>
          )}
        </motion.div>

        <div className="mt-3 grid gap-2 text-left text-sm">
          {r.streakUp && (
            <motion.div {...pop(4)} className="flex items-center gap-3 rounded-lg bg-bg px-4 py-2.5">
              <Flame size={24} className="animate-flicker fill-brand text-brand" />
              <span className="flex-1"><b>Chuỗi {r.streak} ngày.</b> {r.streak === 1 ? 'Mai quay lại để nối tiếp nhé.' : 'Giữ lửa đều tay!'}</span>
              {r.freezeUsed > 0 && <span className="flex items-center gap-1 text-gem"><Snowflake size={15} />Đã dùng {r.freezeUsed}</span>}
            </motion.div>
          )}
          {r.newQuests.map((q, i) => (
            <motion.div key={q.id} {...pop(5 + i)} className="flex items-center gap-3 rounded-lg bg-bg px-4 py-2.5">
              <Target size={22} className="text-ok" /><span className="flex-1"><b>Xong nhiệm vụ:</b> {q.label}</span><span className="font-bold text-gem">+{q.gems}</span>
            </motion.div>
          ))}
          {r.newAchievements.map((a, i) => (
            <motion.div key={a.id} {...pop(7 + i)} className="shine flex items-center gap-3 rounded-lg bg-star px-4 py-2.5 text-[#2a1c00]">
              <NamedIcon name={a.icon} size={24} /><span className="flex-1"><b>{a.name}</b><br />{a.desc}</span><span className="font-bold">+{a.gems}</span>
            </motion.div>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          <button className="btn btn-quiet flex-1" onClick={close}>Ở lại xem</button>
          <button ref={main} className="btn btn-brand shine flex-[1.6]" onClick={go}>
            {r.chestUnit ? <><Gift size={18} />Mở rương</> : next ? <>Bài tiếp theo<ArrowRight size={18} /></> : 'Xem thành tích'}
          </button>
        </div>
        <p className="mt-3 text-[13px] text-mute">Mục tiêu mỗi ngày: {goal} XP. Bấm Enter để đi tiếp.</p>
      </motion.div>
    </motion.div>
  )
}
