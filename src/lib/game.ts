import { courses, lessonsOf, units, unitById, lessons, lessonById } from '../content/index.ts'
import type { Course, Difficulty, Lesson } from './types.ts'

/** Ngày theo giờ địa phương, dạng YYYY-MM-DD */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + n))
}
export const dayDiff = (a: string, b: string) => {
  const t = (k: string) => {
    const [y, m, d] = k.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((t(b) - t(a)) / 864e5)
}

export const DIFF: Record<Difficulty, { label: string; xp: number; cls: string }> = {
  easy: { label: 'Dễ', xp: 20, cls: 'text-easy' },
  medium: { label: 'Vừa', xp: 35, cls: 'text-medium' },
  hard: { label: 'Khó', xp: 60, cls: 'text-hard' },
}
export const baseXp = (l: Lesson) => (l.type === 'quiz' ? l.questions.length * 5 : l.type === 'cards' ? l.cards.length * 5 : DIFF[l.difficulty].xp)

/** XP để đi từ cấp n lên cấp n + 1 */
const need = (n: number) => 60 + 30 * (n - 1)
export function levelOf(xp: number) {
  let level = 1
  let rest = xp
  while (rest >= need(level)) rest -= need(level++)
  return { level, into: rest, need: need(level), pct: rest / need(level) }
}
const TITLES: [number, string][] = [
  [20, 'Huyền thoại'], [17, 'Kiến trúc sư'], [14, 'Kỹ sư dày dạn'], [11, 'Kỹ sư phần mềm'],
  [8, 'Kỹ sư tập sự'], [5, 'Thợ code'], [3, 'Thợ gõ phím'], [1, 'Tân binh'],
]
export const titleOf = (level: number) => TITLES.find(([n]) => level >= n)![1]

export interface DayStat {
  xp: number
  solved: number
  quiz: number
  perfect: number
  tough: number
  combo: number
}
export const emptyDay: DayStat = { xp: 0, solved: 0, quiz: 0, perfect: 0, tough: 0, combo: 0 }

export interface Quest {
  id: string
  label: string
  goal: number
  stat: keyof DayStat
  gems: number
}
const POOL: Quest[] = [
  { id: 'solve2', label: 'Hoàn thành 2 bài', goal: 2, stat: 'solved', gems: 10 },
  { id: 'solve4', label: 'Hoàn thành 4 bài', goal: 4, stat: 'solved', gems: 20 },
  { id: 'xp80', label: 'Kiếm 80 XP', goal: 80, stat: 'xp', gems: 10 },
  { id: 'xp150', label: 'Kiếm 150 XP', goal: 150, stat: 'xp', gems: 20 },
  { id: 'perfect2', label: 'Đạt 3 sao ở 2 bài', goal: 2, stat: 'perfect', gems: 15 },
  { id: 'quiz1', label: 'Xong 1 bài trắc nghiệm', goal: 1, stat: 'quiz', gems: 10 },
  { id: 'tough1', label: 'Giải 1 bài Vừa hoặc Khó', goal: 1, stat: 'tough', gems: 15 },
  { id: 'combo3', label: 'Đạt combo 3', goal: 3, stat: 'combo', gems: 15 },
]
/** Ba nhiệm vụ cố định cho mỗi ngày, chọn theo ngày nên tải lại trang không đổi. */
export function questsFor(day: string): Quest[] {
  let seed = [...day].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  const pool = [...POOL]
  const out: Quest[] = []
  while (out.length < 3) {
    seed = (seed * 1103515245 + 12345) >>> 0
    const [q] = pool.splice((seed >>> 8) % pool.length, 1)
    if (!out.some((x) => x.stat === q.stat)) out.push(q)
  }
  return out
}
/** Thử thách hôm nay, lấy trong chặng đầu của ngôn ngữ đang học. Ưu tiên bài chưa làm trước hôm nay, để xong bài khác thì thử thách không bị đổi. */
export function dailyLesson(day: string, done: (id: string) => boolean, course: Course): Lesson {
  const code = course.lessons.filter((l) => l.type === 'code' && l.track === course.tracks[0].id && !unitById.get(l.unitId)!.brief.length && !unitById.get(l.unitId)!.later)
  const pool = code.length ? code : course.lessons
  const n = [...day].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5)
  // Chỉ chọn trong những bài sắp học tới, để người mới không gặp bài quá sức
  const open = pool.filter((l) => !done(l.id)).slice(0, 15)
  const from = open.length ? open : pool
  return from[n % from.length]
}

export interface Progress {
  stars: number
  at: string
  tries: number
}
export interface Snapshot {
  xp: number
  progress: Record<string, Progress>
  streak: number
  bestCombo: number
  chests: string[]
  hour: number
}
export interface Achievement {
  id: string
  name: string
  desc: string
  icon: string
  gems: number
  /** [đã đạt, mục tiêu] */
  test: (s: Snapshot) => [number, number]
}
const solved = (s: Snapshot) => Object.keys(s.progress).length
const projects = courses.flatMap((c) => c.projects)
const built = (s: Snapshot, list = projects) => list.filter((u) => u.lessons.every((l) => s.progress[l.id])).length
const doneOf = (s: Snapshot, list: Lesson[]) => list.filter((l) => s.progress[l.id]).length
const count = (s: Snapshot, f: (l: Lesson, p: Progress) => boolean) =>
  Object.entries(s.progress).filter(([id, p]) => {
    const l = lessonById.get(id)
    return l && f(l, p)
  }).length

/** Huy hiệu của js-ts có từ trước khi chia ngôn ngữ, giữ nguyên mã để không mất huy hiệu đã đạt */
const legacy = (id: string, course: string) => (course === 'js-ts' ? id : `${id}-${course}`)

export const achievements: Achievement[] = [
  { id: 'first', name: 'Dòng code đầu tiên', desc: 'Hoàn thành bài học đầu tiên', icon: 'Footprints', gems: 10, test: (s) => [solved(s), 1] },
  { id: 's10', name: 'Vào guồng', desc: 'Hoàn thành 10 bài', icon: 'Zap', gems: 20, test: (s) => [solved(s), 10] },
  { id: 's30', name: 'Tay quen phím', desc: 'Hoàn thành 30 bài', icon: 'Hammer', gems: 40, test: (s) => [solved(s), 30] },
  { id: 's70', name: 'Không biết mệt', desc: 'Hoàn thành 70 bài', icon: 'Rocket', gems: 80, test: (s) => [solved(s), 70] },
  { id: 'str3', name: 'Lửa nhỏ', desc: 'Học 3 ngày liên tiếp', icon: 'Flame', gems: 20, test: (s) => [s.streak, 3] },
  { id: 'str7', name: 'Một tuần bền bỉ', desc: 'Học 7 ngày liên tiếp', icon: 'CalendarDays', gems: 50, test: (s) => [s.streak, 7] },
  { id: 'str30', name: 'Thói quen thép', desc: 'Học 30 ngày liên tiếp', icon: 'Shield', gems: 200, test: (s) => [s.streak, 30] },
  { id: 'c5', name: 'Liên hoàn cước', desc: 'Đạt combo 5', icon: 'Swords', gems: 25, test: (s) => [s.bestCombo, 5] },
  { id: 'c10', name: 'Không thể cản', desc: 'Đạt combo 10', icon: 'Sparkles', gems: 60, test: (s) => [s.bestCombo, 10] },
  { id: 'p10', name: 'Tự lực', desc: 'Đạt 3 sao ở 10 bài code', icon: 'Star', gems: 30, test: (s) => [count(s, (l, p) => l.type === 'code' && p.stars === 3), 10] },
  { id: 'p50', name: 'Bầu trời sao', desc: 'Đạt 3 sao ở 50 bài code', icon: 'Medal', gems: 120, test: (s) => [count(s, (l, p) => l.type === 'code' && p.stars === 3), 50] },
  { id: 'hard1', name: 'Dám thử', desc: 'Giải bài Khó đầu tiên', icon: 'Bug', gems: 20, test: (s) => [count(s, (l) => l.type === 'code' && l.difficulty === 'hard'), 1] },
  { id: 'hard10', name: 'Thợ săn bài khó', desc: 'Giải 10 bài Khó', icon: 'Target', gems: 100, test: (s) => [count(s, (l) => l.type === 'code' && l.difficulty === 'hard'), 10] },
  { id: 'quiz10', name: 'Nhớ dai', desc: 'Xong 10 bài trắc nghiệm', icon: 'Brain', gems: 40, test: (s) => [count(s, (l) => l.type === 'quiz'), 10] },
  { id: 'cards3', name: 'Sẵn sàng ngồi ghế nóng', desc: 'Ôn xong 3 bộ thẻ phỏng vấn', icon: 'MessagesSquare', gems: 40, test: (s) => [count(s, (l) => l.type === 'cards'), 3] },
  { id: 'never', name: 'Không bỏ cuộc', desc: 'Giải được một bài sau 5 lần nộp trở lên', icon: 'Award', gems: 30, test: (s) => [Math.max(0, ...Object.values(s.progress).map((p) => p.tries)), 5] },
  { id: 'night', name: 'Cú đêm', desc: 'Hoàn thành bài sau 23 giờ', icon: 'Coffee', gems: 15, test: (s) => [s.hour >= 23 || s.hour < 4 ? 1 : 0, 1] },
  { id: 'chest5', name: 'Thợ mở rương', desc: 'Mở 5 rương chương', icon: 'Gift', gems: 40, test: (s) => [s.chests.length, 5] },
  { id: 'prj1', name: 'Ra mắt sản phẩm', desc: 'Hoàn thành dự án đầu tiên', icon: 'PackageCheck', gems: 80, test: (s) => [built(s), 1] },
  { id: 'prj3', name: 'Hồ sơ dày dặn', desc: 'Hoàn thành 3 dự án', icon: 'BriefcaseBusiness', gems: 150, test: (s) => [built(s), 3] },
  // Mỗi ngôn ngữ có bộ huy hiệu riêng. Ngôn ngữ chưa có bài thì chưa có huy hiệu.
  ...courses.filter((c) => c.projects.length).map((c) => ({
    id: legacy('prjall', c.id), name: `Nhà sáng lập ${c.name}`, desc: `Hoàn thành mọi dự án ${c.name}`, icon: 'Building2', gems: 400,
    test: (s: Snapshot): [number, number] => [built(s, c.projects), c.projects.length],
  })),
  ...courses.filter((c) => c.lessons.length).map((c) => ({
    id: legacy('all', c.id), name: `Phá đảo ${c.name}`, desc: `Hoàn thành mọi bài ${c.name}`, icon: 'Crown', gems: 300,
    test: (s: Snapshot): [number, number] => [doneOf(s, c.lessons), c.lessons.length],
  })),
  ...courses.flatMap((c) => c.tracks).filter((t) => lessonsOf(t.id).length).map((t) => ({
    id: 'track-' + t.id, name: `Làm chủ ${t.name}`, desc: `Hoàn thành mọi bài trong chặng ${t.name}`, icon: 'Trophy', gems: 150,
    test: (s: Snapshot): [number, number] => [doneOf(s, lessonsOf(t.id)), lessonsOf(t.id).length],
  })),
]

export const unitDone = (id: string, progress: Record<string, Progress>) =>
  units.find((u) => u.id === id)!.lessons.every((l) => progress[l.id])

export interface ShopItem {
  id: string
  kind: 'freeze' | 'skin' | 'codeFont' | 'pageFont' | 'typing' | 'keySound' | 'editor' | 'confetti'
  name: string
  desc: string
  price: number
}
export const FREEZE_MAX = 2
/** Món có giá 0 là đồ sẵn có, ai cũng dùng được */
export const shop: ShopItem[] = [
  { id: 'freeze', kind: 'freeze', name: 'Đóng băng chuỗi', desc: `Lỡ một ngày vẫn giữ được chuỗi. Tự dùng khi cần, giữ tối đa ${FREEZE_MAX} cái.`, price: 40 },

  { id: 'skin-cam', kind: 'skin', name: 'Cam Cày Code', desc: 'Màu gốc của trang.', price: 0 },
  { id: 'skin-tra', kind: 'skin', name: 'Trà sen', desc: 'Xanh lá trà, điểm hồng cánh sen.', price: 150 },
  { id: 'skin-mua', kind: 'skin', name: 'Mưa đêm', desc: 'Xanh lam trầm, dịu mắt khi học khuya.', price: 150 },
  { id: 'skin-lang', kind: 'skin', name: 'Bằng lăng', desc: 'Tím hoa đầu hạ, chữ code màu mật ong.', price: 150 },
  { id: 'skin-tet', kind: 'skin', name: 'Tết', desc: 'Đỏ giấy điều và vàng hoa mai.', price: 200 },
  { id: 'skin-vo', kind: 'skin', name: 'Vở học trò', desc: 'Sáng là giấy kẻ ô mực xanh, tối là bảng đen phấn trắng.', price: 260 },
  { id: 'skin-may', kind: 'skin', name: 'Máy tính cũ', desc: 'Tối là màn hình chữ xanh có vệt quét, sáng là vỏ máy màu kem.', price: 260 },

  { id: 'ma-jetbrains', kind: 'codeFont', name: 'JetBrains Mono', desc: 'Mặc định. Rõ ràng, chữ cao, dễ phân biệt l với 1.', price: 0 },
  { id: 'ma-cascadia', kind: 'codeFont', name: 'Cascadia Code', desc: 'Font của Windows Terminal, nét tròn và ấm.', price: 60 },
  { id: 'ma-google', kind: 'codeFont', name: 'Google Sans Code', desc: 'Gọn và hiện đại, đọc lâu không mỏi.', price: 60 },
  { id: 'ma-victor', kind: 'codeFont', name: 'Victor Mono', desc: 'Nét mảnh, chú thích thành chữ viết tay.', price: 80 },
  { id: 'ma-space', kind: 'codeFont', name: 'Space Mono', desc: 'Hình học, hơi lập dị kiểu phim viễn tưởng.', price: 80 },
  { id: 'ma-pixel', kind: 'codeFont', name: 'VT323', desc: 'Chữ điểm ảnh của máy đầu cuối những năm 80.', price: 100 },

  { id: 'chu-bvp', kind: 'pageFont', name: 'Be Vietnam Pro', desc: 'Mặc định. Thiết kế riêng cho tiếng Việt.', price: 0 },
  { id: 'chu-lexend', kind: 'pageFont', name: 'Lexend', desc: 'Chữ rộng và thoáng, giúp đọc nhanh hơn.', price: 80 },
  { id: 'chu-nunito', kind: 'pageFont', name: 'Nunito', desc: 'Đầu nét bo tròn, cảm giác thân thiện.', price: 80 },
  { id: 'chu-literata', kind: 'pageFont', name: 'Literata', desc: 'Có chân như sách in, hợp bài lý thuyết dài.', price: 80 },
  { id: 'chu-playpen', kind: 'pageFont', name: 'Playpen Sans', desc: 'Chữ viết tay, rất hợp với chủ đề Vở học trò.', price: 100 },

  { id: 'go-khong', kind: 'typing', name: 'Không có', desc: 'Yên tĩnh, chỉ có chữ.', price: 0 },
  { id: 'go-song', kind: 'typing', name: 'Gợn sóng', desc: 'Vòng tròn lan ra từ con trỏ như giọt nước.', price: 80 },
  { id: 'go-chu', kind: 'typing', name: 'Chữ bay', desc: 'Chữ vừa gõ bay lên rồi tan.', price: 80 },
  { id: 'go-bong', kind: 'typing', name: 'Bong bóng', desc: 'Bong bóng xà phòng nổi lên theo từng phím.', price: 120 },
  { id: 'go-dao', kind: 'typing', name: 'Cánh đào', desc: 'Cánh hoa rơi lả tả sau tay gõ.', price: 120 },
  { id: 'go-tia', kind: 'typing', name: 'Tia lửa', desc: 'Tia lửa hàn bắn ra ở con trỏ.', price: 120 },
  { id: 'go-vong', kind: 'typing', name: 'Vệt cầu vồng', desc: 'Dải màu chạy dưới dòng chữ đang gõ.', price: 160 },
  { id: 'go-lua', kind: 'typing', name: 'Cháy phím', desc: 'Gõ càng liền tay lửa càng lớn, có đếm số phím.', price: 220 },

  { id: 'tieng-khong', kind: 'keySound', name: 'Không có', desc: 'Không phát tiếng khi gõ.', price: 0 },
  { id: 'tieng-co', kind: 'keySound', name: 'Bàn phím cơ', desc: 'Lạch cạch gọn, Enter trầm hơn.', price: 80 },
  { id: 'tieng-may', kind: 'keySound', name: 'Máy đánh chữ', desc: 'Xuống dòng có tiếng chuông.', price: 100 },
  { id: 'tieng-bong', kind: 'keySound', name: 'Bong bóng nổ', desc: 'Mỗi phím một tiếng bụp nhỏ.', price: 80 },
  { id: 'tieng-dan', kind: 'keySound', name: 'Đàn tranh', desc: 'Mỗi phím một nốt ngũ cung, gõ bừa cũng ra nhạc.', price: 140 },

  { id: 'classic', kind: 'confetti', name: 'Giấy màu', desc: 'Kiểu mặc định, vui vẻ và gọn gàng.', price: 0 },
  { id: 'code', kind: 'confetti', name: 'Mưa cú pháp', desc: 'Ngoặc nhọn, mũi tên và thẻ JSX rơi đầy màn hình.', price: 60 },
  { id: 'fireworks', kind: 'confetti', name: 'Pháo hoa', desc: 'Nhiều đợt nổ liên tiếp trên khắp bầu trời.', price: 100 },
  { id: 'stars', kind: 'confetti', name: 'Sao băng', desc: 'Những ngôi sao vàng bắn ra từ hai bên.', price: 100 },

  { id: 'default', kind: 'editor', name: 'Theo chủ đề', desc: 'Tự đổi theo chủ đề và giao diện sáng tối của trang.', price: 0 },
  { id: 'hoian', kind: 'editor', name: 'Đêm Hội An', desc: 'Nền nâu sẫm, chữ màu đèn lồng.', price: 80 },
  { id: 'rung', kind: 'editor', name: 'Rừng thông', desc: 'Xanh rêu dịu mắt cho buổi học dài.', price: 80 },
  { id: 'bien', kind: 'editor', name: 'Biển đêm', desc: 'Xanh sâu với điểm nhấn san hô.', price: 80 },
]
