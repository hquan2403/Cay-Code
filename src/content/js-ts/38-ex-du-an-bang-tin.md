@@unit da-bang-tin | express | Dự án thực tế | Fullstack: mạng xã hội Xóm Code | express
@@summary
Dự án lớn nhất của khóa học. Bạn viết server Express, rồi viết giao diện React gọi vào chính server đó, ngay trong một khung xem trước.
@@brief
- Đăng ký, đăng nhập, giữ phiên khi tải lại trang
- Bảng tin mới nhất trước, bấm để xem thêm
- Đăng bài, xóa bài của mình
- Thích bài phản hồi tức thì, bình luận
@@goals
- Thiết kế API phục vụ đúng thứ giao diện cần
- Dùng JWT từ đầu này tới đầu kia
- Xử lý phân trang, cập nhật lạc quan và lỗi trên một ứng dụng thật
@@guide
- Bước 1 đến 3 viết server, bước 4 đến 7 viết giao diện. Khung xem trước dùng server bạn đã nộp. Bài chấm dùng server mẫu nên điểm phần giao diện không phụ thuộc vào phần server.
- Mở thẻ Console để thấy cả console.log của server, có chữ [server] ở đầu.
- Trong khung xem trước, tài khoản và bài viết được giữ khi bạn sửa giao diện.
@@project
Tách thành hai thư mục server và client chạy trên máy bạn, thay mảng bằng cơ sở dữ liệu thật, rồi đưa cả hai lên mạng. Đây là dự án đáng để đầu hồ sơ xin việc.
@@docs
- Express: Xử lý lỗi | https://expressjs.com/en/guide/error-handling.html
- React: useOptimistic | https://react.dev/reference/react/useOptimistic
- jwt.io | https://jwt.io

@@lesson bt-tai-khoan | Bước 1 (server): Tài khoản | hard | 25
@@theory
Trước khi viết code, hãy vẽ luồng:

1. Người dùng đăng ký, nhận về **token**
2. Giao diện cất token, gửi kèm mọi request sau đó trong header `Authorization: Bearer <token>`
3. Khi mở lại trang, giao diện hỏi `GET /api/me`: "token này là của ai?"

Vì vậy cả đăng ký lẫn đăng nhập đều trả về cùng một dạng `{ token, user }`. Đăng ký xong vào thẳng luôn, khỏi bắt người dùng gõ lại.

Hai quy tắc bảo mật bạn đã gặp ở chương trước:

- Mật khẩu chỉ lưu dạng băm bằng `bcrypt`
- Đăng nhập sai thì báo chung chung, không nói rõ là sai tên hay sai mật khẩu, để kẻ xấu không dò được tên nào có thật

Mọi lỗi nên có dạng `{ error: 'câu tiếng Việt' }`, vì giao diện sẽ hiện thẳng câu đó cho người dùng.
@@task
- `POST /api/register` nhận `{ username, password }`: 201 và `{ token, user: { id, username } }`
  - `username` bỏ khoảng trắng hai đầu và đổi về chữ thường, còn 3 đến 20 ký tự `a-z`, `0-9`, `_`. `password` từ 6 ký tự. Sai: 400
  - Trùng tên: 409
- `POST /api/login`: 200 và cùng dạng trên. Sai: 401
- `GET /api/me`: `{ id, username }`. Thiếu token hoặc token hỏng: 401
- Mọi lỗi có dạng `{ error }`, kể cả đường dẫn không tồn tại (404)
@@starter
import express from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const app = express()
app.use(express.json())

const SECRET = process.env.JWT_SECRET
const users = []

app.listen(3000, () => console.log('Xóm Code mở cửa'))
@@solution
import express from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const app = express()
app.use(express.json())

const SECRET = process.env.JWT_SECRET
const users = []

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const Account = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'Tên gồm 3 đến 20 ký tự a-z, 0-9 hoặc _'),
  password: z.string().min(6, 'Mật khẩu cần ít nhất 6 ký tự'),
})

const publicUser = ({ id, username }) => ({ id, username })
const session = (user) => ({ token: jwt.sign({ sub: String(user.id) }, SECRET, { expiresIn: '7d' }), user: publicUser(user) })

// Gắn req.user nếu token đúng. Không có token thì vẫn cho qua, để trang công khai dùng được.
function readUser(req, res, next) {
  try {
    const token = req.get('Authorization')?.replace(/^Bearer /, '')
    const { sub } = jwt.verify(token, SECRET)
    req.user = users.find((u) => u.id === Number(sub))
  } catch {
    req.user = undefined
  }
  next()
}
app.use(readUser)

function requireUser(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Bạn cần đăng nhập')
  next()
}

app.post('/api/register', async (req, res) => {
  const { username, password } = Account.parse(req.body)
  if (users.some((u) => u.username === username)) throw new HttpError(409, 'Tên này đã có người dùng')
  const user = { id: users.length + 1, username, hash: await bcrypt.hash(password, 4) }
  users.push(user)
  res.status(201).json(session(user))
})

app.post('/api/login', async (req, res) => {
  const { username = '', password = '' } = req.body ?? {}
  const user = users.find((u) => u.username === String(username).trim().toLowerCase())
  if (!user || !(await bcrypt.compare(String(password), user.hash))) throw new HttpError(401, 'Sai tên hoặc mật khẩu')
  res.json(session(user))
})

app.get('/api/me', requireUser, (req, res) => res.json(publicUser(req.user)))

app.use(() => {
  throw new HttpError(404, 'Không có đường dẫn này')
})

app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message })
  if (err.status) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('Xóm Code mở cửa'))
@@tests
const goi = (m, url, token, body) => { let r = request(app)[m](url); if (token) r = r.set('Authorization', `Bearer ${token}`); return body === undefined ? r : r.send(body) }
let dem = 0
const dangKy = async (username = `nguoi_${++dem}`) => (await goi('post', '/api/register', null, { username, password: 'matkhau' })).body
test('Đăng ký', async () => { const res = await goi('post', '/api/register', null, { username: '  Lan_99 ', password: 'matkhau' }); expect(res.status).toBe(201); expect(typeof res.body.token, 'kiểu của token').toBe('string'); expect(res.body.user.username).toBe('lan_99'); expect(Object.keys(res.body.user).sort(), 'các trường của user').toEqual(['id', 'username']) })
test('Dữ liệu đăng ký sai', async () => { for (const b of [{ username: 'ab', password: 'matkhau' }, { username: 'có dấu', password: 'matkhau' }, { username: 'minh', password: '123' }, {}]) { const res = await goi('post', '/api/register', null, b); expect(res.status, `status của ${JSON.stringify(b)}`).toBe(400); expect(typeof res.body.error, 'kiểu của error').toBe('string') } })
test('Trùng tên', async () => { await dangKy('trung'); expect((await goi('post', '/api/register', null, { username: 'TRUNG', password: 'matkhau' })).status).toBe(409) })
test('Đăng nhập', async () => { await dangKy('hoa'); const res = await goi('post', '/api/login', null, { username: 'Hoa', password: 'matkhau' }); expect(res.status).toBe(200); expect(res.body.user.username).toBe('hoa'); expect((await goi('post', '/api/login', null, { username: 'hoa', password: 'sai-roi' })).status, 'status khi sai mật khẩu').toBe(401); expect((await goi('post', '/api/login', null, { username: 'ma', password: 'matkhau' })).status, 'status khi sai tên').toBe(401) })
test('Hỏi token là của ai', async () => { const { token, user: u } = await dangKy(); expect((await goi('get', '/api/me', token)).body, 'người dùng').toEqual(u); expect((await goi('get', '/api/me')).status, 'status khi thiếu token').toBe(401); expect((await goi('get', '/api/me', 'abc')).status, 'status khi token hỏng').toBe(401) })
test('Đường dẫn lạ', async () => { const res = await goi('get', '/api/khong-co'); expect(res.status).toBe(404); expect(typeof res.body.error, 'kiểu của error').toBe('string') })
@@hints
- Tách hai middleware: readUser chạy cho mọi request và gắn req.user nếu token đúng, requireUser chặn nếu chưa có req.user. Bước 3 sẽ cần sự tách biệt này.
- Hàm session(user) trả về { token, user } dùng cho cả đăng ký lẫn đăng nhập.
- Zod xử lý được cả việc làm sạch: z.string().trim().toLowerCase().regex(...)
- Middleware 404 đặt sau mọi route, middleware lỗi đặt sau cùng.

@@lesson bt-bai-viet | Bước 2 (server): Bài viết | hard | 25
@@theory
Bảng tin thay đổi liên tục, nên phân trang kiểu `?page=2` sẽ sai: ai đó vừa đăng bài mới, mọi bài bị đẩy xuống một chỗ, và người xem thấy **bài cuối trang 1 lặp lại ở đầu trang 2**.

Cách ổn định hơn là phân trang bằng **con trỏ** (cursor): "cho tôi 10 bài cũ hơn bài số 57".

```text
GET /api/posts            -> data: bài 60..51, nextCursor: 51
GET /api/posts?before=51  -> data: bài 50..41, nextCursor: 41
```

Bài mới có đăng thêm bao nhiêu cũng không ảnh hưởng, vì mốc là một bài cụ thể.

Làm sao biết còn trang sau không? Lấy dư một bài: xin `limit + 1`, được đủ thì còn.
@@task
- `POST /api/posts` (cần đăng nhập) nhận `{ content }`: 201 và bài viết. `content` bỏ khoảng trắng hai đầu, còn 1 đến 280 ký tự, sai thì 400
- Bài viết có dạng `{ id, content, createdAt, author: { id, username } }`, `createdAt` là chuỗi ISO
- `GET /api/posts` (không cần đăng nhập): `{ data, nextCursor }`, mới nhất trước
  - `?limit=`: mặc định 10, tối đa 50
  - `?before=<id>`: chỉ các bài có `id` nhỏ hơn
  - `nextCursor`: `id` của bài cuối trong `data` nếu còn bài cũ hơn, không thì `null`
- `DELETE /api/posts/:id`: 204. Bài không tồn tại: 404. Bài của người khác: 403. Chưa đăng nhập: 401
@@solution
import express from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const app = express()
app.use(express.json())

const SECRET = process.env.JWT_SECRET
const users = []
const posts = [] // cũ trước, mới sau
let nextPostId = 1

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const Account = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'Tên gồm 3 đến 20 ký tự a-z, 0-9 hoặc _'),
  password: z.string().min(6, 'Mật khẩu cần ít nhất 6 ký tự'),
})

const publicUser = ({ id, username }) => ({ id, username })
const session = (user) => ({ token: jwt.sign({ sub: String(user.id) }, SECRET, { expiresIn: '7d' }), user: publicUser(user) })

// Gắn req.user nếu token đúng. Không có token thì vẫn cho qua, để trang công khai dùng được.
function readUser(req, res, next) {
  try {
    const token = req.get('Authorization')?.replace(/^Bearer /, '')
    const { sub } = jwt.verify(token, SECRET)
    req.user = users.find((u) => u.id === Number(sub))
  } catch {
    req.user = undefined
  }
  next()
}
app.use(readUser)

function requireUser(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Bạn cần đăng nhập')
  next()
}

app.post('/api/register', async (req, res) => {
  const { username, password } = Account.parse(req.body)
  if (users.some((u) => u.username === username)) throw new HttpError(409, 'Tên này đã có người dùng')
  const user = { id: users.length + 1, username, hash: await bcrypt.hash(password, 4) }
  users.push(user)
  res.status(201).json(session(user))
})

app.post('/api/login', async (req, res) => {
  const { username = '', password = '' } = req.body ?? {}
  const user = users.find((u) => u.username === String(username).trim().toLowerCase())
  if (!user || !(await bcrypt.compare(String(password), user.hash))) throw new HttpError(401, 'Sai tên hoặc mật khẩu')
  res.json(session(user))
})

app.get('/api/me', requireUser, (req, res) => res.json(publicUser(req.user)))

const NewPost = z.object({
  content: z.string().trim().min(1, 'Bài viết đang trống').max(280, 'Bài viết dài tối đa 280 ký tự'),
})

const viewPost = (post) => ({
  id: post.id,
  content: post.content,
  createdAt: post.createdAt,
  author: publicUser(users.find((u) => u.id === post.userId)),
})

function findPost(req) {
  const post = posts.find((p) => p.id === Number(req.params.id))
  if (!post) throw new HttpError(404, 'Không có bài viết này')
  return post
}

app.get('/api/posts', (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50)
  const before = Number(req.query.before) || Infinity
  const found = posts.filter((p) => p.id < before).reverse().slice(0, limit + 1)
  const page = found.slice(0, limit)
  res.json({
    data: page.map((p) => viewPost(p, req.user)),
    nextCursor: found.length > limit ? page.at(-1).id : null,
  })
})

app.post('/api/posts', requireUser, (req, res) => {
  const { content } = NewPost.parse(req.body)
  const post = { id: nextPostId++, content, createdAt: new Date().toISOString(), userId: req.user.id }
  posts.push(post)
  res.status(201).json(viewPost(post, req.user))
})

app.delete('/api/posts/:id', requireUser, (req, res) => {
  const post = findPost(req)
  if (post.userId !== req.user.id) throw new HttpError(403, 'Bạn chỉ xóa được bài của mình')
  posts.splice(posts.indexOf(post), 1)
  res.sendStatus(204)
})

app.use(() => {
  throw new HttpError(404, 'Không có đường dẫn này')
})

app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message })
  if (err.status) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('Xóm Code mở cửa'))
@@tests
const dang = async (token, content) => (await goi('post', '/api/posts', token, { content })).body
test('Đăng bài', async () => { const { token, user: u } = await dangKy(); const res = await goi('post', '/api/posts', token, { content: '  Chào xóm  ' }); expect(res.status).toBe(201); expect(res.body.content).toBe('Chào xóm'); expect(res.body.author, 'author').toEqual(u); expect(Number.isNaN(Date.parse(res.body.createdAt)), 'createdAt không đọc được').toBe(false) })
test('Từ chối bài không hợp lệ', async () => { const { token } = await dangKy(); expect((await goi('post', '/api/posts', token, { content: '   ' })).status, 'status khi bài trống').toBe(400); expect((await goi('post', '/api/posts', token, { content: 'x'.repeat(281) })).status, 'status khi bài quá dài').toBe(400); expect((await goi('post', '/api/posts', null, { content: 'a' })).status, 'status khi chưa đăng nhập').toBe(401) })
test('Mới nhất trước, ai cũng xem được', async () => { const { token } = await dangKy(); await dang(token, 'cũ'); await dang(token, 'mới'); const res = await goi('get', '/api/posts?limit=2'); expect(res.body.data.map((p) => p.content), 'nội dung hai bài đầu').toEqual(['mới', 'cũ']) })
test('Phân trang bằng con trỏ', async () => { const { token } = await dangKy(); for (const x of ['1', '2', '3', '4', '5']) await dang(token, x); const a = (await goi('get', '/api/posts?limit=2')).body; expect(a.data.map((p) => p.content), 'trang đầu').toEqual(['5', '4']); expect(a.nextCursor, 'nextCursor').toBe(a.data[1].id); await dang(token, 'chen ngang'); const b = (await goi('get', `/api/posts?limit=2&before=${a.nextCursor}`)).body; expect(b.data.map((p) => p.content), 'trang hai sau khi có bài mới').toEqual(['3', '2']) })
test('Trang cuối có nextCursor là null', async () => { const { data } = (await goi('get', '/api/posts?limit=50')).body; const cuoi = data.at(-1).id; const r = (await goi('get', `/api/posts?before=${cuoi}`)).body; expect(r).toEqual({ data: [], nextCursor: null }); expect((await goi('get', '/api/posts?limit=50')).body.nextCursor, 'nextCursor khi đã lấy hết').toBeNull() })
test('Xóa bài', async () => { const a = await dangKy(), b = await dangKy(); const { id } = await dang(a.token, 'của A'); expect((await goi('delete', `/api/posts/${id}`)).status, 'chưa đăng nhập').toBe(401); expect((await goi('delete', `/api/posts/${id}`, b.token)).status, 'người khác xóa').toBe(403); expect((await goi('delete', `/api/posts/${id}`, a.token)).status, 'chủ bài xóa').toBe(204); expect((await goi('delete', `/api/posts/${id}`, a.token)).status, 'xóa lần hai').toBe(404) })
@@hints
- Lưu userId trong bài viết, lúc trả về mới tra ra author. Viết hàm viewPost(post) dùng ở mọi nơi.
- Số id tăng dần nên "cũ hơn" chính là id nhỏ hơn.
- found = lấy limit + 1 bài. Còn trang sau khi found.length > limit.
- Thứ tự kiểm tra khi xóa: đăng nhập (401), có bài không (404), có phải chủ không (403).

@@lesson bt-tuong-tac | Bước 3 (server): Thích và bình luận | hard | 25
@@theory
**Thích** là quan hệ giữa một người và một bài, nên mỗi bài giữ một `Set` các id người dùng. `Set` tự loại trùng: thích hai lần vẫn chỉ tính một.

Vì thế dùng hai đường dẫn rõ nghĩa thay vì một nút "đảo":

- `PUT /api/posts/:id/like`: đảm bảo là đã thích
- `DELETE /api/posts/:id/like`: đảm bảo là không thích

Cả hai gọi bao nhiêu lần kết quả cũng như nhau. Tính chất này gọi là **idempotent**. Mạng chập chờn khiến trình duyệt gửi lại request, trạng thái vẫn đúng. Nếu dùng nút "đảo", gửi lại sẽ thành bỏ thích.

**Phục vụ giao diện.** Để vẽ trái tim đỏ hay xám, giao diện cần biết `likedByMe`. Giá trị này phụ thuộc **người đang xem**, nên hàm tạo dữ liệu trả về phải nhận thêm người dùng hiện tại.
@@task
Bài viết trả về có thêm ba trường `likes` (số), `likedByMe` (boolean, chưa đăng nhập thì `false`), `comments` (số bình luận).

- `PUT` và `DELETE /api/posts/:id/like` (cần đăng nhập): `{ likes, likedByMe }`, gọi nhiều lần kết quả không đổi
- `GET /api/posts/:id/comments`: mảng bình luận `{ id, content, author }`, cũ nhất trước
- `POST /api/posts/:id/comments` (cần đăng nhập) nhận `{ content }` từ 1 đến 280 ký tự: 201 và bình luận
- Bài không tồn tại: 404
@@solution
import express from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const app = express()
app.use(express.json())

const SECRET = process.env.JWT_SECRET
const users = []
const posts = [] // cũ trước, mới sau
let nextPostId = 1

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const Account = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'Tên gồm 3 đến 20 ký tự a-z, 0-9 hoặc _'),
  password: z.string().min(6, 'Mật khẩu cần ít nhất 6 ký tự'),
})

const publicUser = ({ id, username }) => ({ id, username })
const session = (user) => ({ token: jwt.sign({ sub: String(user.id) }, SECRET, { expiresIn: '7d' }), user: publicUser(user) })

// Gắn req.user nếu token đúng. Không có token thì vẫn cho qua, để trang công khai dùng được.
function readUser(req, res, next) {
  try {
    const token = req.get('Authorization')?.replace(/^Bearer /, '')
    const { sub } = jwt.verify(token, SECRET)
    req.user = users.find((u) => u.id === Number(sub))
  } catch {
    req.user = undefined
  }
  next()
}
app.use(readUser)

function requireUser(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Bạn cần đăng nhập')
  next()
}

app.post('/api/register', async (req, res) => {
  const { username, password } = Account.parse(req.body)
  if (users.some((u) => u.username === username)) throw new HttpError(409, 'Tên này đã có người dùng')
  const user = { id: users.length + 1, username, hash: await bcrypt.hash(password, 4) }
  users.push(user)
  res.status(201).json(session(user))
})

app.post('/api/login', async (req, res) => {
  const { username = '', password = '' } = req.body ?? {}
  const user = users.find((u) => u.username === String(username).trim().toLowerCase())
  if (!user || !(await bcrypt.compare(String(password), user.hash))) throw new HttpError(401, 'Sai tên hoặc mật khẩu')
  res.json(session(user))
})

app.get('/api/me', requireUser, (req, res) => res.json(publicUser(req.user)))

const authorOf = (x) => publicUser(users.find((u) => u.id === x.userId))

const NewPost = z.object({
  content: z.string().trim().min(1, 'Bạn chưa viết gì').max(280, 'Nội dung dài tối đa 280 ký tự'),
})

const viewPost = (post, viewer) => ({
  id: post.id,
  content: post.content,
  createdAt: post.createdAt,
  author: authorOf(post),
  likes: post.likes.size,
  likedByMe: !!viewer && post.likes.has(viewer.id),
  comments: post.comments.length,
})
const viewComment = (c) => ({ id: c.id, content: c.content, author: authorOf(c) })

function findPost(req) {
  const post = posts.find((p) => p.id === Number(req.params.id))
  if (!post) throw new HttpError(404, 'Không có bài viết này')
  return post
}

app.get('/api/posts', (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50)
  const before = Number(req.query.before) || Infinity
  const found = posts.filter((p) => p.id < before).reverse().slice(0, limit + 1)
  const page = found.slice(0, limit)
  res.json({
    data: page.map((p) => viewPost(p, req.user)),
    nextCursor: found.length > limit ? page.at(-1).id : null,
  })
})

app.post('/api/posts', requireUser, (req, res) => {
  const { content } = NewPost.parse(req.body)
  const post = { id: nextPostId++, content, createdAt: new Date().toISOString(), userId: req.user.id, likes: new Set(), comments: [] }
  posts.push(post)
  res.status(201).json(viewPost(post, req.user))
})

app.delete('/api/posts/:id', requireUser, (req, res) => {
  const post = findPost(req)
  if (post.userId !== req.user.id) throw new HttpError(403, 'Bạn chỉ xóa được bài của mình')
  posts.splice(posts.indexOf(post), 1)
  res.sendStatus(204)
})

const likeState = (post, user) => ({ likes: post.likes.size, likedByMe: post.likes.has(user.id) })

app.put('/api/posts/:id/like', requireUser, (req, res) => {
  const post = findPost(req)
  post.likes.add(req.user.id)
  res.json(likeState(post, req.user))
})

app.delete('/api/posts/:id/like', requireUser, (req, res) => {
  const post = findPost(req)
  post.likes.delete(req.user.id)
  res.json(likeState(post, req.user))
})

app.get('/api/posts/:id/comments', (req, res) => res.json(findPost(req).comments.map(viewComment)))

app.post('/api/posts/:id/comments', requireUser, (req, res) => {
  const post = findPost(req)
  const { content } = NewPost.parse(req.body)
  const comment = { id: post.comments.length + 1, content, userId: req.user.id }
  post.comments.push(comment)
  res.status(201).json(viewComment(comment))
})

app.use(() => {
  throw new HttpError(404, 'Không có đường dẫn này')
})

app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message })
  if (err.status) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('Xóm Code mở cửa'))
@@tests
const baiDau = async (token) => (await goi('get', '/api/posts?limit=1', token)).body.data[0]
test('Bài mới chưa có tương tác', async () => { const { token } = await dangKy(); const p = await dang(token, 'mới'); expect([p.likes, p.likedByMe, p.comments], 'likes, likedByMe, comments').toEqual([0, false, 0]) })
test('Thích nhiều lần vẫn là một', async () => { const { token } = await dangKy(); const { id } = await dang(token, 'x'); await goi('put', `/api/posts/${id}/like`, token); const res = await goi('put', `/api/posts/${id}/like`, token); expect(res.status).toBe(200); expect(res.body).toEqual({ likes: 1, likedByMe: true }) })
test('likedByMe tùy người xem', async () => { const a = await dangKy(), b = await dangKy(); const { id } = await dang(a.token, 'x'); await goi('put', `/api/posts/${id}/like`, a.token); const xemBoi = async (t) => { const p = await baiDau(t); return [p.likes, p.likedByMe] }; expect(await xemBoi(a.token), 'A xem').toEqual([1, true]); expect(await xemBoi(b.token), 'B xem').toEqual([1, false]); expect(await xemBoi(), 'khách xem').toEqual([1, false]) })
test('Bỏ thích', async () => { const { token } = await dangKy(); const { id } = await dang(token, 'x'); await goi('put', `/api/posts/${id}/like`, token); expect((await goi('delete', `/api/posts/${id}/like`, token)).body).toEqual({ likes: 0, likedByMe: false }) })
test('Bình luận', async () => { const { token, user: u } = await dangKy(); const { id } = await dang(token, 'x'); const res = await goi('post', `/api/posts/${id}/comments`, token, { content: 'Hay quá' }); expect(res.status).toBe(201); await goi('post', `/api/posts/${id}/comments`, token, { content: 'Thật' }); const ds = (await goi('get', `/api/posts/${id}/comments`)).body; expect(ds.map((c) => c.content), 'nội dung bình luận').toEqual(['Hay quá', 'Thật']); expect(ds[0].author, 'author').toEqual(u); expect((await baiDau()).comments, 'số bình luận của bài').toBe(2) })
test('Các trường hợp lỗi', async () => { const { token } = await dangKy(); const { id } = await dang(token, 'x'); expect((await goi('put', `/api/posts/${id}/like`)).status, 'thích khi chưa đăng nhập').toBe(401); expect((await goi('put', '/api/posts/9999/like', token)).status, 'thích bài không có').toBe(404); expect((await goi('post', `/api/posts/${id}/comments`, token, { content: '' })).status, 'bình luận trống').toBe(400); expect((await goi('get', '/api/posts/9999/comments')).status, 'bình luận của bài không có').toBe(404) })
@@hints
- Mỗi bài có thêm likes: new Set() và comments: [].
- viewPost(post, viewer): likedByMe là !!viewer && post.likes.has(viewer.id)
- Đừng trả thẳng Set ra JSON, nó sẽ thành {}. Trả về .size.

@@lesson bt-dang-nhap | Bước 4 (giao diện): Đăng nhập | hard | 25 | jsx
@@theory
Từ bước này bạn viết React, và `fetch('/api/...')` trong khung xem trước đi thẳng vào server Express bạn vừa viết.

Mọi request đều cần gắn token, đổi JSON, kiểm tra lỗi. Viết **một hàm** cho cả ứng dụng:

```js
async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  const data = res.status === 204 ? null : await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}
```

Người gọi chỉ việc `try/catch`, và `e.message` là câu tiếng Việt từ server.

**Khi mở lại trang** có ba trạng thái, không phải hai: đã đăng nhập, chưa đăng nhập, và **đang kiểm tra**. Bỏ quên trạng thái thứ ba thì form đăng nhập sẽ nháy lên một cái rồi biến mất.
@@task
- Chưa đăng nhập: form có ô nhãn `Tên đăng nhập`, `Mật khẩu`, hai nút `Đăng nhập` và `Đăng ký`
- Lỗi từ server hiện trong `role="alert"`
- Thành công: lưu token vào `localStorage` khóa `token`, form biến mất, hiện `Chào, <tên>` và nút `Đăng xuất`
- `Đăng xuất`: xóa token, quay lại form
- Mở lại trang khi có token: gọi `GET /api/me`. Trong lúc chờ hiện `Đang tải...`. Token hỏng thì xóa token và hiện form
@@starter
import { useEffect, useState } from 'react'

async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  const data = res.status === 204 ? null : await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}

export default function App() {
  return (
    <main>
      <h1>Xóm Code</h1>
    </main>
  )
}
@@solution
import { useEffect, useState } from 'react'

async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  const data = res.status === 204 ? null : await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}

// toi: undefined là đang kiểm tra, null là chưa đăng nhập, object là đã đăng nhập
function usePhien() {
  const [toi, setToi] = useState(() => (localStorage.getItem('token') ? undefined : null))

  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api('/me').then(setToi, () => {
      localStorage.removeItem('token')
      setToi(null)
    })
  }, [])

  return {
    toi,
    vao({ token, user }) {
      localStorage.setItem('token', token)
      setToi(user)
    },
    ra() {
      localStorage.removeItem('token')
      setToi(null)
    },
  }
}

function FormDangNhap({ vao }) {
  const [loi, setLoi] = useState('')

  async function gui(e) {
    e.preventDefault()
    const duongDan = e.nativeEvent.submitter?.value === 'dang-ky' ? '/register' : '/login'
    setLoi('')
    try {
      vao(await api(duongDan, { method: 'POST', body: Object.fromEntries(new FormData(e.currentTarget)) }))
    } catch (err) {
      setLoi(err.message)
    }
  }

  return (
    <form onSubmit={gui} className="card">
      <label>Tên đăng nhập <input name="username" /></label>
      <label>Mật khẩu <input name="password" type="password" /></label>
      {loi && <p role="alert">{loi}</p>}
      <button>Đăng nhập</button>
      <button value="dang-ky">Đăng ký</button>
    </form>
  )
}

export default function App() {
  const { toi, vao, ra } = usePhien()
  return (
    <main style={{ maxWidth: 560 }}>
      <h1>Xóm Code</h1>
      {toi === undefined && <p>Đang tải...</p>}
      {toi === null && <FormDangNhap vao={vao} />}
      {toi && (
        <p>
          Chào, {toi.username} <button onClick={ra}>Đăng xuất</button>
        </p>
      )}
    </main>
  )
}
@@tests
const http = async (path, { token, method = 'GET', body } = {}) => { const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) }); return r.status === 204 ? null : r.json() }
const taoNguoi = (username) => http('/register', { method: 'POST', body: { username, password: 'matkhau' } })
const bam = (name) => user.click(screen.getByRole('button', { name }))
const dienForm = async (ten, mk) => { await user.type(screen.getByLabelText('Tên đăng nhập'), ten); await user.type(screen.getByLabelText('Mật khẩu'), mk) }
const moVoi = async (ten) => { const a = await taoNguoi(ten); localStorage.setItem('token', a.token); render(<App />); await screen.findByText(new RegExp('Chào, ' + ten)); return a }
test('Đăng ký rồi vào thẳng', async () => { render(<App />); await dienForm('lan', 'matkhau'); await bam('Đăng ký'); expect(await screen.findByText(/Chào, lan/)).toBeInTheDocument(); expect(screen.queryByLabelText('Mật khẩu'), 'form đăng nhập').toBeNull(); expect(typeof localStorage.getItem('token'), 'kiểu của token đã lưu').toBe('string') })
test('Đăng nhập', async () => { await taoNguoi('minh'); render(<App />); await dienForm('minh', 'matkhau'); await bam('Đăng nhập'); expect(await screen.findByText(/Chào, minh/)).toBeInTheDocument() })
test('Hiện lỗi của server', async () => { render(<App />); await dienForm('ma', 'matkhau'); await bam('Đăng nhập'); expect(await screen.findByRole('alert'), 'thông báo').toHaveTextContent('Sai tên hoặc mật khẩu'); await bam('Đăng ký'); expect(await screen.findByText('Tên gồm 3 đến 20 ký tự a-z, 0-9 hoặc _')).toBeInTheDocument() })
test('Mở lại trang vẫn đăng nhập, không nháy form', async () => { const a = await taoNguoi('hoa'); localStorage.setItem('token', a.token); render(<App />); expect(screen.queryByLabelText('Mật khẩu'), 'form trong lúc kiểm tra token').toBeNull(); expect(screen.getByText('Đang tải...')).toBeInTheDocument(); expect(await screen.findByText(/Chào, hoa/)).toBeInTheDocument() })
test('Token hỏng', async () => { localStorage.setItem('token', 'hong'); render(<App />); expect(await screen.findByLabelText('Mật khẩu'), 'form đăng nhập').toBeInTheDocument(); expect(localStorage.getItem('token'), 'token còn lại').toBeNull() })
test('Đăng xuất', async () => { await moVoi('nam'); await bam('Đăng xuất'); expect(screen.getByLabelText('Mật khẩu')).toBeInTheDocument(); expect(localStorage.getItem('token'), 'token còn lại').toBeNull() })
@@hints
- Một state toi với ba giá trị: undefined là đang kiểm tra, null là chưa đăng nhập, object là đã đăng nhập.
- Hai nút trong một form: đọc e.nativeEvent.submitter.value để biết nút nào được bấm. Hoặc để Đăng ký là type="button" có onClick riêng.
- Lấy dữ liệu form bằng Object.fromEntries(new FormData(e.currentTarget)) trước khi await.

@@lesson bt-bang-tin | Bước 5 (giao diện): Bảng tin | hard | 25 | jsx
@@theory
Danh sách phân trang bằng con trỏ có hai mảnh state luôn đi cùng nhau: các bài đã tải và `nextCursor`.

- **Tải lần đầu:** thay cả danh sách
- **Xem thêm:** nối vào **cuối**
- **Đăng bài:** server trả về bài hoàn chỉnh, thêm nó vào **đầu**, không cần tải lại tất cả

Component `BangTin` chỉ được vẽ khi đã đăng nhập, nên khi người dùng đăng xuất rồi tài khoản khác vào, nó được tạo mới và tự tải lại. Vị trí của component trong cây giúp bạn khỏi viết code dọn dẹp.

Viết `The` (một bài viết) thành component riêng ngay từ đầu. Hai bước tới sẽ thêm nhiều thứ vào đó.
@@task
Khi đã đăng nhập, hiện bảng tin:

- Mỗi bài là một `<article>` có tên tác giả và nội dung, mới nhất trước, tải 10 bài mỗi lần
- Form có `<textarea placeholder="Bạn đang nghĩ gì?">` và nút `Đăng`. Đăng xong bài hiện ngay trên đầu, ô nhập được xóa trắng
- Lỗi khi đăng hiện trong `role="alert"`, chữ đã gõ giữ nguyên
- Nút `Xem thêm` chỉ có khi còn bài cũ hơn, bấm thì nối thêm vào cuối
- Không có bài nào thì hiện `Chưa có bài viết nào`
@@solution
import { useEffect, useState } from 'react'

async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  const data = res.status === 204 ? null : await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}

// toi: undefined là đang kiểm tra, null là chưa đăng nhập, object là đã đăng nhập
function usePhien() {
  const [toi, setToi] = useState(() => (localStorage.getItem('token') ? undefined : null))

  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api('/me').then(setToi, () => {
      localStorage.removeItem('token')
      setToi(null)
    })
  }, [])

  return {
    toi,
    vao({ token, user }) {
      localStorage.setItem('token', token)
      setToi(user)
    },
    ra() {
      localStorage.removeItem('token')
      setToi(null)
    },
  }
}

function FormDangNhap({ vao }) {
  const [loi, setLoi] = useState('')

  async function gui(e) {
    e.preventDefault()
    const duongDan = e.nativeEvent.submitter?.value === 'dang-ky' ? '/register' : '/login'
    setLoi('')
    try {
      vao(await api(duongDan, { method: 'POST', body: Object.fromEntries(new FormData(e.currentTarget)) }))
    } catch (err) {
      setLoi(err.message)
    }
  }

  return (
    <form onSubmit={gui} className="card">
      <label>Tên đăng nhập <input name="username" /></label>
      <label>Mật khẩu <input name="password" type="password" /></label>
      {loi && <p role="alert">{loi}</p>}
      <button>Đăng nhập</button>
      <button value="dang-ky">Đăng ký</button>
    </form>
  )
}

function FormDangBai({ them }) {
  const [chu, setChu] = useState('')
  const [loi, setLoi] = useState('')

  async function gui(e) {
    e.preventDefault()
    setLoi('')
    try {
      them(await api('/posts', { method: 'POST', body: { content: chu } }))
      setChu('')
    } catch (err) {
      setLoi(err.message)
    }
  }

  return (
    <form onSubmit={gui}>
      <textarea placeholder="Bạn đang nghĩ gì?" rows={3} style={{ width: '100%' }} value={chu} onChange={(e) => setChu(e.target.value)} />
      {loi && <p role="alert">{loi}</p>}
      <button>Đăng</button>
    </form>
  )
}

function The({ bai }) {
  return (
    <article className="card">
      <b>{bai.author.username}</b>
      <p style={{ whiteSpace: 'pre-wrap' }}>{bai.content}</p>
    </article>
  )
}

function BangTin({ toi }) {
  const [ds, setDs] = useState(null)
  const [conTro, setConTro] = useState(null)

  async function tai(truoc) {
    const { data, nextCursor } = await api('/posts' + (truoc ? `?before=${truoc}` : ''))
    setDs((cu) => (truoc ? [...cu, ...data] : data))
    setConTro(nextCursor)
  }
  useEffect(() => {
    tai()
  }, [])

  if (!ds) return <p>Đang tải bảng tin...</p>
  return (
    <>
      <FormDangBai them={(bai) => setDs((cu) => [bai, ...cu])} />
      {!ds.length && <p>Chưa có bài viết nào</p>}
      {ds.map((bai) => (
        <The key={bai.id} bai={bai} />
      ))}
      {conTro && <button onClick={() => tai(conTro)}>Xem thêm</button>}
    </>
  )
}

export default function App() {
  const { toi, vao, ra } = usePhien()
  return (
    <main style={{ maxWidth: 560 }}>
      <h1>Xóm Code</h1>
      {toi === undefined && <p>Đang tải...</p>}
      {toi === null && <FormDangNhap vao={vao} />}
      {toi && (
        <>
          <p>
            Chào, {toi.username} <button onClick={ra}>Đăng xuất</button>
          </p>
          <BangTin toi={toi} />
        </>
      )}
    </main>
  )
}
@@tests
const oViet = () => screen.findByPlaceholderText('Bạn đang nghĩ gì?')
const cacBai = () => screen.queryAllByRole('article').map((x) => x.textContent)
const gieo = async (ten, so) => { const a = await taoNguoi(ten); for (let i = 1; i <= so; i++) await http('/posts', { method: 'POST', token: a.token, body: { content: `Bài số ${i}.` } }); return a }
test('Bảng tin trống', async () => { await moVoi('lan'); expect(await screen.findByText('Chưa có bài viết nào')).toBeInTheDocument() })
test('Đăng bài', async () => { await moVoi('lan'); await user.type(await oViet(), 'Chào xóm!'); await bam('Đăng'); expect(await screen.findByRole('article'), 'bài viết').toHaveTextContent('Chào xóm!'); expect(screen.getByRole('article'), 'bài viết').toHaveTextContent('lan'); expect(await oViet(), 'ô nhập').toHaveValue('') })
test('Bài mới nằm trên đầu', async () => { await gieo('minh', 2); await moVoi('lan'); await user.type(await oViet(), 'Mới tinh'); await bam('Đăng'); await waitFor(() => expect(cacBai().length, 'số bài').toBe(3)); expect(cacBai()[0], 'bài đầu tiên').toContain('Mới tinh'); expect(cacBai()[1], 'bài thứ hai').toContain('Bài số 2.') })
test('Lỗi thì giữ chữ đã gõ', async () => { await moVoi('lan'); await user.type(await oViet(), '   '); await bam('Đăng'); expect(await screen.findByRole('alert'), 'thông báo').toHaveTextContent('Bạn chưa viết gì'); expect(await oViet(), 'ô nhập').toHaveValue('   ') })
test('Xem thêm', async () => { await gieo('minh', 13); await moVoi('lan'); await user.click(await screen.findByRole('button', { name: 'Xem thêm' })); await waitFor(() => expect(cacBai().length, 'số bài').toBe(13)); expect(cacBai()[12], 'bài cuối').toContain('Bài số 1.'); expect(screen.queryByRole('button', { name: 'Xem thêm' }), 'nút Xem thêm').toBeNull() })
@@hints
- Hàm tai(truoc): có truoc thì nối vào cuối, không có thì thay cả danh sách.
- setDs((cu) => [bai, ...cu]) để thêm vào đầu. Dạng hàm giúp không bị dùng danh sách cũ.
- BangTin nên là component riêng, chỉ vẽ khi toi có giá trị.

@@lesson bt-thich | Bước 6 (giao diện): Thích và xóa | hard | 25 | jsx
@@theory
Người dùng bấm tim và muốn thấy nó đỏ **ngay**, không phải sau 300ms. Đó là **cập nhật lạc quan**: đổi giao diện trước, gửi request sau, thất bại thì trả về như cũ.

```js
const cu = bai
sua({ ...bai, likedByMe: true, likes: bai.likes + 1 }) // đổi ngay
try {
  sua({ ...bai, ...(await api(...)) })                 // số thật từ server
} catch {
  sua(cu)                                              // quay lại
}
```

Còn **xóa** thì ngược lại: chờ server xác nhận rồi mới gỡ khỏi màn hình. Thử nghĩ xem vì sao: thích nhầm rồi quay lại không sao, còn một bài "đã xóa" bỗng hiện về sẽ làm người dùng hoang mang.

Danh sách nằm ở `BangTin`, nên truyền xuống cho mỗi bài hai hàm: `sua(baiMoi)` và `xoa()`.
@@task
- Mỗi bài có nút thích. Chữ trên nút là số lượt thích, `aria-label` là `Thích`, và `aria-pressed` là `true` hoặc `false` theo `likedByMe`
- Bấm thì giao diện đổi **ngay lập tức**, gửi `PUT` hoặc `DELETE /posts/:id/like`
- Request thất bại thì trở lại như trước khi bấm
- Bài của chính mình có nút `Xóa`, bài người khác thì không. Xóa xong bài biến khỏi danh sách
@@solution
import { useEffect, useState } from 'react'

async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  const data = res.status === 204 ? null : await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}

// toi: undefined là đang kiểm tra, null là chưa đăng nhập, object là đã đăng nhập
function usePhien() {
  const [toi, setToi] = useState(() => (localStorage.getItem('token') ? undefined : null))

  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api('/me').then(setToi, () => {
      localStorage.removeItem('token')
      setToi(null)
    })
  }, [])

  return {
    toi,
    vao({ token, user }) {
      localStorage.setItem('token', token)
      setToi(user)
    },
    ra() {
      localStorage.removeItem('token')
      setToi(null)
    },
  }
}

function FormDangNhap({ vao }) {
  const [loi, setLoi] = useState('')

  async function gui(e) {
    e.preventDefault()
    const duongDan = e.nativeEvent.submitter?.value === 'dang-ky' ? '/register' : '/login'
    setLoi('')
    try {
      vao(await api(duongDan, { method: 'POST', body: Object.fromEntries(new FormData(e.currentTarget)) }))
    } catch (err) {
      setLoi(err.message)
    }
  }

  return (
    <form onSubmit={gui} className="card">
      <label>Tên đăng nhập <input name="username" /></label>
      <label>Mật khẩu <input name="password" type="password" /></label>
      {loi && <p role="alert">{loi}</p>}
      <button>Đăng nhập</button>
      <button value="dang-ky">Đăng ký</button>
    </form>
  )
}

function FormDangBai({ them }) {
  const [chu, setChu] = useState('')
  const [loi, setLoi] = useState('')

  async function gui(e) {
    e.preventDefault()
    setLoi('')
    try {
      them(await api('/posts', { method: 'POST', body: { content: chu } }))
      setChu('')
    } catch (err) {
      setLoi(err.message)
    }
  }

  return (
    <form onSubmit={gui}>
      <textarea placeholder="Bạn đang nghĩ gì?" rows={3} style={{ width: '100%' }} value={chu} onChange={(e) => setChu(e.target.value)} />
      {loi && <p role="alert">{loi}</p>}
      <button>Đăng</button>
    </form>
  )
}

function The({ bai, toi, sua, xoa }) {
  async function thich() {
    const { likedByMe, likes } = bai
    sua({ likedByMe: !likedByMe, likes: likes + (likedByMe ? -1 : 1) })
    try {
      sua(await api(`/posts/${bai.id}/like`, { method: likedByMe ? 'DELETE' : 'PUT' }))
    } catch {
      sua({ likedByMe, likes })
    }
  }

  return (
    <article className="card">
      <b>{bai.author.username}</b>
      <p style={{ whiteSpace: 'pre-wrap' }}>{bai.content}</p>
      <button aria-label="Thích" aria-pressed={bai.likedByMe} onClick={thich} style={bai.likedByMe ? { color: '#d6275a' } : undefined}>
        {bai.likedByMe ? '♥' : '♡'} {bai.likes}
      </button>
      {bai.author.id === toi.id && <button onClick={xoa}>Xóa</button>}
    </article>
  )
}

function BangTin({ toi }) {
  const [ds, setDs] = useState(null)
  const [conTro, setConTro] = useState(null)

  async function tai(truoc) {
    const { data, nextCursor } = await api('/posts' + (truoc ? `?before=${truoc}` : ''))
    setDs((cu) => (truoc ? [...cu, ...data] : data))
    setConTro(nextCursor)
  }
  useEffect(() => {
    tai()
  }, [])

  const sua = (id, moi) => setDs((cu) => cu.map((b) => (b.id === id ? { ...b, ...moi } : b)))
  async function xoa(id) {
    await api(`/posts/${id}`, { method: 'DELETE' })
    setDs((cu) => cu.filter((b) => b.id !== id))
  }

  if (!ds) return <p>Đang tải bảng tin...</p>
  return (
    <>
      <FormDangBai them={(bai) => setDs((cu) => [bai, ...cu])} />
      {!ds.length && <p>Chưa có bài viết nào</p>}
      {ds.map((bai) => (
        <The key={bai.id} bai={bai} toi={toi} sua={(moi) => sua(bai.id, moi)} xoa={() => xoa(bai.id)} />
      ))}
      {conTro && <button onClick={() => tai(conTro)}>Xem thêm</button>}
    </>
  )
}

export default function App() {
  const { toi, vao, ra } = usePhien()
  return (
    <main style={{ maxWidth: 560 }}>
      <h1>Xóm Code</h1>
      {toi === undefined && <p>Đang tải...</p>}
      {toi === null && <FormDangNhap vao={vao} />}
      {toi && (
        <>
          <p>
            Chào, {toi.username} <button onClick={ra}>Đăng xuất</button>
          </p>
          <BangTin toi={toi} />
        </>
      )}
    </main>
  )
}
@@tests
const nutThich = async () => (await screen.findAllByRole('button', { name: 'Thích' }))[0]
const trangThai = async () => { const n = await nutThich(); return [n.getAttribute('aria-pressed'), n.textContent.replace(/\D/g, '')] }
test('Thích đổi ngay lập tức', async () => { await gieo('minh', 1); const { token } = await moVoi('lan'); expect(await trangThai(), 'lúc đầu').toEqual(['false', '0']); await user.click(await nutThich()); expect(await trangThai(), 'ngay sau khi bấm').toEqual(['true', '1']); await waitFor(async () => expect((await http('/posts', { token })).data[0].likes, 'số lượt thích trên server').toBe(1)) })
test('Bấm lần nữa thì bỏ thích', async () => { await gieo('minh', 1); const { token } = await moVoi('lan'); await user.click(await nutThich()); await waitFor(async () => expect((await http('/posts', { token })).data[0].likes, 'số lượt thích trên server').toBe(1)); await user.click(await nutThich()); expect(await trangThai(), 'sau khi bỏ thích').toEqual(['false', '0']); await waitFor(async () => expect((await http('/posts', { token })).data[0].likes, 'số lượt thích trên server').toBe(0)) })
test('Thất bại thì trở lại như cũ', async () => { await gieo('minh', 1); await moVoi('lan'); await nutThich(); const cu = window.fetch; window.fetch = (u, o) => (/like/.test(u) ? new Promise((_, no) => setTimeout(() => no(new TypeError('Failed to fetch')), 30)) : cu(u, o)); await user.click(await nutThich()); expect(await trangThai(), 'ngay sau khi bấm').toEqual(['true', '1']); await waitFor(async () => expect(await trangThai(), 'sau khi thất bại').toEqual(['false', '0'])) })
test('Chỉ xóa được bài của mình', async () => { await gieo('minh', 1); await moVoi('lan'); await user.type(await oViet(), 'Của tôi'); await bam('Đăng'); await waitFor(() => expect(cacBai().length, 'số bài').toBe(2)); expect(screen.getAllByRole('button', { name: 'Xóa' }).length, 'số nút Xóa').toBe(1); await bam('Xóa'); await waitFor(() => expect(cacBai().length, 'số bài sau khi xóa').toBe(1)); expect(cacBai()[0], 'bài còn lại').toContain('Bài số 1.') })
@@hints
- sua(id, moi) trong BangTin: map qua danh sách, bài đúng id thì gộp { ...b, ...moi }.
- Giữ lại giá trị cũ bằng cách destructuring trước khi đổi: const { likedByMe, likes } = bai
- API thích trả về đúng { likes, likedByMe } nên truyền thẳng cho sua được.

@@lesson bt-binh-luan | Bước 7 (giao diện): Bình luận | hard | 25 | jsx
@@theory
Bình luận chỉ cần tải khi người dùng **mở ra xem**. Tải sẵn cho mọi bài là 10 request thừa mỗi trang. Mẫu này gọi là tải lười.

Cách làm gọn nhất: tạo component `BinhLuan` tự tải dữ liệu khi được gắn vào trang, và chỉ vẽ nó khi `mo` là `true`. Không cần cờ "đã tải chưa".

```jsx
{mo && <BinhLuan baiId={bai.id} />}
```

Còn một chi tiết: số trên nút `Bình luận (2)` lấy từ `bai.comments`, thuộc danh sách của `BangTin`. Gửi bình luận xong nhớ gọi `sua` để hai chỗ khớp nhau.

Sau bước này bạn có một ứng dụng fullstack hoàn chỉnh do chính tay mình viết, từ hàm băm mật khẩu tới trái tim đổi màu.
@@task
- Mỗi bài có nút `Bình luận (<số>)`, bấm để mở hoặc đóng phần bình luận. Chỉ gọi API khi mở
- Phần bình luận: mỗi bình luận là `<li>` có tên và nội dung, cũ nhất trước
- Form có ô `placeholder="Viết bình luận"` và nút `Gửi`. Gửi xong bình luận hiện ở cuối, ô nhập trắng lại, số trên nút tăng một
- Lỗi hiện trong `role="alert"`
@@solution
import { useEffect, useState } from 'react'

async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch('/api' + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  const data = res.status === 204 ? null : await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}

// toi: undefined là đang kiểm tra, null là chưa đăng nhập, object là đã đăng nhập
function usePhien() {
  const [toi, setToi] = useState(() => (localStorage.getItem('token') ? undefined : null))

  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api('/me').then(setToi, () => {
      localStorage.removeItem('token')
      setToi(null)
    })
  }, [])

  return {
    toi,
    vao({ token, user }) {
      localStorage.setItem('token', token)
      setToi(user)
    },
    ra() {
      localStorage.removeItem('token')
      setToi(null)
    },
  }
}

function FormDangNhap({ vao }) {
  const [loi, setLoi] = useState('')

  async function gui(e) {
    e.preventDefault()
    const duongDan = e.nativeEvent.submitter?.value === 'dang-ky' ? '/register' : '/login'
    setLoi('')
    try {
      vao(await api(duongDan, { method: 'POST', body: Object.fromEntries(new FormData(e.currentTarget)) }))
    } catch (err) {
      setLoi(err.message)
    }
  }

  return (
    <form onSubmit={gui} className="card">
      <label>Tên đăng nhập <input name="username" /></label>
      <label>Mật khẩu <input name="password" type="password" /></label>
      {loi && <p role="alert">{loi}</p>}
      <button>Đăng nhập</button>
      <button value="dang-ky">Đăng ký</button>
    </form>
  )
}

function FormDangBai({ them }) {
  const [chu, setChu] = useState('')
  const [loi, setLoi] = useState('')

  async function gui(e) {
    e.preventDefault()
    setLoi('')
    try {
      them(await api('/posts', { method: 'POST', body: { content: chu } }))
      setChu('')
    } catch (err) {
      setLoi(err.message)
    }
  }

  return (
    <form onSubmit={gui}>
      <textarea placeholder="Bạn đang nghĩ gì?" rows={3} style={{ width: '100%' }} value={chu} onChange={(e) => setChu(e.target.value)} />
      {loi && <p role="alert">{loi}</p>}
      <button>Đăng</button>
    </form>
  )
}

function BinhLuan({ baiId, daThem }) {
  const [ds, setDs] = useState([])
  const [chu, setChu] = useState('')
  const [loi, setLoi] = useState('')

  useEffect(() => {
    let conDung = true
    api(`/posts/${baiId}/comments`).then((x) => conDung && setDs(x), (e) => conDung && setLoi(e.message))
    return () => {
      conDung = false
    }
  }, [baiId])

  async function gui(e) {
    e.preventDefault()
    setLoi('')
    try {
      const moi = await api(`/posts/${baiId}/comments`, { method: 'POST', body: { content: chu } })
      setDs((cu) => [...cu, moi])
      setChu('')
      daThem()
    } catch (err) {
      setLoi(err.message)
    }
  }

  return (
    <>
      <ul>
        {ds.map((c) => (
          <li key={c.id}>
            <b>{c.author.username}</b> {c.content}
          </li>
        ))}
      </ul>
      <form onSubmit={gui}>
        <input placeholder="Viết bình luận" value={chu} onChange={(e) => setChu(e.target.value)} />
        <button>Gửi</button>
        {loi && <p role="alert">{loi}</p>}
      </form>
    </>
  )
}

function The({ bai, toi, sua, xoa }) {
  const [mo, setMo] = useState(false)

  async function thich() {
    const { likedByMe, likes } = bai
    sua({ likedByMe: !likedByMe, likes: likes + (likedByMe ? -1 : 1) })
    try {
      sua(await api(`/posts/${bai.id}/like`, { method: likedByMe ? 'DELETE' : 'PUT' }))
    } catch {
      sua({ likedByMe, likes })
    }
  }

  return (
    <article className="card">
      <b>{bai.author.username}</b>
      <p style={{ whiteSpace: 'pre-wrap' }}>{bai.content}</p>
      <button aria-label="Thích" aria-pressed={bai.likedByMe} onClick={thich} style={bai.likedByMe ? { color: '#d6275a' } : undefined}>
        {bai.likedByMe ? '♥' : '♡'} {bai.likes}
      </button>
      <button aria-expanded={mo} onClick={() => setMo(!mo)}>Bình luận ({bai.comments})</button>
      {bai.author.id === toi.id && <button onClick={xoa}>Xóa</button>}
      {mo && <BinhLuan baiId={bai.id} daThem={() => sua({ comments: bai.comments + 1 })} />}
    </article>
  )
}

function BangTin({ toi }) {
  const [ds, setDs] = useState(null)
  const [conTro, setConTro] = useState(null)

  async function tai(truoc) {
    const { data, nextCursor } = await api('/posts' + (truoc ? `?before=${truoc}` : ''))
    setDs((cu) => (truoc ? [...cu, ...data] : data))
    setConTro(nextCursor)
  }
  useEffect(() => {
    tai()
  }, [])

  const sua = (id, moi) => setDs((cu) => cu.map((b) => (b.id === id ? { ...b, ...moi } : b)))
  async function xoa(id) {
    await api(`/posts/${id}`, { method: 'DELETE' })
    setDs((cu) => cu.filter((b) => b.id !== id))
  }

  if (!ds) return <p>Đang tải bảng tin...</p>
  return (
    <>
      <FormDangBai them={(bai) => setDs((cu) => [bai, ...cu])} />
      {!ds.length && <p>Chưa có bài viết nào</p>}
      {ds.map((bai) => (
        <The key={bai.id} bai={bai} toi={toi} sua={(moi) => sua(bai.id, moi)} xoa={() => xoa(bai.id)} />
      ))}
      {conTro && <button onClick={() => tai(conTro)}>Xem thêm</button>}
    </>
  )
}

export default function App() {
  const { toi, vao, ra } = usePhien()
  return (
    <main style={{ maxWidth: 560 }}>
      <h1>Xóm Code</h1>
      {toi === undefined && <p>Đang tải...</p>}
      {toi === null && <FormDangNhap vao={vao} />}
      {toi && (
        <>
          <p>
            Chào, {toi.username} <button onClick={ra}>Đăng xuất</button>
          </p>
          <BangTin toi={toi} />
        </>
      )}
    </main>
  )
}
@@tests
const nutBl = () => screen.findByRole('button', { name: /^Bình luận/ })
const cacBl = () => screen.queryAllByRole('listitem').map((x) => x.textContent)
const gieoBl = async () => { const a = await gieo('minh', 1); const { data } = await http('/posts'); for (const c of ['Một', 'Hai']) await http(`/posts/${data[0].id}/comments`, { method: 'POST', token: a.token, body: { content: c } }) }
test('Mở ra mới tải', async () => { await gieoBl(); await moVoi('lan'); await nutBl(); let lan = 0; const cu = window.fetch; window.fetch = (u, o) => { if (/comments/.test(u)) lan++; return cu(u, o) }; expect(await nutBl(), 'nút bình luận').toHaveTextContent('Bình luận (2)'); expect(cacBl(), 'bình luận khi chưa mở').toEqual([]); await user.click(await nutBl()); await waitFor(() => expect(cacBl().length, 'số bình luận').toBe(2)); expect(lan, 'số lần tải').toBe(1); expect(cacBl()[0], 'bình luận đầu').toContain('Một'); expect(cacBl()[0], 'bình luận đầu').toContain('minh') })
test('Đóng lại', async () => { await gieoBl(); await moVoi('lan'); await user.click(await nutBl()); await waitFor(() => expect(cacBl().length, 'số bình luận').toBe(2)); await user.click(await nutBl()); expect(cacBl(), 'bình luận sau khi đóng').toEqual([]) })
test('Gửi bình luận', async () => { await gieoBl(); await moVoi('lan'); await user.click(await nutBl()); await waitFor(() => expect(cacBl().length, 'số bình luận').toBe(2)); const o = screen.getByPlaceholderText('Viết bình luận'); await user.type(o, 'Ba'); await bam('Gửi'); await waitFor(() => expect(cacBl().length, 'số bình luận').toBe(3)); expect(cacBl()[2], 'bình luận cuối').toContain('Ba'); expect(o, 'ô nhập').toHaveValue(''); expect(await nutBl(), 'nút bình luận').toHaveTextContent('Bình luận (3)') })
test('Bình luận trống báo lỗi', async () => { await gieoBl(); await moVoi('lan'); await user.click(await nutBl()); await screen.findByPlaceholderText('Viết bình luận'); await bam('Gửi'); expect(await screen.findByRole('alert'), 'thông báo').toHaveTextContent('Bạn chưa viết gì') })
@@hints
- Component BinhLuan tự gọi API trong useEffect. Vẽ nó khi mo là true thì việc tải lười có sẵn miễn phí.
- Truyền cho BinhLuan một hàm daThem, bên trong gọi sua({ comments: bai.comments + 1 }).
- Bình luận mới nằm cuối: setDs((cu) => [...cu, moi])
