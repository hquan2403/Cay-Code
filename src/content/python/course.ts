import type { CourseInfo } from '../../lib/types.ts'

// Thêm chặng mới: chép một mục trong "tracks", đổi id. Id chặng, chương, bài đều bắt đầu bằng "py-".
export default {
  order: 2,
  name: 'Python',
  tagline: 'Từ dòng print đầu tiên',
  roadmap: 'Lộ trình học Python',
  prefix: 'py-',
  kinds: ['python'],
  tracks: [
    {
      id: 'py-co-ban', name: 'Python cơ bản', badge: 'Py', color: '#6fb1e4', tagline: 'Biến, rẽ nhánh, vòng lặp, hàm',
      about: 'Bạn viết và chạy Python ngay trong trang, không cần cài gì.',
    },
  ],
} satisfies CourseInfo
