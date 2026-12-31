import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Link, useLocation } from 'react-router'
import { motion } from 'motion/react'
import { Blocks, Flame, Gem, House, ListChecks, Map, Moon, Network, SquareTerminal, Store, Sun, Volume2, VolumeX } from 'lucide-react'
import { problems } from '../content/index.ts'
import { useCourse } from '../lib/useCourse.ts'
import { liveStreak, useStore } from '../store.ts'
import { levelOf } from '../lib/game.ts'
import { Ring } from './ui.tsx'
import CourseMenu from './CourseMenu.tsx'
import { play } from '../lib/sound.ts'

const navOf = (course: string, systems: boolean) => [
  { to: `/${course}`, label: 'Trang chủ', icon: House },
  { to: `/${course}/lo-trinh`, label: 'Lộ trình', icon: Map },
  { to: `/${course}/bai-tap`, label: 'Bài tập', icon: ListChecks },
  { to: `/${course}/du-an`, label: 'Dự án', icon: Blocks },
  ...(systems ? [{ to: `/${course}/he-thong`, label: 'Hệ thống', icon: Network }] : []),
  { to: '/sandbox', label: 'Sandbox', icon: SquareTerminal },
  { to: '/cua-hang', label: 'Cửa hàng', icon: Store },
]

export default function Layout({ children }: { children: ReactNode }) {
  const s = useStore()
  const course = useCourse()
  const NAV = navOf(course.id, course.kinds.includes('system'))
  useEffect(() => useStore.getState().set({ course: course.id }), [course.id])
  const [full5mb, setFull5mb] = useState(false)
  useEffect(() => {
    const on = () => setFull5mb(true)
    addEventListener('cay-code-day', on)
    return () => removeEventListener('cay-code-day', on)
  }, [])
  const { pathname } = useLocation()
  const { level, pct } = levelOf(s.xp)
  const streak = liveStreak(s)
  const full = pathname.startsWith('/hoc/') || pathname === '/sandbox'
  const icon = 'grid size-9 place-items-center rounded-lg text-mute transition-colors hover:bg-raise hover:text-ink'

  return (
    <div className="flex h-full flex-col">
      <header className="z-30 flex h-[52px] shrink-0 items-center gap-1 border-b border-line bg-panel px-3 md:px-5">
        <Link to={`/${course.id}`} aria-label="Trang chủ" className="mr-2.5 flex items-center gap-2.5 font-extrabold tracking-tight">
          <img src="./icon.svg" alt="" width="28" height="28" className="shrink-0" />
          <span className="hidden whitespace-nowrap text-[17px] sm:inline md:max-lg:hidden">Cày Code</span>
        </Link>
        <CourseMenu course={course} />
        <nav aria-label="Chính" className="hidden h-full md:flex">
          {NAV.slice(1).map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `relative flex items-center whitespace-nowrap px-3 text-sm md:max-lg:px-1.5 font-medium transition-colors hover:text-ink ${isActive ? 'text-ink' : 'text-mute'}`}>
              {({ isActive }) => (
                <>
                  {n.label}
                  {isActive && <motion.span layoutId="nav" className="absolute inset-x-3 bottom-0 h-[3px] md:max-lg:inset-x-1.5 rounded-t bg-brand" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <span className="flex items-center gap-1.5 px-2 text-sm font-bold tabular-nums" title={`Chuỗi ${streak} ngày`}>
            <Flame size={19} className={streak ? 'animate-flicker fill-brand text-brand' : 'text-mute'} />
            {streak}
          </span>
          <Link to="/cua-hang" className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-bold tabular-nums hover:bg-raise" title="Ngọc">
            <Gem size={17} className="text-gem" />
            <motion.span key={s.gems} initial={{ scale: 1.5, color: 'var(--gem)' }} animate={{ scale: 1, color: 'var(--ink)' }}>{s.gems}</motion.span>
          </Link>
          <button className={`${icon} max-sm:hidden md:max-lg:hidden`} onClick={() => { s.set({ sound: !s.sound }); if (!s.sound) setTimeout(() => play('pass')) }} aria-label={s.sound ? 'Tắt âm thanh' : 'Bật âm thanh'}>
            {s.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button className={icon} onClick={() => s.set({ theme: s.theme === 'dark' ? 'light' : 'dark' })} aria-label="Đổi giao diện sáng tối">
            {s.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link to="/thanh-tich" className="ml-1" aria-label={`Cấp ${level}, xem thành tích`} title={`Cấp ${level}`}>
            <Ring value={pct} size={36} stroke={3}>
              <span className="text-[13px] font-bold">{level}</span>
            </Ring>
          </Link>
        </div>
      </header>
      {import.meta.env.DEV && problems.length > 0 && (
        <div role="alert" className="max-h-32 shrink-0 overflow-y-auto bg-hard px-4 py-2 text-sm font-medium text-[#2b0008]">
          <b>File bài học bị bỏ qua vì viết sai:</b>
          {problems.map((p) => <p key={p.file} className="font-mono text-[13px]">{p.file}: {p.message}</p>)}
        </div>
      )}
      {full5mb && <p role="alert" className="shrink-0 bg-medium/20 px-4 py-2 text-sm font-medium">Bộ nhớ trình duyệt đã đầy nên tiến độ mới chưa lưu được. Vào <Link to="/thanh-tich" className="underline underline-offset-2">Thành tích</Link> tải bản sao lưu trước khi đóng trang.</p>}
      <main id="page" className={`min-h-0 flex-1 ${full ? 'overflow-hidden max-md:overflow-y-auto' : 'overflow-y-auto'}`}>{children}</main>
      {!full && (
        <nav aria-label="Chính" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] md:hidden">
          {NAV.slice(0, 5).map((n) => (
            <NavLink key={n.to} to={n.to} end className={({ isActive }) => `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] ${isActive ? 'font-semibold text-brand' : 'text-mute'}`}>
              <n.icon size={20} />
              <span className="max-[380px]:sr-only">{n.label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
