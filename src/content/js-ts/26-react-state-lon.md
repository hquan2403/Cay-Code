@@unit re-4 | react | React trong thực tế | State ở quy mô lớn | jsx
@@summary
Khi ứng dụng lớn lên, truyền props qua năm tầng không còn ổn. Đây là các công cụ để tổ chức lại.
@@goals
- Gom logic cập nhật phức tạp bằng useReducer
- Chia sẻ dữ liệu bằng context
- Dùng store Zustand
- Điều hướng nhiều trang bằng React Router
@@guide
- Bắt đầu bằng useState. Chỉ đổi công cụ khi bạn thật sự thấy vướng.
- Reducer là hàm thuần: cùng đầu vào thì cùng đầu ra, không gọi API, không sửa state cũ.
@@project
Làm trang bán hàng nhỏ: danh sách sản phẩm, trang chi tiết, giỏ hàng lưu trong store, có đường dẫn riêng cho từng trang.
@@docs
- React: Tách logic vào reducer | https://react.dev/learn/extracting-state-logic-into-a-reducer
- Zustand | https://zustand.docs.pmnd.rs
- React Router | https://reactrouter.com

@@lesson re-reducer | useReducer: giỏ hàng | medium | 10
@@theory
Khi state có nhiều cách cập nhật, gom hết vào một **reducer**: hàm nhận state cũ và một hành động, trả về state mới.

```jsx
function reducer(state, action) {
  switch (action.type) {
    case 'tang': return { ...state, so: state.so + 1 }
    case 'dat': return { ...state, so: action.giaTri }
    default: return state
  }
}

const [state, dispatch] = useReducer(reducer, { so: 0 })
dispatch({ type: 'dat', giaTri: 5 })
```

Component chỉ nói **chuyện gì đã xảy ra**. Reducer quyết định state đổi thế nào. Vì reducer là hàm thuần, bạn kiểm thử nó không cần giao diện.
@@task
Viết `reducer(gio, action)` cho giỏ hàng, với `gio` là mảng `{ id, ten, soLuong }`:

- `{ type: 'them', sp: { id, ten } }`: chưa có thì thêm với `soLuong: 1`, có rồi thì tăng 1
- `{ type: 'giam', id }`: giảm 1, về 0 thì bỏ khỏi giỏ
- `{ type: 'xoaHet' }`: giỏ rỗng
- Không sửa trực tiếp `gio`

Phần giao diện đã viết sẵn.
@@starter
import { useReducer } from 'react'

function reducer(gio, action) {
  switch (action.type) {
    default:
      return gio
  }
}

const HANG = [{ id: 1, ten: 'Táo' }, { id: 2, ten: 'Cam' }]

export default function App() {
  const [gio, dispatch] = useReducer(reducer, [])
  return (
    <div>
      {HANG.map((sp) => (
        <button key={sp.id} onClick={() => dispatch({ type: 'them', sp })}>
          Thêm {sp.ten}
        </button>
      ))}
      <ul>
        {gio.map((x) => (
          <li key={x.id}>
            {x.ten} x{x.soLuong} <button onClick={() => dispatch({ type: 'giam', id: x.id })}>Bớt</button>
          </li>
        ))}
      </ul>
      <button onClick={() => dispatch({ type: 'xoaHet' })}>Xóa hết</button>
    </div>
  )
}
@@solution
import { useReducer } from 'react'

function reducer(gio, action) {
  switch (action.type) {
    case 'them':
      return gio.some((x) => x.id === action.sp.id)
        ? gio.map((x) => (x.id === action.sp.id ? { ...x, soLuong: x.soLuong + 1 } : x))
        : [...gio, { ...action.sp, soLuong: 1 }]
    case 'giam':
      return gio
        .map((x) => (x.id === action.id ? { ...x, soLuong: x.soLuong - 1 } : x))
        .filter((x) => x.soLuong > 0)
    case 'xoaHet':
      return []
    default:
      return gio
  }
}

const HANG = [{ id: 1, ten: 'Táo' }, { id: 2, ten: 'Cam' }]

export default function App() {
  const [gio, dispatch] = useReducer(reducer, [])
  return (
    <div>
      {HANG.map((sp) => (
        <button key={sp.id} onClick={() => dispatch({ type: 'them', sp })}>
          Thêm {sp.ten}
        </button>
      ))}
      <ul>
        {gio.map((x) => (
          <li key={x.id}>
            {x.ten} x{x.soLuong} <button onClick={() => dispatch({ type: 'giam', id: x.id })}>Bớt</button>
          </li>
        ))}
      </ul>
      <button onClick={() => dispatch({ type: 'xoaHet' })}>Xóa hết</button>
    </div>
  )
}
@@tests
const tao = { id: 1, ten: 'Táo' }
test('Thêm sản phẩm mới', () => { expect(reducer([], { type: 'them', sp: tao })).toEqual([{ id: 1, ten: 'Táo', soLuong: 1 }]) })
test('Thêm sản phẩm đã có', () => { expect(reducer([{ ...tao, soLuong: 2 }], { type: 'them', sp: tao })).toEqual([{ ...tao, soLuong: 3 }]) })
test('Giảm, về 0 thì bỏ', () => { expect(reducer([{ ...tao, soLuong: 2 }], { type: 'giam', id: 1 })).toEqual([{ ...tao, soLuong: 1 }]); expect(reducer([{ ...tao, soLuong: 1 }], { type: 'giam', id: 1 })).toEqual([]) })
test('Không sửa giỏ cũ', () => { const g = [{ ...tao, soLuong: 1 }]; reducer(g, { type: 'them', sp: tao }); reducer(g, { type: 'giam', id: 1 }); expect(g, 'giỏ cũ').toEqual([{ ...tao, soLuong: 1 }]) })
test('Giao diện hoạt động', async () => { render(<App />); await user.click(screen.getByRole('button', { name: 'Thêm Táo' })); await user.click(screen.getByRole('button', { name: 'Thêm Táo' })); expect(screen.getByRole('listitem'), 'dòng trong giỏ').toHaveTextContent('Táo x2'); await user.click(screen.getByRole('button', { name: 'Xóa hết' })); expect(screen.queryByRole('listitem')).toBeNull() })
@@hints
- Dùng some để biết sản phẩm đã có chưa, rồi map để tăng số lượng.
- Với giam: map để trừ 1, sau đó filter bỏ những món có soLuong bằng 0.

@@lesson re-context | Context: chủ đề sáng tối | medium | 8
@@theory
**Context** đưa dữ liệu tới mọi component con mà không phải truyền qua từng tầng:

```jsx
const NgonNgu = createContext('vi')

<NgonNgu value="en">
  <Trang />
</NgonNgu>

// ở bất kỳ đâu bên trong
const nn = useContext(NgonNgu)
```

Từ React 19, viết thẳng `<NgonNgu value={...}>`. Trong code cũ bạn sẽ gặp `<NgonNgu.Provider value={...}>`.

Mẫu hay dùng: gói context, state và một custom hook vào chung, để nơi dùng chỉ cần gọi `useTheme()`.

Khi giá trị context đổi, **mọi** component đang đọc nó đều render lại. Vì vậy context hợp với dữ liệu ít đổi: giao diện, ngôn ngữ, người đăng nhập.
@@task
1. Viết `ThemeProvider({ children })` giữ state `theme`, ban đầu `'light'`, và cung cấp `{ theme, doi }`, trong đó `doi()` đổi qua lại giữa `'light'` và `'dark'`
2. Viết hook `useTheme()` đọc context. Nếu gọi ngoài `ThemeProvider`, ném lỗi `'useTheme phải nằm trong ThemeProvider'`

`Trang` và `Nut` đã viết sẵn.
@@starter
import { createContext, useContext, useState } from 'react'

const ThemeContext = createContext(null)

function ThemeProvider({ children }) {
  return children
}

function useTheme() {
  return { theme: 'light', doi: () => {} }
}

function Nut() {
  const { theme, doi } = useTheme()
  return <button onClick={doi}>{theme === 'light' ? 'Bật tối' : 'Bật sáng'}</button>
}

function Trang() {
  const { theme } = useTheme()
  return (
    <main className={theme}>
      <p>Giao diện: {theme}</p>
      <Nut />
    </main>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <Trang />
    </ThemeProvider>
  )
}
@@solution
import { createContext, useContext, useState } from 'react'

const ThemeContext = createContext(null)

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light')
  const doi = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))
  return <ThemeContext value={{ theme, doi }}>{children}</ThemeContext>
}

function useTheme() {
  const gt = useContext(ThemeContext)
  if (!gt) throw new Error('useTheme phải nằm trong ThemeProvider')
  return gt
}

function Nut() {
  const { theme, doi } = useTheme()
  return <button onClick={doi}>{theme === 'light' ? 'Bật tối' : 'Bật sáng'}</button>
}

function Trang() {
  const { theme } = useTheme()
  return (
    <main className={theme}>
      <p>Giao diện: {theme}</p>
      <Nut />
    </main>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <Trang />
    </ThemeProvider>
  )
}
@@tests
test('Ban đầu là sáng', () => { render(<App />); expect(screen.getByText('Giao diện: light')).toBeInTheDocument() })
test('Bấm nút thì đổi ở mọi nơi', async () => { render(<App />); await user.click(screen.getByRole('button')); expect(screen.getByRole('main').className, 'class của main').toBe('dark'); expect(screen.getByRole('button'), 'nút').toHaveTextContent('Bật sáng') })
test('Bấm hai lần thì về như cũ', async () => { render(<App />); await user.click(screen.getByRole('button')); await user.click(screen.getByRole('button')); expect(screen.getByText('Giao diện: light')).toBeInTheDocument() })
test('Báo lỗi khi thiếu Provider', () => { let loi; class Bat extends React.Component { state = {}; static getDerivedStateFromError(e) { loi = e.message; return { e } } render() { return this.state.e ? null : this.props.children } } render(<Bat><Nut /></Bat>); expect(loi, 'lỗi ném ra').toBe('useTheme phải nằm trong ThemeProvider') })
@@hints
- ThemeProvider trả về <ThemeContext value={{ theme, doi }}>{children}</ThemeContext>
- createContext(null) nghĩa là không có Provider thì useContext trả về null.

@@lesson re-zustand | Store với Zustand | medium | 8
@@theory
Zustand là thư viện quản lý state phổ biến vì rất gọn. Store nằm **ngoài** cây component, nơi nào cần thì đọc:

```jsx
import { create } from 'zustand'

const useDem = create((set, get) => ({
  so: 0,
  tang: () => set((s) => ({ so: s.so + 1 })),
  dat: (n) => set({ so: n }),
}))

function Hien() {
  const so = useDem((s) => s.so)
  return <p>{so}</p>
}
```

- `set` nhận phần thay đổi, tự gộp với phần còn lại ở tầng đầu
- Hàm chọn `(s) => s.so` khiến component chỉ render lại khi `so` đổi. Đây là lợi thế lớn so với context.

Trang bạn đang dùng cũng lưu tiến độ học bằng Zustand.
@@task
Viết store `useYeuThich`:

- `ids`: mảng id, ban đầu rỗng
- `dao(id)`: có rồi thì bỏ ra, chưa có thì thêm vào

Hoàn thành hai component:

- `Phim({ id, ten })`: nút có chữ `Thích <tên>` hoặc `Bỏ thích <tên>`
- `DauTrang`: hiện `<p>Yêu thích: <số lượng></p>`
@@starter
import { create } from 'zustand'

const useYeuThich = create((set) => ({
  ids: [],
  dao: (id) => {},
}))

function DauTrang() {
  return <p>Yêu thích: 0</p>
}

function Phim({ id, ten }) {
  return <button>Thích {ten}</button>
}

export default function App() {
  return (
    <div>
      <DauTrang />
      <Phim id={1} ten="Mắt Biếc" />
      <Phim id={2} ten="Bố Già" />
    </div>
  )
}
@@solution
import { create } from 'zustand'

const useYeuThich = create((set) => ({
  ids: [],
  dao: (id) =>
    set((s) => ({
      ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id],
    })),
}))

function DauTrang() {
  const soLuong = useYeuThich((s) => s.ids.length)
  return <p>Yêu thích: {soLuong}</p>
}

function Phim({ id, ten }) {
  const thich = useYeuThich((s) => s.ids.includes(id))
  const dao = useYeuThich((s) => s.dao)
  return <button onClick={() => dao(id)}>{thich ? 'Bỏ thích' : 'Thích'} {ten}</button>
}

export default function App() {
  return (
    <div>
      <DauTrang />
      <Phim id={1} ten="Mắt Biếc" />
      <Phim id={2} ten="Bố Già" />
    </div>
  )
}
@@tests
const lamMoi = () => useYeuThich.setState({ ids: [] })
test('Thích một phim', async () => { lamMoi(); render(<App />); await user.click(screen.getByRole('button', { name: 'Thích Mắt Biếc' })); expect(screen.getByText('Yêu thích: 1')).toBeInTheDocument(); expect(screen.getByRole('button', { name: 'Bỏ thích Mắt Biếc' })).toBeInTheDocument() })
test('Bỏ thích', async () => { lamMoi(); render(<App />); await user.click(screen.getByRole('button', { name: 'Thích Bố Già' })); await user.click(screen.getByRole('button', { name: 'Bỏ thích Bố Già' })); expect(screen.getByText('Yêu thích: 0')).toBeInTheDocument() })
test('Store dùng được ngoài component', () => { lamMoi(); useYeuThich.getState().dao(9); useYeuThich.getState().dao(8); useYeuThich.getState().dao(9); expect(useYeuThich.getState().ids).toEqual([8]) })
@@hints
- set nhận hàm: set((s) => ({ ids: ... })). Nhớ ngoặc tròn quanh object.
- Trong Phim, chọn đúng thứ cần: useYeuThich((s) => s.ids.includes(id))

@@lesson re-router | Nhiều trang với React Router | medium | 9
@@theory
React Router ánh xạ đường dẫn sang component, chuyển trang không tải lại:

```jsx
<Routes>
  <Route path="/" element={<Trang1 />} />
  <Route path="/phim/:id" element={<ChiTiet />} />
  <Route path="*" element={<KhongThay />} />
</Routes>
```

- `<Link to="/phim/1">`: liên kết, thay cho thẻ `<a>`
- `useParams()`: đọc tham số, luôn là **chuỗi**
- `useNavigate()`: chuyển trang bằng code
- `path="*"`: mọi đường dẫn còn lại

Ứng dụng thật bọc ngoài cùng bằng `<BrowserRouter>`. Trong khung xem trước này ta dùng `<MemoryRouter>`, hoạt động giống hệt nhưng không đụng tới thanh địa chỉ.
@@task
Hoàn thành ba trang:

- `/`: `DanhSach`, mỗi phim là một `<Link>` tới `/phim/<id>`
- `/phim/:id`: `ChiTiet`, hiện tên phim trong `<h2>` và `<Link to="/">Về danh sách</Link>`. Id không tồn tại thì hiện `<p>Không có phim này</p>`
- Đường dẫn khác: `<p>404</p>`
@@starter
import { Link, MemoryRouter, Route, Routes, useParams } from 'react-router'

const PHIM = [{ id: 1, ten: 'Mắt Biếc' }, { id: 2, ten: 'Bố Già' }]

function DanhSach() {
  return (
    <ul>
      {PHIM.map((p) => (
        <li key={p.id}>{p.ten}</li>
      ))}
    </ul>
  )
}

function ChiTiet() {
  return <h2></h2>
}

function CacTrang() {
  return (
    <Routes>
      <Route path="/" element={<DanhSach />} />
    </Routes>
  )
}

export default function App() {
  return (
    <MemoryRouter>
      <CacTrang />
    </MemoryRouter>
  )
}
@@solution
import { Link, MemoryRouter, Route, Routes, useParams } from 'react-router'

const PHIM = [{ id: 1, ten: 'Mắt Biếc' }, { id: 2, ten: 'Bố Già' }]

function DanhSach() {
  return (
    <ul>
      {PHIM.map((p) => (
        <li key={p.id}>
          <Link to={`/phim/${p.id}`}>{p.ten}</Link>
        </li>
      ))}
    </ul>
  )
}

function ChiTiet() {
  const { id } = useParams()
  const phim = PHIM.find((p) => p.id === Number(id))
  if (!phim) return <p>Không có phim này</p>
  return (
    <div>
      <h2>{phim.ten}</h2>
      <Link to="/">Về danh sách</Link>
    </div>
  )
}

function CacTrang() {
  return (
    <Routes>
      <Route path="/" element={<DanhSach />} />
      <Route path="/phim/:id" element={<ChiTiet />} />
      <Route path="*" element={<p>404</p>} />
    </Routes>
  )
}

export default function App() {
  return (
    <MemoryRouter>
      <CacTrang />
    </MemoryRouter>
  )
}
@@tests
import { MemoryRouter as MR } from 'react-router'
const mo = (url) => render(<MR initialEntries={[url]}><CacTrang /></MR>)
test('Từ danh sách sang chi tiết', async () => { render(<App />); await user.click(screen.getByRole('link', { name: 'Bố Già' })); expect(await screen.findByRole('heading'), 'tiêu đề').toHaveTextContent('Bố Già') })
test('Quay về danh sách', async () => { mo('/phim/1'); await user.click(screen.getByRole('link', { name: 'Về danh sách' })); expect(await screen.findByRole('link', { name: 'Mắt Biếc' })).toBeInTheDocument() })
test('Phim không tồn tại', () => { mo('/phim/99'); expect(screen.getByText('Không có phim này')).toBeInTheDocument() })
test('Đường dẫn lạ', () => { mo('/abc/xyz'); expect(screen.getByText('404')).toBeInTheDocument() })
@@hints
- useParams trả về chuỗi: đổi sang số bằng Number(id) trước khi so sánh.
- Route bắt mọi đường dẫn còn lại là path="*"

@@quiz re-4-quiz | Ôn tập: State lớn
? Reducer được phép làm gì?
- Gọi API
- Sửa trực tiếp state cũ
+ Tính và trả về state mới
- Gọi dispatch khác
> Reducer là hàm thuần. Gọi API đặt trong hàm sự kiện hoặc effect.
? Dữ liệu nào hợp với context nhất?
- Vị trí con trỏ chuột, đổi liên tục
+ Ngôn ngữ đang chọn
- Chữ đang gõ trong một ô nhập
- Danh sách 10.000 dòng cập nhật mỗi giây
> Context đổi thì mọi nơi đọc nó đều render lại, nên hợp với dữ liệu ít thay đổi.
? Vì sao nên viết useStore((s) => s.ten) thay cho useStore()?
- Ngắn hơn
+ Component chỉ render lại khi ten đổi
- useStore() bị lỗi
- Để TypeScript hoạt động
> Hàm chọn cho store biết component quan tâm tới phần nào.
