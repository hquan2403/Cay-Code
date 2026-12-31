import type { CourseInfo } from '../../lib/types.ts'

export default {
  order: 1,
  name: 'JavaScript & TypeScript',
  tagline: 'Web từ giao diện tới server',
  roadmap: 'Lộ trình từ số 0 đến khi đi phỏng vấn',
  prefix: '',
  kinds: ['js', 'ts', 'dom', 'jsx', 'tsx', 'express', 'express-ts', 'dockerfile', 'yaml', 'sql', 'nginx', 'shell', 'system'],
  phases: [
    { name: 'Nền móng', goal: 'Đọc hiểu và tự viết được code JavaScript, TypeScript.', tracks: ['js', 'ts'] },
    { name: 'Tự làm một trang web', goal: 'Có giao diện, API và database do chính bạn viết.', tracks: ['react', 'express', 'sql'] },
    { name: 'Đưa lên mạng', goal: 'Người khác mở được trang của bạn, và nó không sập.', tracks: ['he-thong', 'server', 'devops', 'cloud'] },
    { name: 'Sẵn sàng đi làm', goal: 'Code gọn, giải được thuật toán, trả lời trôi chảy.', tracks: ['pattern', 'dsa', 'phong-van'] },
  ],
  tracks: [
    {
      id: 'js', name: 'JavaScript', badge: 'JS', color: '#f2d024', tagline: 'Nền móng của mọi thứ',
      about: 'Mọi chặng sau đều dựa trên JavaScript, nên đây là chặng dài nhất. Bạn đi từ dòng console.log đầu tiên đến closure, bất đồng bộ, và làm ba dự án trên đường đi.',
    },
    {
      id: 'ts', name: 'TypeScript', badge: 'TS', color: '#3f8fe0', ink: '#fff', tagline: 'Bắt lỗi trước khi chạy',
      needs: ['js'],
      about: 'TypeScript thêm hệ thống kiểu vào JavaScript. Bài tập ở chặng này được chấm cả kết quả chạy lẫn kiểu dữ liệu.',
    },
    {
      id: 'react', name: 'React', badge: 'Re', color: '#4fd1e8', tagline: 'Dựng giao diện sống động',
      needs: ['js', 'ts'],
      about: 'Bạn viết component thật, xem kết quả ngay ở khung bên phải. Bài chấm bấm nút và gõ phím vào giao diện của bạn như một người dùng.',
    },
    {
      id: 'express', name: 'Express', badge: 'ex', color: '#56c271', tagline: 'Xây API phía server',
      needs: ['js', 'ts'],
      about: 'Bạn viết API, gửi request thử ngay trong trang và hoàn thành một backend có đăng nhập, phân quyền, kiểm tra dữ liệu.',
    },
    {
      id: 'sql', name: 'SQL', badge: 'SQL', color: '#2fb5a0', tagline: 'Hỏi và giữ dữ liệu',
      needs: ['express'],
      about: 'Câu lệnh của bạn chạy trên PostgreSQL thật, ngay trong trình duyệt. Bạn đi từ câu select đầu tiên tới tự thiết kế database, đánh index, dùng transaction rồi nối nó vào server Express.',
    },
    {
      id: 'he-thong', name: 'Hệ thống', badge: 'HT', color: '#7c8cf0', tagline: 'Nhìn thấy cả dự án chạy',
      needs: ['express', 'sql'],
      about: 'Kéo thả từng máy, đặt file vào đúng chỗ, nối chúng lại rồi gửi thử một request để xem nó đi qua đâu. Tắt một máy để biết thứ gì hỏng theo. Muốn xem trước các hệ thống đã dựng sẵn thì mở trang Hệ thống ở thanh trên cùng.',
    },
    {
      id: 'server', name: 'Máy chủ', badge: 'SV', color: '#f0904a', tagline: 'Dựng server và đưa lên mạng',
      needs: ['express', 'sql'],
      about: 'Bạn mở nắp xem HTTP hoạt động ra sao, làm app Express đủ cứng để chạy thật, rồi tự tay đưa nó lên một máy chủ Linux: SSH, nginx, HTTPS, systemd, tường lửa, sao lưu. Máy chủ ở đây là máy giả lập, làm hỏng thì bấm Chạy lại.',
    },
    {
      id: 'devops', name: 'DevOps', badge: 'DO', color: '#f0605d', ink: '#fff', tagline: 'Từ máy bạn tới người dùng',
      needs: ['express'],
      about: 'Bạn viết Dockerfile, compose, GitHub Actions và Kubernetes thật. Bài chấm đọc file của bạn như máy sẽ đọc và chỉ ra chỗ chưa ổn. Trang không chạy container, nên phần "Tự làm thêm" của mỗi chương là lúc bạn thử trên máy mình.',
    },
    {
      id: 'cloud', name: 'Cloud', badge: 'CL', color: '#7fb6de', tagline: 'Hệ thống chịu được tải và lỗi',
      needs: ['express', 'sql'],
      about: 'Bạn viết những phần cốt lõi của một hệ thống chạy trên cloud: hàm serverless, quyền truy cập, link tải có hạn, hàng đợi, ngắt mạch, tự co giãn. Tên dịch vụ lấy theo AWS vì hay gặp nhất, còn ý tưởng dùng được ở mọi nơi. Không cần tài khoản cloud.',
    },
    {
      id: 'pattern', name: 'Design Pattern', badge: 'DP', color: '#a78bfa', tagline: 'Code dễ sửa, dễ mở rộng',
      needs: ['ts', 'react', 'express'],
      about: 'Pattern là lời giải có tên cho những vấn đề thiết kế lặp đi lặp lại. Ở đây bạn gặp vấn đề trước, tự viết lời giải, rồi mới biết tên của nó. Nên học xong TypeScript.',
    },
    {
      id: 'dsa', name: 'DSA', badge: 'DSA', color: '#c3df5e', tagline: 'Cấu trúc dữ liệu và giải thuật',
      needs: ['js'],
      about: 'Khởi động bằng năm bài kinh điển, rồi tới chín nhóm bài gặp đi gặp lại khi phỏng vấn, mỗi nhóm một chương. Bạn học cách nhận ra dạng bài trước, rồi mới viết code. Bài chấm có cả dữ liệu lớn, nên cách làm chậm sẽ không qua.',
    },
    {
      id: 'phong-van', name: 'Phỏng vấn', badge: 'PV', color: '#ec7fb4', tagline: 'Sẵn sàng cho buổi phỏng vấn',
      needs: ['react', 'express', 'sql', 'dsa'],
      about: 'Mỗi chương có thẻ câu hỏi để bạn tập trả lời thành tiếng, bài code hay ra trong vòng kỹ thuật và một bài trắc nghiệm. Nội dung theo cách phỏng vấn cuối năm 2026: hỏi sâu hơn định nghĩa, sửa code có sẵn, thiết kế hệ thống và làm việc cùng AI.',
    },
  ],
} satisfies CourseInfo
