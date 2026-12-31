@@unit ex-6 | express | Để dành | Backend nâng cao: hệ thống bền vững | express
@@summary
API chạy đúng khi mọi thứ thuận lợi thì ai cũng viết được. Chương này lo phần còn lại: khách bấm hai lần, hai người cùng sửa, token bị trộm, tiền bị trừ mà chưa cộng.
@@later
Khi đã xong chặng SQL và Máy chủ. Đây là những lỗi chỉ lộ ra khi app có nhiều người dùng.
@@goals
- Thiết kế phiên đăng nhập thu hồi được
- Chống xử lý trùng và chống ghi đè lẫn nhau
- Phân quyền theo vai trò, không rải if khắp nơi
- Dùng bộ nhớ đệm mà không trả dữ liệu cũ
@@guide
- Mỗi bài bắt đầu bằng một sự cố có thật. Hãy tự hỏi API cũ của bạn sẽ ra sao trong tình huống đó.
- Dùng thẻ API gửi cùng một request hai lần liền nhau để thấy khác biệt.
@@project
Quay lại API quản lý công việc ở dự án cuối, thêm refresh token, khóa chống trùng và kiểm tra phiên bản khi sửa.
@@docs
- OWASP API Security Top 10 | https://owasp.org/API-Security/
- Stripe: Idempotent requests | https://docs.stripe.com/api/idempotent_requests

@@lesson ex-refresh | Refresh token và xoay vòng | hard | 20
@@theory
JWT có một điểm yếu: đã phát ra thì **không thu hồi được** cho tới khi hết hạn. Đặt hạn 7 ngày thì kẻ trộm token dùng được 7 ngày. Đặt hạn 15 phút thì người dùng phải đăng nhập liên tục.

Giải pháp là hai loại token:

- **Access token**: JWT, sống 15 phút, gửi kèm mọi request
- **Refresh token**: chuỗi ngẫu nhiên, sống lâu, **lưu trên server**, chỉ dùng để đổi lấy cặp mới

**Xoay vòng.** Mỗi refresh token chỉ dùng được **một lần**. Đổi xong thì nhận cái mới, cái cũ bị đánh dấu đã dùng.

Điều hay nằm ở đây: nếu một token **đã dùng** lại xuất hiện, nghĩa là có hai người đang giữ nó, một trong hai là kẻ trộm. Không biết ai là ai, nên hủy **cả phiên** đó và bắt đăng nhập lại.
@@task
Tài khoản có sẵn `lan` với mật khẩu `123456`.

- `POST /login` nhận `{ username, password }`: `{ accessToken, refreshToken }`. Sai: 401
- `GET /me` cần `Authorization: Bearer <accessToken>`: `{ username }`. Sai: 401
- `POST /refresh` nhận `{ refreshToken }`: trả về cặp mới, token cũ hết tác dụng. Token lạ: 401
- Dùng lại token đã đổi: 401, và **mọi** refresh token sinh ra từ lần đăng nhập đó cũng bị hủy
- `POST /logout` nhận `{ refreshToken }`: hủy cả phiên, 204
- Hai lần đăng nhập là hai phiên riêng, phiên này bị hủy không ảnh hưởng phiên kia
@@starter
import express from 'express'
import jwt from 'jsonwebtoken'

const app = express()
app.use(express.json())

const SECRET = process.env.JWT_SECRET
const USERS = { lan: '123456' }
const refreshTokens = new Map()

app.listen(3000)
@@solution
import express from 'express'
import jwt from 'jsonwebtoken'

const app = express()
app.use(express.json())

const SECRET = process.env.JWT_SECRET
const USERS = { lan: '123456' }
const refreshTokens = new Map() // token -> { username, session, used }

function issue(username, session) {
  const refreshToken = crypto.randomUUID()
  refreshTokens.set(refreshToken, { username, session, used: false })
  return { accessToken: jwt.sign({ sub: username }, SECRET, { expiresIn: '15m' }), refreshToken }
}

function revoke(session) {
  for (const [token, r] of refreshTokens) if (r.session === session) refreshTokens.delete(token)
}

app.post('/login', (req, res) => {
  const { username, password } = req.body ?? {}
  if (!Object.hasOwn(USERS, username ?? '') || USERS[username] !== password) {
    return res.status(401).json({ error: 'Sai tên hoặc mật khẩu' })
  }
  res.json(issue(username, crypto.randomUUID()))
})

app.post('/refresh', (req, res) => {
  const token = req.body?.refreshToken
  const record = refreshTokens.get(token)
  if (!record) return res.status(401).json({ error: 'Phiên không hợp lệ' })
  if (record.used) {
    revoke(record.session)
    return res.status(401).json({ error: 'Phiên đã bị hủy vì lý do an toàn' })
  }
  record.used = true
  res.json(issue(record.username, record.session))
})

app.post('/logout', (req, res) => {
  const record = refreshTokens.get(req.body?.refreshToken)
  if (record) revoke(record.session)
  res.sendStatus(204)
})

app.get('/me', (req, res) => {
  try {
    const { sub } = jwt.verify(req.get('Authorization')?.replace(/^Bearer /, ''), SECRET)
    res.json({ username: sub })
  } catch {
    res.status(401).json({ error: 'Bạn cần đăng nhập' })
  }
})

app.listen(3000)
@@tests
const vao = async () => (await request(app).post('/login').send({ username: 'lan', password: '123456' })).body
const doi = (refreshToken) => request(app).post('/refresh').send({ refreshToken })
const toi = (t) => request(app).get('/me').set('Authorization', `Bearer ${t}`)
test('Đăng nhập và dùng access token', async () => { const p = await vao(); const res = await toi(p.accessToken); expect(res.status).toBe(200); expect(res.body).toEqual({ username: 'lan' }); expect((await request(app).post('/login').send({ username: 'lan', password: 'x' })).status, 'status khi sai mật khẩu').toBe(401) })
test('Refresh token không dùng làm access token được', async () => { const p = await vao(); expect((await toi(p.refreshToken)).status).toBe(401) })
test('Access token có hạn', async () => { const { accessToken } = await vao(); const { exp, iat } = JSON.parse(atob(accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); expect(exp - iat, 'thời hạn (giây)').toBe(900) })
test('Đổi lấy cặp mới', async () => { const a = await vao(); const res = await doi(a.refreshToken); expect(res.status).toBe(200); expect(res.body.refreshToken === a.refreshToken, 'refresh token giữ nguyên').toBe(false); expect((await toi(res.body.accessToken)).status, 'access token mới').toBe(200); expect((await doi(res.body.refreshToken)).status, 'đổi tiếp bằng token mới').toBe(200) })
test('Token lạ', async () => { expect((await doi('abc')).status).toBe(401); expect((await request(app).post('/refresh').send({})).status, 'thiếu token').toBe(401) })
test('Dùng lại token cũ thì cả phiên bị hủy', async () => { const a = await vao(); const b = (await doi(a.refreshToken)).body; expect((await doi(a.refreshToken)).status, 'dùng lại token cũ').toBe(401); expect((await doi(b.refreshToken)).status, 'token mới của phiên đó').toBe(401) })
test('Phiên khác không bị ảnh hưởng', async () => { const a = await vao(), khac = await vao(); await doi(a.refreshToken); await doi(a.refreshToken); expect((await doi(khac.refreshToken)).status, 'phiên khác').toBe(200) })
test('Đăng xuất', async () => { const a = await vao(); expect((await request(app).post('/logout').send({ refreshToken: a.refreshToken })).status).toBe(204); expect((await doi(a.refreshToken)).status, 'đổi token sau khi đăng xuất').toBe(401) })
@@hints
- Mỗi lần đăng nhập sinh một mã phiên. Mọi refresh token đổi ra sau đó giữ nguyên mã phiên này.
- Đừng xóa token đã dùng, chỉ đánh dấu used. Nếu xóa, bạn không phân biệt được token lạ với token bị trộm.
- revoke(session) xóa mọi token có cùng mã phiên.

@@lesson ex-idempotency | Bấm hai lần, trừ tiền một lần | hard | 20
@@theory
Khách bấm Thanh toán. Server trừ tiền xong thì mạng rớt, câu trả lời không về tới nơi. Ứng dụng tự động gửi lại. Khách bị trừ tiền **hai lần**.

Các cổng thanh toán giải quyết bằng một header do **client** sinh ra cho mỗi ý định mua:

```text
Idempotency-Key: 7f3a...
```

Server nhớ: khóa này đã xử lý, kết quả là đây. Gặp lại thì trả đúng kết quả cũ, không làm lại.

Hai tình huống khó hơn:

- **Request thứ hai tới khi request đầu chưa xong.** Chưa có kết quả để trả, nhưng cũng không được làm lại. Mẹo: lưu **Promise** thay vì lưu kết quả, và lưu ngay trước khi bắt đầu. Ai tới sau thì `await` cùng Promise đó.
- **Cùng khóa nhưng nội dung khác.** Đây là lỗi của client, phải báo cho họ biết.
@@task
Hàm `charge(amount)` có sẵn, mất một lúc mới xong và trả về mã giao dịch. Viết `POST /payments` nhận `{ amount }`:

- Thiếu header `Idempotency-Key`: 400
- Thành công: 201 và `{ id, amount }`
- Gửi lại cùng khóa, cùng nội dung: trả về y hệt lần đầu, kèm header `Idempotent-Replay: true`, **không** gọi `charge` nữa. Kể cả khi hai request tới cùng lúc
- Cùng khóa nhưng `amount` khác: 422
- `charge` thất bại: 502, và khóa đó được phép **thử lại**
@@starter
import express from 'express'

const app = express()
app.use(express.json())

let count = 0
async function charge(amount) {
  await new Promise((r) => setTimeout(r, 30))
  if (amount === 13) throw new Error('Ngân hàng từ chối')
  return ++count
}

app.post('/payments', async (req, res) => {
  const { amount } = req.body
  const id = await charge(amount)
  res.status(201).json({ id, amount })
})

app.get('/count', (req, res) => res.json({ count }))
app.listen(3000)
@@solution
import express from 'express'

const app = express()
app.use(express.json())

let count = 0
async function charge(amount) {
  await new Promise((r) => setTimeout(r, 30))
  if (amount === 13) throw new Error('Ngân hàng từ chối')
  return ++count
}

const seen = new Map() // khóa -> { amount, result: Promise }

app.post('/payments', async (req, res) => {
  const key = req.get('Idempotency-Key')
  if (!key) return res.status(400).json({ error: 'Thiếu header Idempotency-Key' })
  const { amount } = req.body

  const old = seen.get(key)
  if (old && old.amount !== amount) return res.status(422).json({ error: 'Khóa này đã dùng cho một nội dung khác' })

  const entry = old ?? { amount, result: charge(amount) }
  seen.set(key, entry)
  try {
    const id = await entry.result
    if (old) res.set('Idempotent-Replay', 'true')
    res.status(201).json({ id, amount })
  } catch (err) {
    if (seen.get(key) === entry) seen.delete(key)
    res.status(502).json({ error: err.message })
  }
})

app.get('/count', (req, res) => res.json({ count }))
app.listen(3000)
@@tests
const tra = (key, amount) => { const r = request(app).post('/payments'); return (key ? r.set('Idempotency-Key', key) : r).send({ amount }) }
const soLan = async () => (await request(app).get('/count')).body.count
test('Thiếu khóa', async () => { expect((await tra(null, 100)).status).toBe(400) })
test('Thanh toán bình thường', async () => { const res = await tra('k1', 100); expect(res.status).toBe(201); expect(res.body.amount).toBe(100); expect(res.headers['idempotent-replay'], 'header Idempotent-Replay lần đầu').toBeUndefined() })
test('Gửi lại thì trả kết quả cũ', async () => { const a = await tra('k2', 200); const truoc = await soLan(); const b = await tra('k2', 200); expect(b.status).toBe(201); expect(b.body, 'phản hồi lần hai').toEqual(a.body); expect(b.headers['idempotent-replay'], 'header Idempotent-Replay').toBe('true'); expect(await soLan(), 'số lần trừ tiền').toBe(truoc) })
test('Hai request tới cùng lúc', async () => { const truoc = await soLan(); const [a, b] = await Promise.all([tra('k3', 300), tra('k3', 300)]); expect(b.body, 'phản hồi của hai request').toEqual(a.body); expect((await soLan()) - truoc, 'số lần trừ tiền').toBe(1) })
test('Khóa khác nhau là hai lần mua', async () => { const a = await tra('k4', 50), b = await tra('k5', 50); expect(a.body.id === b.body.id, 'trùng mã giao dịch').toBe(false) })
test('Cùng khóa, khác số tiền', async () => { await tra('k6', 100); expect((await tra('k6', 999)).status).toBe(422) })
test('Thất bại thì được thử lại', async () => { expect((await tra('k7', 13)).status).toBe(502); expect((await tra('k7', 14)).status, 'thử lại cùng khóa').toBe(201) })
@@hints
- Map từ khóa tới { amount, result }, với result là Promise trả về từ charge(amount), chưa await.
- Phải lưu vào Map trước dòng await đầu tiên. Giữa hai lần await, không request nào chen vào được.
- Trong catch, xóa khóa khỏi Map để lần sau làm lại từ đầu.

@@lesson ex-version | Hai người cùng sửa một tài liệu | medium | 15
@@theory
Lan mở bài viết lúc 9:00. Minh cũng mở lúc 9:01, sửa và lưu lúc 9:05. Lan lưu lúc 9:10 với nội dung từ 9:00. Mọi thứ Minh viết **biến mất**, không ai nhận được cảnh báo.

Lỗi này gọi là **mất cập nhật**. Khóa tài liệu trong lúc sửa thì phiền, vì Lan đi ăn trưa là cả nhóm bị kẹt. Cách nhẹ nhàng hơn: gắn **số phiên bản**.

1. `GET` trả về phiên bản trong header `ETag: "3"`
2. Khi lưu, client gửi `If-Match: "3"`, nghĩa là "tôi sửa dựa trên bản 3"
3. Server so sánh. Vẫn là bản 3 thì lưu và lên bản 4. Đã khác thì từ chối bằng **412 Precondition Failed**

Client nhận 412 sẽ tải bản mới và hỏi người dùng. Cách này tên là khóa lạc quan: giả định hiếm khi đụng nhau, và chỉ kiểm tra lúc ghi.

Theo chuẩn HTTP, giá trị ETag có cả dấu nháy kép bên trong.
@@task
Với tài liệu có sẵn:

- `GET /docs/:id`: `{ id, content }`, kèm header `ETag` là phiên bản trong dấu nháy kép, bắt đầu từ `"1"`
- `PUT /docs/:id` nhận `{ content }`:
  - Thiếu `If-Match`: 428
  - `If-Match` không khớp phiên bản hiện tại: 412, không thay đổi gì
  - Khớp: lưu, tăng phiên bản, trả về tài liệu mới kèm `ETag` mới
- Tài liệu không tồn tại: 404
@@starter
import express from 'express'

const app = express()
app.use(express.json())

const docs = new Map([[1, { id: 1, content: 'Bản nháp đầu tiên' }]])

app.get('/docs/:id', (req, res) => {
  res.json(docs.get(Number(req.params.id)))
})

app.put('/docs/:id', (req, res) => {
  const doc = docs.get(Number(req.params.id))
  doc.content = req.body.content
  res.json(doc)
})

app.listen(3000)
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const docs = new Map([[1, { id: 1, content: 'Bản nháp đầu tiên', version: 1 }]])

const etag = (doc) => `"${doc.version}"`
const send = (res, doc) => res.set('ETag', etag(doc)).json({ id: doc.id, content: doc.content })

app.param('id', (req, res, next, id) => {
  req.doc = docs.get(Number(id))
  if (!req.doc) return res.status(404).json({ error: 'Không có tài liệu này' })
  next()
})

app.get('/docs/:id', (req, res) => {
  send(res, req.doc)
})

app.put('/docs/:id', (req, res) => {
  const { doc } = req
  const match = req.get('If-Match')
  if (!match) return res.status(428).json({ error: 'Cần header If-Match' })
  if (match !== etag(doc)) return res.status(412).json({ error: 'Tài liệu đã được người khác sửa' })
  doc.content = req.body.content
  doc.version++
  send(res, doc)
})

app.listen(3000)
@@tests
const lay = () => request(app).get('/docs/1')
const luu = (content, tag, id = 1) => { const r = request(app).put('/docs/' + id); return (tag ? r.set('If-Match', tag) : r).send({ content }) }
test('Phiên bản trong ETag', async () => { const res = await lay(); expect(res.headers.etag, 'header ETag').toBe('"1"'); expect(res.body).toEqual({ id: 1, content: 'Bản nháp đầu tiên' }) })
test('Lưu với đúng phiên bản', async () => { const cu = (await lay()).headers.etag; const res = await luu('mới', cu); expect(res.status).toBe(200); expect(res.body.content).toBe('mới'); expect(res.headers.etag === cu, 'ETag giữ nguyên').toBe(false); expect((await lay()).headers.etag, 'ETag khi đọc lại').toBe(res.headers.etag) })
test('Hai người cùng sửa', async () => { const chung = (await lay()).headers.etag; expect((await luu('của Minh', chung)).status, 'Minh lưu').toBe(200); expect((await luu('của Lan', chung)).status, 'Lan lưu').toBe(412); expect((await lay()).body.content, 'nội dung còn lại').toBe('của Minh') })
test('Thiếu If-Match', async () => { expect((await luu('x')).status).toBe(428) })
test('Tài liệu không tồn tại', async () => { expect((await request(app).get('/docs/99')).status, 'GET').toBe(404); expect((await luu('x', '"1"', 99)).status, 'PUT').toBe(404) })
@@hints
- Thêm trường version vào tài liệu, nhưng chỉ đưa ra ngoài qua header.
- ETag gồm cả dấu nháy: `"${doc.version}"`. So sánh nguyên chuỗi với req.get('If-Match').
- res.set('ETag', ...) phải gọi trước res.json(...).

@@lesson ex-rbac | Phân quyền theo vai trò | hard | 20
@@theory
Ban đầu chỉ có `if (user.role === 'admin')`. Rồi thêm biên tập viên, cộng tác viên, và các câu `if` rải khắp 50 route. Một ngày sếp hỏi "biên tập viên làm được những gì?", không ai trả lời được.

Tách **vai trò** khỏi **quyền**. Mọi luật nằm ở một bảng:

```js
const ROLES = {
  admin: ['post:create', 'post:edit:any', 'post:delete:any'],
  author: ['post:create', 'post:edit:own'],
}
```

Route chỉ hỏi quyền, không hỏi vai trò: `can(user, 'post:edit', post)`. Thêm vai trò mới là thêm một dòng vào bảng, không sửa route nào.

Hậu tố `:own` và `:any` xử lý câu hỏi "của ai": có `:any` thì được với mọi bài, có `:own` thì chỉ được với bài của mình.

Vai trò lạ không có trong bảng thì **không có quyền gì**. Khi không chắc, câu trả lời an toàn luôn là từ chối.
@@task
Người dùng lấy từ header `X-User` (có sẵn). Hoàn thành:

1. Hàm `can(user, action, post)`: `true` nếu vai trò có đúng quyền `action`, hoặc có `action:any`, hoặc có `action:own` và `post.author` là tên người dùng
2. `POST /posts` cần `post:create`: 201 và bài viết, `author` là người tạo
3. `PATCH /posts/:id` cần `post:edit`, `DELETE /posts/:id` cần `post:delete` (204)
4. Không có người dùng: 401. Không có bài: 404. Không đủ quyền: 403

Bảng quyền: `admin` làm được mọi thứ với mọi bài. `editor` tạo bài và sửa mọi bài, không xóa. `author` tạo bài, sửa và xóa bài của mình. `viewer` không có quyền nào.
@@starter
import express from 'express'

const app = express()
app.use(express.json())

const USERS = {
  sep: { name: 'sep', role: 'admin' },
  bien: { name: 'bien', role: 'editor' },
  lan: { name: 'lan', role: 'author' },
  minh: { name: 'minh', role: 'author' },
  khach: { name: 'khach', role: 'viewer' },
  la: { name: 'la', role: 'vai-tro-la' },
}
const posts = [{ id: 1, title: 'Chào', author: 'lan' }]
let nextId = 2

app.use((req, res, next) => {
  req.user = USERS[req.get('X-User')]
  next()
})

function can(user, action, post) {
  return true
}

app.listen(3000)
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const USERS = {
  sep: { name: 'sep', role: 'admin' },
  bien: { name: 'bien', role: 'editor' },
  lan: { name: 'lan', role: 'author' },
  minh: { name: 'minh', role: 'author' },
  khach: { name: 'khach', role: 'viewer' },
  la: { name: 'la', role: 'vai-tro-la' },
}
const posts = [{ id: 1, title: 'Chào', author: 'lan' }]
let nextId = 2

app.use((req, res, next) => {
  req.user = USERS[req.get('X-User')]
  next()
})

const ROLES = {
  admin: ['post:create', 'post:edit:any', 'post:delete:any'],
  editor: ['post:create', 'post:edit:any'],
  author: ['post:create', 'post:edit:own', 'post:delete:own'],
  viewer: [],
}

function can(user, action, post) {
  const allowed = ROLES[user.role] ?? []
  return (
    allowed.includes(action) ||
    allowed.includes(`${action}:any`) ||
    (allowed.includes(`${action}:own`) && post?.author === user.name)
  )
}

const fail = (res, status, error) => res.status(status).json({ error })

const requires = (action) => (req, res, next) => {
  if (!req.user) return fail(res, 401, 'Bạn cần đăng nhập')
  if (req.params.id) {
    req.post = posts.find((p) => p.id === Number(req.params.id))
    if (!req.post) return fail(res, 404, 'Không có bài viết này')
  }
  if (!can(req.user, action, req.post)) return fail(res, 403, 'Bạn không có quyền làm việc này')
  next()
}

app.post('/posts', requires('post:create'), (req, res) => {
  const post = { id: nextId++, title: req.body.title, author: req.user.name }
  posts.push(post)
  res.status(201).json(post)
})

app.patch('/posts/:id', requires('post:edit'), (req, res) => {
  req.post.title = req.body.title ?? req.post.title
  res.json(req.post)
})

app.delete('/posts/:id', requires('post:delete'), (req, res) => {
  posts.splice(posts.indexOf(req.post), 1)
  res.sendStatus(204)
})

app.listen(3000)
@@tests
const goi = (m, url, ai, body) => { let r = request(app)[m](url); if (ai) r = r.set('X-User', ai); return body ? r.send(body) : r }
const bai = async (ai) => (await goi('post', '/posts', ai, { title: 'bài của ' + ai })).body.id
test('Hàm can', () => { const p = { author: 'lan' }; expect([can(USERS.lan, 'post:edit', p), can(USERS.minh, 'post:edit', p), can(USERS.bien, 'post:edit', p), can(USERS.bien, 'post:delete', p)], 'lan sửa, minh sửa, bien sửa, bien xóa').toEqual([true, false, true, false]) })
test('Tạo bài', async () => { const res = await goi('post', '/posts', 'lan', { title: 'mới' }); expect(res.status).toBe(201); expect(res.body.author).toBe('lan'); expect((await goi('post', '/posts', 'khach', { title: 'x' })).status, 'khách tạo bài').toBe(403) })
test('Tác giả chỉ sửa được bài của mình', async () => { const id = await bai('lan'); expect((await goi('patch', '/posts/' + id, 'lan', { title: 'a' })).status, 'lan sửa').toBe(200); expect((await goi('patch', '/posts/' + id, 'minh', { title: 'b' })).status, 'minh sửa').toBe(403) })
test('Biên tập viên sửa được nhưng không xóa được', async () => { const id = await bai('lan'); const res = await goi('patch', '/posts/' + id, 'bien', { title: 'đã duyệt' }); expect(res.body.title).toBe('đã duyệt'); expect((await goi('delete', '/posts/' + id, 'bien')).status, 'biên tập viên xóa').toBe(403) })
test('Admin xóa được mọi bài', async () => { const id = await bai('minh'); expect((await goi('delete', '/posts/' + id, 'sep')).status).toBe(204) })
test('Vai trò lạ không có quyền gì', async () => { expect((await goi('post', '/posts', 'la', { title: 'x' })).status).toBe(403) })
test('401 và 404', async () => { expect((await goi('post', '/posts', null, { title: 'x' })).status, 'chưa đăng nhập').toBe(401); expect((await goi('delete', '/posts/999', 'sep')).status, 'bài không có').toBe(404) })
@@hints
- can: lấy danh sách quyền ROLES[user.role] ?? [], rồi kiểm tra ba khả năng bằng ||.
- Viết hàm tạo middleware requires(action) để mỗi route chỉ cần khai báo quyền nó cần.
- Thứ tự kiểm tra trong middleware: 401, 404, 403.

@@lesson ex-cache | Bộ nhớ đệm và làm mới | hard | 18
@@theory
Trang chủ gọi một truy vấn nặng mất 200ms, và cả nghìn người xem mỗi phút. Kết quả gần như không đổi, vậy sao phải tính lại nghìn lần?

Lưu kết quả lại kèm thời hạn (**TTL**). Phần dễ là lưu. Phần khó, và nổi tiếng là khó, là biết **khi nào phải bỏ**: vừa sửa giá xong mà khách vẫn thấy giá cũ là chuyện lớn. Vì vậy mỗi thao tác ghi phải xóa phần đệm liên quan.

Viết thành middleware thì route không cần biết gì về bộ đệm. Mẹo là **bọc** `res.json`: giữ hàm gốc, thay bằng hàm của mình, lưu lại dữ liệu rồi gọi hàm gốc.

```js
const goc = res.json.bind(res)
res.json = (data) => {
  luu(data)
  return goc(data)
}
```

Chỉ lưu phản hồi thành công. Lưu nhầm một lỗi 500 nghĩa là phát lại lỗi đó cho mọi người suốt cả phút.
@@task
Viết hàm `cache(seconds)` trả về middleware:

- Khóa đệm là `req.originalUrl`, nên `?page=1` và `?page=2` lưu riêng
- Lần đầu: chạy bình thường, header `X-Cache: MISS`. Các lần sau trong thời hạn: trả bản đã lưu, `X-Cache: HIT`, không chạy route
- Quá thời hạn thì tính lại. Dùng `Date.now()`
- Chỉ lưu khi status là 200

Viết hàm `clearCache(prefix)` xóa mọi khóa bắt đầu bằng `prefix`, và gọi nó khi `POST /products` thành công.
@@starter
import express from 'express'

const app = express()
app.use(express.json())

const products = [{ id: 1, name: 'Bàn' }, { id: 2, name: 'Ghế' }]
let queries = 0

const cache = (seconds) => (req, res, next) => next()
const clearCache = (prefix) => {}

app.get('/products', cache(60), (req, res) => {
  queries++
  res.json(products)
})

app.get('/products/:id', cache(60), (req, res) => {
  queries++
  const p = products.find((x) => x.id === Number(req.params.id))
  if (!p) return res.status(404).json({ error: 'Không có' })
  res.json(p)
})

app.post('/products', (req, res) => {
  const p = { id: products.length + 1, name: req.body.name }
  products.push(p)
  res.status(201).json(p)
})

app.get('/queries', (req, res) => res.json({ queries }))
app.listen(3000)
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const products = [{ id: 1, name: 'Bàn' }, { id: 2, name: 'Ghế' }]
let queries = 0

const store = new Map() // url -> { data, expires }

const cache = (seconds) => (req, res, next) => {
  const key = req.originalUrl
  const hit = store.get(key)
  if (hit && Date.now() < hit.expires) return res.set('X-Cache', 'HIT').json(hit.data)

  res.set('X-Cache', 'MISS')
  const json = res.json.bind(res)
  res.json = (data) => {
    if (res.statusCode === 200) store.set(key, { data: structuredClone(data), expires: Date.now() + seconds * 1000 })
    return json(data)
  }
  next()
}

const clearCache = (prefix) => {
  for (const key of store.keys()) if (key.startsWith(prefix)) store.delete(key)
}

app.get('/products', cache(60), (req, res) => {
  queries++
  res.json(products)
})

app.get('/products/:id', cache(60), (req, res) => {
  queries++
  const p = products.find((x) => x.id === Number(req.params.id))
  if (!p) return res.status(404).json({ error: 'Không có' })
  res.json(p)
})

app.post('/products', (req, res) => {
  const p = { id: products.length + 1, name: req.body.name }
  products.push(p)
  clearCache('/products')
  res.status(201).json(p)
})

app.get('/queries', (req, res) => res.json({ queries }))
app.listen(3000)
@@tests
const lay = (u) => request(app).get(u)
const soTruyVan = async () => (await lay('/queries')).body.queries
const tuaNhanh = async (giay, viec) => { const cu = Date.now; Date.now = () => cu() + giay * 1000; try { return await viec() } finally { Date.now = cu } }
test('MISS rồi HIT', async () => { const a = await lay('/products?a=1'); const truoc = await soTruyVan(); const b = await lay('/products?a=1'); expect([a.headers['x-cache'], b.headers['x-cache']], 'X-Cache hai lần').toEqual(['MISS', 'HIT']); expect(b.body, 'dữ liệu lần hai').toEqual(a.body); expect(await soTruyVan(), 'số truy vấn').toBe(truoc) })
test('Khác query là khác bản đệm', async () => { await lay('/products?page=1'); expect((await lay('/products?page=2')).headers['x-cache']).toBe('MISS') })
test('Hết hạn thì tính lại', async () => { await lay('/products?b=1'); expect((await tuaNhanh(59, () => lay('/products?b=1'))).headers['x-cache'], 'sau 59 giây').toBe('HIT'); expect((await tuaNhanh(61, () => lay('/products?b=1'))).headers['x-cache'], 'sau 61 giây').toBe('MISS') })
test('Không lưu lỗi', async () => { expect((await lay('/products/99')).status).toBe(404); const res = await lay('/products/99'); expect(res.headers['x-cache']).toBe('MISS'); expect(res.status).toBe(404) })
test('Thêm sản phẩm thì bản đệm bị xóa', async () => { const truoc = (await lay('/products')).body.length; await request(app).post('/products').send({ name: 'Đèn' }); const res = await lay('/products'); expect(res.headers['x-cache']).toBe('MISS'); expect(res.body.length, 'số sản phẩm').toBe(truoc + 1) })
@@hints
- Map từ URL tới { data, expires }. Còn hạn khi Date.now() < expires.
- Bọc res.json trước khi gọi next(). Lúc hàm bọc chạy, res.statusCode đã có giá trị cuối cùng.
- clearCache: lặp qua store.keys() và so startsWith.

@@lesson ex-transfer | Chuyển tiền: tất cả hoặc không gì cả | hard | 20
@@theory
Chuyển tiền gồm hai bước: trừ người gửi, cộng người nhận. Nếu bước hai hỏng, tiền **bốc hơi**. Cơ sở dữ liệu giải quyết bằng **giao dịch** (transaction): một nhóm thay đổi được ghi trọn vẹn, hoặc quay về như chưa có gì.

Ta mô phỏng bằng cách làm việc trên **bản nháp**: sao chép dữ liệu, sửa bản nháp, xong xuôi mới thay bản thật bằng bản nháp. Có lỗi giữa chừng thì vứt bản nháp.

Còn một mối nguy khác: **hai lệnh chạy xen kẽ**. Lan có 100, gửi hai lệnh 80 cùng lúc. Cả hai đều đọc thấy 100, đều thấy đủ tiền, và cả hai đều thành công. Vì vậy các giao dịch phải **xếp hàng**, lệnh sau chờ lệnh trước xong:

```js
let hang = Promise.resolve()
function xepHang(viec) {
  const kq = hang.then(viec)
  hang = kq.catch(() => {}) // lệnh hỏng không làm kẹt cả hàng
  return kq
}
```
@@task
Viết hàm `transaction(work)`:

- `work(draft)` là hàm bất đồng bộ nhận **bản sao** của `db` và sửa trực tiếp trên đó
- `work` xong thì `db` nhận mọi thay đổi. `work` ném lỗi thì `db` giữ nguyên, lỗi được ném tiếp
- Các giao dịch chạy lần lượt, không xen kẽ. Trả về giá trị mà `work` trả về

Dùng nó cho `POST /transfers` nhận `{ from, to, amount }`:

- `amount` không phải số nguyên dương, hoặc `from` trùng `to`: 400
- Tài khoản không tồn tại: 404. Không đủ tiền: 409
- Thành công: 201 và `{ id, from, to, amount }`, đồng thời ghi vào `db.history`

`pause()` có sẵn, giả lập độ trễ của cơ sở dữ liệu. Giữ các lời gọi này trong lúc trừ và cộng tiền.
@@starter
import express from 'express'

const app = express()
app.use(express.json())

let db = { accounts: { lan: 100, minh: 50, dongbang: 0 }, history: [] }
const pause = () => new Promise((r) => setTimeout(r, 5))

async function transaction(work) {
  return work(db)
}

app.post('/transfers', async (req, res) => {
  const { from, to, amount } = req.body
  const result = await transaction(async (draft) => {
    const balance = draft.accounts[from]
    await pause()
    draft.accounts[from] = balance - amount
    await pause()
    draft.accounts[to] += amount
    return { from, to, amount }
  })
  res.status(201).json(result)
})

app.get('/db', (req, res) => res.json(db))
app.listen(3000)
@@solution
import express from 'express'

const app = express()
app.use(express.json())

let db = { accounts: { lan: 100, minh: 50, dongbang: 0 }, history: [] }
const pause = () => new Promise((r) => setTimeout(r, 5))

let queue = Promise.resolve()
function transaction(work) {
  const result = queue.then(async () => {
    const draft = structuredClone(db)
    const value = await work(draft)
    db = draft
    return value
  })
  queue = result.catch(() => {})
  return result
}

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

app.post('/transfers', async (req, res) => {
  const { from, to, amount } = req.body
  if (!Number.isInteger(amount) || amount <= 0) throw new HttpError(400, 'Số tiền không hợp lệ')
  if (from === to) throw new HttpError(400, 'Không thể chuyển cho chính mình')

  const result = await transaction(async (draft) => {
    const balance = draft.accounts[from]
    if (balance === undefined) throw new HttpError(404, 'Không có tài khoản gửi')
    if (balance < amount) throw new HttpError(409, 'Không đủ tiền')
    await pause()
    draft.accounts[from] = balance - amount
    await pause()
    if (draft.accounts[to] === undefined) throw new HttpError(404, 'Không có tài khoản nhận')
    draft.accounts[to] += amount
    const transfer = { id: draft.history.length + 1, from, to, amount }
    draft.history.push(transfer)
    return transfer
  })
  res.status(201).json(result)
})

app.get('/db', (req, res) => res.json(db))

app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ error: err.status ? err.message : 'Lỗi hệ thống' })
})

app.listen(3000)
@@tests
const chuyen = (from, to, amount) => request(app).post('/transfers').send({ from, to, amount })
const xem = async () => (await request(app).get('/db')).body
const tong = async () => Object.values((await xem()).accounts).reduce((a, b) => a + b, 0)
test('Chuyển thành công', async () => { const res = await chuyen('lan', 'minh', 30); expect(res.status).toBe(201); expect(res.body.amount).toBe(30); const { accounts, history } = await xem(); expect([accounts.lan, accounts.minh], 'số dư lan, minh').toEqual([70, 80]); expect(history.length, 'số dòng lịch sử').toBe(1) })
test('Không đủ tiền', async () => { const truoc = await xem(); expect((await chuyen('dongbang', 'minh', 1)).status).toBe(409); expect(await xem(), 'dữ liệu sau khi thất bại').toEqual(truoc) })
test('Người nhận không tồn tại thì tiền không mất', async () => { const truoc = await xem(); expect((await chuyen('lan', 'ma', 10)).status).toBe(404); expect(await xem(), 'dữ liệu sau khi thất bại').toEqual(truoc) })
test('Dữ liệu sai', async () => { for (const a of [0, -5, 1.5, '10', undefined]) expect((await chuyen('lan', 'minh', a)).status, `status khi amount là ${a}`).toBe(400); expect((await chuyen('lan', 'lan', 5)).status, 'chuyển cho chính mình').toBe(400) })
test('Lỗi giữa chừng thì quay về như cũ', async () => { const truoc = await xem(); await expect(transaction(async (d) => { d.accounts.lan = 0; d.history.push('rác'); await pause(); throw new Error('mất điện') })).rejects.toThrow('mất điện'); expect(await xem(), 'dữ liệu sau khi thất bại').toEqual(truoc) })
test('Hai lệnh cùng lúc không tiêu quá số dư', async () => { const truoc = await tong(); const { accounts } = await xem(); const kq = await Promise.all([chuyen('lan', 'minh', accounts.lan), chuyen('lan', 'minh', accounts.lan)]); expect(kq.map((r) => r.status).sort(), 'status của hai lệnh').toEqual([201, 409]); expect((await xem()).accounts.lan, 'số dư của lan').toBe(0); expect(await tong(), 'tổng tiền trong hệ thống').toBe(truoc) })
test('Lệnh hỏng không làm kẹt lệnh sau', async () => { const kq = await Promise.all([chuyen('ma', 'minh', 1), chuyen('minh', 'lan', 1)]); expect(kq.map((r) => r.status), 'status của hai lệnh').toEqual([404, 201]) })
@@hints
- structuredClone(db) tạo bản sao sâu. Sao chép bằng spread chỉ được một lớp, accounts bên trong vẫn là đồ chung.
- transaction: nối vào hàng đợi, trong đó tạo bản nháp, await work(draft), rồi mới gán db = draft.
- Việc kiểm tra số dư phải nằm bên trong giao dịch. Kiểm tra bên ngoài thì tới lượt chạy số dư có thể đã khác.

@@quiz ex-6-quiz | Ôn tập: Hệ thống bền vững
? Vì sao dùng lại một refresh token đã đổi thì phải hủy cả phiên?
- Vì token cũ chiếm bộ nhớ
+ Vì có hai người cùng giữ token đó, và một trong hai có thể là kẻ trộm
- Vì JWT không cho phép dùng lại
- Để người dùng đổi mật khẩu
> Server không phân biệt được ai là chủ thật. Hủy phiên buộc cả hai đăng nhập lại, và chỉ chủ thật có mật khẩu.
? Ai sinh ra Idempotency-Key?
- Server, khi nhận request
- Cơ sở dữ liệu
+ Client, một khóa cho mỗi ý định của người dùng
- Trình duyệt tự thêm
> Client gửi lại request cũ với đúng khóa cũ. Nếu server sinh khóa thì mỗi lần gửi lại sẽ thành một khóa mới.
? Status 412 trong bài sửa tài liệu có nghĩa gì?
- Tài liệu đã bị xóa
- Người dùng chưa đăng nhập
+ Tài liệu đã thay đổi so với bản người dùng đang sửa
- Nội dung quá dài
> Điều kiện If-Match không còn đúng. Client nên tải bản mới rồi để người dùng quyết định.
? Khi nào phải xóa bộ nhớ đệm của danh sách sản phẩm?
- Mỗi khi có người xem
- Chỉ khi server khởi động lại
+ Mỗi khi có thao tác ghi làm danh sách thay đổi
- Không cần, chờ hết hạn là được
> Chờ hết hạn thì khách thấy dữ liệu cũ trong lúc đó. Với giá tiền hay tồn kho, điều này không chấp nhận được.
