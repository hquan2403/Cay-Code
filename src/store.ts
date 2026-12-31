import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { courseOf, isLater, lessonById } from './content/index.ts'
import type { Course } from './lib/types.ts'
import {
  achievements, addDays, baseXp, dayDiff, dayKey, emptyDay, FREEZE_MAX, levelOf, questsFor, shop, unitDone,
  type Achievement, type DayStat, type Progress, type Quest, type ShopItem,
} from './lib/game.ts'

export interface Submission {
  at: number
  ok: boolean
  passed: number
  total: number
  code: string
}
export interface Reward {
  lessonId: string
  stars: number
  xp: number
  lines: { label: string; xp: number }[]
  gems: number
  combo: number
  replay: boolean
  xpBefore: number
  xpAfter: number
  streak: number
  streakUp: boolean
  freezeUsed: number
  newAchievements: Achievement[]
  newQuests: Quest[]
  chestUnit?: string
}

interface Data {
  theme: 'dark' | 'light'
  sound: boolean
  fontSize: number
  dailyGoal: number
  xp: number
  gems: number
  freezes: number
  streak: { count: number; best: number; last: string }
  days: Record<string, DayStat>
  progress: Record<string, Progress>
  tries: Record<string, number>
  hints: Record<string, number>
  peeked: Record<string, boolean>
  drafts: Record<string, string>
  submissions: Record<string, Submission[]>
  combo: number
  bestCombo: number
  chests: string[]
  unlocked: Record<string, string>
  claimed: Record<string, string[]>
  owned: string[]
  confetti: string
  editorTheme: string
  skin: string
  codeFont: string
  pageFont: string
  typing: string
  keySound: string
  /** Ngôn ngữ xem gần nhất */
  course: string
  /** Bài mở gần nhất của từng ngôn ngữ */
  last: Record<string, string>
}
interface Actions {
  set: (p: Partial<Data>) => void
  visit: (lessonId: string) => void
  draft: (id: string, code: string | null) => void
  useHint: (id: string) => void
  peek: (id: string) => void
  submitted: (id: string, s: Omit<Submission, 'at'>) => void
  complete: (id: string, stars: number) => Reward
  openChest: (unitId: string) => { gems: number; freeze: boolean } | null
  buy: (itemId: string) => boolean
  equip: (itemId: string) => void
  importData: (json: string) => boolean
  resetAll: () => void
}

const initial: Data = {
  theme: 'dark', sound: true, fontSize: 14, dailyGoal: 60,
  xp: 0, gems: 0, freezes: 0,
  streak: { count: 0, best: 0, last: '' },
  days: {}, progress: {}, tries: {}, hints: {}, peeked: {}, drafts: {}, submissions: {},
  combo: 0, bestCombo: 0, chests: [], unlocked: {}, claimed: {},
  owned: [], confetti: 'classic', editorTheme: 'default', course: '', last: {},
  skin: 'skin-cam', codeFont: 'ma-jetbrains', pageFont: 'chu-bvp', typing: 'go-khong', keySound: 'tieng-khong',
}
/** Mỗi loại đồ trong cửa hàng ghi món đang dùng vào trường nào */
export const slotOf = {
  skin: 'skin', codeFont: 'codeFont', pageFont: 'pageFont', typing: 'typing', keySound: 'keySound', editor: 'editorTheme', confetti: 'confetti',
} as const
export const owns = (s: Pick<Data, 'owned'>, item: ShopItem) => item.price === 0 || s.owned.includes(item.id)

/** Bản lưu cũ chỉ nhớ một bài gần nhất, vì khi đó mới có JavaScript và TypeScript */
const upgrade = (d: Partial<Data> & { lastLesson?: string }) => (d?.last || !d?.lastLesson ? d : { ...d, last: { 'js-ts': d.lastLesson } })

/** Trình duyệt chỉ cho khoảng 5 MB. Đầy thì bỏ bớt code các lần nộp cũ, vì tiến độ quan trọng hơn. */
const safeStorage = {
  getItem: (k: string) => localStorage.getItem(k),
  removeItem: (k: string) => localStorage.removeItem(k),
  setItem(k: string, v: string) {
    try {
      localStorage.setItem(k, v)
    } catch {
      const data = JSON.parse(v) as { state: Data }
      const subs = data.state.submissions
      for (const id of Object.keys(subs)) subs[id] = [subs[id].find((x) => x.ok) ?? subs[id][0]].filter(Boolean)
      try {
        localStorage.setItem(k, JSON.stringify(data))
      } catch (e) {
        console.error('Bộ nhớ trình duyệt đã đầy, chưa lưu được tiến độ.', e)
        dispatchEvent(new Event('cay-code-day'))
      }
    }
  },
}

export const useStore = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      set: (p) => set(p),
      visit: (id) => set((s) => ({ last: { ...s.last, [courseOf(lessonById.get(id)!.track).id]: id } })),
      draft: (id, code) =>
        set((s) => {
          const drafts = { ...s.drafts }
          if (code === null) delete drafts[id]
          else drafts[id] = code
          return { drafts }
        }),
      useHint: (id) => set((s) => ({ hints: { ...s.hints, [id]: (s.hints[id] ?? 0) + 1 } })),
      peek: (id) => set((s) => ({ peeked: { ...s.peeked, [id]: true } })),
      submitted: (id, sub) =>
        set((s) => ({
          tries: { ...s.tries, [id]: (s.tries[id] ?? 0) + 1 },
          submissions: { ...s.submissions, [id]: [{ ...sub, at: Date.now() }, ...(s.submissions[id] ?? [])].filter((x, i, all) => i < 6 || i === all.findIndex((y) => y.ok)) },
          combo: sub.ok || s.progress[id] ? s.combo : 0,
        })),

      complete(id, stars) {
        const s = get()
        const lesson = lessonById.get(id)!
        const today = dayKey()
        const old = s.progress[id]
        const day = s.days[today] ?? emptyDay
        const tries = Math.max(1, s.tries[id] ?? 1)
        const firstTry = !old && tries === 1 && stars === 3 && lesson.type !== 'cards'
        const combo = old ? s.combo : stars > 1 ? s.combo + 1 : 0

        const lines: Reward['lines'] = []
        if (!old) {
          const base = baseXp(lesson)
          lines.push({ label: lesson.type === 'quiz' ? 'Hoàn thành trắc nghiệm' : lesson.type === 'cards' ? 'Ôn xong bộ thẻ' : 'Hoàn thành bài', xp: stars === 1 ? Math.round(base / 2) : base })
          if (firstTry) lines.push({ label: 'Đúng ngay lần đầu', xp: 10 })
          if (combo > 1) lines.push({ label: `Combo ${combo}`, xp: Math.min(5 * (combo - 1), 25) })
          if (!day.solved) lines.push({ label: 'Bài đầu tiên trong ngày', xp: 10 })
        } else if (old.at !== today) lines.push({ label: 'Ôn lại bài cũ', xp: 5 })
        if (old && stars > old.stars) lines.push({ label: 'Thêm sao mới', xp: 5 * (stars - old.stars) })
        const xp = lines.reduce((t, l) => t + l.xp, 0)

        // Chuỗi ngày: lỡ ngày nào thì trừ một lượt đóng băng cho ngày đó, không đủ thì về 1
        let { count, best } = s.streak
        let freezes = s.freezes
        let freezeUsed = 0
        const gap = s.streak.last ? dayDiff(s.streak.last, today) : Infinity
        if (gap > 0) {
          const missed = gap - 1
          if (missed <= freezes) {
            freezes -= missed
            freezeUsed = missed
            count++
          } else count = 1
          best = Math.max(best, count)
        }

        const progress = {
          ...s.progress,
          [id]: { stars: Math.max(stars, old?.stars ?? 0), at: today, tries: old?.tries ?? tries },
        }
        const fresh = !old
        const newDay: DayStat = {
          xp: day.xp + xp,
          solved: day.solved + Number(fresh),
          quiz: day.quiz + Number(fresh && lesson.type === 'quiz'),
          perfect: day.perfect + Number(stars === 3 && (old?.stars ?? 0) < 3),
          tough: day.tough + Number(fresh && lesson.type === 'code' && lesson.difficulty !== 'easy'),
          combo: Math.max(day.combo, combo),
        }

        const claimedToday = s.claimed[today] ?? []
        const newQuests = questsFor(today).filter((q) => newDay[q.stat] >= q.goal && !claimedToday.includes(q.id))
        const bestCombo = Math.max(s.bestCombo, combo)
        const snap = { xp: s.xp + xp, progress, streak: count, bestCombo, chests: s.chests, hour: new Date().getHours() }
        const newAchievements = achievements.filter((a) => {
          const [n, goal] = a.test(snap)
          return !s.unlocked[a.id] && n >= goal
        })
        const levels = levelOf(s.xp + xp).level - levelOf(s.xp).level
        const gems =
          (fresh ? stars * 2 : 0) + levels * 20 +
          newQuests.reduce((t, q) => t + q.gems, 0) + newAchievements.reduce((t, a) => t + a.gems, 0)

        set({
          xp: s.xp + xp, gems: s.gems + gems, freezes, combo, bestCombo, progress,
          // Đồng hồ máy bị lùi lại thì giữ ngày cũ, để không tính một ngày thành hai
          streak: { count, best, last: gap > 0 ? today : s.streak.last },
          days: { ...s.days, [today]: newDay },
          claimed: { [today]: [...claimedToday, ...newQuests.map((q) => q.id)] },
          unlocked: { ...s.unlocked, ...Object.fromEntries(newAchievements.map((a) => [a.id, today])) },
        })
        return {
          lessonId: id, stars, xp, lines, gems, combo, replay: !!old, xpBefore: s.xp, xpAfter: s.xp + xp,
          streak: count, streakUp: gap > 0, freezeUsed, newAchievements, newQuests,
          chestUnit: unitDone(lesson.unitId, progress) && !s.chests.includes(lesson.unitId) ? lesson.unitId : undefined,
        }
      },

      openChest(unitId) {
        const s = get()
        if (s.chests.includes(unitId) || !unitDone(unitId, s.progress)) return null
        const freeze = s.freezes < FREEZE_MAX && Math.random() < 0.35
        const chests = [...s.chests, unitId]
        let gems = 30 + Math.floor(Math.random() * 31)
        const hunter = achievements.find((a) => a.id === 'chest5')!
        const unlock = chests.length >= 5 && !s.unlocked.chest5
        if (unlock) gems += hunter.gems
        set({
          chests, gems: s.gems + gems, freezes: s.freezes + Number(freeze),
          unlocked: unlock ? { ...s.unlocked, chest5: dayKey() } : s.unlocked,
        })
        return { gems, freeze }
      },

      buy(itemId) {
        const s = get()
        const item = shop.find((i) => i.id === itemId)!
        if (s.gems < item.price) return false
        if (item.kind === 'freeze') {
          if (s.freezes >= FREEZE_MAX) return false
          set({ gems: s.gems - item.price, freezes: s.freezes + 1 })
        } else {
          if (owns(s, item)) return false
          set({ gems: s.gems - item.price, owned: [...s.owned, itemId] })
          get().equip(itemId)
        }
        return true
      },
      equip(itemId) {
        const item = shop.find((i) => i.id === itemId)!
        if (item.kind === 'freeze' || !owns(get(), item)) return
        set({ [slotOf[item.kind]]: itemId })
      },
      importData(json) {
        try {
          const data = upgrade(JSON.parse(json))
          if (typeof data?.xp !== 'number' || typeof data?.progress !== 'object') return false
          // File sửa tay có thể có trường sai kiểu, lấy vào là hỏng trang
          const shape = (x: unknown) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x)
          const known = Object.fromEntries(Object.entries(data).filter(([k, v]) => k in initial && shape(v) === shape(initial[k as keyof Data])))
          if (!('progress' in known)) return false
          set({ ...initial, ...known })
          return true
        } catch {
          return false
        }
      },
      resetAll: () => set((s) => ({ ...initial, theme: s.theme, sound: s.sound })),
    }),
    { name: 'cay-code', version: 2, storage: createJSONStorage(() => safeStorage), migrate: (old) => upgrade(old as Partial<Data>) as Data & Actions },
  ),
)

// Mở hai tab: tab kia vừa lưu thì đọc lại, nếu không lần lưu sau của tab này sẽ ghi đè mất tiến độ bên đó
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => { if (e.key === 'cay-code' && e.newValue) void useStore.persist.rehydrate() })

export const exportData = () => {
  const s = useStore.getState()
  return JSON.stringify(Object.fromEntries(Object.keys(initial).map((k) => [k, s[k as keyof Data]])), null, 2)
}
/** Code lần nộp đạt gần nhất, để bước sau của dự án viết tiếp */
export const acceptedCode = (id?: string) => (id ? useStore.getState().submissions[id]?.find((x) => x.ok)?.code : undefined)
/** Chuỗi đang hiển thị: 0 nếu đã đứt mà người học chưa quay lại. */
export const liveStreak = (s: Data) => {
  if (!s.streak.last) return 0
  return dayDiff(s.streak.last, dayKey()) - 1 <= s.freezes ? s.streak.count : 0
}
/** Bài nên học tiếp của một ngôn ngữ. Ngôn ngữ chưa có bài thì không có. */
export const currentLesson = (s: Data, { id, route }: Course) => {
  const last = lessonById.get(s.last[id])
  if (last && !s.progress[last.id]) return last
  const open = route.filter((l) => !s.progress[l.id])
  const after = new Set(route.slice(route.findIndex((l) => l.id === last?.id) + 1).map((l) => l.id))
  // Vừa xong một chương để dành thì quay về đường chính
  return open.find((l) => (last && isLater(last) ? l.unitId === last.unitId : after.has(l.id))) ?? open[0] ?? route.at(0)
}
export { addDays }
