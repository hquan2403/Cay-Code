export type Difficulty = 'easy' | 'medium' | 'hard'
/**
 * js/ts chạy trong Web Worker, dom/jsx/tsx chạy trong iframe xem trước, express/express-ts chạy trên Express giả lập,
 * python chạy bằng Pyodide, java chạy bằng java-wasm, sql chạy trên PostgreSQL biên dịch sang WebAssembly,
 * dockerfile, yaml và nginx chỉ được đọc rồi kiểm tra chứ không chạy, shell chạy trên một máy Linux giả lập,
 * system là sơ đồ kéo thả, lưu dưới dạng YAML
 */
export type Kind = 'js' | 'ts' | 'dom' | 'jsx' | 'tsx' | 'express' | 'express-ts' | 'python' | 'java' | 'dockerfile' | 'yaml' | 'sql' | 'nginx' | 'shell' | 'system'
export const isConfig = (k: Kind) => k === 'dockerfile' || k === 'yaml' || k === 'nginx'

export interface Question {
  q: string
  options: { text: string; correct: boolean }[]
  explain: string
}

/** Thẻ câu hỏi phỏng vấn: tự trả lời trước, lật lại để so */
export interface Card {
  q: string
  /** Câu trả lời mẫu, viết bằng Markdown */
  a: string
  /** Những câu người phỏng vấn hay hỏi tiếp */
  follow: string[]
}

interface Base {
  id: string
  title: string
  unitId: string
  track: string
  index: number
}

export interface CodeLesson extends Base {
  type: 'code'
  kind: Kind
  difficulty: Difficulty
  minutes: number
  theory: string
  task: string
  starter: string
  solution: string
  tests: string
  types: string
  html: string
  hints: string[]
  /** Dữ liệu nhập sẵn cho input() của Python hoặc Scanner của Java */
  input: string
  /** Chạy trước code của người học: SQL tạo bảng và dữ liệu, lệnh chuẩn bị máy chủ, hoặc khay đồ của bài sơ đồ */
  setup: string
  /** Tên file hiện trên trình soạn thảo, ví dụ compose.yaml */
  file: string
  /** Code Express đứng sau fetch('/api/...') trong khung xem trước */
  server: string
  /** Bước dự án: id bước trước cùng loại, code nộp đạt ở đó được mang sang */
  from?: string
  /** Bước giao diện của dự án fullstack: id bước server người học tự viết */
  serverFrom?: string
}

export interface QuizLesson extends Base {
  type: 'quiz'
  minutes: number
  questions: Question[]
}

export interface CardsLesson extends Base {
  type: 'cards'
  minutes: number
  cards: Card[]
}

export type Lesson = CodeLesson | QuizLesson | CardsLesson

export interface Unit {
  id: string
  track: string
  stage: string
  title: string
  summary: string
  goals: string[]
  guide: string[]
  project: string
  /** Có phần này thì chương được để dành: xếp cuối chặng, nút Bài tiếp theo bỏ qua. Nội dung nói khi nào nên quay lại. */
  later: string
  /** Tính năng của thành phẩm. Có phần này thì chương là một dự án nhiều bước. */
  brief: string[]
  docs: { label: string; url: string }[]
  lessons: Lesson[]
}

export interface TrackInfo {
  id: string
  name: string
  /** Hai chữ trên huy hiệu */
  badge: string
  color: string
  /** Màu chữ trên huy hiệu, mặc định là màu tối */
  ink?: string
  tagline: string
  /** Mã các chặng nên học trước */
  needs?: string[]
  about: string
}

/** Nội dung file course.ts của mỗi ngôn ngữ */
export interface CourseInfo {
  order: number
  name: string
  tagline: string
  /** Tiêu đề trang lộ trình */
  roadmap: string
  /** Mọi mã chương và mã bài phải bắt đầu bằng chuỗi này */
  prefix: string
  /** Các loại bài dùng được */
  kinds: Kind[]
  /** Gom các chặng thành giai đoạn. Ít chặng thì không cần. */
  phases?: Phase[]
  tracks: TrackInfo[]
}

export interface Phase {
  name: string
  /** Xong giai đoạn này thì làm được gì */
  goal: string
  /** Mã các chặng, theo đúng thứ tự trong tracks */
  tracks: string[]
}

export interface Course extends CourseInfo {
  /** Tên thư mục, cũng là phần đầu của đường dẫn */
  id: string
  units: Unit[]
  lessons: Lesson[]
  /** Thứ tự học: hết phần chính của mọi chặng rồi mới tới các chương để dành */
  route: Lesson[]
  projects: Unit[]
}
