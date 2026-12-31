@@unit re-5 | react | React chuyên sâu | Hiệu năng và React 19 | jsx
@@summary
Giữ giao diện mượt khi dữ liệu lớn, xử lý lỗi và trạng thái chờ gọn gàng bằng các tính năng mới của React.
@@goals
- Biết khi nào memo, useMemo, useCallback có ích
- Tải component theo nhu cầu với lazy và Suspense
- Chặn lỗi lan ra cả trang bằng error boundary
- Xử lý form bằng useActionState và cập nhật lạc quan
@@guide
- Đo trước, tối ưu sau. Phần lớn component render lại chẳng tốn bao nhiêu.
- React Compiler có thể tự thêm memo giúp bạn. Hiểu nguyên lý vẫn cần để đọc code và tìm lỗi.
@@project
Lấy một ứng dụng bạn đã viết, mở React DevTools Profiler, tìm component render nhiều nhất và giải thích vì sao.
@@docs
- React: memo | https://react.dev/reference/react/memo
- React: useActionState | https://react.dev/reference/react/useActionState
- React: useOptimistic | https://react.dev/reference/react/useOptimistic

@@lesson re-memo | memo, useMemo, useCallback | hard | 10
@@theory
Khi component cha render, mọi con cũng render theo. `memo` bỏ qua nếu props **không đổi**:

```jsx
const Dong = memo(function Dong({ ten, onXoa }) { /* ... */ })
```

Cái bẫy: object và hàm tạo trong lúc render luôn có **địa chỉ mới**, nên `memo` tưởng là đã đổi. Hai hook giữ địa chỉ ổn định:

```jsx
const loc = useMemo(() => ds.filter(nang), [ds])
const xoa = useCallback((id) => setDs((d) => d.filter((x) => x.id !== id)), [])
```

- `useMemo` nhớ **kết quả** tính toán
- `useCallback` nhớ chính **hàm** đó

Để ý `xoa` dùng `setDs((d) => ...)`. Nhờ vậy nó không phụ thuộc `ds`, mảng phụ thuộc rỗng được.
@@task
Ứng dụng dưới đây render lại **mọi** dòng mỗi khi gõ vào ô tìm kiếm. Hãy sửa để `Dong` chỉ render khi dữ liệu của chính nó đổi:

1. Bọc `Dong` bằng `memo`
2. Ổn định hàm `dao` bằng `useCallback`

Giữ nguyên dòng `demRender(...)`, bài chấm dùng nó để đếm.
@@starter
import { memo, useCallback, useState } from 'react'

const dem = { lan: 0 }
const demRender = () => dem.lan++

function Dong({ viec, onDao }) {
  demRender()
  return (
    <li>
      <label>
        <input type="checkbox" checked={viec.xong} onChange={() => onDao(viec.id)} /> {viec.ten}
      </label>
    </li>
  )
}

const BAN_DAU = ['Học', 'Chơi', 'Ngủ'].map((ten, id) => ({ id, ten, xong: false }))

export default function App() {
  const [ds, setDs] = useState(BAN_DAU)
  const [chu, setChu] = useState('')

  const dao = (id) => {
    setDs(ds.map((v) => (v.id === id ? { ...v, xong: !v.xong } : v)))
  }

  return (
    <div>
      <input placeholder="Gõ thử" value={chu} onChange={(e) => setChu(e.target.value)} />
      <ul>
        {ds.map((v) => (
          <Dong key={v.id} viec={v} onDao={dao} />
        ))}
      </ul>
    </div>
  )
}
@@solution
import { memo, useCallback, useState } from 'react'

const dem = { lan: 0 }
const demRender = () => dem.lan++

const Dong = memo(function Dong({ viec, onDao }) {
  demRender()
  return (
    <li>
      <label>
        <input type="checkbox" checked={viec.xong} onChange={() => onDao(viec.id)} /> {viec.ten}
      </label>
    </li>
  )
})

const BAN_DAU = ['Học', 'Chơi', 'Ngủ'].map((ten, id) => ({ id, ten, xong: false }))

export default function App() {
  const [ds, setDs] = useState(BAN_DAU)
  const [chu, setChu] = useState('')

  const dao = useCallback((id) => {
    setDs((cu) => cu.map((v) => (v.id === id ? { ...v, xong: !v.xong } : v)))
  }, [])

  return (
    <div>
      <input placeholder="Gõ thử" value={chu} onChange={(e) => setChu(e.target.value)} />
      <ul>
        {ds.map((v) => (
          <Dong key={v.id} viec={v} onDao={dao} />
        ))}
      </ul>
    </div>
  )
}
@@tests
test('Lần đầu render 3 dòng', () => { dem.lan = 0; render(<App />); expect(dem.lan, 'số lần Dong render').toBe(3) })
test('Gõ chữ không render lại dòng nào', async () => { render(<App />); dem.lan = 0; await user.type(screen.getByPlaceholderText('Gõ thử'), 'abc'); expect(dem.lan, 'số lần Dong render khi gõ').toBe(0) })
test('Tích một dòng chỉ render dòng đó', async () => { render(<App />); dem.lan = 0; await user.click(screen.getByLabelText('Chơi')); expect(dem.lan, 'số lần Dong render khi tích').toBe(1); expect(screen.getByLabelText('Chơi'), 'ô Chơi').toBeChecked() })
test('Tích nhiều dòng liên tiếp vẫn đúng', async () => { render(<App />); await user.click(screen.getByLabelText('Học')); await user.click(screen.getByLabelText('Ngủ')); expect(screen.getByLabelText('Học'), 'ô Học').toBeChecked(); expect(screen.getByLabelText('Ngủ'), 'ô Ngủ').toBeChecked() })
@@hints
- const Dong = memo(function Dong({ ... }) { ... })
- Nếu useCallback phụ thuộc [ds], hàm vẫn đổi mỗi lần tích. Dùng setDs((cu) => ...) để mảng phụ thuộc rỗng.

@@lesson re-lazy | lazy và Suspense | medium | 7
@@theory
Người dùng mở trang chủ không cần tải code của trang quản trị. `lazy` tách component ra và chỉ tải khi **cần hiển thị**:

```jsx
const BieuDo = lazy(() => import('./BieuDo'))

<Suspense fallback={<p>Đang tải...</p>}>
  <BieuDo />
</Suspense>
```

`Suspense` hiện `fallback` trong lúc con bên trong chưa sẵn sàng. Đặt nó gần nơi cần chờ, để phần còn lại của trang vẫn hiện.

`lazy` nhận hàm trả về Promise của một module có `default`. Trong bài này ta giả lập `import()` bằng một Promise chậm.
@@task
`taiBieuDo()` giả lập việc tải một file. Hãy:

1. Tạo `BieuDo` bằng `lazy`, khai báo **ngoài** component
2. Nút `Xem biểu đồ` khi bấm mới hiện `BieuDo`
3. Trong lúc tải hiện `<p>Đang tải biểu đồ...</p>`, còn `<h1>Báo cáo</h1>` luôn hiển thị
@@starter
import { lazy, Suspense, useState } from 'react'

let soLanTai = 0
const taiBieuDo = async () => {
  soLanTai++
  await new Promise((r) => setTimeout(r, 150))
  return { default: () => <figure>Biểu đồ doanh thu</figure> }
}

export default function App() {
  return (
    <div>
      <h1>Báo cáo</h1>
      <button>Xem biểu đồ</button>
    </div>
  )
}
@@solution
import { lazy, Suspense, useState } from 'react'

let soLanTai = 0
const taiBieuDo = async () => {
  soLanTai++
  await new Promise((r) => setTimeout(r, 150))
  return { default: () => <figure>Biểu đồ doanh thu</figure> }
}

const BieuDo = lazy(taiBieuDo)

export default function App() {
  const [xem, setXem] = useState(false)
  return (
    <div>
      <h1>Báo cáo</h1>
      <button onClick={() => setXem(true)}>Xem biểu đồ</button>
      {xem && (
        <Suspense fallback={<p>Đang tải biểu đồ...</p>}>
          <BieuDo />
        </Suspense>
      )}
    </div>
  )
}
@@tests
test('Chưa bấm thì chưa tải', async () => { render(<App />); await delay(30); expect(soLanTai).toBe(0); expect(screen.queryByText('Biểu đồ doanh thu')).toBeNull() })
test('Bấm thì hiện đang tải, rồi tới biểu đồ', async () => { render(<App />); await user.click(screen.getByRole('button')); expect(screen.getByText('Đang tải biểu đồ...')).toBeInTheDocument(); expect(screen.getByRole('heading'), 'tiêu đề').toHaveTextContent('Báo cáo'); expect(await screen.findByText('Biểu đồ doanh thu')).toBeInTheDocument() })
test('Chỉ tải một lần', async () => { render(<App />); await user.click(screen.getByRole('button')); await screen.findByText('Biểu đồ doanh thu'); expect(soLanTai).toBe(1) })
@@hints
- const BieuDo = lazy(taiBieuDo) đặt ở ngoài App. Nếu đặt trong App, mỗi lần render lại tạo component mới.
- Chỉ bọc Suspense quanh BieuDo, để h1 không bị thay bằng fallback.

@@lesson re-boundary | Error boundary | medium | 8
@@theory
Một component ném lỗi khi render sẽ khiến React gỡ **cả trang**, để lại màn hình trắng. **Error boundary** chặn lỗi lại trong một vùng và hiện giao diện thay thế.

Đây là nơi duy nhất hiện nay vẫn phải dùng class:

```jsx
class Chan extends React.Component {
  state = { loi: null }

  static getDerivedStateFromError(loi) {
    return { loi }
  }

  render() {
    if (this.state.loi) return <p>Có lỗi</p>
    return this.props.children
  }
}
```

Nó bắt lỗi khi **render**. Lỗi trong hàm sự kiện hay `setTimeout` thì vẫn phải tự `try/catch`.

Dự án thật hay dùng sẵn gói `react-error-boundary`.
@@task
Viết class `ChanLoi`:

- Con render bình thường: hiện `children`
- Con ném lỗi: hiện `<p role="alert">Hỏng rồi: <thông báo lỗi></p>` và nút `Thử lại`
- Bấm `Thử lại`: xóa lỗi và render lại `children`
@@starter
import { Component, useState } from 'react'

class ChanLoi extends Component {
  render() {
    return this.props.children
  }
}

const tinhTrang = { hong: true }

function Widget() {
  if (tinhTrang.hong) throw new Error('mất kết nối')
  return <p>Widget chạy tốt</p>
}

export default function App() {
  return (
    <div>
      <h1>Bảng điều khiển</h1>
      <button onClick={() => (tinhTrang.hong = false)}>Sửa kết nối</button>
      <ChanLoi>
        <Widget />
      </ChanLoi>
    </div>
  )
}
@@solution
import { Component, useState } from 'react'

class ChanLoi extends Component {
  state = { loi: null }

  static getDerivedStateFromError(loi) {
    return { loi }
  }

  render() {
    if (!this.state.loi) return this.props.children
    return (
      <div>
        <p role="alert">Hỏng rồi: {this.state.loi.message}</p>
        <button onClick={() => this.setState({ loi: null })}>Thử lại</button>
      </div>
    )
  }
}

const tinhTrang = { hong: true }

function Widget() {
  if (tinhTrang.hong) throw new Error('mất kết nối')
  return <p>Widget chạy tốt</p>
}

export default function App() {
  return (
    <div>
      <h1>Bảng điều khiển</h1>
      <button onClick={() => (tinhTrang.hong = false)}>Sửa kết nối</button>
      <ChanLoi>
        <Widget />
      </ChanLoi>
    </div>
  )
}
@@tests
test('Không có lỗi thì hiện children', () => { render(<ChanLoi><p>ổn</p></ChanLoi>); expect(screen.getByText('ổn')).toBeInTheDocument() })
test('Lỗi bị chặn trong vùng', () => { tinhTrang.hong = true; render(<App />); expect(screen.getByRole('alert'), 'thông báo lỗi').toHaveTextContent('Hỏng rồi: mất kết nối'); expect(screen.getByRole('heading'), 'tiêu đề').toHaveTextContent('Bảng điều khiển') })
test('Thử lại sau khi sửa', async () => { tinhTrang.hong = true; render(<App />); await user.click(screen.getByRole('button', { name: 'Sửa kết nối' })); await user.click(screen.getByRole('button', { name: 'Thử lại' })); expect(screen.getByText('Widget chạy tốt')).toBeInTheDocument() })
@@hints
- getDerivedStateFromError phải là static, trả về phần state mới.
- Nút Thử lại chỉ cần this.setState({ loi: null })

@@lesson re-action | Form với useActionState | medium | 9
@@theory
React 19 cho phép truyền một **hàm** vào `action` của form. `useActionState` lo luôn kết quả và trạng thái chờ:

```jsx
async function dangNhap(truoc, formData) {
  const email = formData.get('email')
  await goiAPI(email)
  return { ok: true }
}

const [kq, action, dangCho] = useActionState(dangNhap, null)

<form action={action}>
  <input name="email" />
  <button disabled={dangCho}>Vào</button>
</form>
```

- Hàm nhận kết quả **lần trước** và `FormData` chứa các ô theo thuộc tính `name`
- Thứ bạn `return` trở thành `kq`
- `dangCho` là `true` trong lúc hàm async chạy

Không cần `preventDefault`, không cần `useState` cho từng ô. Ô nhập không có kiểm soát sẽ tự được xóa trắng sau khi action xong.
@@task
Viết form nhận tin, với `dangKy(email)` là API giả cho sẵn:

- Ô nhập có `name="email"` và `placeholder="Email"`
- Trong lúc chờ: nút bị khóa và có chữ `Đang gửi...`. Bình thường là `Đăng ký`
- Thành công: hiện `<p>Đã đăng ký <email></p>`
- API ném lỗi: hiện `<p role="alert"><thông báo lỗi></p>`
@@starter
import { useActionState } from 'react'

const dangKy = async (email) => {
  await new Promise((r) => setTimeout(r, 120))
  if (!email.includes('@')) throw new Error('Email không hợp lệ')
}

export default function App() {
  return (
    <form>
      <input name="email" placeholder="Email" />
      <button>Đăng ký</button>
    </form>
  )
}
@@solution
import { useActionState } from 'react'

const dangKy = async (email) => {
  await new Promise((r) => setTimeout(r, 120))
  if (!email.includes('@')) throw new Error('Email không hợp lệ')
}

async function gui(truoc, formData) {
  const email = formData.get('email')
  try {
    await dangKy(email)
    return { email }
  } catch (e) {
    return { loi: e.message }
  }
}

export default function App() {
  const [kq, action, dangCho] = useActionState(gui, null)
  return (
    <form action={action}>
      <input name="email" placeholder="Email" />
      <button disabled={dangCho}>{dangCho ? 'Đang gửi...' : 'Đăng ký'}</button>
      {kq?.email && <p>Đã đăng ký {kq.email}</p>}
      {kq?.loi && <p role="alert">{kq.loi}</p>}
    </form>
  )
}
@@tests
const gui1 = async (t) => { await user.type(screen.getByPlaceholderText('Email'), t); await user.click(screen.getByRole('button')) }
test('Trạng thái chờ', async () => { render(<App />); await gui1('a@b.c'); await waitFor(() => { expect(screen.getByRole('button'), 'nút').toHaveTextContent('Đang gửi...'); expect(screen.getByRole('button'), 'nút').toBeDisabled() }, { interval: 10 }) })
test('Thành công', async () => { render(<App />); await gui1('a@b.c'); expect(await screen.findByText('Đã đăng ký a@b.c')).toBeInTheDocument(); expect(screen.getByRole('button'), 'nút').toHaveTextContent('Đăng ký') })
test('Email sai', async () => { render(<App />); await gui1('abc'); expect(await screen.findByRole('alert'), 'thông báo lỗi').toHaveTextContent('Email không hợp lệ') })
@@hints
- Hàm action có hai tham số: kết quả lần trước, rồi mới tới formData.
- Bắt lỗi bằng try/catch trong action và return { loi: e.message }.

@@lesson re-optimistic | Cập nhật lạc quan | hard | 10
@@theory
Bấm nút thích trên mạng xã hội, trái tim đỏ lên **ngay**, dù server chưa trả lời. Đó là **cập nhật lạc quan**: hiện kết quả mong đợi trước, nếu server báo lỗi thì hoàn lại.

```jsx
const [soThich, setSoThich] = useState(10)
const [tam, congTam] = useOptimistic(soThich, (hienTai, them) => hienTai + them)

const thich = () =>
  startTransition(async () => {
    congTam(1)                       // hiện 11 ngay lập tức
    const moi = await guiLenServer() // chờ thật
    setSoThich(moi)                  // chốt giá trị thật
  })
```

`tam` hiện giá trị tạm **trong lúc** transition còn chạy. Khi transition kết thúc, nó trở về `soThich` thật. Nếu server lỗi và bạn không gọi `setSoThich`, giao diện tự hoàn lại.

`startTransition` lấy từ `import { startTransition } from 'react'`.
@@task
Khung chat gửi tin qua `guiTin(chu)`, mất 150ms và ném lỗi nếu tin chứa chữ `lỗi`:

- Gửi thì tin hiện **ngay** trong `<li>`, kèm `<small>đang gửi</small>`
- Server xác nhận: chữ "đang gửi" biến mất
- Server lỗi: tin biến mất, hiện `<p role="alert">Gửi thất bại</p>`
@@starter
import { startTransition, useOptimistic, useState } from 'react'

const guiTin = async (chu) => {
  await new Promise((r) => setTimeout(r, 150))
  if (chu.includes('lỗi')) throw new Error('server lỗi')
  return { id: crypto.randomUUID(), chu }
}

export default function App() {
  const [tin, setTin] = useState([])
  const [chu, setChu] = useState('')
  const [loi, setLoi] = useState(false)

  const gui = async (e) => {
    e.preventDefault()
    const moi = await guiTin(chu)
    setTin([...tin, moi])
  }

  return (
    <div>
      <ul>
        {tin.map((t) => (
          <li key={t.id}>{t.chu}</li>
        ))}
      </ul>
      {loi && <p role="alert">Gửi thất bại</p>}
      <form onSubmit={gui}>
        <input placeholder="Nhắn tin" value={chu} onChange={(e) => setChu(e.target.value)} />
        <button>Gửi</button>
      </form>
    </div>
  )
}
@@solution
import { startTransition, useOptimistic, useState } from 'react'

const guiTin = async (chu) => {
  await new Promise((r) => setTimeout(r, 150))
  if (chu.includes('lỗi')) throw new Error('server lỗi')
  return { id: crypto.randomUUID(), chu }
}

export default function App() {
  const [tin, setTin] = useState([])
  const [chu, setChu] = useState('')
  const [loi, setLoi] = useState(false)
  const [hien, themTam] = useOptimistic(tin, (ds, chuMoi) => [
    ...ds,
    { id: 'tam', chu: chuMoi, dangGui: true },
  ])

  const gui = (e) => {
    e.preventDefault()
    setChu('')
    setLoi(false)
    startTransition(async () => {
      themTam(chu)
      try {
        const moi = await guiTin(chu)
        startTransition(() => setTin((ds) => [...ds, moi]))
      } catch {
        startTransition(() => setLoi(true))
      }
    })
  }

  return (
    <div>
      <ul>
        {hien.map((t) => (
          <li key={t.id}>
            {t.chu} {t.dangGui && <small>đang gửi</small>}
          </li>
        ))}
      </ul>
      {loi && <p role="alert">Gửi thất bại</p>}
      <form onSubmit={gui}>
        <input placeholder="Nhắn tin" value={chu} onChange={(e) => setChu(e.target.value)} />
        <button>Gửi</button>
      </form>
    </div>
  )
}
@@tests
const nhan = (t) => user.type(screen.getByPlaceholderText('Nhắn tin'), t + '{Enter}')
test('Tin hiện ngay lập tức', async () => { render(<App />); await nhan('chào'); await waitFor(() => expect(screen.getByRole('listitem'), 'tin nhắn').toHaveTextContent('chào đang gửi'), { timeout: 100, interval: 10 }) })
test('Được xác nhận sau khi server trả lời', async () => { render(<App />); await nhan('chào'); await delay(300); expect(screen.getByRole('listitem'), 'tin nhắn').toHaveTextContent(/^chào$/) })
test('Thất bại thì hoàn lại', async () => { render(<App />); await nhan('có lỗi'); expect(await screen.findByRole('alert'), 'thông báo').toHaveTextContent('Gửi thất bại'); await waitFor(() => expect(screen.queryByRole('listitem')).toBeNull()) })
test('Hai tin liên tiếp', async () => { render(<App />); await nhan('một'); await delay(250); await nhan('hai'); await delay(300); expect(screen.getAllByRole('listitem').map((x) => x.textContent.trim()), 'các tin').toEqual(['một', 'hai']) })
@@hints
- useOptimistic(tin, (ds, chuMoi) => [...ds, { id: 'tam', chu: chuMoi, dangGui: true }])
- themTam phải được gọi bên trong startTransition(async () => { ... }).
- Sau await, bọc setTin trong một startTransition nữa để hai thay đổi xuất hiện cùng lúc.

@@quiz re-5-quiz | Ôn tập: React chuyên sâu
? memo không có tác dụng khi nào?
- Props là chuỗi
+ Cha truyền xuống một arrow function tạo mới mỗi lần render
- Component không có state
- Danh sách có key
> Hàm mới có địa chỉ mới, memo so sánh thấy khác nên vẫn render. Dùng useCallback để giữ ổn định.
? Error boundary KHÔNG bắt được lỗi ở đâu?
- Trong thân component con
- Trong useMemo khi render
+ Trong hàm onClick
- Trong component cháu
> Hàm sự kiện chạy ngoài quá trình render, bạn phải tự try/catch.
? Khi nào nên dùng useMemo?
- Cho mọi biến
+ Khi phép tính thật sự nặng, hoặc cần giữ địa chỉ ổn định cho memo
- Khi giá trị là chuỗi
- Không bao giờ
> Ghi nhớ cũng tốn chi phí. Nếu phép tính nhẹ, cứ tính lại.
