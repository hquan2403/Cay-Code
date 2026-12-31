import { useLocation } from 'react-router'
import { courseById, courseOf, courses, lessonById } from '../content/index.ts'
import { useStore } from '../store.ts'

/** Ngôn ngữ đang xem: lấy từ đường dẫn, trang dùng chung (cửa hàng, thành tích) thì lấy ngôn ngữ xem gần nhất. */
export function useCourse() {
  const [, first, second] = useLocation().pathname.split('/')
  const saved = useStore((s) => s.course)
  const lesson = first === 'hoc' ? lessonById.get(second) : undefined
  return (lesson && courseOf(lesson.track)) ?? courseById.get(first) ?? courseById.get(saved) ?? courses[0]
}
