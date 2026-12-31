@@unit re-3 | react | React trong thực tế | Effect, ref và custom hook | jsx
@@summary
Kết nối React với thế giới bên ngoài: gọi API, hẹn giờ, điều khiển phần tử thật. Rồi gói lại thành hook của riêng bạn.
@@goals
- Dùng useEffect đúng lúc và dọn dẹp đúng cách
- Tải dữ liệu có đủ ba trạng thái: đang tải, xong, lỗi
- Dùng useRef để chạm vào phần tử DOM
- Tách logic dùng lại thành custom hook
@@guide
- Trước khi viết useEffect, tự hỏi: việc này có đồng bộ với thứ gì bên ngoài React không? Nếu không, bạn không cần effect.
- Mọi effect có bắt đầu thì phải có kết thúc: hẹn giờ thì hủy hẹn, đăng ký thì hủy đăng ký.
- Trong bài có sẵn API giả /api/users và /api/users/1 đến 3.
@@project
Làm trang tra cứu thời tiết: gõ tên thành phố, chờ ngừng gõ rồi mới gọi API open-meteo.com, có trạng thái đang tải và báo lỗi.
@@docs
- React: Đồng bộ với effect | https://react.dev/learn/synchronizing-with-effects
- React: Có thể bạn không cần effect | https://react.dev/learn/you-might-not-need-an-effect

@@lesson re-effect | useEffect và dọn dẹp | medium | 8
@@theory
`useEffect` chạy code **sau khi** giao diện đã vẽ xong, để đồng bộ với thứ bên ngoài React:

```jsx
useEffect(() => {
  const id = setInterval(() => console.log('tick'), 1000)
  return () => clearInterval(id)
}, [])
```

- Hàm trả về là phần **dọn dẹp**, chạy trước lần effect kế tiếp và khi component biến mất
- Mảng phụ thuộc quyết định khi nào chạy lại:
  - `[]`: chỉ một lần khi xuất hiện
  - `[a, b]`: khi `a` hoặc `b` đổi
  - Không có mảng: sau **mọi** lần render, hiếm khi đúng ý

Quên dọn dẹp thì đồng hồ cũ vẫn chạy ngầm, chồng lên đồng hồ mới.
@@task
Viết đồng hồ bấm giờ:

- Hiện `<p>Đã qua: 0</p>`
- Nút đổi giữa `Bắt đầu` và `Dừng`
- Khi đang chạy, số tăng 1 sau mỗi **100ms**
- Khi dừng thì số đứng yên, bấm Bắt đầu lại thì đếm tiếp
@@starter
import { useEffect, useState } from 'react'

export default function App() {
  const [so, setSo] = useState(0)
  const [chay, setChay] = useState(false)

  useEffect(() => {
    // khi chay là true: tăng so mỗi 100ms, nhớ dọn dẹp
  }, [chay])

  return (
    <div>
      <p>Đã qua: {so}</p>
      <button onClick={() => setChay(!chay)}>Bắt đầu</button>
    </div>
  )
}
@@solution
import { useEffect, useState } from 'react'

export default function App() {
  const [so, setSo] = useState(0)
  const [chay, setChay] = useState(false)

  useEffect(() => {
    if (!chay) return
    const id = setInterval(() => setSo((s) => s + 1), 100)
    return () => clearInterval(id)
  }, [chay])

  return (
    <div>
      <p>Đã qua: {so}</p>
      <button onClick={() => setChay(!chay)}>{chay ? 'Dừng' : 'Bắt đầu'}</button>
    </div>
  )
}
@@tests
const so = () => Number(screen.getByText(/Đã qua/).textContent.match(/\d+/)[0])
test('Chưa bấm thì đứng yên', async () => { render(<App />); await delay(250); expect(so(), 'số trên đồng hồ').toBe(0) })
test('Bấm Bắt đầu thì chạy', async () => { render(<App />); await user.click(screen.getByRole('button', { name: 'Bắt đầu' })); await delay(550); expect(so(), 'số sau khoảng 550ms').toBeGreaterThanOrEqual(3); expect(so(), 'số sau khoảng 550ms').toBeLessThan(8) })
test('Dừng lại được', async () => { render(<App />); await user.click(screen.getByRole('button', { name: 'Bắt đầu' })); await delay(250); await user.click(screen.getByRole('button', { name: 'Dừng' })); await delay(30); const a = so(); await delay(300); expect(so(), 'số sau khi dừng').toBe(a); expect(a, 'số lúc dừng').toBeGreaterThan(0) })
@@hints
- Nếu !chay thì return sớm, không tạo interval.
- Trong setInterval dùng setSo((s) => s + 1). Nếu dùng so + 1, nó luôn thấy giá trị cũ.
- Trả về () => clearInterval(id)

@@lesson re-fetch | Tải dữ liệu từ API | medium | 10
@@theory
Tải dữ liệu luôn có ba khả năng: **đang tải, thành công, lỗi**. Giao diện phải xử lý cả ba.

Còn một cái bẫy: người dùng chọn mục 1 rồi nhanh tay chọn mục 2. Nếu câu trả lời của mục 1 về **sau**, nó ghi đè mất mục 2. Hãy hủy request cũ khi dọn dẹp:

```jsx
useEffect(() => {
  const ac = new AbortController()
  fetch(url, { signal: ac.signal })
    .then((r) => {
      if (!r.ok) throw new Error('Lỗi ' + r.status)
      return r.json()
    })
    .then(setData)
    .catch((e) => {
      if (e.name !== 'AbortError') setLoi(e.message)
    })
  return () => ac.abort()
}, [url])
```

`fetch` **không** ném lỗi khi server trả về 404 hay 500, nên phải tự kiểm tra `r.ok`.

Trong dự án thật, người ta thường dùng thư viện như TanStack Query để lo những việc này.
@@task
Viết component `HoSo({ id })` tải từ `/api/users/${id}` (trả về `{ id, name, city }`):

- Đang tải: `<p>Đang tải...</p>`
- Xong: `<h2>{name}</h2>` và `<p>{city}</p>`
- Lỗi (ví dụ id 99 trả về 404): `<p role="alert">Không tải được</p>`
- Khi `id` đổi, quay lại trạng thái đang tải, và không để kết quả cũ ghi đè kết quả mới

Request của id 1 cố tình chậm hơn các id khác.
@@starter
import { useEffect, useState } from 'react'

function HoSo({ id }) {
  return <p>Đang tải...</p>
}

export default function App() {
  const [id, setId] = useState(1)
  return (
    <div>
      {[1, 2, 3, 99].map((n) => (
        <button key={n} onClick={() => setId(n)}>
          User {n}
        </button>
      ))}
      <HoSo id={id} />
    </div>
  )
}
@@solution
import { useEffect, useState } from 'react'

function HoSo({ id }) {
  const [kq, setKq] = useState({ trangThai: 'dangTai' })

  useEffect(() => {
    const ac = new AbortController()
    setKq({ trangThai: 'dangTai' })
    fetch(`/api/users/${id}`, { signal: ac.signal })
      .then((r) => {
        if (!r.ok) throw new Error('Lỗi ' + r.status)
        return r.json()
      })
      .then((user) => setKq({ trangThai: 'xong', user }))
      .catch((e) => {
        if (e.name !== 'AbortError') setKq({ trangThai: 'loi' })
      })
    return () => ac.abort()
  }, [id])

  if (kq.trangThai === 'dangTai') return <p>Đang tải...</p>
  if (kq.trangThai === 'loi') return <p role="alert">Không tải được</p>
  return (
    <div className="card">
      <h2>{kq.user.name}</h2>
      <p>{kq.user.city}</p>
    </div>
  )
}

export default function App() {
  const [id, setId] = useState(1)
  return (
    <div>
      {[1, 2, 3, 99].map((n) => (
        <button key={n} onClick={() => setId(n)}>
          User {n}
        </button>
      ))}
      <HoSo id={id} />
    </div>
  )
}
@@tests
test('Hiện đang tải rồi tới dữ liệu', async () => { render(<HoSo id={2} />); expect(screen.getByText('Đang tải...')).toBeInTheDocument(); await waitFor(() => expect(screen.getByRole('heading'), 'tiêu đề').toHaveTextContent('Bình')); expect(screen.getByText('Đà Nẵng')).toBeInTheDocument() })
test('Báo lỗi khi 404', async () => { render(<HoSo id={99} />); await waitFor(() => expect(screen.getByRole('alert'), 'thông báo lỗi').toHaveTextContent('Không tải được')) })
test('Đổi id thì tải lại', async () => { const { rerender } = render(<HoSo id={2} />); await screen.findByText('Bình'); rerender(<HoSo id={3} />); await waitFor(() => expect(screen.getByRole('heading'), 'tiêu đề').toHaveTextContent('Chi')) })
test('Kết quả cũ không ghi đè kết quả mới', async () => { const { rerender } = render(<HoSo id={1} />); await delay(20); rerender(<HoSo id={2} />); await screen.findByText('Bình'); await delay(300); expect(screen.getByRole('heading'), 'tiêu đề sau khi request cũ về').toHaveTextContent('Bình') })
@@hints
- Gộp trạng thái vào một state: { trangThai, user } dễ quản lý hơn ba state rời.
- Đặt lại thành đang tải ở đầu effect.
- Dọn dẹp bằng ac.abort(), và bỏ qua AbortError trong catch.

@@lesson re-ref | useRef: chạm vào DOM | easy | 6
@@theory
`useRef` giữ một giá trị **không gây render lại** khi thay đổi. Dùng nhiều nhất để lấy phần tử DOM thật:

```jsx
const o = useRef(null)

<input ref={o} />
<button onClick={() => o.current.focus()}>Tìm</button>
```

Sau khi vẽ xong, `o.current` là thẻ `<input>` thật.

Ref cũng hợp để nhớ những thứ không hiển thị, như id của `setTimeout`. Quy tắc phân biệt: **hiện trên màn hình thì dùng state, không hiện thì dùng ref**.

Đừng đọc hay ghi `ref.current` ngay trong lúc render. Chỉ dùng trong hàm sự kiện hoặc effect.
@@task
Viết khung chat nhỏ:

- Ô nhập `placeholder="Nhắn tin"` được **focus sẵn** khi mở trang
- Nút `Gửi` thêm tin vào danh sách `<li>`, xóa trắng ô nhập, rồi **focus lại** vào ô nhập
@@starter
import { useEffect, useRef, useState } from 'react'

export default function App() {
  const [tin, setTin] = useState([])
  const [chu, setChu] = useState('')

  const gui = () => {
    setTin([...tin, chu])
    setChu('')
  }

  return (
    <div>
      <ul>
        {tin.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
      <input placeholder="Nhắn tin" value={chu} onChange={(e) => setChu(e.target.value)} />
      <button onClick={gui}>Gửi</button>
    </div>
  )
}
@@solution
import { useEffect, useRef, useState } from 'react'

export default function App() {
  const [tin, setTin] = useState([])
  const [chu, setChu] = useState('')
  const o = useRef(null)

  useEffect(() => {
    o.current.focus()
  }, [])

  const gui = () => {
    setTin([...tin, chu])
    setChu('')
    o.current.focus()
  }

  return (
    <div>
      <ul>
        {tin.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
      <input ref={o} placeholder="Nhắn tin" value={chu} onChange={(e) => setChu(e.target.value)} />
      <button onClick={gui}>Gửi</button>
    </div>
  )
}
@@tests
const o = () => screen.getByPlaceholderText('Nhắn tin')
test('Focus sẵn khi mở', async () => { render(<App />); await waitFor(() => expect(document.activeElement === o(), 'ô nhập đang được focus').toBe(true)) })
test('Gửi tin', async () => { render(<App />); await user.type(o(), 'alo'); await user.click(screen.getByRole('button', { name: 'Gửi' })); expect(screen.getByRole('listitem'), 'tin nhắn').toHaveTextContent('alo'); expect(o(), 'ô nhập').toHaveValue('') })
test('Focus lại sau khi gửi', async () => { render(<App />); await user.type(o(), 'alo'); await user.click(screen.getByRole('button', { name: 'Gửi' })); expect(document.activeElement === o(), 'ô nhập đang được focus').toBe(true) })
@@hints
- Tạo const o = useRef(null) và gắn ref={o} vào input.
- Focus lúc mở trang: useEffect với mảng phụ thuộc rỗng.

@@lesson re-hook | Tự viết custom hook | medium | 9
@@theory
**Custom hook** là hàm có tên bắt đầu bằng `use` và gọi các hook khác bên trong. Nó tách **logic** ra khỏi giao diện:

```jsx
function useBatTat(dau = false) {
  const [bat, setBat] = useState(dau)
  const dao = () => setBat((b) => !b)
  return [bat, dao]
}

const [mo, daoMo] = useBatTat()
```

Mỗi component gọi hook có state **riêng**. Hook chia sẻ cách làm, không chia sẻ dữ liệu.

Hai quy tắc của hook: chỉ gọi ở **tầng trên cùng** của component (không trong `if`, vòng lặp), và chỉ gọi từ component hoặc hook khác.

`useState` nhận được một hàm, chỉ chạy ở lần render đầu. Hợp với việc đọc `localStorage`: `useState(() => ...)`.
@@task
Viết hook `useLocalStorage(khoa, macDinh)` dùng như `useState` nhưng lưu được qua lần tải trang:

- Lần đầu đọc từ `localStorage`, nếu chưa có thì dùng `macDinh`
- Khi giá trị đổi, ghi lại bằng `JSON.stringify`
- Trả về `[giaTri, setGiaTri]`

Dùng nó trong `App` để ghi chú trong ô `placeholder="Ghi chú"` không mất khi tải lại, với khóa `'ghiChu'`.
@@starter
import { useEffect, useState } from 'react'

function useLocalStorage(khoa, macDinh) {
  return useState(macDinh)
}

export default function App() {
  const [ghiChu, setGhiChu] = useLocalStorage('ghiChu', '')
  return (
    <textarea placeholder="Ghi chú" value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} />
  )
}
@@solution
import { useEffect, useState } from 'react'

function useLocalStorage(khoa, macDinh) {
  const [giaTri, setGiaTri] = useState(() => {
    const luu = localStorage.getItem(khoa)
    return luu === null ? macDinh : JSON.parse(luu)
  })

  useEffect(() => {
    localStorage.setItem(khoa, JSON.stringify(giaTri))
  }, [khoa, giaTri])

  return [giaTri, setGiaTri]
}

export default function App() {
  const [ghiChu, setGhiChu] = useLocalStorage('ghiChu', '')
  return (
    <textarea placeholder="Ghi chú" value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} />
  )
}
@@tests
const o = () => screen.getByPlaceholderText('Ghi chú')
test('Chưa có dữ liệu thì dùng mặc định', () => { render(<App />); expect(o(), 'ô ghi chú').toHaveValue('') })
test('Đọc dữ liệu đã lưu', () => { localStorage.setItem('ghiChu', '"mua sữa"'); render(<App />); expect(o(), 'ô ghi chú').toHaveValue('mua sữa') })
test('Ghi lại khi thay đổi', async () => { render(<App />); await user.type(o(), 'abc'); await waitFor(() => expect(localStorage.getItem('ghiChu')).toBe('"abc"')) })
test('Còn nguyên sau khi mở lại', async () => { const { unmount } = render(<App />); await user.type(o(), 'xin'); unmount(); render(<App />); expect(o(), 'ô ghi chú').toHaveValue('xin') })
test('Giữ được object', () => { function T() { const [x] = useLocalStorage('k', { a: 1 }); return <p>{x.a}</p> } render(<T />); expect(screen.getByText('1')).toBeInTheDocument() })
@@hints
- localStorage.getItem trả về null khi chưa có gì.
- Đọc trong hàm khởi tạo của useState, ghi trong useEffect với [khoa, giaTri].

@@quiz re-3-quiz | Ôn tập: Effect và ref
? Việc nào KHÔNG cần useEffect?
- Kết nối WebSocket
- Đổi document.title
+ Lọc danh sách theo từ khóa
- Đăng ký sự kiện resize của window
> Lọc danh sách tính được ngay khi render. Effect dành cho việc đồng bộ với bên ngoài React.
? Effect có mảng phụ thuộc [] chạy khi nào?
- Không bao giờ
+ Một lần khi component xuất hiện
- Mỗi lần render
- Khi component biến mất
> Phần dọn dẹp của nó chạy khi component biến mất. Trong chế độ StrictMode lúc phát triển, React cố tình chạy thêm một lượt để lộ lỗi thiếu dọn dẹp.
? Khi nào dùng ref thay cho state?
- Khi giá trị là số
+ Khi thay đổi không cần hiện lên màn hình
- Khi giá trị lớn
- Khi muốn chạy nhanh hơn
> Đổi ref không render lại. Thứ gì người dùng nhìn thấy thì phải nằm trong state.
? Hai component cùng gọi useBatTat(). Chúng có chung trạng thái không?
- Có
+ Không, mỗi nơi có state riêng
- Chỉ khi cùng cha
- Chỉ khi cùng tham số
> Hook chia sẻ logic. Muốn chia sẻ dữ liệu thì đưa state lên cha, hoặc dùng context hay store.
