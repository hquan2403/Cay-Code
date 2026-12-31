import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown } from 'lucide-react'
import { Link } from 'react-router'
import { courses } from '../content/index.ts'
import type { Course } from '../lib/types.ts'
import { useStore } from '../store.ts'
import { TrackIcon } from './ui.tsx'

/** Nút đổi ngôn ngữ trên thanh đầu trang */
export default function CourseMenu({ course }: { course: Course }) {
  const [open, setOpen] = useState(false)
  const progress = useStore((s) => s.progress)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    addEventListener('pointerdown', away)
    addEventListener('focusin', away)
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('pointerdown', away)
      removeEventListener('focusin', away)
      removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div ref={box} className="relative mr-2 md:mr-3">
      <button ref={button} className="flex h-9 items-center gap-2 rounded-lg bg-raise pl-1.5 pr-2 text-sm font-semibold hover:bg-line" aria-expanded={open} aria-label={`Ngôn ngữ đang học: ${course.name}. Bấm để đổi`} onClick={() => setOpen(!open)}>
        <TrackIcon track={course.tracks[0].id} size={24} />
        <span className="max-xl:hidden">{course.name}</span>
        <ChevronDown size={16} className={`text-mute transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav aria-label="Ngôn ngữ" className="panel absolute left-0 top-11 z-40 w-[310px] overflow-hidden p-1.5 shadow-2xl" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14 }}>
            {courses.map((c) => {
              const n = c.lessons.filter((l) => progress[l.id]).length
              return (
                <Link key={c.id} to={`/${c.id}`} onClick={() => setOpen(false)} aria-current={c.id === course.id || undefined} className={`flex items-center gap-3 rounded-lg px-2.5 py-2.5 hover:bg-raise ${c.id === course.id ? 'bg-raise' : ''}`}>
                  <TrackIcon track={c.tracks[0].id} size={34} />
                  <span className="min-w-0 flex-1"><b className="block leading-tight">{c.name}</b><span className="text-[13px] tabular-nums text-mute">{c.lessons.length ? `${n}/${c.lessons.length} bài` : 'Đang soạn'}</span></span>
                  {c.id === course.id && <Check size={18} className="text-brand" />}
                </Link>
              )
            })}
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  )
}
