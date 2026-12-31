import { useState } from 'react'
import Lab from '../components/Lab.tsx'
import type { Kind } from '../lib/types.ts'
import { useCourse } from '../lib/useCourse.ts'

const BOXES: { kind: Kind; label: string; starter: string; html?: string }[] = [
  { kind: 'js', label: 'JavaScript', starter: `// Viết gì cũng được. Bấm Chạy hoặc Ctrl + '\nconst ten = 'bạn'\nconsole.log(\`Chào \${ten}!\`)\n` },
  { kind: 'ts', label: 'TypeScript', starter: `interface Meo {\n  ten: string\n  tuoi: number\n}\n\nconst mun: Meo = { ten: 'Mun', tuoi: 3 }\nconsole.log(mun)\n` },
  { kind: 'tsx', label: 'React', starter: `import { useState } from 'react'\n\nexport default function App() {\n  const [tim, setTim] = useState(0)\n  return (\n    <div className="card">\n      <h1>Sandbox React</h1>\n      <button onClick={() => setTim(tim + 1)}>Thả tim: {tim}</button>\n    </div>\n  )\n}\n` },
  { kind: 'express', label: 'Express', starter: `import express from 'express'\nconst app = express()\napp.use(express.json())\n\napp.get('/', (req, res) => {\n  res.json({ loiChao: 'API đang chạy' })\n})\n\napp.listen(3000, () => console.log('Mở thẻ API để gửi request'))\n` },
  { kind: 'sql', label: 'SQL', starter: `-- PostgreSQL thật, chạy ngay trong trình duyệt. Mỗi lần bấm Chạy là một database mới.\ncreate table meo (\n  id int generated always as identity primary key,\n  ten text not null,\n  tuoi int\n);\n\ninsert into meo (ten, tuoi) values ('Mun', 3), ('Vàng', 5);\n\nselect * from meo order by tuoi desc;\n` },
  { kind: 'shell', label: 'Linux', starter: `# Máy Linux giả lập. Gõ thử từng lệnh ở thẻ Terminal, hoặc viết cả kịch bản ở đây rồi bấm Chạy.\n# Máy chủ trống để tập deploy: ssh root@203.0.113.10\npwd\nls\ncat package.json\n` },
  { kind: 'python', label: 'Python', starter: `# Viết gì cũng được. Bấm Chạy hoặc Ctrl + '\n# Muốn dùng input() thì viết dữ liệu ở thẻ Đầu vào\nten = "bạn"\nprint(f"Chào {ten}!")\n` },
  { kind: 'java', label: 'Java', starter: `// Viết gì cũng được. Bấm Chạy hoặc Ctrl + '\npublic class Main {\n    public static void main(String[] args) {\n        String ten = "bạn";\n        System.out.println("Chào " + ten + "!");\n    }\n}\n` },
]

export default function Playground() {
  const [kind, setKind] = useState<Kind>(useCourse().kinds[0])
  const box = BOXES.find((b) => b.kind === kind)!
  return (
    <div className="flex h-full flex-col gap-2 p-2">
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto px-1" role="tablist" aria-label="Chọn ngôn ngữ">
        <h1 className="mr-3 text-lg font-extrabold">Sandbox</h1>
        {BOXES.map((b) => (
          <button key={b.kind} role="tab" aria-selected={kind === b.kind} className={`btn ${kind === b.kind ? 'btn-brand' : 'btn-quiet'}`} onClick={() => setKind(b.kind)}>{b.label}</button>
        ))}
      </div>
      <div className="min-h-0 flex-1"><Lab key={kind} id={`sandbox-${kind}`} kind={kind} starter={box.starter} /></div>
    </div>
  )
}
