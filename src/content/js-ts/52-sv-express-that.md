@@unit sv-2 | server | Xây server | Express đủ cứng để chạy thật | express
@@summary
API chạy được trên máy bạn chưa chắc sống nổi ngoài Internet. Chương này thêm những lớp mà server thật nào cũng có: header an toàn, CORS đúng, đăng nhập bằng cookie và biết ai đứng sau proxy.
@@goals
- Hiểu CORS để cấu hình đúng thay vì mở toang
- Làm đăng nhập bằng phiên với cookie an toàn
- Lấy đúng IP người dùng khi đứng sau nginx
@@guide
- Mỗi bài là một lớp middleware. Để ý thứ tự app.use, nhiều lỗi nằm ở đó.
- Bấm Chạy, mở thẻ API, gửi request rồi nhìn các header trả về.
- Trong dự án thật bạn sẽ dùng thư viện helmet, cors, express-session. Tự viết một lần để biết chúng làm gì.
@@project
Mở API của bạn trên securityheaders.com sau khi deploy, hoặc chạy npx autocannon để xem nó chịu được bao nhiêu request mỗi giây.
@@docs
- Express: Production best practices, security | https://expressjs.com/en/advanced/best-practice-security.html
- MDN: CORS | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS
- OWASP: Session Management | https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html

@@lesson sv-header | Lớp áo giáp mỏng | easy | 10
@@theory
Vài header trả về chặn được cả một nhóm tấn công, mà chỉ tốn một middleware:

- `X-Content-Type-Options: nosniff`: trình duyệt không được đoán kiểu file. File `.txt` người dùng tải lên sẽ không bị chạy như JavaScript.
- `X-Frame-Options: DENY`: không trang nào được nhúng bạn vào khung ẩn để lừa người dùng bấm.
- `Strict-Transport-Security: max-age=31536000`: từ giờ trong một năm chỉ vào bằng HTTPS. Chỉ có nghĩa khi trang đã chạy HTTPS.
- `Referrer-Policy: strict-origin-when-cross-origin`: không để lộ đường dẫn đầy đủ sang trang khác.

Và **bỏ bớt** một cái: Express tự khoe `X-Powered-By: Express`. Người quét lỗ hổng sẽ biết phải thử gì trước.

```js
app.disable('x-powered-by')
```

Lỗi cũng cần mặc áo. Mặc định, Express trả về **cả ngăn xếp lỗi** khi chưa đặt `NODE_ENV=production`, để lộ đường dẫn file trên máy chủ. Hãy tự viết middleware lỗi: người dùng nhận một câu chung chung, chi tiết chỉ nằm trong log.
@@task
Thêm vào server:

1. Bốn header ở trên cho **mọi** response, kể cả 404 và 500
2. Bỏ `X-Powered-By`
3. Đường dẫn không tồn tại trả `404` kèm JSON `{ loi: 'Không có đường dẫn này' }`
4. Lỗi bất ngờ trả `500` kèm `{ loi: 'Lỗi máy chủ' }`, và in lỗi gốc bằng `console.error`. Body JSON hỏng thì `err.status` là `400`: khi đó trả `400` kèm `{ loi: 'Dữ liệu gửi lên không hợp lệ' }`
@@starter
import express from 'express'

const app = express()
app.use(express.json())

app.get('/api/sach', (req, res) => res.json([{ id: 1, ten: 'Số đỏ' }]))
app.post('/api/sach', (req, res) => res.status(201).json(req.body))
app.get('/api/hong', () => {
  throw new Error('Không kết nối được postgres://sach:mat-khau@db')
})

app.listen(3000)
@@solution
import express from 'express'

const app = express()
app.disable('x-powered-by')

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Strict-Transport-Security': 'max-age=31536000',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  })
  next()
})
app.use(express.json())

app.get('/api/sach', (req, res) => res.json([{ id: 1, ten: 'Số đỏ' }]))
app.post('/api/sach', (req, res) => res.status(201).json(req.body))
app.get('/api/hong', () => {
  throw new Error('Không kết nối được postgres://sach:mat-khau@db')
})

app.use((req, res) => res.status(404).json({ loi: 'Không có đường dẫn này' }))

app.use((err, req, res, next) => {
  if (err.status === 400) return res.status(400).json({ loi: 'Dữ liệu gửi lên không hợp lệ' })
  console.error(err)
  res.status(500).json({ loi: 'Lỗi máy chủ' })
})

app.listen(3000)
@@tests
const du = (r) => { expect(r.headers['x-content-type-options']).toBe('nosniff'); expect(r.headers['x-frame-options']).toBe('DENY'); expect(r.headers['strict-transport-security']).toBe('max-age=31536000'); expect(r.headers['referrer-policy']).toBe('strict-origin-when-cross-origin') }
test('Header có ở response thường', async () => { const r = await request(app).get('/api/sach'); expect(r.status).toBe(200); du(r) })
test('Không khoe X-Powered-By', async () => expect((await request(app).get('/api/sach')).headers['x-powered-by']).toBe(undefined))
test('404 là JSON và có header', async () => { const r = await request(app).get('/khong-co'); expect(r.status).toBe(404); expect(r.body).toEqual({ loi: 'Không có đường dẫn này' }); du(r) })
test('500 không lộ gì', async () => { const r = await request(app).get('/api/hong'); expect(r.status).toBe(500); expect(r.body).toEqual({ loi: 'Lỗi máy chủ' }); expect(r.text.includes('mat-khau')).toBe(false); du(r) })
test('Chi tiết lỗi có trong log', async () => { await request(app).get('/api/hong'); expect(logs.some((l) => l.includes('Không kết nối được'))).toBe(true) })
test('JSON hỏng là lỗi của người gửi', async () => { const r = await request(app).post('/api/sach').set('Content-Type', 'application/json').send('{"ten": '); expect(r.status).toBe(400); expect(r.body).toEqual({ loi: 'Dữ liệu gửi lên không hợp lệ' }); du(r) })
@@hints
- Middleware đặt header phải đứng trước express.json(), vì JSON hỏng sẽ nhảy thẳng tới middleware lỗi.
- app.use((req, res) => ...) đặt sau mọi route sẽ bắt những đường dẫn không ai nhận.
- Middleware lỗi có bốn tham số và đứng cuối cùng.

@@lesson sv-cors | CORS: ai được gọi API | medium | 14
@@theory
Trang ở `https://tiemsach.example` gọi API ở `https://api.tiemsach.example`. Khác tên miền nên trình duyệt hỏi: API có đồng ý không? Server trả lời bằng header:

```
Access-Control-Allow-Origin: https://tiemsach.example
```

Thiếu header đó thì JavaScript không đọc được kết quả, và console hiện dòng chữ đỏ quen thuộc.

**CORS không bảo vệ server.** Curl và Postman chẳng quan tâm. Nó bảo vệ **người dùng**: trang xấu `evil.example` không đọc trộm được dữ liệu bằng cookie của họ.

**Preflight**: trước những request có thể gây thay đổi (PUT, DELETE, hoặc gửi JSON), trình duyệt gửi thử một request `OPTIONS` hỏi xem được phép không. Server trả `204` kèm:

```
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type
Access-Control-Max-Age: 600
```

Muốn gửi kèm cookie thì cần `Access-Control-Allow-Credentials: true`, và khi đó Allow-Origin **không được là `*`**. Nhiều người chữa bằng cách chép nguyên header `Origin` của request vào, tức là cho phép **mọi trang** dùng cookie của người dùng. Đừng làm vậy. Hãy có danh sách.

Vì câu trả lời đổi theo `Origin`, thêm `Vary: Origin` để CDN không trả nhầm bản của trang này cho trang kia.
@@task
Viết middleware `cors(danhSach)`:

- `Origin` có trong danh sách: đặt `Access-Control-Allow-Origin` bằng đúng origin đó và `Access-Control-Allow-Credentials: true`
- Mọi response đều có `Vary: Origin`
- Origin lạ, hoặc không có Origin (curl): không đặt header cho phép nào, request vẫn đi tiếp bình thường
- Request `OPTIONS` có header `Access-Control-Request-Method` từ origin hợp lệ: trả `204` ngay, kèm ba header preflight như ở trên
- `OPTIONS` từ origin lạ: trả `403`

So sánh origin phải **bằng đúng**. `https://tiemsach.example.evil.com` không phải trang của bạn.
@@starter
import express from 'express'

const app = express()

function cors(danhSach) {
  return (req, res, next) => {
    res.set('Access-Control-Allow-Origin', req.get('Origin') ?? '*')
    res.set('Access-Control-Allow-Credentials', 'true')
    next()
  }
}

app.use(cors(['https://tiemsach.example', 'http://localhost:5173']))
app.use(express.json())
app.get('/api/toi', (req, res) => res.json({ ten: 'An' }))
app.put('/api/toi', (req, res) => res.json(req.body))
app.listen(3000)
@@solution
import express from 'express'

const app = express()

function cors(danhSach) {
  const choPhep = new Set(danhSach)
  return (req, res, next) => {
    res.set('Vary', 'Origin')
    const origin = req.get('Origin')
    const duoc = choPhep.has(origin)
    if (duoc) {
      res.set('Access-Control-Allow-Origin', origin)
      res.set('Access-Control-Allow-Credentials', 'true')
    }
    if (req.method === 'OPTIONS' && req.get('Access-Control-Request-Method')) {
      if (!duoc) return res.sendStatus(403)
      res.set({
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '600',
      })
      return res.status(204).end()
    }
    next()
  }
}

app.use(cors(['https://tiemsach.example', 'http://localhost:5173']))
app.use(express.json())
app.get('/api/toi', (req, res) => res.json({ ten: 'An' }))
app.put('/api/toi', (req, res) => res.json(req.body))
app.listen(3000)
@@tests
const NHA = 'https://tiemsach.example'
const cho = (r) => r.headers['access-control-allow-origin']
test('Trang nhà được phép', async () => { const r = await request(app).get('/api/toi').set('Origin', NHA); expect(r.status).toBe(200); expect(cho(r)).toBe(NHA); expect(r.headers['access-control-allow-credentials']).toBe('true') })
test('Trang lạ không có header cho phép', async () => { for (const o of ['https://evil.example', 'https://tiemsach.example.evil.com', 'null']) { const r = await request(app).get('/api/toi').set('Origin', o); expect(cho(r), o).toBe(undefined); expect(r.headers['access-control-allow-credentials']).toBe(undefined); expect(r.status).toBe(200) } })
test('Curl không có Origin vẫn dùng được', async () => { const r = await request(app).get('/api/toi'); expect(r.status).toBe(200); expect(cho(r)).toBe(undefined) })
test('Luôn có Vary: Origin', async () => { expect((await request(app).get('/api/toi')).headers.vary).toContain('Origin'); expect((await request(app).get('/api/toi').set('Origin', NHA)).headers.vary).toContain('Origin') })
test('Preflight hợp lệ', async () => { const r = await request(app).options('/api/toi').set('Origin', NHA).set('Access-Control-Request-Method', 'PUT'); expect(r.status).toBe(204); expect(cho(r)).toBe(NHA); expect(r.headers['access-control-allow-methods']).toContain('PUT'); expect(r.headers['access-control-allow-headers'].toLowerCase()).toContain('content-type'); expect(r.headers['access-control-max-age']).toBe('600') })
test('Preflight từ trang lạ', async () => { const r = await request(app).options('/api/toi').set('Origin', 'https://evil.example').set('Access-Control-Request-Method', 'PUT'); expect(r.status).toBe(403); expect(cho(r)).toBe(undefined) })
@@hints
- Dùng Set và has(origin) để so bằng đúng, không dùng includes trên chuỗi hay startsWith.
- Đặt Vary trước mọi nhánh if.
- Preflight là OPTIONS có thêm header Access-Control-Request-Method. Trả lời xong thì return, đừng gọi next.

@@lesson sv-phien | Đăng nhập bằng phiên | hard | 20
@@theory
JWT tự mang thông tin theo người dùng. Cách còn lại, vẫn rất phổ biến, là **phiên**: server giữ thông tin, người dùng chỉ cầm một **mã ngẫu nhiên** trong cookie.

| | Phiên | JWT |
|---|---|---|
| Đăng xuất ngay lập tức | Xóa phiên là xong | Khó, phải chờ hết hạn |
| Server phải nhớ | Có, thường để trong Redis | Không |
| Hợp với | Trang web của chính bạn | Nhiều dịch vụ, app di động |

Cookie giữ mã phiên cần đủ ba cờ:

- `HttpOnly`: JavaScript không đọc được, nên lỗi XSS không lấy trộm được phiên
- `Secure`: chỉ gửi qua HTTPS
- `SameSite=Lax`: trang khác gửi form sang thì cookie không đi kèm, chặn CSRF

```js
res.cookie('phien', ma, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 7 * 864e5 })
res.clearCookie('phien')
```

**Mã phải khó đoán**: `crypto.randomUUID()` được, còn `Date.now()` hay số tăng dần thì không.

**Đăng nhập xong phải cấp mã mới**, dù người dùng đã có sẵn một mã. Nếu không, kẻ xấu gài trước một mã vào máy nạn nhân, chờ họ đăng nhập rồi dùng chung mã đó. Đây là *session fixation*.
@@task
Hoàn thành ba đường dẫn, dùng `Map` làm kho phiên:

- `POST /api/dang-nhap` với `{ ten, matKhau }`: đúng thì tạo phiên mới, đặt cookie `phien` đủ ba cờ và `maxAge` 7 ngày, trả `{ ten }`. Sai tên hay sai mật khẩu đều trả `401` kèm **cùng một câu** `{ loi: 'Sai tên hoặc mật khẩu' }`
- `GET /api/toi`: trả `{ ten }`, chưa đăng nhập hoặc phiên quá 7 ngày thì `401` kèm `{ loi: 'Chưa đăng nhập' }`
- `POST /api/dang-xuat`: xóa phiên trong kho, xóa cookie, trả `204`

Đăng nhập khi đang có phiên cũ thì phiên cũ phải bị hủy. Hàm `docCookie(req)` đã viết sẵn.
@@starter
import express from 'express'

const app = express()
app.use(express.json())

const NGUOI = [{ ten: 'an', matKhau: 'mat-khau-cua-an' }, { ten: 'binh', matKhau: 'binh-123' }]
const TUAN = 7 * 24 * 3600 * 1000
const phien = new Map() // mã -> { ten, het }

const docCookie = (req) =>
  Object.fromEntries((req.get('Cookie') ?? '').split('; ').filter(Boolean).map((c) => c.split('=')))

app.post('/api/dang-nhap', (req, res) => {
  const n = NGUOI.find((x) => x.ten === req.body.ten)
  if (!n) return res.status(401).json({ loi: 'Không có người này' })
  res.cookie('phien', n.ten)
  res.json({ ten: n.ten })
})

app.listen(3000)
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const NGUOI = [{ ten: 'an', matKhau: 'mat-khau-cua-an' }, { ten: 'binh', matKhau: 'binh-123' }]
const TUAN = 7 * 24 * 3600 * 1000
const phien = new Map() // mã -> { ten, het }

const docCookie = (req) =>
  Object.fromEntries((req.get('Cookie') ?? '').split('; ').filter(Boolean).map((c) => c.split('=')))

app.post('/api/dang-nhap', (req, res) => {
  const { ten, matKhau } = req.body ?? {}
  const n = NGUOI.find((x) => x.ten === ten && x.matKhau === matKhau)
  if (!n) return res.status(401).json({ loi: 'Sai tên hoặc mật khẩu' })

  phien.delete(docCookie(req).phien)
  const ma = crypto.randomUUID()
  phien.set(ma, { ten: n.ten, het: Date.now() + TUAN })
  res.cookie('phien', ma, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: TUAN })
  res.json({ ten: n.ten })
})

app.get('/api/toi', (req, res) => {
  const ma = docCookie(req).phien
  const p = phien.get(ma)
  if (!p || p.het < Date.now()) {
    phien.delete(ma)
    return res.status(401).json({ loi: 'Chưa đăng nhập' })
  }
  res.json({ ten: p.ten })
})

app.post('/api/dang-xuat', (req, res) => {
  phien.delete(docCookie(req).phien)
  res.clearCookie('phien')
  res.status(204).end()
})

app.listen(3000)
@@tests
const vao = (ten, matKhau, cookie) => { const r = request(app).post('/api/dang-nhap'); return (cookie ? r.set('Cookie', cookie) : r).send({ ten, matKhau }) }
const banh = (r) => [r.headers['set-cookie']].flat()[0]
const ma = (r) => banh(r).split(';')[0]
const toi = (c) => request(app).get('/api/toi').set('Cookie', c)
test('Đăng nhập rồi xem mình là ai', async () => { const r = await vao('an', 'mat-khau-cua-an'); expect(r.status).toBe(200); expect(r.body).toEqual({ ten: 'an' }); expect((await toi(ma(r))).body).toEqual({ ten: 'an' }) })
test('Cookie đủ ba cờ và có hạn', async () => { const c = banh(await vao('an', 'mat-khau-cua-an')); expect(c).toMatch(/HttpOnly/i); expect(c).toMatch(/Secure/i); expect(c).toMatch(/SameSite=Lax/i); expect(c).toMatch(/Max-Age=604800/i) })
test('Sai tên và sai mật khẩu trả lời giống hệt nhau', async () => { const a = await vao('khong-co', 'x'); const b = await vao('an', 'sai'); expect(a.status).toBe(401); expect(b.status).toBe(401); expect(a.body).toEqual({ loi: 'Sai tên hoặc mật khẩu' }); expect(b.body).toEqual(a.body) })
test('Mã phiên ngẫu nhiên, không đoán được', async () => { const [a, b] = [ma(await vao('an', 'mat-khau-cua-an')), ma(await vao('an', 'mat-khau-cua-an'))]; expect(a === b).toBe(false); expect(a.length).toBeGreaterThan(25); expect(a.includes('=an')).toBe(false) })
test('Tự chế cookie thì không vào được', async () => { for (const c of ['phien=an', 'phien=1', 'khac=2']) expect((await toi(c)).status).toBe(401); expect((await request(app).get('/api/toi')).body).toEqual({ loi: 'Chưa đăng nhập' }) })
test('Đăng xuất là hết, dù còn giữ cookie cũ', async () => { const c = ma(await vao('binh', 'binh-123')); const r = await request(app).post('/api/dang-xuat').set('Cookie', c); expect(r.status).toBe(204); expect(ma(r)).toBe('phien='); expect((await toi(c)).status).toBe(401) })
test('Đăng nhập lại thì cấp mã mới, mã cũ hết dùng', async () => { const cu = ma(await vao('an', 'mat-khau-cua-an')); const moi = ma(await vao('binh', 'binh-123', cu)); expect(moi === cu).toBe(false); expect((await toi(cu)).status).toBe(401); expect((await toi(moi)).body).toEqual({ ten: 'binh' }) })
test('Hết hạn sau 7 ngày', async () => { const c = ma(await vao('an', 'mat-khau-cua-an')); const that = Date.now; Date.now = () => that() + 8 * 864e5; try { expect((await toi(c)).status).toBe(401) } finally { Date.now = that } })
@@hints
- find với cả ten lẫn matKhau, nên hai trường hợp sai đi chung một nhánh.
- phien.delete(docCookie(req).phien) trước khi cấp mã mới. Xóa một khóa không có thì cũng không sao.
- Lưu het: Date.now() + TUAN và kiểm tra ở server. maxAge của cookie chỉ là lời nhờ trình duyệt.
- res.clearCookie('phien') rồi res.status(204).end().

@@lesson sv-proxy | Ai đang gọi, thật sự | medium | 14
@@theory
Khi đứng sau nginx, mọi request tới app đều có IP là `127.0.0.1`. nginx ghi IP thật vào header `X-Forwarded-For`, và nếu đi qua nhiều lớp thì mỗi lớp **nối thêm vào cuối**:

```
X-Forwarded-For: 1.2.3.4, 10.0.0.5
```

Cái bẫy: **ai cũng tự gửi được header này**. Nếu bạn lấy giá trị đầu tiên, kẻ tấn công gửi `X-Forwarded-For: 8.8.8.8` và nginx nối thêm thành `8.8.8.8, <IP thật>`. Bạn tin con số giả, và giới hạn tần suất vô dụng vì mỗi lần họ đổi một IP.

Cách đúng: bạn biết mình đứng sau **mấy lớp proxy**, nên đếm **từ phải sang**. Một lớp thì lấy phần tử cuối, hai lớp thì lấy phần tử kế cuối. Những gì bên trái là do người ngoài viết, không tin được.

Express làm việc này khi bạn khai:

```js
app.set('trust proxy', 1)   // tin đúng một lớp
```

Đặt `true` là tin hết, tức là lấy phần tử đầu tiên, tức là tự mở cửa.
@@task
Viết hàm `ipThat(socketIp, xff, soLop)`:

- `soLop` là 0: bỏ qua header, trả `socketIp`
- `soLop` là `n`: chuỗi đầy đủ là các IP trong `xff` rồi tới `socketIp`. Bỏ `n` phần tử cuối (là các proxy), phần tử cuối còn lại là người dùng.
- Header thiếu, hoặc có ít phần tử hơn cần: lấy phần tử xa nhất đang có
- Bỏ khoảng trắng thừa và phần tử trống

Rồi viết middleware `gioiHan(soLan, giay)` dùng `req.ipThat`: quá số lần trong khoảng thời gian thì trả `429` kèm header `Retry-After` là số giây còn lại (làm tròn lên). Đếm riêng từng IP, cửa sổ tính từ lần đầu tiên.
@@starter
import express from 'express'

function ipThat(socketIp, xff, soLop) {
  return xff?.split(',')[0] ?? socketIp
}

function gioiHan(soLan, giay) {
  return (req, res, next) => next()
}

const app = express()
app.use((req, res, next) => {
  req.ipThat = ipThat(req.get('X-Test-Socket') ?? '127.0.0.1', req.get('X-Forwarded-For'), 1)
  next()
})
app.get('/api/ip', (req, res) => res.json({ ip: req.ipThat }))
app.post('/api/dang-nhap', gioiHan(3, 60), (req, res) => res.json({ ok: true }))
app.listen(3000)
@@solution
import express from 'express'

function ipThat(socketIp, xff, soLop) {
  if (!soLop) return socketIp
  const chuoi = [...(xff ?? '').split(',').map((x) => x.trim()).filter(Boolean), socketIp]
  return chuoi[Math.max(0, chuoi.length - 1 - soLop)]
}

function gioiHan(soLan, giay) {
  const so = new Map()
  return (req, res, next) => {
    const nay = Date.now()
    let o = so.get(req.ipThat)
    if (!o || o.het <= nay) so.set(req.ipThat, (o = { lan: 0, het: nay + giay * 1000 }))
    o.lan++
    if (o.lan > soLan) {
      res.set('Retry-After', String(Math.ceil((o.het - nay) / 1000)))
      return res.status(429).json({ loi: 'Thử lại sau ít phút' })
    }
    next()
  }
}

const app = express()
app.use((req, res, next) => {
  req.ipThat = ipThat(req.get('X-Test-Socket') ?? '127.0.0.1', req.get('X-Forwarded-For'), 1)
  next()
})
app.get('/api/ip', (req, res) => res.json({ ip: req.ipThat }))
app.post('/api/dang-nhap', gioiHan(3, 60), (req, res) => res.json({ ok: true }))
app.listen(3000)
@@tests
test('Không có proxy thì không tin header', () => expect(ipThat('5.5.5.5', '1.1.1.1', 0)).toBe('5.5.5.5'))
test('Một lớp proxy', () => expect(ipThat('127.0.0.1', '1.2.3.4', 1)).toBe('1.2.3.4'))
test('Header giả bị bỏ qua', () => expect(ipThat('127.0.0.1', '8.8.8.8, 1.2.3.4', 1)).toBe('1.2.3.4'))
test('Hai lớp: CDN rồi nginx', () => expect(ipThat('127.0.0.1', '8.8.8.8,1.2.3.4 , 10.0.0.5', 2)).toBe('1.2.3.4'))
test('Thiếu header', () => { expect(ipThat('127.0.0.1', undefined, 1)).toBe('127.0.0.1'); expect(ipThat('127.0.0.1', '1.2.3.4', 3)).toBe('1.2.3.4'); expect(ipThat('9.9.9.9', ' , ', 1)).toBe('9.9.9.9') })
test('Giới hạn theo IP thật', async () => { const thu = (x) => request(app).post('/api/dang-nhap').set('X-Forwarded-For', x); for (let i = 0; i < 3; i++) expect((await thu(`8.8.8.${i}, 1.1.1.1`)).status).toBe(200); const r = await thu('7.7.7.7, 1.1.1.1'); expect(r.status, 'đổi IP giả liên tục vẫn bị chặn').toBe(429); expect(Number(r.headers['retry-after'])).toBeGreaterThan(50); expect((await thu('2.2.2.2')).status, 'người khác không bị vạ lây').toBe(200) })
test('Hết cửa sổ thì được thử lại', async () => { const thu = () => request(app).post('/api/dang-nhap').set('X-Forwarded-For', '3.3.3.3'); for (let i = 0; i < 4; i++) await thu(); const that = Date.now; Date.now = () => that() + 61e3; try { expect((await thu()).status).toBe(200) } finally { Date.now = that } })
@@hints
- Dựng mảng [các IP trong header, socketIp]. Người dùng nằm ở vị trí length - 1 - soLop.
- Math.max(0, ...) lo trường hợp header ngắn hơn số lớp.
- gioiHan: Map từ IP sang { lan, het }. Hết hạn hoặc chưa có thì tạo ô mới.

@@quiz sv-2-quiz | Sống ngoài Internet
? API bật `Access-Control-Allow-Origin: *`, dữ liệu là danh sách sách công khai, không dùng cookie. Có ổn không?
+ Ổn, đây là dữ liệu ai cũng xem được
- Không, dấu * luôn nguy hiểm
- Không, vì hacker sẽ xóa được dữ liệu
> Dấu * chỉ thành vấn đề khi API dựa vào cookie hoặc nằm trong mạng nội bộ.
? Cờ nào ngăn JavaScript đọc cookie phiên?
- Secure
+ HttpOnly
- SameSite
> Secure lo đường truyền, SameSite lo request từ trang khác.
? Vì sao báo "Sai tên hoặc mật khẩu" thay vì "Không có người này"?
- Ngắn hơn
+ Để kẻ xấu không dò được email nào có tài khoản
- Vì HTTP quy định
> Trang quên mật khẩu cũng vậy: luôn nói nếu email có tài khoản thì chúng tôi đã gửi thư.
? App sau nginx, `req.ip` luôn là 127.0.0.1. Sửa thế nào?
- Lấy phần tử đầu của X-Forwarded-For
- app.set('trust proxy', true)
+ app.set('trust proxy', 1)
> Hai cách kia đều tin giá trị do người dùng tự viết.
? Ưu điểm lớn nhất của phiên so với JWT là gì?
- Nhanh hơn
+ Hủy được ngay lập tức, ví dụ khi đăng xuất hoặc khóa tài khoản
- Không cần cookie
> Đổi lại server phải nhớ phiên, và nhiều máy app thì phải để phiên ở chỗ chung như Redis.
