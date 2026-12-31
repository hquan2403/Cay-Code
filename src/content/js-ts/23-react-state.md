@@unit re-2 | react | Nền tảng React | State và sự kiện | jsx
@@summary
State là trí nhớ của component. Đổi state, React tự vẽ lại giao diện. Đây là trái tim của React.
@@goals
- Dùng useState cho số, chuỗi, mảng, object
- Xử lý click, gõ phím, gửi form
- Đưa state lên component cha khi nhiều nơi cùng cần
@@guide
- Đừng nghĩ "bấm nút thì sửa dòng chữ". Hãy nghĩ "bấm nút thì đổi state, còn giao diện luôn là hình ảnh của state".
- Không bao giờ sửa trực tiếp mảng hay object trong state. Tạo bản mới.
- Giá trị nào tính được từ state khác thì đừng cất vào state.
@@project
Làm ứng dụng chia tiền ăn: nhập tổng tiền, số người, phần trăm tiền tip, hiện ngay số tiền mỗi người phải trả.
@@docs
- React: Thêm tương tác | https://react.dev/learn/adding-interactivity
- React: Quản lý state | https://react.dev/learn/managing-state

@@lesson re-counter | useState: bộ đếm | easy | 6
@@theory
Biến thường không làm giao diện cập nhật. `useState` tạo ra giá trị mà React **theo dõi**:

```jsx
import { useState } from 'react'

function Dem() {
  const [so, setSo] = useState(0)
  return <button onClick={() => setSo(so + 1)}>Đã bấm {so}</button>
}
```

- `useState(0)` trả về cặp: giá trị hiện tại và hàm đổi giá trị
- Gọi `setSo` thì React chạy lại component với giá trị mới
- `onClick` nhận **một hàm**. Viết `onClick={setSo(so + 1)}` là gọi ngay khi vẽ, gây lặp vô hạn

Khi giá trị mới phụ thuộc giá trị cũ, dạng hàm an toàn hơn: `setSo((cu) => cu + 1)`. Gọi ba lần liền sẽ tăng đủ 3.
@@task
Viết bộ đếm:

- Hiện `Số: 0` trong thẻ `<p>`
- Nút `+1` và nút `+3`. Nút `+3` gọi `setSo` **ba lần**, mỗi lần tăng 1
- Nút `Đặt lại` đưa về 0
@@starter
import { useState } from 'react'

export default function App() {
  const [so, setSo] = useState(0)

  const tangBa = () => {
    setSo(so + 1)
    setSo(so + 1)
    setSo(so + 1)
  }

  return (
    <div>
      <p>Số: {so}</p>
      <button onClick={tangBa}>+3</button>
    </div>
  )
}
@@solution
import { useState } from 'react'

export default function App() {
  const [so, setSo] = useState(0)

  const tang = () => setSo((cu) => cu + 1)
  const tangBa = () => {
    tang()
    tang()
    tang()
  }

  return (
    <div>
      <p>Số: {so}</p>
      <button onClick={tang}>+1</button>
      <button onClick={tangBa}>+3</button>
      <button onClick={() => setSo(0)}>Đặt lại</button>
    </div>
  )
}
@@tests
const bam = (t) => user.click(screen.getByRole('button', { name: t }))
test('Bắt đầu từ 0', () => { render(<App />); expect(screen.getByText(/Số:/), 'dòng số').toHaveTextContent('Số: 0') })
test('+1 hai lần', async () => { render(<App />); await bam('+1'); await bam('+1'); expect(screen.getByText(/Số:/), 'dòng số').toHaveTextContent('Số: 2') })
test('+3 tăng đúng 3', async () => { render(<App />); await bam('+3'); expect(screen.getByText(/Số:/), 'dòng số').toHaveTextContent('Số: 3') })
test('Đặt lại', async () => { render(<App />); await bam('+3'); await bam('Đặt lại'); expect(screen.getByText(/Số:/), 'dòng số').toHaveTextContent('Số: 0') })
@@hints
- Trong một lần vẽ, so không đổi. Ba lần setSo(so + 1) đều là setSo(0 + 1).
- Dùng dạng hàm: setSo((cu) => cu + 1)

@@lesson re-form | Ô nhập có kiểm soát | easy | 7
@@theory
Với **controlled input**, state là nguồn duy nhất: ô nhập hiện giá trị của state, và mỗi lần gõ thì cập nhật state.

```jsx
const [ten, setTen] = useState('')

<input value={ten} onChange={(e) => setTen(e.target.value)} />
<p>Xin chào {ten}</p>
```

Nhờ vậy bạn kiểm tra, định dạng, khóa nút gửi ngay trong lúc người dùng gõ.

Các giá trị như "còn bao nhiêu ký tự" hay "có hợp lệ không" **tính trực tiếp khi render**, không cần state riêng:

```jsx
const hopLe = ten.trim().length >= 3
```

Gắn `<label>` cho ô nhập để người dùng trình đọc màn hình biết ô đó là gì.
@@task
Viết form đăng ký:

- Ô nhập có nhãn `Tên`: `<label>Tên <input ... /></label>`
- Dưới 3 ký tự (đã bỏ dấu cách hai đầu): hiện `<p>Tối thiểu 3 ký tự</p>` và khóa nút `Đăng ký`
- Gửi form: ẩn form, hiện `<p>Chào mừng <tên>!</p>`
@@starter
import { useState } from 'react'

export default function App() {
  const [ten, setTen] = useState('')

  return (
    <form>
      <label>
        Tên <input />
      </label>
      <button>Đăng ký</button>
    </form>
  )
}
@@solution
import { useState } from 'react'

export default function App() {
  const [ten, setTen] = useState('')
  const [daGui, setDaGui] = useState(false)
  const hopLe = ten.trim().length >= 3

  if (daGui) return <p>Chào mừng {ten.trim()}!</p>

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        setDaGui(true)
      }}
    >
      <label>
        Tên <input value={ten} onChange={(e) => setTen(e.target.value)} />
      </label>
      {!hopLe && <p>Tối thiểu 3 ký tự</p>}
      <button disabled={!hopLe}>Đăng ký</button>
    </form>
  )
}
@@tests
const o = () => screen.getByLabelText('Tên')
const nut = () => screen.getByRole('button', { name: 'Đăng ký' })
test('Ban đầu nút bị khóa', () => { render(<App />); expect(nut(), 'nút Đăng ký').toBeDisabled(); expect(screen.getByText('Tối thiểu 3 ký tự')).toBeInTheDocument() })
test('Đủ 3 ký tự thì mở nút', async () => { render(<App />); await user.type(o(), 'Mai'); expect(nut(), 'nút Đăng ký').not.toBeDisabled(); expect(screen.queryByText('Tối thiểu 3 ký tự')).toBeNull() })
test('Dấu cách không được tính', async () => { render(<App />); await user.type(o(), '  a  '); expect(nut(), 'nút Đăng ký').toBeDisabled() })
test('Gửi form', async () => { render(<App />); await user.type(o(), 'Minh{Enter}'); expect(screen.getByText('Chào mừng Minh!')).toBeInTheDocument(); expect(screen.queryByRole('textbox')).toBeNull() })
@@hints
- Nối ô nhập với state bằng cả value lẫn onChange.
- Xử lý onSubmit trên form và gọi e.preventDefault().
- hopLe là biến thường tính từ ten, không cần useState.

@@lesson re-todo | State là mảng: Todo | medium | 9
@@theory
React so sánh state cũ và mới bằng địa chỉ. Nếu bạn `push` vào mảng cũ, địa chỉ không đổi và React **không vẽ lại**. Luôn tạo mảng mới:

```jsx
setDs([...ds, moi])                          // thêm
setDs(ds.filter((x) => x.id !== id))         // xóa
setDs(ds.map((x) =>                          // sửa
  x.id === id ? { ...x, xong: !x.xong } : x
))
```

Ba mẫu này dùng cho hầu hết mọi danh sách trong React.

Để có `id` duy nhất, dùng `crypto.randomUUID()` lúc tạo dữ liệu, không phải lúc render.
@@task
Hoàn thành ứng dụng Todo:

- Gửi form thì thêm việc và xóa trắng ô nhập, bỏ qua nếu rỗng
- Mỗi việc là `<li>` gồm: checkbox có nhãn là tên việc, và nút `Xóa`
- Tích checkbox thì đảo trạng thái xong
- Hiện `<p>Còn 2 việc</p>` với số việc **chưa** xong
@@starter
import { useState } from 'react'

export default function App() {
  const [ds, setDs] = useState([])
  const [chu, setChu] = useState('')

  const them = (e) => {
    e.preventDefault()
  }

  return (
    <div>
      <form onSubmit={them}>
        <input placeholder="Thêm việc" value={chu} onChange={(e) => setChu(e.target.value)} />
        <button>Thêm</button>
      </form>
      <ul>
        {ds.map((v) => (
          <li key={v.id}>
            <label>
              <input type="checkbox" /> {v.ten}
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}
@@solution
import { useState } from 'react'

export default function App() {
  const [ds, setDs] = useState([])
  const [chu, setChu] = useState('')

  const them = (e) => {
    e.preventDefault()
    if (!chu.trim()) return
    setDs([...ds, { id: crypto.randomUUID(), ten: chu.trim(), xong: false }])
    setChu('')
  }
  const dao = (id) => setDs(ds.map((v) => (v.id === id ? { ...v, xong: !v.xong } : v)))
  const xoa = (id) => setDs(ds.filter((v) => v.id !== id))

  return (
    <div>
      <form onSubmit={them}>
        <input placeholder="Thêm việc" value={chu} onChange={(e) => setChu(e.target.value)} />
        <button>Thêm</button>
      </form>
      <ul>
        {ds.map((v) => (
          <li key={v.id}>
            <label className={v.xong ? 'done' : ''}>
              <input type="checkbox" checked={v.xong} onChange={() => dao(v.id)} /> {v.ten}
            </label>
            <button onClick={() => xoa(v.id)}>Xóa</button>
          </li>
        ))}
      </ul>
      <p>Còn {ds.filter((v) => !v.xong).length} việc</p>
    </div>
  )
}
@@tests
const o = () => screen.getByPlaceholderText('Thêm việc')
const them = async (...x) => { for (const t of x) await user.type(o(), t + '{Enter}') }
test('Thêm việc', async () => { render(<App />); await them('Học React', 'Ngủ'); expect(screen.getAllByRole('listitem').length, 'số việc').toBe(2); expect(o(), 'ô nhập').toHaveValue(''); expect(screen.getByText('Còn 2 việc')).toBeInTheDocument() })
test('Bỏ qua việc rỗng', async () => { render(<App />); await them('   '); expect(screen.queryAllByRole('listitem').length, 'số việc').toBe(0) })
test('Đánh dấu xong', async () => { render(<App />); await them('A', 'B'); await user.click(screen.getByLabelText('A')); expect(screen.getByLabelText('A'), 'ô tích của A').toBeChecked(); expect(screen.getByLabelText('B'), 'ô tích của B').not.toBeChecked(); expect(screen.getByText('Còn 1 việc')).toBeInTheDocument() })
test('Xóa đúng việc', async () => { render(<App />); await them('A', 'B'); await user.click(screen.getAllByRole('button', { name: 'Xóa' })[0]); expect(screen.getAllByRole('listitem').length, 'số việc').toBe(1); expect(screen.getByLabelText('B')).toBeInTheDocument() })
@@hints
- Checkbox có kiểm soát dùng checked và onChange, không phải value.
- Số việc còn lại tính ngay khi render: ds.filter((v) => !v.xong).length
- Ba mẫu thêm, xóa, sửa nằm ngay trong phần lý thuyết.

@@lesson re-lift | Đưa state lên cha | medium | 8
@@theory
Hai component anh em cần cùng dữ liệu? Đưa state lên **cha chung gần nhất**, rồi truyền xuống cả giá trị lẫn hàm đổi giá trị:

```jsx
function Cha() {
  const [mo, setMo] = useState(false)
  return (
    <>
      <Nut mo={mo} onToggle={() => setMo(!mo)} />
      <Bang hien={mo} />
    </>
  )
}
```

Dữ liệu đi **xuống** qua props, sự kiện đi **lên** qua hàm callback. Theo quy ước, prop là hàm thì đặt tên bắt đầu bằng `on`.
@@task
Ứng dụng tìm kiếm có hai component anh em:

- `OTim`: ô nhập có `placeholder="Tìm món"`, nhận `giaTri` và `onDoi(chuMoi)`
- `KetQua`: nhận `ds` (mảng tên) và hiện thành các `<li>`. Rỗng thì hiện `<p>Không tìm thấy</p>`

`App` giữ state, lọc `MON` theo chữ đang gõ, không phân biệt hoa thường.
@@starter
import { useState } from 'react'

const MON = ['Phở bò', 'Phở gà', 'Bún chả', 'Bánh mì']

function OTim() {
  const [chu, setChu] = useState('')
  return <input placeholder="Tìm món" value={chu} onChange={(e) => setChu(e.target.value)} />
}

function KetQua() {
  return <ul></ul>
}

export default function App() {
  return (
    <div>
      <OTim />
      <KetQua />
    </div>
  )
}
@@solution
import { useState } from 'react'

const MON = ['Phở bò', 'Phở gà', 'Bún chả', 'Bánh mì']

function OTim({ giaTri, onDoi }) {
  return <input placeholder="Tìm món" value={giaTri} onChange={(e) => onDoi(e.target.value)} />
}

function KetQua({ ds }) {
  if (ds.length === 0) return <p>Không tìm thấy</p>
  return (
    <ul>
      {ds.map((ten) => (
        <li key={ten}>{ten}</li>
      ))}
    </ul>
  )
}

export default function App() {
  const [chu, setChu] = useState('')
  const loc = MON.filter((m) => m.toLowerCase().includes(chu.toLowerCase()))
  return (
    <div>
      <OTim giaTri={chu} onDoi={setChu} />
      <KetQua ds={loc} />
    </div>
  )
}
@@tests
const li = () => screen.queryAllByRole('listitem').map((x) => x.textContent)
test('Ban đầu hiện tất cả', () => { render(<App />); expect(li(), 'các món').toHaveLength(4) })
test('Lọc theo chữ gõ', async () => { render(<App />); await user.type(screen.getByPlaceholderText('Tìm món'), 'PHỞ'); expect(li(), 'các món').toEqual(['Phở bò', 'Phở gà']) })
test('Không có kết quả', async () => { render(<App />); await user.type(screen.getByPlaceholderText('Tìm món'), 'xyz'); expect(screen.getByText('Không tìm thấy')).toBeInTheDocument() })
test('OTim nhận giá trị từ cha', () => { render(<OTim giaTri="abc" onDoi={() => {}} />); expect(screen.getByPlaceholderText('Tìm món'), 'ô nhập').toHaveValue('abc') })
@@hints
- Chuyển useState từ OTim lên App.
- Danh sách đã lọc tính được từ chu, nên không cần state riêng cho nó.

@@quiz re-2-quiz | Ôn tập: State
? Vì sao ds.push(x); setDs(ds) không cập nhật giao diện?
- push không hoạt động trong React
+ Vẫn là mảng cũ nên React nghĩ không có gì thay đổi
- setDs chỉ nhận object
- Phải gọi render() sau đó
> React so sánh địa chỉ. Tạo mảng mới: setDs([...ds, x]).
? so đang là 0. Sau khi bấm nút chạy hàm này, so là bao nhiêu?
```jsx
setSo(so + 1)
setSo(so + 1)
```
+ 1
- 2
- 0
- Báo lỗi
> so không đổi trong lần render này, cả hai dòng đều là setSo(1). Dùng setSo(c => c + 1) để được 2.
? Đã có state ds. Cách lưu số lượng phần tử?
- useState rồi cập nhật mỗi khi ds đổi
- useEffect để đồng bộ
+ Tính trực tiếp: const n = ds.length
- Lưu vào localStorage
> Giá trị suy ra được từ state thì tính khi render. Thêm state là thêm chỗ để sai lệch.
? onClick={xoa(id)} sai ở đâu?
- Thiếu dấu nháy
+ xoa chạy ngay khi render, không đợi bấm
- onClick không nhận tham số
- Không sai
> Viết onClick={() => xoa(id)} để truyền một hàm.
