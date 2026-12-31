@@unit ex-3 | express | Middleware | Middleware và xử lý lỗi | express
@@summary
Mọi request đi qua một dây chuyền các hàm. Hiểu dây chuyền này là hiểu Express.
@@goals
- Viết middleware và dùng next() đúng cách
- Tách route ra nhiều file bằng Router
- Gom việc xử lý lỗi về một chỗ
@@guide
- Mỗi middleware phải làm một trong hai: trả lời, hoặc gọi next(). Không làm gì thì request treo mãi.
- Thứ tự app.use chính là thứ tự chạy. Phần lớn lỗi về middleware là do đặt sai chỗ.
@@project
Thêm vào API phim của bạn: ghi log mọi request, khóa các route ghi dữ liệu bằng API key, và một nơi xử lý lỗi duy nhất.
@@docs
- Express: Viết middleware | https://expressjs.com/en/guide/writing-middleware.html
- Express: Xử lý lỗi | https://expressjs.com/en/guide/error-handling.html

@@lesson ex-middleware | Middleware đầu tiên | medium | 7
@@theory
**Middleware** là hàm nằm giữa request và response, nhận thêm tham số `next`:

```js
app.use((req, res, next) => {
  console.log(req.method, req.url)
  next()
})
```

Gọi `next()` để chuyển sang hàm kế tiếp. Trong middleware, bạn có thể:

- Gắn dữ liệu cho các hàm sau: `req.user = ...`
- Trả lời luôn và **không** gọi `next()`, để chặn request
- Làm việc sau khi response đã gửi: `res.on('finish', () => ...)`

`app.use(ham)` áp dụng cho mọi route khai báo **sau** nó. `app.use('/admin', ham)` chỉ áp dụng cho đường dẫn bắt đầu bằng `/admin`.
@@task
Viết hai middleware:

1. `gioNhan`: gắn `req.nhanLuc = Date.now()` cho mọi request
2. `ghiLog`: khi response gửi xong, thêm vào mảng `nhatKy` chuỗi `'<METHOD> <url> <mã trạng thái>'`, ví dụ `'GET /xin-chao 200'`

Cả hai áp dụng cho mọi route, kể cả request bị 404.
@@starter
import express from 'express'
const app = express()

const nhatKy = []

app.get('/xin-chao', (req, res) => {
  res.json({ nhanLuc: req.nhanLuc })
})

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const nhatKy = []

function gioNhan(req, res, next) {
  req.nhanLuc = Date.now()
  next()
}

function ghiLog(req, res, next) {
  res.on('finish', () => {
    nhatKy.push(`${req.method} ${req.originalUrl} ${res.statusCode}`)
  })
  next()
}

app.use(gioNhan, ghiLog)

app.get('/xin-chao', (req, res) => {
  res.json({ nhanLuc: req.nhanLuc })
})

app.listen(3000)
@@tests
test('req.nhanLuc được gắn', async () => { const res = await request(app).get('/xin-chao'); expect(typeof res.body.nhanLuc, 'kiểu của nhanLuc').toBe('number') })
test('Ghi log có mã trạng thái', async () => { nhatKy.length = 0; await request(app).get('/xin-chao'); await delay(20); expect(nhatKy).toEqual(['GET /xin-chao 200']) })
test('Ghi log cả request 404', async () => { nhatKy.length = 0; await request(app).post('/khong-co'); await delay(20); expect(nhatKy).toEqual(['POST /khong-co 404']) })
@@hints
- Đặt app.use(...) phía trên các route.
- Nếu đọc res.statusCode ngay trong middleware thì chưa có mã cuối cùng. Phải đợi sự kiện finish.

@@lesson ex-router | Tách route bằng Router | medium | 7
@@theory
Khi có hàng chục route, một file là không đủ. `express.Router()` tạo ra một "ứng dụng con":

```js
// users.js
const router = express.Router()
router.get('/', layDanhSach)
router.get('/:id', layMot)
export default router

// app.js
app.use('/api/users', router)
```

Đường dẫn trong router tính từ chỗ nó được gắn vào, nên `router.get('/:id')` trở thành `/api/users/:id`.

Router có thể có middleware riêng qua `router.use(...)`, chỉ ảnh hưởng các route trong nó.

Router lồng nhau muốn đọc tham số của cha thì cần `express.Router({ mergeParams: true })`.
@@task
Tạo hai router và gắn vào `app`:

- `/api/v1/meo`: `GET /` trả về `['Mun', 'Vàng']`, `GET /:i` trả về `{ ten }` theo chỉ số
- `/api/v1/cho`: `GET /` trả về `['Mực']`

Riêng router mèo có middleware thêm header `X-Loai: meo` vào mọi phản hồi.

Trong bài này cả hai router viết chung một file.
@@starter
import express from 'express'
const app = express()

const meo = ['Mun', 'Vàng']
const cho = ['Mực']

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const meo = ['Mun', 'Vàng']
const cho = ['Mực']

const meoRouter = express.Router()
meoRouter.use((req, res, next) => {
  res.set('X-Loai', 'meo')
  next()
})
meoRouter.get('/', (req, res) => res.json(meo))
meoRouter.get('/:i', (req, res) => res.json({ ten: meo[req.params.i] }))

const choRouter = express.Router()
choRouter.get('/', (req, res) => res.json(cho))

app.use('/api/v1/meo', meoRouter)
app.use('/api/v1/cho', choRouter)

app.listen(3000)
@@tests
test('Danh sách mèo', async () => { const res = await request(app).get('/api/v1/meo'); expect(res.body).toEqual(['Mun', 'Vàng']) })
test('Một con mèo', async () => { const res = await request(app).get('/api/v1/meo/1'); expect(res.body).toEqual({ ten: 'Vàng' }) })
test('Danh sách chó', async () => { const res = await request(app).get('/api/v1/cho'); expect(res.body).toEqual(['Mực']) })
test('Header chỉ có ở router mèo', async () => { expect((await request(app).get('/api/v1/meo')).headers['x-loai'], 'x-loai của mèo').toBe('meo'); expect((await request(app).get('/api/v1/cho')).headers['x-loai'], 'x-loai của chó').toBeUndefined() })
test('Có dùng Router', () => { expect((source.match(/Router\(/g) || []).length, 'số router').toBeGreaterThanOrEqual(2) })
@@hints
- Trong router chỉ viết '/' và '/:i', phần /api/v1/meo nằm ở app.use.
- meoRouter.use(...) phải đứng trước các route của nó.

@@lesson ex-apikey | Người gác cổng | medium | 7
@@theory
Middleware có thể gắn vào **một route**, đặt trước hàm xử lý:

```js
app.delete('/users/:id', canDangNhap, (req, res) => { /* ... */ })
```

Bạn truyền được bao nhiêu middleware cũng được, chúng chạy lần lượt.

Khi middleware cần cấu hình, viết một **hàm trả về middleware**. Đây là closure trong thực tế:

```js
const chiCho = (vaiTro) => (req, res, next) => {
  if (req.user.vaiTro !== vaiTro) return res.sendStatus(403)
  next()
}

app.get('/admin', chiCho('admin'), xuLy)
```

Đọc header bằng `req.get('X-Ten-Header')`, không phân biệt hoa thường.
@@task
Bảng `KHOA` ánh xạ API key sang vai trò. Viết:

1. `canKhoa`: đọc header `X-Api-Key`. Thiếu hoặc sai: 401 và `{ loi: 'Khóa không hợp lệ' }`. Đúng: gắn `req.vaiTro` rồi đi tiếp
2. `chiCho(...vaiTro)`: trả về middleware, chặn bằng 403 và `{ loi: 'Không đủ quyền' }` nếu vai trò không nằm trong danh sách

Gắn vào các route sẵn có: `/cong-khai` ai cũng vào được, `/bao-cao` cho `nhanVien` và `admin`, `/he-thong` chỉ cho `admin`.
@@starter
import express from 'express'
const app = express()

const KHOA = { 'key-nv': 'nhanVien', 'key-ad': 'admin', 'key-kh': 'khach' }

app.get('/cong-khai', (req, res) => res.json({ ok: true }))
app.get('/bao-cao', (req, res) => res.json({ ok: true, vaiTro: req.vaiTro }))
app.get('/he-thong', (req, res) => res.json({ ok: true, vaiTro: req.vaiTro }))

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const KHOA = { 'key-nv': 'nhanVien', 'key-ad': 'admin', 'key-kh': 'khach' }

function canKhoa(req, res, next) {
  const vaiTro = KHOA[req.get('X-Api-Key')]
  if (!vaiTro) return res.status(401).json({ loi: 'Khóa không hợp lệ' })
  req.vaiTro = vaiTro
  next()
}

const chiCho = (...vaiTro) => (req, res, next) => {
  if (!vaiTro.includes(req.vaiTro)) return res.status(403).json({ loi: 'Không đủ quyền' })
  next()
}

app.get('/cong-khai', (req, res) => res.json({ ok: true }))
app.get('/bao-cao', canKhoa, chiCho('nhanVien', 'admin'), (req, res) => res.json({ ok: true, vaiTro: req.vaiTro }))
app.get('/he-thong', canKhoa, chiCho('admin'), (req, res) => res.json({ ok: true, vaiTro: req.vaiTro }))

app.listen(3000)
@@tests
const goi = (url, k) => { const r = request(app).get(url); return k ? r.set('X-Api-Key', k) : r }
test('Trang công khai không cần khóa', async () => { expect((await goi('/cong-khai')).status, 'status').toBe(200) })
test('Thiếu hoặc sai khóa là 401', async () => { expect((await goi('/bao-cao')).status, 'status khi thiếu khóa').toBe(401); expect((await goi('/bao-cao', 'bua')).body, 'phản hồi khi sai khóa').toEqual({ loi: 'Khóa không hợp lệ' }) })
test('Nhân viên xem được báo cáo', async () => { expect((await goi('/bao-cao', 'key-nv')).body, 'phản hồi').toEqual({ ok: true, vaiTro: 'nhanVien' }) })
test('Nhân viên không vào được hệ thống', async () => { const res = await goi('/he-thong', 'key-nv'); expect(res.status).toBe(403); expect(res.body).toEqual({ loi: 'Không đủ quyền' }) })
test('Admin vào được cả hai', async () => { expect((await goi('/bao-cao', 'key-ad')).status, 'báo cáo').toBe(200); expect((await goi('/he-thong', 'key-ad')).status, 'hệ thống').toBe(200) })
test('Khách bị chặn khỏi báo cáo', async () => { expect((await goi('/bao-cao', 'key-kh')).status, 'status').toBe(403) })
@@hints
- canKhoa là một middleware thường. chiCho là hàm trả về middleware.
- Thứ tự gắn: canKhoa trước, vì chiCho cần req.vaiTro.

@@lesson ex-error | Một nơi xử lý mọi lỗi | medium | 9
@@theory
Middleware xử lý lỗi có **bốn** tham số và đặt ở **cuối cùng**:

```js
app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ loi: err.message })
})
```

Lỗi tới được đây bằng ba đường:

- `throw` trong hàm xử lý
- `next(err)`
- Promise bị reject trong hàm `async` (từ Express 5, bản 4 phải tự bắt)

Mẫu hay dùng: tạo class lỗi mang theo mã trạng thái, rồi ở bất kỳ đâu chỉ cần `throw new LoiHttp(404, '...')`.

**An toàn:** với lỗi 500 không lường trước, đừng gửi `err.message` cho client. Nó có thể lộ câu truy vấn hay đường dẫn file. Ghi log cho mình, trả về một câu chung chung.
@@task
1. Viết class `LoiHttp extends Error` nhận `(status, message)`
2. Mọi đường dẫn không tồn tại: 404 với `{ loi: 'Không có đường dẫn này' }`
3. Middleware xử lý lỗi:
   - `LoiHttp`: trả về đúng `status` và `{ loi: message }`
   - Lỗi khác: 500 và `{ loi: 'Lỗi hệ thống' }`, không lộ thông báo gốc

Route `/user/:id` và `/hong` đã viết sẵn, giữ nguyên.
@@starter
import express from 'express'
const app = express()

class LoiHttp extends Error {}

const timUser = async (id) => (id === '1' ? { id: 1, ten: 'An' } : null)

app.get('/user/:id', async (req, res) => {
  const user = await timUser(req.params.id)
  if (!user) throw new LoiHttp(404, 'Không có user này')
  res.json(user)
})

app.get('/hong', async () => {
  throw new Error('mật khẩu database là 123456')
})

app.listen(3000)
@@solution
import express from 'express'
const app = express()

class LoiHttp extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const timUser = async (id) => (id === '1' ? { id: 1, ten: 'An' } : null)

app.get('/user/:id', async (req, res) => {
  const user = await timUser(req.params.id)
  if (!user) throw new LoiHttp(404, 'Không có user này')
  res.json(user)
})

app.get('/hong', async () => {
  throw new Error('mật khẩu database là 123456')
})

app.use(() => {
  throw new LoiHttp(404, 'Không có đường dẫn này')
})

app.use((err, req, res, next) => {
  if (err instanceof LoiHttp) return res.status(err.status).json({ loi: err.message })
  console.error(err)
  res.status(500).json({ loi: 'Lỗi hệ thống' })
})

app.listen(3000)
@@tests
test('User tồn tại', async () => { const res = await request(app).get('/user/1'); expect(res.body).toEqual({ id: 1, ten: 'An' }) })
test('LoiHttp giữ đúng mã', async () => { const res = await request(app).get('/user/5'); expect(res.status).toBe(404); expect(res.body).toEqual({ loi: 'Không có user này' }) })
test('Lỗi lạ không bị lộ nội dung', async () => { const res = await request(app).get('/hong'); expect(res.status).toBe(500); expect(res.body).toEqual({ loi: 'Lỗi hệ thống' }) })
test('Đường dẫn không tồn tại', async () => { const res = await request(app).get('/abc'); expect(res.status).toBe(404); expect(res.body).toEqual({ loi: 'Không có đường dẫn này' }) })
@@hints
- Gọi super(message) rồi gán this.status = status.
- Bắt 404: một app.use không có đường dẫn, đặt sau mọi route nhưng trước middleware xử lý lỗi.
- Phải khai báo đủ bốn tham số (err, req, res, next), kể cả khi không dùng next.

@@lesson ex-ratelimit | Giới hạn tần suất | hard | 10
@@theory
Để chống dò mật khẩu và spam, giới hạn số request của mỗi người trong một khoảng thời gian. Vượt quá thì trả về **429 Too Many Requests**.

Cách đơn giản nhất là **cửa sổ cố định**: với mỗi IP, nhớ số lần gọi và thời điểm hết hạn. Hết hạn thì đếm lại từ đầu.

```js
const so = new Map()   // ip -> { lan, hetHan }
```

Bài này gộp nhiều thứ bạn đã học: closure giữ `Map`, hàm trả về middleware, header phản hồi.

Header `Retry-After` cho client biết phải chờ bao nhiêu **giây**.

Trên hệ thống nhiều server, bộ đếm phải đặt ở chỗ dùng chung như Redis. Gói `express-rate-limit` lo sẵn việc này.
@@task
Viết `gioiHan({ toiDa, trongMs })` trả về middleware:

- Mỗi `req.ip` được gọi tối đa `toiDa` lần trong `trongMs`
- Mọi phản hồi có header `X-Con-Lai` là số lượt còn lại (không âm)
- Vượt quá: 429, header `Retry-After` (giây, làm tròn lên), và `{ loi: 'Bạn thao tác quá nhanh' }`
- Hết khoảng thời gian thì được gọi lại bình thường
- Mỗi lần gọi `gioiHan(...)` có bộ đếm riêng
@@starter
import express from 'express'
const app = express()

function gioiHan({ toiDa, trongMs }) {
  return (req, res, next) => next()
}

app.get('/dang-nhap', gioiHan({ toiDa: 3, trongMs: 200 }), (req, res) => res.json({ ok: true }))
app.get('/tim', gioiHan({ toiDa: 5, trongMs: 60000 }), (req, res) => res.json({ ok: true }))

app.listen(3000)
@@solution
import express from 'express'
const app = express()

function gioiHan({ toiDa, trongMs }) {
  const so = new Map()
  return (req, res, next) => {
    const now = Date.now()
    let muc = so.get(req.ip)
    if (!muc || muc.hetHan <= now) {
      muc = { lan: 0, hetHan: now + trongMs }
      so.set(req.ip, muc)
    }
    muc.lan++
    res.set('X-Con-Lai', String(Math.max(0, toiDa - muc.lan)))
    if (muc.lan > toiDa) {
      res.set('Retry-After', String(Math.ceil((muc.hetHan - now) / 1000)))
      return res.status(429).json({ loi: 'Bạn thao tác quá nhanh' })
    }
    next()
  }
}

app.get('/dang-nhap', gioiHan({ toiDa: 3, trongMs: 200 }), (req, res) => res.json({ ok: true }))
app.get('/tim', gioiHan({ toiDa: 5, trongMs: 60000 }), (req, res) => res.json({ ok: true }))

app.listen(3000)
@@tests
const nhieu = async (url, n) => { const r = []; for (let i = 0; i < n; i++) r.push(await request(app).get(url)); return r }
test('Cho qua đúng số lượt, sau đó là 429', async () => { await delay(220); const r = await nhieu('/dang-nhap', 4); expect(r.map((x) => x.status), 'mã của 4 lần gọi').toEqual([200, 200, 200, 429]); expect(r[3].body, 'nội dung lần 4').toEqual({ loi: 'Bạn thao tác quá nhanh' }) })
test('Header số lượt còn lại', async () => { await delay(220); const r = await nhieu('/dang-nhap', 4); expect(r.map((x) => x.headers['x-con-lai']), 'x-con-lai của 4 lần gọi').toEqual(['2', '1', '0', '0']) })
test('Có Retry-After', async () => { await delay(220); const r = await nhieu('/dang-nhap', 4); expect(r[3].headers['retry-after'], 'retry-after').toBe('1') })
test('Hết thời gian thì gọi lại được', async () => { await nhieu('/dang-nhap', 4); await delay(230); expect((await request(app).get('/dang-nhap')).status, 'status sau khi chờ').toBe(200) })
test('Hai route đếm riêng', async () => { await nhieu('/dang-nhap', 5); expect((await request(app).get('/tim')).status, 'status của /tim').toBe(200) })
@@hints
- Tạo Map trong gioiHan nhưng ngoài middleware trả về, để các request dùng chung.
- Mỗi request: lấy mục của IP, nếu chưa có hoặc đã hết hạn thì tạo mục mới, rồi tăng số lần.
- Đặt header trước khi trả lời hoặc gọi next().

@@quiz ex-3-quiz | Ôn tập: Middleware
? Middleware không gọi next() và cũng không trả lời thì sao?
- Express tự chuyển sang hàm kế
- Trả về 404
+ Request treo cho tới khi hết giờ
- Báo lỗi ngay
> Đây là lỗi khó thấy vì không có thông báo nào. Luôn đảm bảo mọi nhánh đều trả lời hoặc gọi next().
? Express nhận ra middleware xử lý lỗi nhờ đâu?
- Tên hàm là errorHandler
+ Hàm có đúng 4 tham số
- Nó được khai báo đầu tiên
- Dùng app.error()
> Thiếu một tham số là Express coi nó như middleware thường và bỏ qua khi có lỗi.
? app.use(kiemTra) đặt SAU app.get('/a', ...). Request tới /a có qua kiemTra không?
- Có
+ Không, vì /a đã trả lời trước đó
- Chỉ khi có lỗi
- Báo lỗi cú pháp
> Express đi từ trên xuống. /a trả lời rồi thì dây chuyền dừng lại.
