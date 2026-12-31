/** Các loại máy và phần mềm có trong sơ đồ hệ thống. Dùng chung cho trang khám phá và bài kéo thả. */
export interface PartType {
  name: string
  color: string
  /** Một câu: nó làm gì */
  does: string
  port?: string
  /** Tên các icon lucide, xem components/system/icons.ts */
  icon: string
  /** Không thuộc mạng của mình, chỉ gọi được vào những gì mở ra Internet */
  outside?: boolean
}

export const PARTS: Record<string, PartType> = {
  browser: { name: 'Trình duyệt', color: '#8fa3b8', icon: 'Globe', does: 'Gửi request, nhận HTML, CSS, JavaScript rồi vẽ ra màn hình.', outside: true },
  laptop: { name: 'Máy của bạn', color: '#8fa3b8', icon: 'Laptop', does: 'Nơi viết code, chạy thử và git push.', outside: true },
  dns: { name: 'DNS', color: '#b7a2f7', icon: 'BookOpen', port: '53', does: 'Đổi tên miền thành địa chỉ IP.', outside: true },
  cdn: { name: 'CDN', color: '#f2a03d', icon: 'Zap', port: '443', does: 'Giữ bản sao file tĩnh ở nhiều nơi trên thế giới, trả lời từ chỗ gần người dùng nhất.', outside: true },
  lb: { name: 'Cân bằng tải', color: '#f2a03d', icon: 'Split', port: '443', does: 'Chia request cho nhiều máy app, tự bỏ qua máy đang hỏng.' },
  nginx: { name: 'nginx', color: '#56c271', icon: 'Server', port: '80, 443', does: 'Đứng ở cửa: giữ chứng chỉ HTTPS, trả file tĩnh, chuyển /api vào trong.' },
  node: { name: 'App Node.js', color: '#8bc34a', icon: 'Hexagon', port: '3000', does: 'Chạy code Express của bạn: kiểm tra quyền, xử lý, hỏi database.' },
  function: { name: 'Hàm serverless', color: '#8bc34a', icon: 'Hexagon', port: '443', does: 'Chạy một hàm khi có request, xong thì tắt. Không có máy nào để bạn trông.', outside: true },
  postgres: { name: 'PostgreSQL', color: '#5b9bea', icon: 'Database', port: '5432', does: 'Giữ dữ liệu thật. Mất nó là mất tất cả, nên phải sao lưu.' },
  redis: { name: 'Redis', color: '#f0605d', icon: 'MemoryStick', port: '6379', does: 'Nhớ tạm trong RAM: kết quả hay hỏi, phiên đăng nhập. Rất nhanh.' },
  queue: { name: 'Hàng đợi', color: '#ec7fb4', icon: 'ListOrdered', port: '6379', does: 'Giữ những việc chưa cần xong ngay, cho worker lấy dần.' },
  worker: { name: 'Worker', color: '#d6b13c', icon: 'Cog', does: 'Lấy việc từ hàng đợi rồi làm ở phía sau: gửi email, nén ảnh, xuất file.' },
  storage: { name: 'Kho tệp', color: '#4fd1e8', icon: 'Archive', port: '443', does: 'Giữ ảnh, video, file tải lên. Máy app chết thì file vẫn còn.', outside: true },
  ai: { name: 'API của AI', color: '#d9b3f0', icon: 'Sparkles', port: '443', does: 'Dịch vụ của bên khác, tính tiền theo số token, trả lời mất vài giây.', outside: true },
  payment: { name: 'Cổng thanh toán', color: '#d9b3f0', icon: 'CreditCard', port: '443', does: 'Dịch vụ của bên khác. Nó gọi ngược lại app của bạn khi khách trả tiền xong.', outside: true },
  git: { name: 'Kho code Git', color: '#f0803c', icon: 'GitBranch', port: '443', does: 'Giữ mọi phiên bản code. Có commit mới thì báo cho CI.', outside: true },
  ci: { name: 'Máy CI', color: '#5b9bea', icon: 'Workflow', does: 'Máy mới tinh cho mỗi lần chạy: cài, test, build, đóng image rồi deploy.', outside: true },
  registry: { name: 'Kho image', color: '#4fd1e8', icon: 'Package', port: '443', does: 'Giữ các image đã build, mỗi bản một nhãn.', outside: true },
}
/** Mất những máy này là mất dữ liệu hoặc lộ dữ liệu, nên không được để hở ra Internet */
export const PRIVATE = ['postgres', 'redis', 'queue']

/** File nào thả được vào loại máy nào, và nó làm gì ở đó */
export const FILES: Record<string, { on: string[]; does: string }> = {
  'dist/': { on: ['nginx', 'node', 'cdn', 'storage'], does: 'Giao diện React đã build: HTML, CSS, JavaScript.' },
  'nginx.conf': { on: ['nginx'], does: 'Tên miền nào, đường dẫn nào thì trả file, đường dẫn nào thì chuyển vào app.' },
  'server.js': { on: ['node', 'function'], does: 'Code Express.' },
  '.env': { on: ['node', 'worker', 'function'], does: 'Mật khẩu database, khóa API. Chỉ nằm trên máy chủ, không vào Git.' },
  'schema.sql': { on: ['postgres'], does: 'Lệnh tạo bảng.' },
  'worker.js': { on: ['worker'], does: 'Code lấy việc từ hàng đợi ra làm.' },
  'deploy.yml': { on: ['git'], does: 'Dặn CI làm gì mỗi khi có commit mới. Nằm trong kho code, ở .github/workflows.' },
  Dockerfile: { on: ['git'], does: 'Cách đóng app thành image.' },
}
