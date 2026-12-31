import type { CourseInfo } from '../../lib/types.ts'

// Thêm chặng mới: chép một mục trong "tracks", đổi id. Id chặng, chương, bài đều bắt đầu bằng "jv-".
export default {
  order: 3,
  name: 'Java',
  tagline: 'Chặt chẽ từ kiểu dữ liệu đến lớp',
  roadmap: 'Lộ trình học Java',
  prefix: 'jv-',
  kinds: ['java'],
  tracks: [
    {
      id: 'jv-co-ban', name: 'Java cơ bản', badge: 'Jv', color: '#ef8272', tagline: 'Cú pháp, phương thức, lớp',
      about: 'Bạn viết và chạy Java ngay trong trang, không cần cài JDK.',
    },
  ],
} satisfies CourseInfo
