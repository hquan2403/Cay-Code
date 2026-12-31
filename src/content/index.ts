import { buildCourses } from '../lib/courses.ts'
import type { Course, CourseInfo, Lesson, Phase, TrackInfo, Unit } from '../lib/types.ts'

// Mỗi thư mục con là một ngôn ngữ: course.ts mô tả, mỗi file .md là một chương.
// File bắt đầu bằng "_" là file mẫu, không hiện trên web.
const infos = import.meta.glob<CourseInfo>('./*/course.ts', { import: 'default', eager: true })
const files = import.meta.glob<string>(['./*/*.md', '!./*/_*.md'], { query: '?raw', import: 'default', eager: true })

/** problems: những file viết sai nên bị bỏ qua, để một file hỏng không làm sập cả trang */
export const { courses, problems } = buildCourses(infos, files)
for (const p of problems) console.error(`${p.file}: ${p.message}`)

export const courseById = new Map(courses.map((c) => [c.id, c]))
export const units: Unit[] = courses.flatMap((c) => c.units)
export const lessons: Lesson[] = units.flatMap((u) => u.lessons)
export const lessonById = new Map(lessons.map((l) => [l.id, l]))
export const unitById = new Map(units.map((u) => [u.id, u]))
export const trackById: Record<string, TrackInfo> = Object.fromEntries(courses.flatMap((c) => c.tracks).map((t) => [t.id, t]))
export const courseOf = (track: string) => courses.find((c) => c.tracks.some((t) => t.id === track))!

export const unitsOf = (track: string) => units.filter((u) => u.track === track)
export const lessonsOf = (track: string) => lessons.filter((l) => l.track === track)
/** Phần chính của chặng, không tính các chương để dành */
export const coreOf = (track: string) => lessonsOf(track).filter((l) => !isLater(l))
/** Khóa không chia giai đoạn thì coi như có một giai đoạn không tên */
export const phasesOf = (c: Course): Phase[] => c.phases ?? [{ name: '', goal: '', tracks: c.tracks.map((t) => t.id) }]
export const isLater = (l: Lesson) => !!unitById.get(l.unitId)!.later
/** Đường dẫn tới chương trên lộ trình */
export const unitPath = (id: string) => `/${courseOf(unitById.get(id)!.track).id}/lo-trinh?chuong=${id}`

const near = (id: string, step: number) => {
  const list = courseOf(lessonById.get(id)!.track).route
  const [from, to] = [lessonById.get(id)!, list[list.findIndex((l) => l.id === id) + step] as Lesson | undefined]
  // Hết chương để dành thì không nhảy sang một chương để dành khác chẳng liên quan
  return isLater(from) && to?.unitId !== from.unitId ? undefined : to
}
export const nextLesson = (id: string) => near(id, 1)
export const prevLesson = (id: string) => near(id, -1)
