@@unit re-6 | react | React chuyên sâu | React với TypeScript và dự án | tsx
@@summary
Kết hợp hai chặng vừa học, rồi ghép mọi thứ thành một ứng dụng hoàn chỉnh.
@@goals
- Ghi kiểu cho props, state, sự kiện
- Viết component generic
- Tự hoàn thành một ứng dụng từ yêu cầu
@@guide
- Rê chuột lên onChange, onClick trong trình soạn thảo để biết kiểu của sự kiện.
- Với dự án cuối, chia nhỏ: làm xong thêm việc, chạy được rồi mới sang lọc, rồi tới lưu.
- Làm xong, hãy dựng lại dự án này trên máy bằng npm create vite@latest để quen với quy trình thật.
@@project
Mở rộng dự án Kanban: kéo thả thẻ giữa các cột, thêm hạn chót, đưa lên mạng bằng Vercel hoặc Netlify.
@@docs
- React: Dùng TypeScript | https://react.dev/learn/typescript
- Vite: Bắt đầu | https://vite.dev/guide/

@@lesson re-ts-props | Props có kiểu | easy | 7
@@theory
Mô tả props bằng `interface` hoặc `type`:

```tsx
interface NutProps {
  nhan: string
  mau?: 'xanh' | 'do'
  onBam: () => void
  children?: ReactNode
}

function Nut({ nhan, mau = 'xanh', onBam }: NutProps) { /* ... */ }
```

Các kiểu hay dùng:

| Thứ | Kiểu |
|---|---|
| Nội dung con | `ReactNode` |
| Đổi ô nhập | `ChangeEvent<HTMLInputElement>` |
| State có thể trống | `useState<User \| null>(null)` |
| Ref | `useRef<HTMLInputElement>(null)` |

Khi viết hàm ngay trong JSX, TypeScript tự suy ra kiểu của `e`. Bạn chỉ cần ghi kiểu khi tách hàm ra ngoài.
@@task
Viết component `DanhGia` với props có kiểu đầy đủ:

- `diem: number` (0 đến 5), `onChon: (diem: number) => void`, `khoa?: boolean`
- Hiện 5 nút có `aria-label` là `1 sao` đến `5 sao`. Nút nào có số không vượt quá `diem` thì hiện `★`, còn lại `☆`
- Bấm nút thì gọi `onChon` với số sao
- `khoa` là `true` thì khóa hết các nút

`App` giữ state và hiện `<p>Bạn chọn: <điểm></p>`.
@@starter
import { useState } from 'react'

function DanhGia(props: any) {
  return <div></div>
}

export default function App() {
  const [diem, setDiem] = useState(0)
  return (
    <div>
      <DanhGia />
      <p>Bạn chọn: {diem}</p>
    </div>
  )
}
@@solution
import { useState } from 'react'

interface DanhGiaProps {
  diem: number
  onChon: (diem: number) => void
  khoa?: boolean
}

function DanhGia({ diem, onChon, khoa = false }: DanhGiaProps) {
  return (
    <div>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} aria-label={`${n} sao`} disabled={khoa} onClick={() => onChon(n)}>
          {n <= diem ? '★' : '☆'}
        </button>
      ))}
    </div>
  )
}

export default function App() {
  const [diem, setDiem] = useState(0)
  return (
    <div>
      <DanhGia diem={diem} onChon={setDiem} />
      <p>Bạn chọn: {diem}</p>
    </div>
  )
}
@@tests
const chu = () => screen.getAllByRole('button').map((b) => b.textContent).join('')
test('Hiện đúng số sao', () => { render(<DanhGia diem={3} onChon={() => {}} />); expect(chu(), 'các ngôi sao').toBe('★★★☆☆') })
test('Bấm thì gọi onChon', async () => { const f = fn(); render(<DanhGia diem={0} onChon={f} />); await user.click(screen.getByRole('button', { name: '4 sao' })); expect(f, 'onChon').toHaveBeenCalledWith(4) })
test('Khóa', () => { render(<DanhGia diem={1} onChon={() => {}} khoa />); expect(screen.getByRole('button', { name: '1 sao' }), 'nút 1 sao').toBeDisabled() })
test('App cập nhật', async () => { render(<App />); await user.click(screen.getByRole('button', { name: '5 sao' })); expect(screen.getByText('Bạn chọn: 5')).toBeInTheDocument(); expect(chu(), 'các ngôi sao').toBe('★★★★★') })
test('Props có kiểu, không dùng any', () => { expect(/\bany\b/.test(source), 'code có dùng any').toBe(false) })
@@hints
- [1, 2, 3, 4, 5].map((n) => ...) tạo năm nút.
- setDiem đã có đúng kiểu (diem: number) => void, truyền thẳng được.

@@lesson re-ts-generic | Component generic | hard | 9
@@theory
Component cũng nhận tham số kiểu như hàm. Một component danh sách dùng được cho mọi loại dữ liệu mà vẫn an toàn:

```tsx
interface ListProps<T> {
  items: T[]
  render: (item: T) => ReactNode
}

function List<T>({ items, render }: ListProps<T>) {
  return <ul>{items.map((x, i) => <li key={i}>{render(x)}</li>)}</ul>
}

<List items={[{ ten: 'An' }]} render={(u) => u.ten} />
```

TypeScript suy ra `T` từ `items`, nên trong `render`, `u` có gợi ý đầy đủ.

Mẫu truyền một hàm để component gọi khi vẽ gọi là **render prop**.
@@task
Viết component `Bang<T>` hiển thị bảng:

- `dong: T[]`: dữ liệu
- `cot: { tieuDe: string; o: (dong: T) => ReactNode }[]`: các cột
- `khoa: (dong: T) => string | number`: lấy key cho từng dòng

Dùng `<table>`, `<thead>` với `<th>`, `<tbody>` với `<td>`. Khi `dong` rỗng, hiện một dòng có ô `Không có dữ liệu` trải hết số cột (`colSpan`).
@@starter
import type { ReactNode } from 'react'

function Bang(props: any) {
  return <table></table>
}

const DS = [
  { id: 1, ten: 'Bút', gia: 5000 },
  { id: 2, ten: 'Vở', gia: 12000 },
]

export default function App() {
  return <Bang />
}
@@solution
import type { ReactNode } from 'react'

interface BangProps<T> {
  dong: T[]
  cot: { tieuDe: string; o: (dong: T) => ReactNode }[]
  khoa: (dong: T) => string | number
}

function Bang<T>({ dong, cot, khoa }: BangProps<T>) {
  return (
    <table>
      <thead>
        <tr>
          {cot.map((c) => (
            <th key={c.tieuDe}>{c.tieuDe}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {dong.map((d) => (
          <tr key={khoa(d)}>
            {cot.map((c) => (
              <td key={c.tieuDe}>{c.o(d)}</td>
            ))}
          </tr>
        ))}
        {dong.length === 0 && (
          <tr>
            <td colSpan={cot.length}>Không có dữ liệu</td>
          </tr>
        )}
      </tbody>
    </table>
  )
}

const DS = [
  { id: 1, ten: 'Bút', gia: 5000 },
  { id: 2, ten: 'Vở', gia: 12000 },
]

export default function App() {
  return (
    <Bang
      dong={DS}
      khoa={(d) => d.id}
      cot={[
        { tieuDe: 'Tên', o: (d) => d.ten },
        { tieuDe: 'Giá', o: (d) => <b>{d.gia}đ</b> },
      ]}
    />
  )
}
@@tests
const cot = [{ tieuDe: 'A', o: (d) => d.a }, { tieuDe: 'B', o: (d) => <i>{d.b}</i> }]
test('Tiêu đề cột', () => { render(<Bang dong={[{ a: 1, b: 2 }]} cot={cot} khoa={(d) => d.a} />); expect(screen.getAllByRole('columnheader').map((x) => x.textContent), 'các tiêu đề').toEqual(['A', 'B']) })
test('Nội dung ô', () => { render(<Bang dong={[{ a: 1, b: 2 }, { a: 3, b: 4 }]} cot={cot} khoa={(d) => d.a} />); expect(screen.getAllByRole('cell').map((x) => x.textContent), 'các ô').toEqual(['1', '2', '3', '4']) })
test('Không có dữ liệu', () => { render(<Bang dong={[]} cot={cot} khoa={() => 1} />); expect(screen.getByRole('cell'), 'ô duy nhất').toHaveTextContent('Không có dữ liệu'); expect(screen.getByRole('cell').colSpan, 'colSpan').toBe(2) })
test('App dùng Bang', () => { render(<App />); expect(screen.getAllByRole('row').length, 'số dòng trong App').toBe(3) })
test('Là component generic', () => { expect(/function\s+Bang\s*<\s*\w+/.test(source), 'khai báo Bang<T>').toBe(true) })
@@hints
- interface BangProps<T>, rồi function Bang<T>({ dong, cot, khoa }: BangProps<T>)
- Hai vòng map lồng nhau: mỗi dòng, rồi mỗi cột gọi c.o(d).

@@lesson re-kanban | Dự án: bảng Kanban | hard | 25
@@theory
Đây là bài tổng kết của chặng React. Bạn sẽ dùng `useReducer` hoặc `useState`, danh sách, form, và `localStorage`.

Lời khuyên khi bắt đầu một ứng dụng:

1. **Thiết kế dữ liệu trước.** Ở đây chỉ cần một mảng thẻ, mỗi thẻ biết mình thuộc cột nào. Ba mảng riêng cho ba cột sẽ khiến việc chuyển thẻ rắc rối.
2. **Chia component theo giao diện:** `App`, `Cot`, `The`.
3. **Làm từng tính năng**, chạy được rồi mới sang tính năng kế.

```tsx
type TrangThai = 'canLam' | 'dangLam' | 'xong'
interface The { id: string; ten: string; cot: TrangThai }
```

Không cần làm giống lời giải. Miễn là các bài kiểm tra đều qua.
@@task
Xây bảng Kanban ba cột: `Cần làm`, `Đang làm`, `Xong`.

- Mỗi cột là `<section aria-label="<tên cột>">`, trong có `<h2>` ghi tên và số thẻ, dạng `Cần làm (2)`
- Form có ô `placeholder="Thẻ mới"`: gửi thì thêm thẻ vào cột Cần làm, bỏ qua nếu rỗng
- Mỗi thẻ là `<li>` có nút `Sang phải` (trừ cột cuối), nút `Sang trái` (trừ cột đầu) và nút `Xóa`
- Lưu vào `localStorage` khóa `kanban`, mở lại vẫn còn
@@starter
import { useEffect, useState } from 'react'

type TrangThai = 'canLam' | 'dangLam' | 'xong'
interface The {
  id: string
  ten: string
  cot: TrangThai
}

const COT: { ma: TrangThai; ten: string }[] = [
  { ma: 'canLam', ten: 'Cần làm' },
  { ma: 'dangLam', ten: 'Đang làm' },
  { ma: 'xong', ten: 'Xong' },
]

export default function App() {
  return (
    <main>
      <h1>Kanban của tôi</h1>
    </main>
  )
}
@@solution
import { useEffect, useState } from 'react'

type TrangThai = 'canLam' | 'dangLam' | 'xong'
interface The {
  id: string
  ten: string
  cot: TrangThai
}

const COT: { ma: TrangThai; ten: string }[] = [
  { ma: 'canLam', ten: 'Cần làm' },
  { ma: 'dangLam', ten: 'Đang làm' },
  { ma: 'xong', ten: 'Xong' },
]

export default function App() {
  const [the, setThe] = useState<The[]>(() => JSON.parse(localStorage.getItem('kanban') ?? '[]'))
  const [chu, setChu] = useState('')

  useEffect(() => {
    localStorage.setItem('kanban', JSON.stringify(the))
  }, [the])

  const chuyen = (id: string, cot: TrangThai) =>
    setThe((ds) => ds.map((t) => (t.id === id ? { ...t, cot } : t)))

  return (
    <main>
      <h1>Kanban của tôi</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!chu.trim()) return
          setThe([...the, { id: crypto.randomUUID(), ten: chu.trim(), cot: 'canLam' }])
          setChu('')
        }}
      >
        <input placeholder="Thẻ mới" value={chu} onChange={(e) => setChu(e.target.value)} />
        <button>Thêm</button>
      </form>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        {COT.map((c, i) => {
          const cua = the.filter((t) => t.cot === c.ma)
          return (
            <section key={c.ma} aria-label={c.ten} className="card">
              <h2>
                {c.ten} ({cua.length})
              </h2>
              <ul>
                {cua.map((t) => (
                  <li key={t.id}>
                    {t.ten}{' '}
                    {i > 0 && <button onClick={() => chuyen(t.id, COT[i - 1].ma)}>Sang trái</button>}
                    {i < 2 && <button onClick={() => chuyen(t.id, COT[i + 1].ma)}>Sang phải</button>}
                    <button onClick={() => setThe(the.filter((x) => x.id !== t.id))}>Xóa</button>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </main>
  )
}
@@tests
const cot = (t) => within(screen.getByRole('region', { name: t }))
const them = (t) => user.type(screen.getByPlaceholderText('Thẻ mới'), t + '{Enter}')
test('Có ba cột rỗng', () => { render(<App />); for (const t of ['Cần làm', 'Đang làm', 'Xong']) expect(cot(t).getByRole('heading'), 'tiêu đề cột').toHaveTextContent(`${t} (0)`) })
test('Thêm thẻ vào Cần làm', async () => { render(<App />); await them('Học'); await them('  '); expect(cot('Cần làm').getAllByRole('listitem').length, 'số thẻ').toBe(1); expect(cot('Cần làm').getByRole('heading'), 'tiêu đề cột').toHaveTextContent('Cần làm (1)') })
test('Chuyển thẻ qua lại', async () => { render(<App />); await them('A'); await user.click(screen.getByRole('button', { name: 'Sang phải' })); expect(cot('Đang làm').getByRole('listitem'), 'thẻ ở Đang làm').toHaveTextContent('A'); await user.click(screen.getByRole('button', { name: 'Sang trái' })); expect(cot('Cần làm').getByRole('listitem'), 'thẻ ở Cần làm').toHaveTextContent('A') })
test('Nút ở hai đầu bị ẩn', async () => { render(<App />); await them('A'); expect(screen.queryByRole('button', { name: 'Sang trái' })).toBeNull(); await user.click(screen.getByRole('button', { name: 'Sang phải' })); await user.click(screen.getByRole('button', { name: 'Sang phải' })); expect(screen.queryByRole('button', { name: 'Sang phải' })).toBeNull() })
test('Xóa đúng thẻ', async () => { render(<App />); await them('A'); await them('B'); await user.click(screen.getAllByRole('button', { name: 'Xóa' })[0]); expect(cot('Cần làm').getByRole('listitem'), 'thẻ còn lại').toHaveTextContent('B') })
test('Mở lại vẫn còn', async () => { const { unmount } = render(<App />); await them('Giữ lại'); await user.click(screen.getByRole('button', { name: 'Sang phải' })); unmount(); render(<App />); expect(cot('Đang làm').getByRole('listitem'), 'thẻ sau khi mở lại').toHaveTextContent('Giữ lại') })
@@hints
- Một mảng the duy nhất. Mỗi cột lọc ra thẻ của mình: the.filter((t) => t.cot === c.ma)
- Chuyển cột là sửa trường cot của một thẻ, dùng mẫu map quen thuộc. Cột kế tiếp là COT[i + 1].ma.
- section có aria-label sẽ có vai trò region, bài chấm tìm cột theo cách đó.
- Lưu trữ: dùng lại ý tưởng của bài useLocalStorage.

@@quiz re-6-quiz | Ôn tập: React và TypeScript
? Kiểu nào hợp cho prop children?
- string
- JSX.Element
+ ReactNode
- any
> ReactNode bao gồm mọi thứ React vẽ được: phần tử, chuỗi, số, mảng, null.
? useState<User | null>(null) dùng khi nào?
+ Khi dữ liệu chưa có lúc đầu, tải xong mới có
- Khi User là class
- Luôn luôn
- Khi muốn state chỉ đọc
> Nếu chỉ viết useState(null), TypeScript hiểu state luôn là null và không cho gán User.
? Kanban có 3 cột. Vì sao một mảng thẻ có trường cot tốt hơn 3 mảng?
- Tốn ít bộ nhớ hơn
+ Chuyển cột chỉ là sửa một trường, thẻ không thể nằm ở hai nơi
- React chỉ cho phép một state
- Dễ đặt tên hơn
> Thiết kế dữ liệu để trạng thái sai không thể xảy ra, code sẽ tự đơn giản đi.
