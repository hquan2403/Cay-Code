@@unit ex-5 | express | Backend thực chiến | Kiến trúc và dự án cuối | express
@@summary
Tổ chức code để dự án lớn lên mà không rối, rồi tự tay hoàn thành một backend đầy đủ.
@@goals
- Tách tầng route, service, repository
- Viết Express bằng TypeScript
- Hoàn thành API có đăng nhập, kiểm tra dữ liệu, phân quyền
@@guide
- Bắt đầu đơn giản. Chỉ tách tầng khi một file đã làm quá nhiều việc.
- Dự án cuối không có một lời giải duy nhất. Đọc các bài kiểm tra như đọc yêu cầu của khách hàng.
- Làm xong rồi, hãy thay mảng bằng cơ sở dữ liệu thật với Prisma hoặc Drizzle. Đó là bước tiếp theo tự nhiên nhất.
@@project
Ghép toàn bộ: frontend React và TypeScript của bạn gọi tới backend Express này. Đưa frontend lên Vercel, backend lên Render hoặc Railway, và gửi link cho bạn bè.
@@docs
- Express: Hiệu năng và độ tin cậy | https://expressjs.com/en/advanced/best-practice-performance.html
- Prisma: Bắt đầu | https://www.prisma.io/docs/getting-started
- roadmap.sh: Backend | https://roadmap.sh/backend

@@lesson ex-layer | Tách tầng và tiêm phụ thuộc | hard | 12
@@theory
Khi route vừa đọc request, vừa tính toán, vừa truy cập dữ liệu, bạn không thể kiểm thử hay thay đổi từng phần. Chia thành ba tầng:

- **Route**: đọc request, gọi service, chọn mã trạng thái. Biết về HTTP.
- **Service**: quy tắc nghiệp vụ. Không biết gì về HTTP.
- **Repository**: đọc và ghi dữ liệu. Nơi duy nhất biết dữ liệu nằm ở đâu.

```js
const taoService = (repo) => ({
  async mua(id) {
    const sp = await repo.tim(id)
    if (!sp) throw new LoiNghiepVu('khongThay')
    /* ... */
  },
})
```

Service nhận `repo` qua **tham số** thay vì tự tạo. Kỹ thuật này gọi là **dependency injection**. Khi kiểm thử, bạn đưa vào một repo giả. Khi đổi từ mảng sang PostgreSQL, bạn chỉ viết repo mới.
@@task
Hoàn thành ba hàm:

1. `taoKhoRepo(duLieu)` trả về `{ async tim(id), async luu(sp) }`. `tim` trả về **bản sao** của sản phẩm hoặc `null`. `luu` ghi đè sản phẩm cùng id
2. `taoMuaService(repo)` trả về `{ async mua(id, soLuong) }`:
   - Không có sản phẩm: `throw new LoiNghiepVu('KHONG_THAY')`
   - Không đủ tồn kho: `throw new LoiNghiepVu('HET_HANG')`
   - Đủ: trừ `ton`, lưu lại, trả về `{ conLai, thanhTien }`
3. `taoApp(service)` trả về app Express với `POST /mua/:id`, body `{ soLuong }`. Lỗi `KHONG_THAY` là 404, `HET_HANG` là 409, body `{ ma }`
@@starter
import express from 'express'

class LoiNghiepVu extends Error {
  constructor(ma) {
    super(ma)
    this.ma = ma
  }
}

function taoKhoRepo(duLieu) {

}

function taoMuaService(repo) {

}

function taoApp(service) {
  const app = express()
  app.use(express.json())
  return app
}

const repo = taoKhoRepo([{ id: 1, ten: 'Bút', gia: 5000, ton: 10 }])
const app = taoApp(taoMuaService(repo))
app.listen(3000)
@@solution
import express from 'express'

class LoiNghiepVu extends Error {
  constructor(ma) {
    super(ma)
    this.ma = ma
  }
}

function taoKhoRepo(duLieu) {
  const kho = new Map(duLieu.map((sp) => [sp.id, { ...sp }]))
  return {
    async tim(id) {
      const sp = kho.get(id)
      return sp ? { ...sp } : null
    },
    async luu(sp) {
      kho.set(sp.id, { ...sp })
    },
  }
}

function taoMuaService(repo) {
  return {
    async mua(id, soLuong) {
      const sp = await repo.tim(id)
      if (!sp) throw new LoiNghiepVu('KHONG_THAY')
      if (sp.ton < soLuong) throw new LoiNghiepVu('HET_HANG')
      const conLai = sp.ton - soLuong
      await repo.luu({ ...sp, ton: conLai })
      return { conLai, thanhTien: sp.gia * soLuong }
    },
  }
}

function taoApp(service) {
  const app = express()
  app.use(express.json())

  app.post('/mua/:id', async (req, res) => {
    res.json(await service.mua(Number(req.params.id), req.body.soLuong))
  })

  const MA_HTTP = { KHONG_THAY: 404, HET_HANG: 409 }
  app.use((err, req, res, next) => {
    if (!(err instanceof LoiNghiepVu)) return next(err)
    res.status(MA_HTTP[err.ma] ?? 400).json({ ma: err.ma })
  })
  return app
}

const repo = taoKhoRepo([{ id: 1, ten: 'Bút', gia: 5000, ton: 10 }])
const app = taoApp(taoMuaService(repo))
app.listen(3000)
@@tests
const hang = () => [{ id: 1, ten: 'Bút', gia: 5000, ton: 10 }]
test('Repository trả về bản sao', async () => { const r = taoKhoRepo(hang()); const a = await r.tim(1); a.ton = 0; expect((await r.tim(1)).ton, 'tồn kho trong repo').toBe(10); expect(await r.tim(9), 'tim(9)').toBeNull() })
test('Service chạy với repo giả', async () => { const luu = fn(async () => {}); const s = taoMuaService({ tim: async () => ({ id: 5, gia: 100, ton: 3 }), luu }); expect(await s.mua(5, 2), 'mua(5, 2)').toEqual({ conLai: 1, thanhTien: 200 }); expect(luu, 'repo.luu').toHaveBeenCalledWith({ id: 5, gia: 100, ton: 1 }) })
test('Service ném lỗi nghiệp vụ', async () => { const s = taoMuaService(taoKhoRepo(hang())); await expect(s.mua(9, 1)).rejects.toThrow('KHONG_THAY'); await expect(s.mua(1, 11)).rejects.toThrow('HET_HANG') })
test('Mua qua HTTP', async () => { const a = taoApp(taoMuaService(taoKhoRepo(hang()))); const res = await request(a).post('/mua/1').send({ soLuong: 4 }); expect(res.status).toBe(200); expect(res.body).toEqual({ conLai: 6, thanhTien: 20000 }) })
test('Mã lỗi HTTP', async () => { const a = taoApp(taoMuaService(taoKhoRepo(hang()))); const x = await request(a).post('/mua/7').send({ soLuong: 1 }); expect(x.status, 'status khi không thấy').toBe(404); expect(x.body, 'phản hồi khi không thấy').toEqual({ ma: 'KHONG_THAY' }); expect((await request(a).post('/mua/1').send({ soLuong: 99 })).status, 'status khi hết hàng').toBe(409) })
@@hints
- Viết từ dưới lên: repository, rồi service, rồi app.
- Service không được nhắc tới req, res hay mã HTTP.
- Trong app, dùng một bảng tra từ mã lỗi sang mã HTTP, đặt trong middleware xử lý lỗi.

@@lesson ex-ts | Express với TypeScript | medium | 9 | express-ts
@@theory
Cài thêm `@types/express`, rồi ghi kiểu cho hàm xử lý:

```ts
import express, { type Request, type Response, type NextFunction } from 'express'

function xacThuc(req: Request, res: Response, next: NextFunction) { /* ... */ }
```

`Request` là generic: `Request<Params, ResBody, ReqBody, Query>`. Nhưng ghi kiểu cho body chỉ là **lời hứa**, không ai kiểm tra lúc chạy.

Cách đáng tin hơn là để Zod vừa kiểm tra, vừa sinh ra kiểu:

```ts
const Schema = z.object({ ten: z.string() })
type DuLieu = z.infer<typeof Schema>

const data = Schema.parse(req.body)   // data có kiểu DuLieu, đã được kiểm tra thật
```

Một nguồn duy nhất cho cả hai việc. `parse` ném `ZodError` khi dữ liệu sai, và middleware lỗi sẽ bắt nó.
@@task
Viết API đánh giá phim:

1. Schema `DanhGia`: `phim` là chuỗi không rỗng, `sao` là số nguyên 1 đến 5. Tạo type từ schema bằng `z.infer`
2. `POST /danh-gia`: dùng `parse`, lưu, trả về 201 và đánh giá vừa lưu
3. `GET /trung-binh`: trả về object từ tên phim sang điểm trung bình, kiểu `Record<string, number>`
4. Middleware lỗi: `z.ZodError` là 400 và `{ loi: 'Dữ liệu không hợp lệ' }`, còn lại 500
@@starter
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'

const app = express()
app.use(express.json())

const ds: unknown[] = []

app.listen(3000)
@@solution
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'

const app = express()
app.use(express.json())

const DanhGia = z.object({
  phim: z.string().min(1),
  sao: z.number().int().min(1).max(5),
})
type DanhGia = z.infer<typeof DanhGia>

const ds: DanhGia[] = []

app.post('/danh-gia', (req: Request, res: Response) => {
  const moi = DanhGia.parse(req.body)
  ds.push(moi)
  res.status(201).json(moi)
})

app.get('/trung-binh', (req: Request, res: Response) => {
  const kq: Record<string, number> = {}
  for (const phim of new Set(ds.map((d) => d.phim))) {
    const sao = ds.filter((d) => d.phim === phim).map((d) => d.sao)
    kq[phim] = sao.reduce((a, b) => a + b, 0) / sao.length
  }
  res.json(kq)
})

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof z.ZodError) return res.status(400).json({ loi: 'Dữ liệu không hợp lệ' })
  res.status(500).json({ loi: 'Lỗi hệ thống' })
})

app.listen(3000)
@@tests
const gui = (b: any) => request(app).post('/danh-gia').send(b)
test('Thêm đánh giá', async () => { const res = await gui({ phim: 'Mai', sao: 5 }); expect(res.status).toBe(201); expect(res.body).toEqual({ phim: 'Mai', sao: 5 }) })
test('Dữ liệu sai', async () => { for (const b of [{ phim: '', sao: 3 }, { phim: 'A', sao: 6 }, { sao: 3 }, { phim: 'A', sao: 2.5 }]) { const res = await gui(b); expect(res.status, `status khi gửi ${JSON.stringify(b)}`).toBe(400) } expect((await gui({})).body, 'phản hồi').toEqual({ loi: 'Dữ liệu không hợp lệ' }) })
test('Tính trung bình', async () => { await gui({ phim: 'Mai', sao: 2 }); await gui({ phim: 'Bố Già', sao: 4 }); const res = await request(app).get('/trung-binh'); expect(res.body).toEqual({ Mai: 3.5, 'Bố Già': 4 }) })
test('Dùng z.infer', () => { expect(/z\.infer</.test(source), 'có dùng z.infer').toBe(true) })
@@hints
- Kiểu và giá trị có thể trùng tên: const DanhGia = z.object(...) và type DanhGia = z.infer<typeof DanhGia>
- Trong Express 5, lỗi do parse ném ra tự động đi tới middleware lỗi.

@@lesson ex-final | Dự án cuối: API quản lý công việc | hard | 40
@@theory
Đây là bài lớn nhất của lộ trình. Bạn sẽ dùng gần như mọi thứ đã học: route, middleware, Zod, bcrypt, JWT, phân quyền, phân trang, xử lý lỗi.

Đề nghị thứ tự làm:

1. Class lỗi và middleware xử lý lỗi, để mọi chỗ khác chỉ cần `throw`
2. Đăng ký, đăng nhập, chạy thử bằng thẻ API
3. Middleware `dangNhap`
4. Tạo và xem danh sách công việc
5. Sửa, xóa, kiểm tra quyền sở hữu
6. Lọc và phân trang

Sau mỗi bước hãy bấm Nộp bài để xem thêm được mấy dòng xanh.

Khi hoàn thành, bạn đã viết được một backend mà nhiều công ty dùng làm bài kiểm tra tuyển dụng.
@@task
**Tài khoản**

- `POST /auth/register` nhận `{ email, password }`, mật khẩu từ 8 ký tự: 201 và `{ id, email }`. Email trùng: 409
- `POST /auth/login`: `{ token }`. Sai: 401

**Công việc** (đều cần `Authorization: Bearer <token>`, thiếu hoặc sai: 401)

- `POST /tasks` nhận `{ title }` không rỗng: 201 và `{ id, title, done: false }`
- `GET /tasks`: `{ data, total }`, chỉ việc của mình. Hỗ trợ `?done=true` hoặc `?done=false`, và `?page=1&limit=10`. `total` là số việc sau khi lọc, trước khi chia trang
- `PATCH /tasks/:id` nhận `title` và/hoặc `done`: việc sau khi sửa
- `DELETE /tasks/:id`: 204

**Lỗi**

- Dữ liệu sai: 400. Việc không tồn tại hoặc của người khác: 404
- Mọi phản hồi lỗi có dạng `{ error: '<thông báo>' }`, kể cả đường dẫn không tồn tại
@@starter
import express from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const app = express()
app.use(express.json())

const SECRET = process.env.JWT_SECRET
const users = []
const tasks = []

app.listen(3000, () => console.log('API sẵn sàng'))
@@solution
import express from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const app = express()
app.use(express.json())

const SECRET = process.env.JWT_SECRET
const users = []
const tasks = []
let nextTaskId = 1

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const Credentials = z.object({
  email: z.string().includes('@').toLowerCase(),
  password: z.string().min(8),
})
const NewTask = z.object({ title: z.string().trim().min(1) })
const TaskPatch = z.object({ title: z.string().trim().min(1), done: z.boolean() }).partial()

const auth = express.Router()

auth.post('/register', async (req, res) => {
  const { email, password } = Credentials.parse(req.body)
  if (users.some((u) => u.email === email)) throw new HttpError(409, 'Email đã được dùng')
  const user = { id: users.length + 1, email, hash: await bcrypt.hash(password, 4) }
  users.push(user)
  res.status(201).json({ id: user.id, email })
})

auth.post('/login', async (req, res) => {
  const { email = '', password = '' } = req.body ?? {}
  const user = users.find((u) => u.email === String(email).toLowerCase())
  if (!user || !(await bcrypt.compare(String(password), user.hash))) {
    throw new HttpError(401, 'Email hoặc mật khẩu không đúng')
  }
  res.json({ token: jwt.sign({ sub: String(user.id) }, SECRET, { expiresIn: '1h' }) })
})

function requireAuth(req, res, next) {
  try {
    const token = req.get('Authorization')?.replace(/^Bearer /, '')
    req.userId = Number(jwt.verify(token, SECRET).sub)
  } catch {
    throw new HttpError(401, 'Bạn cần đăng nhập')
  }
  next()
}

const view = ({ id, title, done }) => ({ id, title, done })

function ownTask(req) {
  const task = tasks.find((t) => t.id === Number(req.params.id) && t.userId === req.userId)
  if (!task) throw new HttpError(404, 'Không tìm thấy công việc')
  return task
}

const router = express.Router()
router.use(requireAuth)

router.post('/', (req, res) => {
  const { title } = NewTask.parse(req.body)
  const task = { id: nextTaskId++, title, done: false, userId: req.userId }
  tasks.push(task)
  res.status(201).json(view(task))
})

const positive = (x, fallback) => (Number(x) >= 1 ? Math.floor(Number(x)) : fallback)

router.get('/', (req, res) => {
  const { done } = req.query
  let mine = tasks.filter((t) => t.userId === req.userId)
  if (done === 'true' || done === 'false') mine = mine.filter((t) => String(t.done) === done)
  const page = positive(req.query.page, 1)
  const limit = Math.min(positive(req.query.limit, 10), 50)
  const start = (page - 1) * limit
  res.json({ data: mine.slice(start, start + limit).map(view), total: mine.length })
})

router.patch('/:id', (req, res) => {
  const task = ownTask(req)
  Object.assign(task, TaskPatch.parse(req.body))
  res.json(view(task))
})

router.delete('/:id', (req, res) => {
  tasks.splice(tasks.indexOf(ownTask(req)), 1)
  res.sendStatus(204)
})

app.use('/auth', auth)
app.use('/tasks', router)

app.use(() => {
  throw new HttpError(404, 'Không có đường dẫn này')
})

app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: 'Dữ liệu không hợp lệ' })
  if (err.status) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('API sẵn sàng'))
@@tests
const api = (m, url, token, body) => { let r = request(app)[m](url); if (token) r = r.set('Authorization', `Bearer ${token}`); return body === undefined ? r : r.send(body) }
let n = 0
const vao = async () => { const c = { email: `u${++n}@test.vn`, password: 'matkhau123' }; await api('post', '/auth/register', null, c); return (await api('post', '/auth/login', null, c)).body.token }
test('Đăng ký', async () => { const res = await api('post', '/auth/register', null, { email: 'lan@test.vn', password: 'matkhau123' }); expect(res.status).toBe(201); expect(Object.keys(res.body).sort(), 'các trường trả về').toEqual(['email', 'id']); expect((await api('post', '/auth/register', null, { email: 'lan@test.vn', password: 'matkhau123' })).status, 'status khi email trùng').toBe(409); expect((await api('post', '/auth/register', null, { email: 'x@test.vn', password: '123' })).status, 'status khi mật khẩu ngắn').toBe(400) })
test('Đăng nhập', async () => { expect(typeof (await vao()), 'kiểu của token').toBe('string'); const res = await api('post', '/auth/login', null, { email: 'lan@test.vn', password: 'sai-roi-ma' }); expect(res.status).toBe(401); expect(typeof res.body.error, 'kiểu của error').toBe('string') })
test('Cần đăng nhập', async () => { expect((await api('get', '/tasks')).status, 'status khi thiếu token').toBe(401); expect((await api('get', '/tasks', 'abc')).status, 'status khi token giả').toBe(401) })
test('Tạo công việc', async () => { const t = await vao(); const res = await api('post', '/tasks', t, { title: 'Học Express' }); expect(res.status).toBe(201); expect(res.body.title).toBe('Học Express'); expect(res.body.done).toBe(false); expect((await api('post', '/tasks', t, { title: '' })).status, 'status khi title rỗng').toBe(400) })
test('Chỉ thấy việc của mình', async () => { const a = await vao(), b = await vao(); await api('post', '/tasks', a, { title: 'của A' }); expect((await api('get', '/tasks', b)).body, 'danh sách của B').toEqual({ data: [], total: 0 }); expect((await api('get', '/tasks', a)).body.total, 'số việc của A').toBe(1) })
test('Sửa một phần', async () => { const t = await vao(); const { body: v } = await api('post', '/tasks', t, { title: 'cũ' }); const res = await api('patch', `/tasks/${v.id}`, t, { done: true }); expect(res.body).toEqual({ id: v.id, title: 'cũ', done: true }); expect((await api('patch', `/tasks/${v.id}`, t, { done: 'có' })).status, 'status khi done sai kiểu').toBe(400) })
test('Không đụng được việc của người khác', async () => { const a = await vao(), b = await vao(); const { body: v } = await api('post', '/tasks', a, { title: 'bí mật' }); expect((await api('patch', `/tasks/${v.id}`, b, { title: 'hack' })).status, 'B sửa việc của A').toBe(404); expect((await api('delete', `/tasks/${v.id}`, b)).status, 'B xóa việc của A').toBe(404); expect((await api('get', '/tasks', a)).body.data[0].title, 'việc của A').toBe('bí mật') })
test('Xóa', async () => { const t = await vao(); const { body: v } = await api('post', '/tasks', t, { title: 'x' }); expect((await api('delete', `/tasks/${v.id}`, t)).status, 'status khi xóa').toBe(204); expect((await api('delete', `/tasks/${v.id}`, t)).status, 'status khi xóa lần hai').toBe(404) })
test('Lọc và phân trang', async () => { const t = await vao(); const ids = []; for (let i = 0; i < 12; i++) ids.push((await api('post', '/tasks', t, { title: 'việc ' + i })).body.id); for (const id of ids.slice(0, 3)) await api('patch', `/tasks/${id}`, t, { done: true }); const xong = (await api('get', '/tasks?done=true', t)).body; expect([xong.data.length, xong.total], 'số việc ?done=true').toEqual([3, 3]); const p2 = (await api('get', '/tasks?done=false&page=2&limit=5', t)).body; expect([p2.data.length, p2.total], 'trang 2 của việc chưa xong').toEqual([4, 9]) })
test('Đường dẫn lạ cũng trả về JSON lỗi', async () => { const res = await api('get', '/linh-tinh'); expect(res.status).toBe(404); expect(typeof res.body.error, 'kiểu của error').toBe('string') })
@@hints
- Làm đúng thứ tự ở phần lý thuyết. Đừng viết hết rồi mới chạy.
- Lưu userId trong mỗi task, nhưng bỏ nó ra khi trả về.
- Một hàm ownTask(req) tìm việc theo cả id lẫn userId, ném lỗi 404 nếu không có. PATCH và DELETE đều dùng.
- Schema cho PATCH: z.object({...}).partial(). Trường không gửi sẽ không xuất hiện trong kết quả.
- Middleware lỗi phân biệt ba loại: ZodError, lỗi có status, và lỗi lạ.

@@quiz ex-5-quiz | Ôn tập: Kiến trúc
? Tầng nào được phép biết về mã trạng thái HTTP?
+ Route
- Service
- Repository
- Cả ba
> Service ném lỗi nghiệp vụ. Tầng route dịch chúng sang HTTP. Nhờ vậy service dùng lại được ở nơi khác.
? Lợi ích lớn nhất của việc truyền repo vào service?
- Code chạy nhanh hơn
+ Thay được bằng repo giả khi kiểm thử, hoặc repo khác khi đổi database
- Ít file hơn
- Bắt buộc bởi Express
> Service chỉ phụ thuộc vào cách dùng repo, không phụ thuộc vào cách repo hoạt động.
? Vì sao z.infer tốt hơn tự viết interface cho body?
- Chạy nhanh hơn
+ Kiểu và phép kiểm tra lúc chạy luôn khớp nhau
- Interface không dùng được với Express
- Để giảm dung lượng
> Tự viết interface là thêm một nơi phải sửa, và nó không kiểm tra được gì khi chương trình chạy.
