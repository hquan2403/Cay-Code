import { SquareTerminal } from 'lucide-react'
import { Link } from 'react-router'
import { courses } from '../content/index.ts'
import type { Course } from '../lib/types.ts'
import { TrackIcon } from './ui.tsx'

/** Hiện ở những trang của ngôn ngữ chưa có bài nào */
export default function EmptyCourse({ course }: { course: Course }) {
  const ready = courses.find((c) => c.lessons.length)
  return (
    <div className="grid justify-items-center gap-3 py-6 md:py-10 text-center">
      <TrackIcon track={course.tracks[0].id} size={72} />
      <h1 className="mt-2 text-2xl font-extrabold leading-tight">Khóa {course.name} đang được soạn</h1>
      <p className="max-w-[52ch] text-mute">Bài đầu tiên lên là bạn thấy ngay ở đây. Trong lúc chờ, bạn có thể viết và chạy {course.name} trong Sandbox.</p>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        <Link to="/sandbox" className="btn btn-brand"><SquareTerminal size={17} />Mở Sandbox {course.name}</Link>
        {ready && <Link to={`/${ready.id}`} className="btn btn-quiet">Học {ready.name}</Link>}
      </div>
      <AuthorNote course={course} />
    </div>
  )
}

/** Chỉ hiện khi chạy npm run dev, dành cho người soạn bài */
function AuthorNote({ course }: { course: Course }) {
  if (!import.meta.env.DEV) return null
  return (
    <section className="panel mt-8 max-w-[640px] p-5 text-left">
      <h2 className="font-bold">Dành cho người soạn bài</h2>
      <ol className="mt-2 grid list-decimal gap-1.5 pl-5 marker:text-mute">
        <li>Chép <code className="font-mono text-[13px]">src/content/{course.id}/_mau-chuong.md</code> thành <code className="font-mono text-[13px]">01-ten-chuong.md</code> trong cùng thư mục.</li>
        <li>Đổi các mã trong file, lưu lại, trang này tự cập nhật.</li>
        <li>Chạy <code className="font-mono text-[13px]">npm run check-lessons -- {course.id}</code> để kiểm tra.</li>
      </ol>
      <p className="mt-3 text-sm text-mute">Hướng dẫn đầy đủ nằm trong file HUONG-DAN-SOAN-BAI.md. Khung này không hiện ở bản đóng gói.</p>
    </section>
  )
}
