@@unit ex-2 | express | Nền tảng server | REST API và CRUD | express
@@summary
Xây một API đầy đủ: tạo, đọc, sửa, xóa. Đây là phần khung của hầu hết mọi backend.
@@goals
- Nhận dữ liệu JSON từ client
- Thiết kế đường dẫn theo phong cách REST
- Phân biệt PUT và PATCH
@@guide
- Đường dẫn là danh từ, phương thức HTTP là động từ. Dùng DELETE /tasks/5 thay cho GET /xoaTask?id=5.
- Dữ liệu trong bài nằm trong mảng, chạy lại là mất. Dự án thật thay mảng bằng cơ sở dữ liệu, còn route gần như giữ nguyên.
@@project
Viết API quản lý thư viện phim cá nhân: thêm phim, đánh dấu đã xem, chấm điểm, xóa. Tự kiểm tra bằng Postman hoặc extension Thunder Client.
@@docs
- Express: Định tuyến | https://expressjs.com/en/guide/routing.html
- MDN: Các phương thức HTTP | https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods

@@lesson ex-post | POST: nhận dữ liệu | easy | 7
@@theory
Client gửi dữ liệu trong **body** của request. Express chưa đọc body cho tới khi bạn bật bộ xử lý JSON:

```js
app.use(express.json())

app.post('/users', (req, res) => {
  console.log(req.body)
  res.status(201).json({ id: 1, ...req.body })
})
```

Quên `app.use(express.json())` thì `req.body` là `undefined`. Đây là lỗi mà ai học Express cũng từng gặp.

Tạo thành công thì trả về **201** cùng đối tượng vừa tạo, để client biết `id`.

**Đừng tin client.** Luôn kiểm tra dữ liệu, và chỉ lấy những trường bạn cần. Nếu lưu nguyên `req.body`, người ta có thể gửi kèm `laAdmin: true`.
@@task
Viết API ghi chú:

- `GET /notes`: trả về mảng `notes`
- `POST /notes` với body `{ noiDung }`:
  - Hợp lệ: thêm `{ id, noiDung }` với id tăng dần từ 1, trả về 201 và ghi chú vừa tạo. Bỏ qua mọi trường khác
  - `noiDung` thiếu, không phải chuỗi, hoặc rỗng: 400 và `{ loi: 'Thiếu nội dung' }`
@@starter
import express from 'express'
const app = express()

const notes = []
let idKe = 1

app.get('/notes', (req, res) => {
  res.json(notes)
})

app.listen(3000)
@@solution
import express from 'express'
const app = express()
app.use(express.json())

const notes = []
let idKe = 1

app.get('/notes', (req, res) => {
  res.json(notes)
})

app.post('/notes', (req, res) => {
  const { noiDung } = req.body ?? {}
  if (typeof noiDung !== 'string' || !noiDung.trim()) {
    return res.status(400).json({ loi: 'Thiếu nội dung' })
  }
  const note = { id: idKe++, noiDung }
  notes.push(note)
  res.status(201).json(note)
})

app.listen(3000)
@@tests
test('Tạo ghi chú', async () => { const res = await request(app).post('/notes').send({ noiDung: 'Mua sữa' }); expect(res.status).toBe(201); expect(res.body).toEqual({ id: 1, noiDung: 'Mua sữa' }) })
test('Ghi chú xuất hiện trong danh sách', async () => { await request(app).post('/notes').send({ noiDung: 'Tập gym' }); const res = await request(app).get('/notes'); expect(res.body.map((n) => n.id), 'các id').toEqual([1, 2]) })
test('Thiếu nội dung là 400', async () => { for (const b of [{}, { noiDung: '  ' }, { noiDung: 5 }]) { const res = await request(app).post('/notes').send(b); expect(res.status, `status khi gửi ${JSON.stringify(b)}`).toBe(400) } expect(res2().length, 'số ghi chú').toBe(2) })
test('Bỏ qua trường lạ', async () => { const res = await request(app).post('/notes').send({ noiDung: 'x', laAdmin: true }); expect('laAdmin' in res.body, 'phản hồi có laAdmin').toBe(false) })
const res2 = () => notes
@@hints
- Đặt app.use(express.json()) trước các route.
- Chỉ lấy noiDung bằng destructuring, rồi tự dựng object mới.
- req.body có thể là undefined nếu client không gửi gì: const { noiDung } = req.body ?? {}

@@lesson ex-put-patch | PUT và PATCH | medium | 8
@@theory
Hai cách sửa dữ liệu:

- **PUT**: thay thế **toàn bộ**. Client phải gửi đủ mọi trường.
- **PATCH**: sửa **một phần**. Chỉ gửi trường cần đổi.

```js
app.patch('/users/:id', (req, res) => {
  const user = users.find((u) => u.id === Number(req.params.id))
  if (!user) return res.sendStatus(404)
  if (req.body.ten !== undefined) user.ten = req.body.ten
  res.json(user)
})
```

Với PATCH, phân biệt "không gửi trường này" (`undefined`) với "gửi giá trị falsy" như `false` hay `0`. Viết `if (req.body.xong)` sẽ khiến không ai đặt lại `xong` về `false` được.
@@task
Với mảng `viec` có sẵn, viết:

- `PUT /viec/:id`: cần đủ `ten` (chuỗi) và `xong` (boolean), thay thế cả hai. Thiếu một trường: 400
- `PATCH /viec/:id`: nhận `ten` và/hoặc `xong`, chỉ đổi trường được gửi
- Không có id: 404

Thành công thì trả về việc sau khi sửa. `id` không bao giờ thay đổi.
@@starter
import express from 'express'
const app = express()
app.use(express.json())

const viec = [
  { id: 1, ten: 'Học Express', xong: true },
  { id: 2, ten: 'Nấu cơm', xong: false },
]

app.listen(3000)
@@solution
import express from 'express'
const app = express()
app.use(express.json())

const viec = [
  { id: 1, ten: 'Học Express', xong: true },
  { id: 2, ten: 'Nấu cơm', xong: false },
]

const tim = (req) => viec.find((v) => v.id === Number(req.params.id))

app.put('/viec/:id', (req, res) => {
  const v = tim(req)
  if (!v) return res.status(404).json({ loi: 'Không tìm thấy' })
  const { ten, xong } = req.body ?? {}
  if (typeof ten !== 'string' || typeof xong !== 'boolean') {
    return res.status(400).json({ loi: 'Cần đủ ten và xong' })
  }
  v.ten = ten
  v.xong = xong
  res.json(v)
})

app.patch('/viec/:id', (req, res) => {
  const v = tim(req)
  if (!v) return res.status(404).json({ loi: 'Không tìm thấy' })
  const { ten, xong } = req.body ?? {}
  if (ten !== undefined) v.ten = ten
  if (xong !== undefined) v.xong = xong
  res.json(v)
})

app.listen(3000)
@@tests
test('PUT thay cả hai trường', async () => { const res = await request(app).put('/viec/2').send({ ten: 'Rửa bát', xong: true }); expect(res.body).toEqual({ id: 2, ten: 'Rửa bát', xong: true }) })
test('PUT thiếu trường là 400', async () => { const res = await request(app).put('/viec/2').send({ ten: 'A' }); expect(res.status).toBe(400) })
test('PATCH chỉ đổi tên', async () => { const res = await request(app).patch('/viec/1').send({ ten: 'Học Node' }); expect(res.body).toEqual({ id: 1, ten: 'Học Node', xong: true }) })
test('PATCH đặt được xong về false', async () => { const res = await request(app).patch('/viec/1').send({ xong: false }); expect(res.body.xong).toBe(false) })
test('Không đổi được id', async () => { const res = await request(app).patch('/viec/1').send({ id: 99 }); expect(res.body.id).toBe(1) })
test('404 cho cả hai', async () => { expect((await request(app).put('/viec/9').send({ ten: 'a', xong: true })).status, 'status của PUT').toBe(404); expect((await request(app).patch('/viec/9').send({})).status, 'status của PATCH').toBe(404) })
@@hints
- Viết một hàm tim(req) dùng chung cho hai route.
- Với PATCH, kiểm tra !== undefined thay vì kiểm tra truthy.

@@lesson ex-delete | DELETE và 204 | easy | 5
@@theory
Xóa thành công mà không có gì để trả về thì dùng mã **204 No Content**:

```js
app.delete('/users/:id', (req, res) => {
  const i = users.findIndex((u) => u.id === Number(req.params.id))
  if (i === -1) return res.sendStatus(404)
  users.splice(i, 1)
  res.sendStatus(204)
})
```

`findIndex` trả về `-1` khi không thấy. Quên kiểm tra điều này thì `splice(-1, 1)` sẽ xóa mất phần tử **cuối cùng**.

Nhiều hệ thống thực tế dùng **xóa mềm**: chỉ đánh dấu `daXoa: true`, để còn khôi phục được.
@@task
Viết API thùng rác cho ảnh, dùng xóa mềm:

- `GET /anh`: chỉ các ảnh **chưa** bị xóa, mỗi ảnh gồm `{ id, ten }`
- `DELETE /anh/:id`: đánh dấu đã xóa, trả về 204. Không có, hoặc đã xóa rồi: 404
- `POST /anh/:id/khoi-phuc`: khôi phục ảnh đã xóa, trả về 200 với `{ id, ten }`. Không có, hoặc chưa bị xóa: 404
@@starter
import express from 'express'
const app = express()

const anh = [
  { id: 1, ten: 'bien.jpg', daXoa: false },
  { id: 2, ten: 'nui.jpg', daXoa: false },
]

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const anh = [
  { id: 1, ten: 'bien.jpg', daXoa: false },
  { id: 2, ten: 'nui.jpg', daXoa: false },
]

const gon = ({ id, ten }) => ({ id, ten })
const tim = (req, daXoa) => anh.find((a) => a.id === Number(req.params.id) && a.daXoa === daXoa)

app.get('/anh', (req, res) => {
  res.json(anh.filter((a) => !a.daXoa).map(gon))
})

app.delete('/anh/:id', (req, res) => {
  const a = tim(req, false)
  if (!a) return res.sendStatus(404)
  a.daXoa = true
  res.sendStatus(204)
})

app.post('/anh/:id/khoi-phuc', (req, res) => {
  const a = tim(req, true)
  if (!a) return res.sendStatus(404)
  a.daXoa = false
  res.json(gon(a))
})

app.listen(3000)
@@tests
test('Danh sách không lộ trường daXoa', async () => { const res = await request(app).get('/anh'); expect(res.body).toEqual([{ id: 1, ten: 'bien.jpg' }, { id: 2, ten: 'nui.jpg' }]) })
test('Xóa trả về 204', async () => { const res = await request(app).delete('/anh/1'); expect(res.status).toBe(204); expect(res.text || '', 'nội dung phản hồi').toBe('') })
test('Ảnh đã xóa biến khỏi danh sách', async () => { const res = await request(app).get('/anh'); expect(res.body.map((a) => a.id), 'các id còn lại').toEqual([2]) })
test('Xóa lần hai là 404', async () => { const res = await request(app).delete('/anh/1'); expect(res.status).toBe(404) })
test('Khôi phục', async () => { const res = await request(app).post('/anh/1/khoi-phuc'); expect(res.status).toBe(200); expect(res.body).toEqual({ id: 1, ten: 'bien.jpg' }); const l = await request(app).get('/anh'); expect(l.body.length, 'số ảnh').toBe(2) })
test('Khôi phục ảnh chưa xóa là 404', async () => { const res = await request(app).post('/anh/2/khoi-phuc'); expect(res.status).toBe(404) })
@@hints
- Dữ liệu vẫn nằm trong mảng, chỉ đổi trường daXoa.
- Dùng map để chỉ lấy id và ten trước khi gửi đi.

@@lesson ex-paging | Phân trang | medium | 8
@@theory
Không bao giờ trả về cả 100.000 bản ghi một lúc. **Phân trang** chia dữ liệu thành từng phần:

`GET /posts?page=2&limit=10`

```js
const batDau = (page - 1) * limit
const muc = ds.slice(batDau, batDau + limit)
```

Trả kèm thông tin để client vẽ được thanh phân trang:

```json
{ "data": [], "page": 2, "tongTrang": 10, "tong": 95 }
```

Luôn đặt **giới hạn trên** cho `limit`. Nếu không, ai đó gửi `limit=9999999` là server kiệt sức.
@@task
`GET /posts` trả về `{ data, page, tongTrang, tong }`:

- `page` mặc định `1`, `limit` mặc định `10`
- Giá trị không hợp lệ (không phải số, nhỏ hơn 1): dùng mặc định
- `limit` tối đa là `50`
- Trang vượt quá: `data` là mảng rỗng
@@starter
import express from 'express'
const app = express()

const posts = Array.from({ length: 95 }, (_, i) => ({ id: i + 1, tieuDe: `Bài ${i + 1}` }))

app.get('/posts', (req, res) => {
  res.json({ data: posts })
})

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const posts = Array.from({ length: 95 }, (_, i) => ({ id: i + 1, tieuDe: `Bài ${i + 1}` }))

const soNguyen = (x, macDinh) => {
  const n = Math.floor(Number(x))
  return n >= 1 ? n : macDinh
}

app.get('/posts', (req, res) => {
  const page = soNguyen(req.query.page, 1)
  const limit = Math.min(soNguyen(req.query.limit, 10), 50)
  const dau = (page - 1) * limit
  res.json({
    data: posts.slice(dau, dau + limit),
    page,
    tongTrang: Math.ceil(posts.length / limit),
    tong: posts.length,
  })
})

app.listen(3000)
@@tests
test('Mặc định trang 1, 10 bài', async () => { const { body } = await request(app).get('/posts'); expect(body.data.length, 'số bài').toBe(10); expect(body.page).toBe(1); expect(body.tongTrang).toBe(10); expect(body.tong).toBe(95) })
test('Trang cuối', async () => { const { body } = await request(app).get('/posts?page=10'); expect(body.data.map((p) => p.id), 'các id').toEqual([91, 92, 93, 94, 95]) })
test('limit tùy chọn', async () => { const { body } = await request(app).get('/posts?page=2&limit=20'); expect(body.data[0].id).toBe(21); expect(body.tongTrang).toBe(5) })
test('limit tối đa 50', async () => { const { body } = await request(app).get('/posts?limit=9999'); expect(body.data.length, 'số bài').toBe(50) })
test('Giá trị vô lý thì dùng mặc định', async () => { for (const q of ['page=abc', 'page=-1&limit=0', 'limit=xyz']) { const { body } = await request(app).get('/posts?' + q); expect([body.page, body.data.length], `trang và số bài khi ${q}`).toEqual([1, 10]) } })
test('Trang vượt quá', async () => { const { body } = await request(app).get('/posts?page=999'); expect(body.data).toEqual([]) })
@@hints
- NaN >= 1 là false, nên một phép so sánh n >= 1 lo được cả NaN lẫn số âm.
- Math.min(limit, 50) để chặn trên, Math.ceil để tính tổng số trang.

@@quiz ex-2-quiz | Ôn tập: REST
? Đường dẫn nào đúng phong cách REST để xóa user 5?
- GET /deleteUser/5
- POST /users/5/delete
+ DELETE /users/5
- DELETE /users?action=5
> Đường dẫn chỉ tài nguyên, phương thức chỉ hành động.
? req.body là undefined dù client đã gửi JSON. Nguyên nhân thường gặp nhất?
- Client gửi sai
+ Thiếu app.use(express.json())
- Phải dùng req.data
- Chưa gọi app.listen
> Express không tự đọc body. Middleware express.json() phải đứng trước các route.
? Muốn đổi mỗi email của user, dùng phương thức nào?
- PUT
- POST
+ PATCH
- GET
> PATCH sửa một phần. PUT thay thế toàn bộ.
