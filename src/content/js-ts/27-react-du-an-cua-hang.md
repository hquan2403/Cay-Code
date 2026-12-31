@@unit da-cua-hang | react | Dự án thực tế | Cửa hàng trực tuyến | jsx
@@summary
Trang bán hàng đủ luồng: xem sản phẩm lấy từ API, tìm kiếm, trang chi tiết, giỏ hàng và đặt hàng. Dạng dự án hay gặp nhất trong hồ sơ xin việc frontend.
@@brief
- Danh sách sản phẩm tải từ API, có trạng thái tải và lỗi
- Tìm không cần gõ dấu, lọc, sắp xếp
- Trang chi tiết có đường dẫn riêng
- Giỏ hàng dùng chung mọi trang, tải lại không mất
- Đặt hàng, hiện lỗi từ server
@@goals
- Xử lý đủ ba trạng thái của một lần gọi API
- Phân biệt state với giá trị tính ra được
- Tổ chức state dùng chung bằng reducer và context
- Làm form gửi lên server mà không gửi trùng
@@guide
- Server đã có sẵn trong khung xem trước. fetch('/api/products') trả về dữ liệu thật từ một app Express nhỏ.
- Xong bước nào hãy tự dùng thử như khách hàng. Bấm nhanh, bấm hai lần, gõ sai.
@@project
Thêm mã giảm giá, trang yêu thích, và viết lại toàn bộ bằng TypeScript.
@@docs
- React: Chọn cấu trúc state | https://react.dev/learn/choosing-the-state-structure
- React Router | https://reactrouter.com

@@lesson ch-tai | Bước 1: Tải và hiện sản phẩm | medium | 15
@@theory
Một lần gọi API luôn có ba khả năng: **đang chờ**, **thất bại**, **có dữ liệu**. Người mới thường chỉ làm trường hợp thứ ba, và người dùng nhìn trang trắng khi mạng chậm.

```jsx
if (loi) return <p role="alert">{loi}</p>
if (!sanPham) return <p>Đang tải...</p>
return <DanhSach ... />
```

`fetch` có một cái bẫy: mã 404 hay 500 **không** làm nó ném lỗi. Bạn phải tự kiểm tra:

```js
const res = await fetch('/api/products')
if (!res.ok) throw new Error('Lỗi ' + res.status)
```

API trả về mảng sản phẩm, mỗi cái có dạng:

```json
{ "id": 1, "name": "Bàn phím cơ", "price": 890000, "category": "Phụ kiện", "stock": 5, "description": "..." }
```
@@task
- Gọi `GET /api/products` khi mở trang
- Đang tải: hiện `Đang tải...`
- Lỗi mạng hoặc mã lỗi: hiện `<p role="alert">Không tải được sản phẩm</p>`
- Có dữ liệu: mỗi sản phẩm là `<article aria-label="<tên>">`, trong có `<h3>` ghi tên và giá dạng `890.000 ₫`. Hết hàng (`stock` bằng 0) thì hiện thêm chữ `Hết hàng`
@@server
import express from 'express'

const app = express()
app.use(express.json())

const products = [
  { id: 1, name: 'Bàn phím cơ', price: 890000, category: 'Phụ kiện', stock: 5, description: 'Gõ êm, đèn nền, cắm là chạy.' },
  { id: 2, name: 'Chuột không dây', price: 350000, category: 'Phụ kiện', stock: 2, description: 'Pin sáu tháng, vừa tay.' },
  { id: 3, name: 'Màn hình 27 inch', price: 4990000, category: 'Màn hình', stock: 3, description: 'Độ phân giải 2K, viền mỏng.' },
  { id: 4, name: 'Tai nghe chống ồn', price: 1590000, category: 'Âm thanh', stock: 0, description: 'Yên tĩnh giữa quán cà phê.' },
  { id: 5, name: 'Loa để bàn', price: 720000, category: 'Âm thanh', stock: 4, description: 'Nhỏ gọn, tiếng ấm.' },
  { id: 6, name: 'Đèn bàn', price: 290000, category: 'Phụ kiện', stock: 9, description: 'Ba mức sáng, dịu mắt.' },
]
const orders = []

app.get('/api/products', (req, res) => res.json(products))

app.post('/api/orders', (req, res) => {
  const { name, phone, items } = req.body ?? {}
  if (!name?.trim()) return res.status(400).json({ error: 'Thiếu họ tên' })
  if (!/^0\d{9}$/.test(phone ?? '')) return res.status(400).json({ error: 'Số điện thoại phải có 10 số, bắt đầu bằng 0' })
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Giỏ hàng trống' })
  let total = 0
  for (const { id, qty } of items) {
    const p = products.find((x) => x.id === id)
    if (!p || !(qty > 0) || qty > p.stock) return res.status(409).json({ error: `Không đủ hàng: ${p?.name ?? id}` })
    total += p.price * qty
  }
  const order = { id: orders.length + 1, name, phone, items, total }
  orders.push(order)
  res.status(201).json({ id: order.id, total })
})

app.listen(3000)
@@starter
import { useEffect, useState } from 'react'

const tien = (n) => n.toLocaleString('vi-VN') + ' ₫'

export default function App() {
  return (
    <main>
      <h1>Góc Làm Việc</h1>
    </main>
  )
}
@@solution
import { useEffect, useState } from 'react'

const tien = (n) => n.toLocaleString('vi-VN') + ' ₫'

function useSanPham() {
  const [sanPham, setSanPham] = useState(null)
  const [loi, setLoi] = useState('')
  useEffect(() => {
    let conDung = true
    fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error('Lỗi ' + res.status)
        return res.json()
      })
      .then((ds) => conDung && setSanPham(ds))
      .catch(() => conDung && setLoi('Không tải được sản phẩm'))
    return () => {
      conDung = false
    }
  }, [])
  return { sanPham, loi }
}

function TheSanPham({ sp }) {
  return (
    <article aria-label={sp.name} className="card">
      <h3>{sp.name}</h3>
      <p>{tien(sp.price)}</p>
      {sp.stock === 0 && <p className="error">Hết hàng</p>}
    </article>
  )
}

function TrangChu({ sanPham }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
      {sanPham.map((sp) => (
        <TheSanPham key={sp.id} sp={sp} />
      ))}
    </div>
  )
}

export default function App() {
  const { sanPham, loi } = useSanPham()
  return (
    <main>
      <h1>Góc Làm Việc</h1>
      {loi ? <p role="alert">{loi}</p> : !sanPham ? <p>Đang tải...</p> : <TrangChu sanPham={sanPham} />}
    </main>
  )
}
@@tests
const moTrang = async () => { const r = render(<App />); await screen.findAllByRole('article'); return r }
const tenSp = () => screen.queryAllByRole('article').map((x) => x.getAttribute('aria-label'))
const the = (t) => within(screen.getByRole('article', { name: t }))
test('Hiện chữ đang tải', async () => { render(<App />); expect(screen.getByText('Đang tải...')).toBeInTheDocument(); await screen.findAllByRole('article'); expect(screen.queryByText('Đang tải...')).toBeNull() })
test('Hiện đủ sản phẩm', async () => { await moTrang(); expect(tenSp().length, 'số sản phẩm').toBe(6); expect(the('Bàn phím cơ').getByRole('heading'), 'tên').toHaveTextContent('Bàn phím cơ'); expect(screen.getByRole('article', { name: 'Bàn phím cơ' }), 'thẻ sản phẩm').toHaveTextContent('890.000 ₫') })
test('Đánh dấu hết hàng', async () => { await moTrang(); expect(screen.getByRole('article', { name: 'Tai nghe chống ồn' }), 'tai nghe').toHaveTextContent('Hết hàng'); expect(the('Đèn bàn').queryByText('Hết hàng'), 'chữ Hết hàng ở đèn bàn').toBeNull() })
test('Server báo lỗi 500', async () => { window.fetch = async () => new Response('{}', { status: 500 }); render(<App />); expect(await screen.findByRole('alert'), 'thông báo').toHaveTextContent('Không tải được sản phẩm') })
test('Mất mạng', async () => { window.fetch = async () => { throw new TypeError('Failed to fetch') }; render(<App />); expect(await screen.findByRole('alert'), 'thông báo').toHaveTextContent('Không tải được sản phẩm') })
@@hints
- Hai state: sanPham bắt đầu là null (chưa có), loi bắt đầu là chuỗi rỗng.
- Trong effect: fetch rồi kiểm tra res.ok, không ổn thì throw để rơi xuống catch cùng chỗ với lỗi mạng.
- Tách phần gọi API thành hook useSanPham() cho App gọn lại.

@@lesson ch-loc | Bước 2: Tìm, lọc, sắp xếp | hard | 20
@@theory
Có ba điều khiển: ô tìm, danh mục, cách sắp xếp. Bạn cần **ba state**, không phải bốn. Danh sách kết quả tính được từ ba thứ đó cộng với `sanPham`, nên tính lại lúc render:

```js
const hien = sanPham.filter(...).sort(...)
```

Nếu cất `hien` vào state, bạn phải nhớ cập nhật nó ở mọi chỗ, và sớm muộn cũng quên.

**Tìm không dấu.** Người dùng gõ `ban phim` vẫn phải ra "Bàn phím". Đưa cả hai về dạng không dấu rồi mới so:

```js
const boDau = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
```

**sort sửa mảng gốc.** `filter` đã trả về mảng mới nên sort sau filter là an toàn. Sort thẳng trên `sanPham` là sửa state, lỗi rất khó tìm.
@@task
- Ô `placeholder="Tìm sản phẩm"`: lọc theo tên, không phân biệt hoa thường và dấu
- `<select aria-label="Danh mục">`: `Tất cả` và các danh mục **lấy từ dữ liệu**, không trùng lặp
- `<select aria-label="Sắp xếp">`: `Mặc định`, `Giá tăng dần`, `Giá giảm dần`
- Không có kết quả thì hiện `Không tìm thấy sản phẩm nào`
@@solution
import { useEffect, useState } from 'react'

const tien = (n) => n.toLocaleString('vi-VN') + ' ₫'

const boDau = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')

function useSanPham() {
  const [sanPham, setSanPham] = useState(null)
  const [loi, setLoi] = useState('')
  useEffect(() => {
    let conDung = true
    fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error('Lỗi ' + res.status)
        return res.json()
      })
      .then((ds) => conDung && setSanPham(ds))
      .catch(() => conDung && setLoi('Không tải được sản phẩm'))
    return () => {
      conDung = false
    }
  }, [])
  return { sanPham, loi }
}

function TheSanPham({ sp }) {
  return (
    <article aria-label={sp.name} className="card">
      <h3>{sp.name}</h3>
      <p>{tien(sp.price)}</p>
      {sp.stock === 0 && <p className="error">Hết hàng</p>}
    </article>
  )
}

const CACH_XEP = {
  'Mặc định': () => 0,
  'Giá tăng dần': (a, b) => a.price - b.price,
  'Giá giảm dần': (a, b) => b.price - a.price,
}

function TrangChu({ sanPham }) {
  const [tim, setTim] = useState('')
  const [danhMuc, setDanhMuc] = useState('Tất cả')
  const [xep, setXep] = useState('Mặc định')

  const cacDanhMuc = ['Tất cả', ...new Set(sanPham.map((sp) => sp.category))]
  const hien = sanPham
    .filter((sp) => boDau(sp.name).includes(boDau(tim.trim())))
    .filter((sp) => danhMuc === 'Tất cả' || sp.category === danhMuc)
    .sort(CACH_XEP[xep])

  return (
    <>
      <p>
        <input placeholder="Tìm sản phẩm" value={tim} onChange={(e) => setTim(e.target.value)} />
        <select aria-label="Danh mục" value={danhMuc} onChange={(e) => setDanhMuc(e.target.value)}>
          {cacDanhMuc.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select aria-label="Sắp xếp" value={xep} onChange={(e) => setXep(e.target.value)}>
          {Object.keys(CACH_XEP).map((x) => <option key={x}>{x}</option>)}
        </select>
      </p>
      {!hien.length && <p>Không tìm thấy sản phẩm nào</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
        {hien.map((sp) => (
          <TheSanPham key={sp.id} sp={sp} />
        ))}
      </div>
    </>
  )
}

export default function App() {
  const { sanPham, loi } = useSanPham()
  return (
    <main>
      <h1>Góc Làm Việc</h1>
      {loi ? <p role="alert">{loi}</p> : !sanPham ? <p>Đang tải...</p> : <TrangChu sanPham={sanPham} />}
    </main>
  )
}
@@tests
const tim = (x) => user.type(screen.getByPlaceholderText('Tìm sản phẩm'), x)
const chon = (nhan, x) => user.selectOptions(screen.getByLabelText(nhan), x)
test('Tìm không cần gõ dấu', async () => { await moTrang(); await tim('BAN PHIM'); expect(tenSp(), 'sản phẩm hiện ra').toEqual(['Bàn phím cơ']) })
test('Chữ đ cũng tìm được', async () => { await moTrang(); await tim('den'); expect(tenSp(), 'sản phẩm hiện ra').toEqual(['Đèn bàn']) })
test('Danh mục lấy từ dữ liệu', async () => { await moTrang(); expect(within(screen.getByLabelText('Danh mục')).getAllByRole('option').map((x) => x.textContent), 'các lựa chọn').toEqual(['Tất cả', 'Phụ kiện', 'Màn hình', 'Âm thanh']); await chon('Danh mục', 'Âm thanh'); expect(tenSp(), 'sản phẩm Âm thanh').toEqual(['Tai nghe chống ồn', 'Loa để bàn']) })
test('Sắp xếp rồi trở về mặc định', async () => { await moTrang(); await chon('Sắp xếp', 'Giá tăng dần'); expect(tenSp()[0], 'rẻ nhất').toBe('Đèn bàn'); await chon('Sắp xếp', 'Giá giảm dần'); expect(tenSp()[0], 'đắt nhất').toBe('Màn hình 27 inch'); await chon('Sắp xếp', 'Mặc định'); expect(tenSp()[0], 'đầu tiên khi mặc định').toBe('Bàn phím cơ') })
test('Kết hợp nhiều điều kiện, không có kết quả', async () => { await moTrang(); await chon('Danh mục', 'Phụ kiện'); await tim('loa'); expect(tenSp(), 'sản phẩm hiện ra').toEqual([]); expect(screen.getByText('Không tìm thấy sản phẩm nào')).toBeInTheDocument() })
@@hints
- Danh mục không trùng: ['Tất cả', ...new Set(sanPham.map((sp) => sp.category))]
- Đặt các hàm so sánh trong một object có khóa là tên hiển thị, khỏi cần if.
- Lọc trước, sort sau. filter tạo mảng mới nên sort không đụng tới dữ liệu gốc.

@@lesson ch-trang | Bước 3: Trang chi tiết | medium | 15
@@theory
Mỗi sản phẩm cần một đường dẫn riêng để chia sẻ và để nút quay lại của trình duyệt hoạt động. Đó là việc của React Router.

Dữ liệu đã tải ở `App`, trang chi tiết chỉ cần tìm trong đó theo `id`. Nhớ rằng `useParams()` trả về **chuỗi**.

Đặt `<MemoryRouter>` ở `App`, và gọi API **bên ngoài** `<Routes>`. Nhờ vậy chuyển trang không phải tải lại dữ liệu.

Trong sản phẩm thật bạn dùng `<BrowserRouter>`, phần còn lại y hệt.
@@task
- Tên sản phẩm trong danh sách là `<Link>` tới `/san-pham/<id>`
- Trang chi tiết có `<h2>` ghi tên, giá, `description`, và link `Về cửa hàng` tới `/`
- `id` không tồn tại thì hiện `Không có sản phẩm này` và vẫn có link `Về cửa hàng`

Danh sách và phần tìm, lọc giữ nguyên ở trang `/`.
@@solution
import { useEffect, useState } from 'react'
import { Link, MemoryRouter, Route, Routes, useParams } from 'react-router'

const tien = (n) => n.toLocaleString('vi-VN') + ' ₫'

const boDau = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')

function useSanPham() {
  const [sanPham, setSanPham] = useState(null)
  const [loi, setLoi] = useState('')
  useEffect(() => {
    let conDung = true
    fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error('Lỗi ' + res.status)
        return res.json()
      })
      .then((ds) => conDung && setSanPham(ds))
      .catch(() => conDung && setLoi('Không tải được sản phẩm'))
    return () => {
      conDung = false
    }
  }, [])
  return { sanPham, loi }
}

function TheSanPham({ sp }) {
  return (
    <article aria-label={sp.name} className="card">
      <h3>
        <Link to={`/san-pham/${sp.id}`}>{sp.name}</Link>
      </h3>
      <p>{tien(sp.price)}</p>
      {sp.stock === 0 && <p className="error">Hết hàng</p>}
    </article>
  )
}

const CACH_XEP = {
  'Mặc định': () => 0,
  'Giá tăng dần': (a, b) => a.price - b.price,
  'Giá giảm dần': (a, b) => b.price - a.price,
}

function TrangChu({ sanPham }) {
  const [tim, setTim] = useState('')
  const [danhMuc, setDanhMuc] = useState('Tất cả')
  const [xep, setXep] = useState('Mặc định')

  const cacDanhMuc = ['Tất cả', ...new Set(sanPham.map((sp) => sp.category))]
  const hien = sanPham
    .filter((sp) => boDau(sp.name).includes(boDau(tim.trim())))
    .filter((sp) => danhMuc === 'Tất cả' || sp.category === danhMuc)
    .sort(CACH_XEP[xep])

  return (
    <>
      <p>
        <input placeholder="Tìm sản phẩm" value={tim} onChange={(e) => setTim(e.target.value)} />
        <select aria-label="Danh mục" value={danhMuc} onChange={(e) => setDanhMuc(e.target.value)}>
          {cacDanhMuc.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select aria-label="Sắp xếp" value={xep} onChange={(e) => setXep(e.target.value)}>
          {Object.keys(CACH_XEP).map((x) => <option key={x}>{x}</option>)}
        </select>
      </p>
      {!hien.length && <p>Không tìm thấy sản phẩm nào</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
        {hien.map((sp) => (
          <TheSanPham key={sp.id} sp={sp} />
        ))}
      </div>
    </>
  )
}

function ChiTiet({ sanPham }) {
  const { id } = useParams()
  const sp = sanPham.find((x) => x.id === Number(id))
  return (
    <>
      {sp ? (
        <div className="card">
          <h2>{sp.name}</h2>
          <p>{tien(sp.price)}</p>
          <p>{sp.description}</p>
        </div>
      ) : (
        <p>Không có sản phẩm này</p>
      )}
      <Link to="/">Về cửa hàng</Link>
    </>
  )
}

function CacTrang() {
  const { sanPham, loi } = useSanPham()
  if (loi) return <p role="alert">{loi}</p>
  if (!sanPham) return <p>Đang tải...</p>
  return (
    <Routes>
      <Route path="/" element={<TrangChu sanPham={sanPham} />} />
      <Route path="/san-pham/:id" element={<ChiTiet sanPham={sanPham} />} />
    </Routes>
  )
}

export default function App({ duongDan = '/' }) {
  return (
    <MemoryRouter initialEntries={[duongDan]}>
      <main>
        <h1>Góc Làm Việc</h1>
        <CacTrang />
      </main>
    </MemoryRouter>
  )
}
@@tests
const link = (t) => user.click(screen.getByRole('link', { name: t }))
test('Sang trang chi tiết', async () => { await moTrang(); await link('Loa để bàn'); expect(screen.getByRole('heading', { level: 2 }), 'tiêu đề').toHaveTextContent('Loa để bàn'); expect(screen.getByText('Nhỏ gọn, tiếng ấm.')).toBeInTheDocument(); expect(screen.queryAllByRole('article').length, 'số thẻ sản phẩm còn hiện').toBe(0) })
test('Quay về không phải tải lại', async () => { await moTrang(); let lan = 0; const cu = window.fetch; window.fetch = (...a) => (lan++, cu(...a)); await link('Loa để bàn'); await link('Về cửa hàng'); expect(tenSp().length, 'số sản phẩm').toBe(6); expect(lan, 'số lần gọi API thêm').toBe(0) })
test('Sản phẩm không tồn tại', async () => { render(<App duongDan="/san-pham/99" />); expect(await screen.findByText('Không có sản phẩm này')).toBeInTheDocument(); expect(screen.getByRole('link', { name: 'Về cửa hàng' })).toBeInTheDocument() })
@@hints
- App nhận prop duongDan (mặc định '/') và truyền vào MemoryRouter: initialEntries={[duongDan]}. Bài chấm dùng nó để mở thẳng một trang.
- Gọi useSanPham() ở component bọc ngoài Routes, rồi truyền sanPham xuống từng trang.
- sanPham.find((x) => x.id === Number(id))

@@lesson ch-gio | Bước 4: Giỏ hàng | hard | 30
@@theory
Giỏ hàng cần ở khắp nơi: nút thêm ở danh sách và trang chi tiết, số lượng ở đầu trang, danh sách ở trang giỏ. Truyền props qua từng tầng sẽ rất mệt, nên dùng **context**. Có nhiều kiểu thay đổi, nên dùng **reducer**.

Lưu gì trong giỏ? Chỉ `{ id: số lượng }`:

```js
{ 1: 2, 5: 1 }  // 2 bàn phím, 1 loa
```

Đừng chép tên và giá vào giỏ. Giá có thể đổi, và hai bản sao rồi sẽ lệch nhau. Lúc hiển thị thì tra ngược từ `sanPham`.

Reducer cũng là nơi giữ luật: không vượt quá tồn kho, về 0 thì xóa khỏi giỏ.
@@task
- Nút `Thêm vào giỏ` ở danh sách và trang chi tiết. Hết hàng, hoặc đã lấy hết tồn kho thì nút bị vô hiệu hóa
- Đầu mọi trang có link `Giỏ hàng (3)` tới `/gio-hang`, số trong ngoặc là tổng số lượng
- Trang giỏ hàng: mỗi món là `<li>` có tên, số lượng dạng `x 2`, hai nút `aria-label="Bớt <tên>"` và `aria-label="Thêm <tên>"`. Bớt về 0 thì món đó biến mất
- `<p>` ghi `Tổng: 2.130.000 ₫`. Giỏ trống thì hiện `Giỏ hàng trống`
- Lưu vào `localStorage` khóa `gio`
@@solution
import { createContext, useContext, useEffect, useReducer, useState } from 'react'
import { Link, MemoryRouter, Route, Routes, useParams } from 'react-router'

const tien = (n) => n.toLocaleString('vi-VN') + ' ₫'

const boDau = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')

function useSanPham() {
  const [sanPham, setSanPham] = useState(null)
  const [loi, setLoi] = useState('')
  useEffect(() => {
    let conDung = true
    fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error('Lỗi ' + res.status)
        return res.json()
      })
      .then((ds) => conDung && setSanPham(ds))
      .catch(() => conDung && setLoi('Không tải được sản phẩm'))
    return () => {
      conDung = false
    }
  }, [])
  return { sanPham, loi }
}

const GioContext = createContext(null)
const useGio = () => useContext(GioContext)

function gioReducer(gio, { type, sp }) {
  const { [sp?.id]: co = 0, ...conLai } = gio
  switch (type) {
    case 'them':
      return co < sp.stock ? { ...gio, [sp.id]: co + 1 } : gio
    case 'bot':
      return co > 1 ? { ...gio, [sp.id]: co - 1 } : conLai
    case 'xoaHet':
      return {}
    default:
      return gio
  }
}

function GioProvider({ children }) {
  const [gio, dispatch] = useReducer(gioReducer, null, () => JSON.parse(localStorage.getItem('gio') ?? '{}'))
  useEffect(() => {
    localStorage.setItem('gio', JSON.stringify(gio))
  }, [gio])
  return <GioContext value={{ gio, dispatch }}>{children}</GioContext>
}

function NutThem({ sp }) {
  const { gio, dispatch } = useGio()
  return (
    <button disabled={(gio[sp.id] ?? 0) >= sp.stock} onClick={() => dispatch({ type: 'them', sp })}>
      Thêm vào giỏ
    </button>
  )
}

function TheSanPham({ sp }) {
  return (
    <article aria-label={sp.name} className="card">
      <h3>
        <Link to={`/san-pham/${sp.id}`}>{sp.name}</Link>
      </h3>
      <p>{tien(sp.price)}</p>
      {sp.stock === 0 && <p className="error">Hết hàng</p>}
      <NutThem sp={sp} />
    </article>
  )
}

const CACH_XEP = {
  'Mặc định': () => 0,
  'Giá tăng dần': (a, b) => a.price - b.price,
  'Giá giảm dần': (a, b) => b.price - a.price,
}

function TrangChu({ sanPham }) {
  const [tim, setTim] = useState('')
  const [danhMuc, setDanhMuc] = useState('Tất cả')
  const [xep, setXep] = useState('Mặc định')

  const cacDanhMuc = ['Tất cả', ...new Set(sanPham.map((sp) => sp.category))]
  const hien = sanPham
    .filter((sp) => boDau(sp.name).includes(boDau(tim.trim())))
    .filter((sp) => danhMuc === 'Tất cả' || sp.category === danhMuc)
    .sort(CACH_XEP[xep])

  return (
    <>
      <p>
        <input placeholder="Tìm sản phẩm" value={tim} onChange={(e) => setTim(e.target.value)} />
        <select aria-label="Danh mục" value={danhMuc} onChange={(e) => setDanhMuc(e.target.value)}>
          {cacDanhMuc.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select aria-label="Sắp xếp" value={xep} onChange={(e) => setXep(e.target.value)}>
          {Object.keys(CACH_XEP).map((x) => <option key={x}>{x}</option>)}
        </select>
      </p>
      {!hien.length && <p>Không tìm thấy sản phẩm nào</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
        {hien.map((sp) => (
          <TheSanPham key={sp.id} sp={sp} />
        ))}
      </div>
    </>
  )
}

function ChiTiet({ sanPham }) {
  const { id } = useParams()
  const sp = sanPham.find((x) => x.id === Number(id))
  return (
    <>
      {sp ? (
        <div className="card">
          <h2>{sp.name}</h2>
          <p>{tien(sp.price)}</p>
          <p>{sp.description}</p>
          <NutThem sp={sp} />
        </div>
      ) : (
        <p>Không có sản phẩm này</p>
      )}
      <Link to="/">Về cửa hàng</Link>
    </>
  )
}

function TrangGio({ sanPham }) {
  const { gio, dispatch } = useGio()
  const mon = sanPham.filter((sp) => gio[sp.id])
  if (!mon.length) return <p>Giỏ hàng trống</p>
  return (
    <>
      <ul>
        {mon.map((sp) => (
          <li key={sp.id}>
            {sp.name} x {gio[sp.id]}{' '}
            <button aria-label={`Bớt ${sp.name}`} onClick={() => dispatch({ type: 'bot', sp })}>−</button>
            <button aria-label={`Thêm ${sp.name}`} disabled={gio[sp.id] >= sp.stock} onClick={() => dispatch({ type: 'them', sp })}>+</button>
          </li>
        ))}
      </ul>
      <p>Tổng: {tien(mon.reduce((t, sp) => t + sp.price * gio[sp.id], 0))}</p>
    </>
  )
}

function DauTrang() {
  const { gio } = useGio()
  const so = Object.values(gio).reduce((t, n) => t + n, 0)
  return (
    <nav>
      <Link to="/">Cửa hàng</Link>
      <Link to="/gio-hang">Giỏ hàng ({so})</Link>
    </nav>
  )
}

function CacTrang() {
  const { sanPham, loi } = useSanPham()
  if (loi) return <p role="alert">{loi}</p>
  if (!sanPham) return <p>Đang tải...</p>
  return (
    <Routes>
      <Route path="/" element={<TrangChu sanPham={sanPham} />} />
      <Route path="/san-pham/:id" element={<ChiTiet sanPham={sanPham} />} />
      <Route path="/gio-hang" element={<TrangGio sanPham={sanPham} />} />
    </Routes>
  )
}

export default function App({ duongDan = '/' }) {
  return (
    <MemoryRouter initialEntries={[duongDan]}>
      <GioProvider>
        <main>
          <h1>Góc Làm Việc</h1>
          <DauTrang />
          <CacTrang />
        </main>
      </GioProvider>
    </MemoryRouter>
  )
}
@@tests
const themGio = (t) => user.click(the(t).getByRole('button', { name: 'Thêm vào giỏ' }))
const vaoGio = () => user.click(screen.getByRole('link', { name: /^Giỏ hàng/ }))
const mon = () => screen.queryAllByRole('listitem').map((x) => x.textContent.replace(/[−+-]/g, '').replace(/\s+/g, ' ').trim())
test('Đếm số lượng trên đầu trang', async () => { await moTrang(); await themGio('Bàn phím cơ'); await themGio('Bàn phím cơ'); await themGio('Loa để bàn'); expect(screen.getByRole('link', { name: /^Giỏ hàng/ }), 'link giỏ hàng').toHaveTextContent('Giỏ hàng (3)') })
test('Trang giỏ hàng', async () => { await moTrang(); await themGio('Chuột không dây'); await themGio('Chuột không dây'); await themGio('Đèn bàn'); await vaoGio(); expect(mon()[0], 'món đầu').toContain('Chuột không dây x 2'); expect(screen.getByText(/^Tổng/), 'dòng tổng').toHaveTextContent('Tổng: 990.000 ₫') })
test('Không vượt quá tồn kho', async () => { await moTrang(); await themGio('Chuột không dây'); await themGio('Chuột không dây'); expect(the('Chuột không dây').getByRole('button'), 'nút thêm').toBeDisabled(); expect(the('Tai nghe chống ồn').getByRole('button'), 'nút của món hết hàng').toBeDisabled() })
test('Thêm, bớt trong giỏ', async () => { await moTrang(); await themGio('Loa để bàn'); await vaoGio(); await user.click(screen.getByRole('button', { name: 'Thêm Loa để bàn' })); expect(mon()[0], 'món đầu').toContain('x 2'); const bot = () => user.click(screen.getByRole('button', { name: 'Bớt Loa để bàn' })); await bot(); await bot(); expect(screen.getByText('Giỏ hàng trống')).toBeInTheDocument() })
test('Thêm từ trang chi tiết', async () => { await moTrang(); await link('Loa để bàn'); await user.click(screen.getByRole('button', { name: 'Thêm vào giỏ' })); await vaoGio(); expect(mon().length, 'số món').toBe(1) })
test('Mở lại vẫn còn', async () => { const { unmount } = await moTrang(); await themGio('Loa để bàn'); unmount(); await moTrang(); expect(screen.getByRole('link', { name: /^Giỏ hàng/ }), 'link giỏ hàng').toHaveTextContent('Giỏ hàng (1)') })
@@hints
- State giỏ là object { [id]: số lượng }. Thêm: { ...gio, [sp.id]: co + 1 }.
- Bỏ một khóa khỏi object mà không sửa bản cũ: const { [sp.id]: bo, ...conLai } = gio
- useReducer nhận tham số thứ ba là hàm khởi tạo, chỗ tốt để đọc localStorage.
- Provider bọc cả đầu trang lẫn các trang, nằm trong MemoryRouter.

@@lesson ch-dat | Bước 5: Đặt hàng | hard | 25
@@theory
Bước cuối cùng của mọi cửa hàng, và cũng là nơi lỗi gây thiệt hại thật.

**Chống gửi trùng.** Mạng chậm, khách sốt ruột bấm ba lần, và nhận ba đơn hàng. Vô hiệu hóa nút trong lúc chờ.

**Lỗi từ server.** Server luôn kiểm tra lại, vì dữ liệu từ trình duyệt không đáng tin. Khi nó từ chối, hãy hiện đúng câu nó trả về và **giữ nguyên** những gì khách đã gõ.

**Thứ tự khi thành công.** Hiện mã đơn hàng rồi mới xóa giỏ. Nếu trang kiểm tra "giỏ trống" trước khi kiểm tra "đã đặt xong", khách sẽ thấy `Giỏ hàng trống` thay vì lời cảm ơn.

Gửi JSON phải kèm header, thiếu nó Express sẽ không đọc body:

```js
fetch('/api/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name, phone, items: [{ id: 1, qty: 2 }] }),
})
```

Thành công: 201 và `{ id, total }`. Thất bại: 4xx và `{ error }`.
@@task
Trong trang giỏ hàng, khi giỏ có hàng thì hiện form:

- Hai ô có nhãn `Họ tên` và `Số điện thoại`, nút `Đặt hàng`
- Gửi `POST /api/orders`. Trong lúc chờ, nút bị vô hiệu hóa và ghi `Đang gửi...`
- Thất bại: hiện nội dung `error` trong `role="alert"`, giỏ và các ô nhập giữ nguyên
- Thành công: hiện `Đã đặt đơn số 1. Cảm ơn bạn!` và giỏ hàng về rỗng
@@solution
import { createContext, useContext, useEffect, useReducer, useState } from 'react'
import { Link, MemoryRouter, Route, Routes, useParams } from 'react-router'

const tien = (n) => n.toLocaleString('vi-VN') + ' ₫'

const boDau = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')

function useSanPham() {
  const [sanPham, setSanPham] = useState(null)
  const [loi, setLoi] = useState('')
  useEffect(() => {
    let conDung = true
    fetch('/api/products')
      .then((res) => {
        if (!res.ok) throw new Error('Lỗi ' + res.status)
        return res.json()
      })
      .then((ds) => conDung && setSanPham(ds))
      .catch(() => conDung && setLoi('Không tải được sản phẩm'))
    return () => {
      conDung = false
    }
  }, [])
  return { sanPham, loi }
}

const GioContext = createContext(null)
const useGio = () => useContext(GioContext)

function gioReducer(gio, { type, sp }) {
  const { [sp?.id]: co = 0, ...conLai } = gio
  switch (type) {
    case 'them':
      return co < sp.stock ? { ...gio, [sp.id]: co + 1 } : gio
    case 'bot':
      return co > 1 ? { ...gio, [sp.id]: co - 1 } : conLai
    case 'xoaHet':
      return {}
    default:
      return gio
  }
}

function GioProvider({ children }) {
  const [gio, dispatch] = useReducer(gioReducer, null, () => JSON.parse(localStorage.getItem('gio') ?? '{}'))
  useEffect(() => {
    localStorage.setItem('gio', JSON.stringify(gio))
  }, [gio])
  return <GioContext value={{ gio, dispatch }}>{children}</GioContext>
}

function NutThem({ sp }) {
  const { gio, dispatch } = useGio()
  return (
    <button disabled={(gio[sp.id] ?? 0) >= sp.stock} onClick={() => dispatch({ type: 'them', sp })}>
      Thêm vào giỏ
    </button>
  )
}

function TheSanPham({ sp }) {
  return (
    <article aria-label={sp.name} className="card">
      <h3>
        <Link to={`/san-pham/${sp.id}`}>{sp.name}</Link>
      </h3>
      <p>{tien(sp.price)}</p>
      {sp.stock === 0 && <p className="error">Hết hàng</p>}
      <NutThem sp={sp} />
    </article>
  )
}

const CACH_XEP = {
  'Mặc định': () => 0,
  'Giá tăng dần': (a, b) => a.price - b.price,
  'Giá giảm dần': (a, b) => b.price - a.price,
}

function TrangChu({ sanPham }) {
  const [tim, setTim] = useState('')
  const [danhMuc, setDanhMuc] = useState('Tất cả')
  const [xep, setXep] = useState('Mặc định')

  const cacDanhMuc = ['Tất cả', ...new Set(sanPham.map((sp) => sp.category))]
  const hien = sanPham
    .filter((sp) => boDau(sp.name).includes(boDau(tim.trim())))
    .filter((sp) => danhMuc === 'Tất cả' || sp.category === danhMuc)
    .sort(CACH_XEP[xep])

  return (
    <>
      <p>
        <input placeholder="Tìm sản phẩm" value={tim} onChange={(e) => setTim(e.target.value)} />
        <select aria-label="Danh mục" value={danhMuc} onChange={(e) => setDanhMuc(e.target.value)}>
          {cacDanhMuc.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select aria-label="Sắp xếp" value={xep} onChange={(e) => setXep(e.target.value)}>
          {Object.keys(CACH_XEP).map((x) => <option key={x}>{x}</option>)}
        </select>
      </p>
      {!hien.length && <p>Không tìm thấy sản phẩm nào</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
        {hien.map((sp) => (
          <TheSanPham key={sp.id} sp={sp} />
        ))}
      </div>
    </>
  )
}

function ChiTiet({ sanPham }) {
  const { id } = useParams()
  const sp = sanPham.find((x) => x.id === Number(id))
  return (
    <>
      {sp ? (
        <div className="card">
          <h2>{sp.name}</h2>
          <p>{tien(sp.price)}</p>
          <p>{sp.description}</p>
          <NutThem sp={sp} />
        </div>
      ) : (
        <p>Không có sản phẩm này</p>
      )}
      <Link to="/">Về cửa hàng</Link>
    </>
  )
}

function FormDatHang({ xong }) {
  const { gio } = useGio()
  const [loi, setLoi] = useState('')
  const [dangGui, setDangGui] = useState(false)

  async function gui(e) {
    e.preventDefault()
    const { name, phone } = Object.fromEntries(new FormData(e.currentTarget))
    setDangGui(true)
    setLoi('')
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, items: Object.entries(gio).map(([id, qty]) => ({ id: Number(id), qty })) }),
      })
      const data = await res.json()
      if (res.ok) return xong(data)
      setLoi(data.error)
    } catch {
      setLoi('Không gửi được đơn hàng, thử lại nhé')
    }
    setDangGui(false)
  }

  return (
    <form onSubmit={gui} className="card">
      <label>Họ tên <input name="name" /></label>
      <label>Số điện thoại <input name="phone" inputMode="tel" /></label>
      {loi && <p role="alert">{loi}</p>}
      <button disabled={dangGui}>{dangGui ? 'Đang gửi...' : 'Đặt hàng'}</button>
    </form>
  )
}

function TrangGio({ sanPham }) {
  const { gio, dispatch } = useGio()
  const [don, setDon] = useState(null)
  const mon = sanPham.filter((sp) => gio[sp.id])
  if (don) return <p className="done" style={{ textDecoration: 'none' }}>Đã đặt đơn số {don.id}. Cảm ơn bạn!</p>
  if (!mon.length) return <p>Giỏ hàng trống</p>
  return (
    <>
      <ul>
        {mon.map((sp) => (
          <li key={sp.id}>
            {sp.name} x {gio[sp.id]}{' '}
            <button aria-label={`Bớt ${sp.name}`} onClick={() => dispatch({ type: 'bot', sp })}>−</button>
            <button aria-label={`Thêm ${sp.name}`} disabled={gio[sp.id] >= sp.stock} onClick={() => dispatch({ type: 'them', sp })}>+</button>
          </li>
        ))}
      </ul>
      <p>Tổng: {tien(mon.reduce((t, sp) => t + sp.price * gio[sp.id], 0))}</p>
      <FormDatHang
        xong={(d) => {
          setDon(d)
          dispatch({ type: 'xoaHet' })
        }}
      />
    </>
  )
}

function DauTrang() {
  const { gio } = useGio()
  const so = Object.values(gio).reduce((t, n) => t + n, 0)
  return (
    <nav>
      <Link to="/">Cửa hàng</Link>
      <Link to="/gio-hang">Giỏ hàng ({so})</Link>
    </nav>
  )
}

function CacTrang() {
  const { sanPham, loi } = useSanPham()
  if (loi) return <p role="alert">{loi}</p>
  if (!sanPham) return <p>Đang tải...</p>
  return (
    <Routes>
      <Route path="/" element={<TrangChu sanPham={sanPham} />} />
      <Route path="/san-pham/:id" element={<ChiTiet sanPham={sanPham} />} />
      <Route path="/gio-hang" element={<TrangGio sanPham={sanPham} />} />
    </Routes>
  )
}

export default function App({ duongDan = '/' }) {
  return (
    <MemoryRouter initialEntries={[duongDan]}>
      <GioProvider>
        <main>
          <h1>Góc Làm Việc</h1>
          <DauTrang />
          <CacTrang />
        </main>
      </GioProvider>
    </MemoryRouter>
  )
}
@@tests
const dien = async (ten, sdt) => { if (ten) await user.type(screen.getByLabelText('Họ tên'), ten); if (sdt) await user.type(screen.getByLabelText('Số điện thoại'), sdt) }
const datHang = () => user.click(screen.getByRole('button', { name: 'Đặt hàng' }))
const moGio = async () => { await moTrang(); await themGio('Loa để bàn'); await vaoGio() }
test('Đặt hàng thành công', async () => { await moGio(); await dien('Lan', '0912345678'); await datHang(); expect(await screen.findByText(/Đã đặt đơn số 1/), 'lời cảm ơn').toBeInTheDocument(); expect(screen.getByRole('link', { name: /^Giỏ hàng/ }), 'link giỏ hàng').toHaveTextContent('Giỏ hàng (0)') })
test('Hiện lỗi của server, giữ dữ liệu đã gõ', async () => { await moGio(); await dien('Lan', '123'); await datHang(); expect(await screen.findByRole('alert'), 'thông báo').toHaveTextContent('Số điện thoại phải có 10 số'); expect(screen.getByLabelText('Họ tên'), 'ô họ tên').toHaveValue('Lan'); expect(mon().length, 'số món trong giỏ').toBe(1); expect(screen.getByRole('button', { name: 'Đặt hàng' }).disabled, 'nút còn bị khóa').toBe(false) })
test('Không gửi trùng khi đang chờ', async () => { await moGio(); await dien('Lan', '0912345678'); let lan = 0; const cu = window.fetch; window.fetch = (...a) => (lan++, cu(...a)); await datHang(); expect(screen.getByRole('button', { name: 'Đang gửi...' }), 'nút gửi').toBeDisabled(); await screen.findByText(/Đã đặt đơn/); expect(lan, 'số lần gửi').toBe(1) })
test('Sửa lỗi rồi gửi lại được', async () => { await moGio(); await dien('', '0912345678'); await datHang(); expect(await screen.findByRole('alert'), 'thông báo').toHaveTextContent('Thiếu họ tên'); await dien('Lan'); await datHang(); expect(await screen.findByText(/Đã đặt đơn số 1/)).toBeInTheDocument() })
@@hints
- Dùng ô nhập không kiểm soát với name và FormData: khi có lỗi, chữ khách đã gõ tự còn nguyên.
- Đổi giỏ thành items: Object.entries(gio).map(([id, qty]) => ({ id: Number(id), qty })). Khóa của object luôn là chuỗi.
- Kiểm tra đơn đã đặt trước, giỏ trống sau.
