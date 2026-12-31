import { parseUnit } from './parse.ts'
import type { Course, CourseInfo, Unit } from './types.ts'

export interface Problem {
  file: string
  message: string
}

/**
 * Ghép course.ts và các file .md thành từng ngôn ngữ. Trang web và scripts/validate.ts dùng chung hàm này.
 * Khóa của hai object là đường dẫn dạng "./python/01-bien.md". File hỏng bị bỏ qua và ghi vào problems.
 */
export function buildCourses(infos: Record<string, CourseInfo>, files: Record<string, string>) {
  const problems: Problem[] = []
  const seen = new Map<string, string>()
  const courses: Course[] = Object.entries(infos)
    .map(([path, info]) => ({ id: path.split('/').at(-2)!, ...info, units: [], lessons: [], route: [], projects: [] }))
    .sort((a, b) => a.order - b.order)

  for (const file of Object.keys(files).sort()) {
    const course = courses.find((c) => c.id === file.split('/').at(-2))
    const bad = (message: string) => problems.push({ file: file.replace(/^\.\//, ''), message })
    if (!course) {
      bad('thư mục này chưa có file course.ts')
      continue
    }
    let unit: Unit
    try {
      unit = parseUnit(files[file])
    } catch (e) {
      bad((e as Error).message)
      continue
    }
    if (!course.tracks.some((t) => t.id === unit.track)) {
      bad(`không có chặng "${unit.track}" trong course.ts. Các chặng đang có: ${course.tracks.map((t) => t.id).join(', ')}`)
      continue
    }
    if (!unit.lessons.length) {
      bad('chương chưa có bài nào')
      continue
    }
    const wrongKind = unit.lessons.find((l) => l.type === 'code' && !course.kinds.includes(l.kind))
    if (wrongKind?.type === 'code') {
      bad(`bài ${wrongKind.id} có loại "${wrongKind.kind}", ở đây chỉ dùng được: ${course.kinds.join(', ')}`)
      continue
    }
    const ids = [unit.id, ...unit.lessons.map((l) => l.id)]
    const taken = ids.find((id, i) => seen.has(id) || ids.indexOf(id) !== i)
    if (taken) {
      bad(`mã "${taken}" đã được dùng${seen.has(taken) ? ' trong ' + seen.get(taken) : ' hai lần trong file này'}`)
      continue
    }
    const stray = ids.find((id) => !id.startsWith(course.prefix))
    if (stray) {
      bad(`mã "${stray}" phải bắt đầu bằng "${course.prefix}" để không trùng với ngôn ngữ khác`)
      continue
    }
    ids.forEach((id) => seen.set(id, file.replace(/^\.\//, '')))
    course.units.push(unit)
  }
  for (const c of courses) {
    const order = (u: Unit) => c.tracks.findIndex((t) => t.id === u.track)
    c.units.sort((a, b) => order(a) - order(b) || Number(!!a.later) - Number(!!b.later))
    c.lessons = c.units.flatMap((u) => u.lessons)
    c.route = [...c.units.filter((u) => !u.later), ...c.units.filter((u) => u.later)].flatMap((u) => u.lessons)
    c.projects = c.units.filter((u) => u.brief.length)
  }
  return { courses, problems }
}
