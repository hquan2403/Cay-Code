@@unit ex-4 | express | Backend thực chiến | Kiểm tra dữ liệu và bảo mật | express
@@summary
Đăng ký, đăng nhập, phân quyền: những phần mà backend nào cũng có và là nơi dễ sai nhất.
@@goals
- Kiểm tra dữ liệu bằng Zod
- Lưu mật khẩu an toàn với bcrypt
- Xác thực bằng JWT và phân quyền
@@guide
- Đừng tự chế thuật toán mã hóa. Dùng thư viện đã được kiểm chứng.
- Khóa bí mật nằm trong biến môi trường process.env, không bao giờ nằm trong code hay trên GitHub.
- Với mọi route, tự hỏi: người khác thay id trên URL thì có xem được dữ liệu của tôi không?
@@project
Thêm đăng ký và đăng nhập vào API phim của bạn. Mỗi người chỉ thấy và sửa được phim của chính mình.
@@docs
- Zod | https://zod.dev
- Express: Bảo mật trong thực tế | https://expressjs.com/en/advanced/best-practice-security.html
- Giới thiệu JWT | https://jwt.io/introduction

@@lesson ex-zod | Kiểm tra dữ liệu với Zod | medium | 8
@@theory
Viết `if` kiểm tra từng trường rất nhanh mỏi. **Zod** mô tả hình dạng dữ liệu một lần, rồi kiểm tra giúp bạn:

```js
import { z } from 'zod'

const User = z.object({
  ten: z.string().min(2),
  tuoi: z.number().int().min(13),
  vaiTro: z.enum(['user', 'admin']).default('user'),
})

const kq = User.safeParse(req.body)
if (!kq.success) return res.status(400).json(kq.error.issues)
kq.data   // dữ liệu sạch, trường lạ đã bị loại bỏ
```

- `safeParse` không ném lỗi, trả về `{ success, data }` hoặc `{ success, error }`
- Mỗi phần tử trong `error.issues` có `path` (mảng vị trí) và `message`
- Trong TypeScript, `z.infer<typeof User>` cho bạn luôn kiểu dữ liệu
@@task
1. Viết middleware `kiemTra(schema)`: kiểm tra `req.body`
   - Sai: 400 và `{ loi: { <tên trường>: <thông báo> } }`
   - Đúng: thay `req.body` bằng dữ liệu đã làm sạch rồi đi tiếp
2. Viết schema `DatBan`:
   - `ten`: chuỗi ít nhất 2 ký tự, thông báo `'Tên quá ngắn'`
   - `soNguoi`: số nguyên từ 1 đến 20
   - `ghiChu`: chuỗi, không bắt buộc, mặc định `''`
3. Gắn vào `POST /dat-ban`
@@starter
import express from 'express'
import { z } from 'zod'
const app = express()
app.use(express.json())

const kiemTra = (schema) => (req, res, next) => {
  next()
}

const DatBan = z.object({})

app.post('/dat-ban', (req, res) => {
  res.status(201).json(req.body)
})

app.listen(3000)
@@solution
import express from 'express'
import { z } from 'zod'
const app = express()
app.use(express.json())

const kiemTra = (schema) => (req, res, next) => {
  const kq = schema.safeParse(req.body)
  if (!kq.success) {
    const loi = Object.fromEntries(kq.error.issues.map((i) => [i.path.join('.'), i.message]))
    return res.status(400).json({ loi })
  }
  req.body = kq.data
  next()
}

const DatBan = z.object({
  ten: z.string().min(2, 'Tên quá ngắn'),
  soNguoi: z.number().int().min(1).max(20),
  ghiChu: z.string().default(''),
})

app.post('/dat-ban', kiemTra(DatBan), (req, res) => {
  res.status(201).json(req.body)
})

app.listen(3000)
@@tests
const gui = (b) => request(app).post('/dat-ban').send(b)
test('Hợp lệ, có giá trị mặc định', async () => { const res = await gui({ ten: 'An', soNguoi: 4 }); expect(res.status).toBe(201); expect(res.body).toEqual({ ten: 'An', soNguoi: 4, ghiChu: '' }) })
test('Trường lạ bị loại bỏ', async () => { const res = await gui({ ten: 'An', soNguoi: 4, giamGia: 100 }); expect('giamGia' in res.body, 'phản hồi có giamGia').toBe(false) })
test('Tên ngắn', async () => { const res = await gui({ ten: 'A', soNguoi: 4 }); expect(res.status).toBe(400); expect(res.body.loi).toEqual({ ten: 'Tên quá ngắn' }) })
test('Nhiều lỗi cùng lúc', async () => { const res = await gui({ ten: 'A', soNguoi: 99 }); expect(Object.keys(res.body.loi).sort(), 'các trường bị lỗi').toEqual(['soNguoi', 'ten']) })
test('Số người phải là số nguyên', async () => { expect((await gui({ ten: 'An', soNguoi: 2.5 })).status, 'status khi 2.5').toBe(400); expect((await gui({ ten: 'An', soNguoi: '4' })).status, "status khi '4'").toBe(400) })
@@hints
- Đổi issues thành object: Object.fromEntries(issues.map((i) => [i.path.join('.'), i.message]))
- Gán req.body = kq.data để các hàm sau dùng dữ liệu sạch.

@@lesson ex-bcrypt | Đăng ký và băm mật khẩu | medium | 8
@@theory
Không bao giờ lưu mật khẩu nguyên văn. Nếu dữ liệu bị lộ, mọi tài khoản mất theo, kể cả ở trang khác vì người ta hay dùng lại mật khẩu.

Hãy lưu kết quả **băm** (hash): biến đổi một chiều, không giải ngược được.

```js
import bcrypt from 'bcryptjs'

const hash = await bcrypt.hash('matkhau', 10)
await bcrypt.compare('matkhau', hash)   // true
```

- Số `10` là độ tốn công. Băm cố tình chậm để kẻ tấn công không dò nhanh được
- Bcrypt tự thêm **muối** ngẫu nhiên, nên cùng một mật khẩu ra hai hash khác nhau. Vì vậy phải so bằng `compare`, không so bằng `===`

Khi trả user về cho client, luôn bỏ trường mật khẩu ra.
@@task
Viết `POST /dang-ky` với body `{ email, matKhau }`:

- `matKhau` dưới 8 ký tự hoặc thiếu trường: 400
- Email đã tồn tại (không phân biệt hoa thường): 409 và `{ loi: 'Email đã được dùng' }`
- Thành công: lưu vào `users` dạng `{ id, email, hash }` với email viết thường, trả về 201 và `{ id, email }`

Dùng độ tốn công `4` cho bài này chạy nhanh. Dự án thật dùng từ 10 trở lên.
@@starter
import express from 'express'
import bcrypt from 'bcryptjs'
const app = express()
app.use(express.json())

const users = []

app.post('/dang-ky', async (req, res) => {
  const { email, matKhau } = req.body
  users.push({ id: users.length + 1, email, matKhau })
  res.status(201).json(users.at(-1))
})

app.listen(3000)
@@solution
import express from 'express'
import bcrypt from 'bcryptjs'
const app = express()
app.use(express.json())

const users = []

app.post('/dang-ky', async (req, res) => {
  const { email, matKhau } = req.body ?? {}
  if (typeof email !== 'string' || typeof matKhau !== 'string' || matKhau.length < 8) {
    return res.status(400).json({ loi: 'Cần email và mật khẩu từ 8 ký tự' })
  }
  const emailChuan = email.trim().toLowerCase()
  if (users.some((u) => u.email === emailChuan)) {
    return res.status(409).json({ loi: 'Email đã được dùng' })
  }
  const user = { id: users.length + 1, email: emailChuan, hash: await bcrypt.hash(matKhau, 4) }
  users.push(user)
  res.status(201).json({ id: user.id, email: user.email })
})

app.listen(3000)
@@tests
import bc from 'bcryptjs'
const dk = (b) => request(app).post('/dang-ky').send(b)
test('Đăng ký thành công, không lộ mật khẩu', async () => { const res = await dk({ email: 'An@Example.com', matKhau: 'matkhau123' }); expect(res.status).toBe(201); expect(res.body).toEqual({ id: 1, email: 'an@example.com' }) })
test('Mật khẩu được băm bằng bcrypt', async () => { const u = users[0]; expect(JSON.stringify(u).includes('matkhau123'), 'dữ liệu lưu có mật khẩu gốc').toBe(false); expect(await bc.compare('matkhau123', u.hash), 'compare với hash đã lưu').toBe(true) })
test('Email trùng', async () => { const res = await dk({ email: 'AN@example.com', matKhau: 'khac12345' }); expect(res.status).toBe(409); expect(res.body).toEqual({ loi: 'Email đã được dùng' }) })
test('Mật khẩu ngắn hoặc thiếu trường', async () => { expect((await dk({ email: 'b@b.c', matKhau: '123' })).status, 'status khi mật khẩu ngắn').toBe(400); expect((await dk({ email: 'b@b.c' })).status, 'status khi thiếu mật khẩu').toBe(400) })
@@hints
- Chuẩn hóa email thành chữ thường trước khi vừa kiểm tra vừa lưu.
- await bcrypt.hash(matKhau, 4), và lưu vào trường hash.
- Tự dựng object trả về: { id: user.id, email: user.email }

@@lesson ex-jwt | Đăng nhập với JWT | hard | 10
@@theory
HTTP không nhớ gì giữa các request. Sau khi đăng nhập, server phát cho client một **token** để chứng minh danh tính ở những lần sau.

**JWT** là token có chữ ký:

```js
import jwt from 'jsonwebtoken'

const token = jwt.sign({ sub: user.id }, BI_MAT, { expiresIn: '1h' })
const data = jwt.verify(token, BI_MAT)   // ném lỗi nếu giả mạo hoặc hết hạn
```

Client gửi token trong header: `Authorization: Bearer <token>`.

Hai điều hay bị hiểu nhầm:

- JWT được **ký**, không được **mã hóa**. Ai cũng đọc được nội dung, nên đừng bỏ thông tin nhạy cảm vào.
- Khi đăng nhập sai, đừng nói rõ "sai mật khẩu" hay "không có email này". Trả lời chung để kẻ xấu không dò được email nào tồn tại.
@@task
Có sẵn một user `an@example.com`, mật khẩu `matkhau123`.

1. `POST /dang-nhap` nhận `{ email, matKhau }`. Đúng: trả về `{ token }`, trong token có `sub` là id user, hạn 1 giờ. Sai email hoặc sai mật khẩu: 401 và `{ loi: 'Email hoặc mật khẩu không đúng' }`
2. Middleware `dangNhap`: đọc header `Authorization: Bearer <token>`. Hợp lệ thì gắn `req.userId`. Thiếu, sai, hết hạn: 401 và `{ loi: 'Bạn cần đăng nhập' }`
3. `GET /toi`: cần đăng nhập, trả về `{ id, email }`
@@starter
import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
const app = express()
app.use(express.json())

const BI_MAT = process.env.JWT_SECRET
const users = [{ id: 7, email: 'an@example.com', hash: bcrypt.hashSync('matkhau123', 4) }]

app.listen(3000)
@@solution
import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
const app = express()
app.use(express.json())

const BI_MAT = process.env.JWT_SECRET
const users = [{ id: 7, email: 'an@example.com', hash: bcrypt.hashSync('matkhau123', 4) }]

app.post('/dang-nhap', async (req, res) => {
  const { email, matKhau } = req.body ?? {}
  const user = users.find((u) => u.email === email)
  if (!user || !(await bcrypt.compare(String(matKhau), user.hash))) {
    return res.status(401).json({ loi: 'Email hoặc mật khẩu không đúng' })
  }
  res.json({ token: jwt.sign({ sub: String(user.id) }, BI_MAT, { expiresIn: '1h' }) })
})

function dangNhap(req, res, next) {
  const token = req.get('Authorization')?.replace(/^Bearer /, '')
  try {
    req.userId = Number(jwt.verify(token, BI_MAT).sub)
    next()
  } catch {
    res.status(401).json({ loi: 'Bạn cần đăng nhập' })
  }
}

app.get('/toi', dangNhap, (req, res) => {
  const { id, email } = users.find((u) => u.id === req.userId)
  res.json({ id, email })
})

app.listen(3000)
@@tests
import jwt2 from 'jsonwebtoken'
const vao = (email, matKhau) => request(app).post('/dang-nhap').send({ email, matKhau })
const toi = (t) => { const r = request(app).get('/toi'); return t ? r.set('Authorization', `Bearer ${t}`) : r }
test('Đăng nhập đúng nhận được token', async () => { const res = await vao('an@example.com', 'matkhau123'); expect(res.status).toBe(200); const d = jwt2.verify(res.body.token, process.env.JWT_SECRET); expect(String(d.sub), 'sub trong token').toBe('7'); expect(d.exp - d.iat, 'thời hạn (giây)').toBe(3600) })
test('Sai mật khẩu và sai email báo lỗi giống nhau', async () => { const a = await vao('an@example.com', 'sai'), b = await vao('khong@co.vn', 'matkhau123'); expect(a.status, 'status khi sai mật khẩu').toBe(401); expect(b.status, 'status khi sai email').toBe(401); expect(a.body, 'phản hồi khi sai mật khẩu').toEqual(b.body) })
test('GET /toi với token', async () => { const { body } = await vao('an@example.com', 'matkhau123'); const res = await toi(body.token); expect(res.body).toEqual({ id: 7, email: 'an@example.com' }) })
test('Thiếu hoặc giả token', async () => { expect((await toi()).status, 'status khi thiếu token').toBe(401); const gia = jwt2.sign({ sub: '7' }, 'khoa-khac'); expect((await toi(gia)).status, 'status khi token giả').toBe(401) })
test('Token hết hạn', async () => { const cu = jwt2.sign({ sub: '7' }, process.env.JWT_SECRET, { expiresIn: -10 }); const res = await toi(cu); expect(res.status).toBe(401); expect(res.body).toEqual({ loi: 'Bạn cần đăng nhập' }) })
@@hints
- Gộp hai trường hợp sai vào một điều kiện: !user || !(await bcrypt.compare(...))
- jwt.verify ném lỗi khi token sai, nên bọc bằng try/catch. Nó cũng ném lỗi khi token là undefined.
- Bỏ phần "Bearer " ở đầu header trước khi verify.
- Nếu id trong token là chuỗi, đổi sang số trước khi tìm user.

@@lesson ex-owner | Chỉ chủ nhân mới được sửa | medium | 8
@@theory
**Xác thực** (authentication): bạn là ai? **Phân quyền** (authorization): bạn được làm gì?

Lỗ hổng phổ biến nhất của API là chỉ làm phần đầu: đã kiểm tra đăng nhập, nhưng quên kiểm tra **dữ liệu này có phải của người đó** không. Chỉ cần đổi số trên URL là xem được đơn hàng của người khác. Lỗi này gọi là IDOR.

```js
const don = donHang.find((d) => d.id === id)
if (!don || don.chuId !== req.userId) return res.sendStatus(404)
```

Trả về 404 thay cho 403 ở đây có chủ ý: người lạ không biết được bản ghi đó có tồn tại hay không.
@@task
Middleware `dangNhap` có sẵn, đọc header `X-User` để đơn giản hóa. Viết:

- `GET /don`: chỉ các đơn của người đang đăng nhập. Admin thấy tất cả
- `GET /don/:id`: chủ đơn hoặc admin xem được. Người khác, hoặc đơn không tồn tại: 404
- `DELETE /don/:id`: chủ đơn hoặc admin. Đơn có `trangThai` là `'daGiao'` thì không ai xóa được: 409. Thành công: 204
@@starter
import express from 'express'
const app = express()

const users = { an: { id: 'an' }, mai: { id: 'mai' }, sep: { id: 'sep', admin: true } }
const don = [
  { id: 1, chu: 'an', trangThai: 'moi' },
  { id: 2, chu: 'mai', trangThai: 'moi' },
  { id: 3, chu: 'an', trangThai: 'daGiao' },
]

app.use((req, res, next) => {
  req.user = users[req.get('X-User')]
  if (!req.user) return res.sendStatus(401)
  next()
})

app.get('/don', (req, res) => res.json(don))

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const users = { an: { id: 'an' }, mai: { id: 'mai' }, sep: { id: 'sep', admin: true } }
const don = [
  { id: 1, chu: 'an', trangThai: 'moi' },
  { id: 2, chu: 'mai', trangThai: 'moi' },
  { id: 3, chu: 'an', trangThai: 'daGiao' },
]

app.use((req, res, next) => {
  req.user = users[req.get('X-User')]
  if (!req.user) return res.sendStatus(401)
  next()
})

const duocXem = (user, d) => user.admin || d.chu === user.id

function timDon(req, res, next) {
  const d = don.find((x) => x.id === Number(req.params.id))
  if (!d || !duocXem(req.user, d)) return res.sendStatus(404)
  req.don = d
  next()
}

app.get('/don', (req, res) => res.json(don.filter((d) => duocXem(req.user, d))))

app.get('/don/:id', timDon, (req, res) => res.json(req.don))

app.delete('/don/:id', timDon, (req, res) => {
  if (req.don.trangThai === 'daGiao') return res.sendStatus(409)
  don.splice(don.indexOf(req.don), 1)
  res.sendStatus(204)
})

app.listen(3000)
@@tests
const lam = (ai, m, url) => request(app)[m](url).set('X-User', ai)
test('Mỗi người thấy đơn của mình', async () => { expect((await lam('an', 'get', '/don')).body.map((d) => d.id), 'đơn của an').toEqual([1, 3]); expect((await lam('sep', 'get', '/don')).body.length, 'số đơn sếp thấy').toBe(3) })
test('Không xem được đơn của người khác', async () => { expect((await lam('an', 'get', '/don/2')).status, 'an xem đơn của mai').toBe(404); expect((await lam('mai', 'get', '/don/2')).status, 'mai xem đơn của mình').toBe(200); expect((await lam('sep', 'get', '/don/2')).status, 'sếp xem').toBe(200) })
test('Không xóa được đơn của người khác', async () => { expect((await lam('an', 'delete', '/don/2')).status, 'an xóa đơn của mai').toBe(404); expect((await lam('mai', 'get', '/don/2')).status, 'đơn vẫn còn').toBe(200) })
test('Đơn đã giao không xóa được', async () => { expect((await lam('an', 'delete', '/don/3')).status, 'an xóa').toBe(409); expect((await lam('sep', 'delete', '/don/3')).status, 'sếp xóa').toBe(409) })
test('Xóa đơn của mình', async () => { expect((await lam('an', 'delete', '/don/1')).status, 'status').toBe(204); expect((await lam('an', 'get', '/don/1')).status, 'xem lại').toBe(404) })
@@hints
- Viết hàm duocXem(user, don) dùng cho cả ba route.
- Tách middleware timDon: tìm đơn, kiểm tra quyền, gắn vào req.don.

@@quiz ex-4-quiz | Ôn tập: Bảo mật
? Vì sao không so sánh hash bcrypt bằng ===?
- Hash là object
+ Mỗi lần băm có muối ngẫu nhiên nên kết quả khác nhau
- === chậm hơn
- Hash bị mã hóa
> compare đọc muối nằm trong hash cũ rồi mới băm và so sánh.
? Bỏ thứ gì vào JWT là sai lầm?
- ID người dùng
- Vai trò
+ Mật khẩu
- Thời hạn
> Nội dung JWT ai cũng giải mã base64 để đọc được. Chữ ký chỉ chống sửa đổi.
? Khóa bí mật nên đặt ở đâu?
- Trong code, ở đầu file
- Trong file README
+ Biến môi trường, không đưa lên Git
- Trong localStorage của trình duyệt
> Dùng file .env ở máy mình và thêm nó vào .gitignore. Trên server thì cấu hình qua bảng điều khiển của nơi lưu trữ.
? User A đổi URL từ /don/5 sang /don/6 và xem được đơn của B. Đó là lỗi gì?
- Thiếu xác thực
+ Thiếu kiểm tra quyền sở hữu
- Sai mã trạng thái
- SQL injection
> A đã đăng nhập hợp lệ. Vấn đề là server không kiểm tra đơn 6 có phải của A không.
