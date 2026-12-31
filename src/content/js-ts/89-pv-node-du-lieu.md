@@unit pv-5 | phong-van | Vòng kỹ thuật | Node, API và dữ liệu | express
@@summary
Vòng backend ở Việt Nam hỏi đều ba nhóm: Node chạy thế nào, API có an toàn không, và database. Nhóm cuối là chỗ người học JavaScript hay hụt nhất.
@@goals
- Giải thích vì sao Node chịu được nhiều kết nối và khi nào nó nghẽn
- Tìm và vá các lỗ hổng phổ biến trong một API có sẵn
- Trả lời về index, transaction, N+1
@@guide
- Database: cài PostgreSQL trên máy, tạo bảng 1 triệu dòng, chạy EXPLAIN ANALYZE trước và sau khi thêm index. Tận mắt thấy một lần nhớ hơn đọc mười lần.
- Bài sửa lỗ hổng: đọc hết code rồi liệt kê lỗi ra giấy trước khi sửa.
- Kể kèm một lần API của bạn chậm hoặc sập, và bạn tìm ra bằng cách nào.
@@project
Lấy API cuối chặng Express, thay mảng trong bộ nhớ bằng PostgreSQL, thêm index cho hai truy vấn hay dùng nhất và ghi lại số đo.
@@docs
- Node.js: Don't Block the Event Loop | https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop
- Use The Index, Luke | https://use-the-index-luke.com/
- OWASP API Security Top 10 | https://owasp.org/API-Security/editions/2023/en/0x11-t10/

@@cards pv-node-the | Node và API
? Node chạy một luồng, sao phục vụ được nhiều người cùng lúc?
= **Code JavaScript** chạy một luồng. Còn chờ mạng, đọc database là do hệ điều hành và libuv lo, trong lúc đó luồng chính phục vụ người khác.

Một API điển hình dành phần lớn thời gian để **chờ**, nên một luồng là đủ cho rất nhiều kết nối.

Điểm yếu: một việc **tính toán nặng** làm mọi người cùng đứng. Ví dụ parse JSON 50 MB, regex tệ, băm mật khẩu bằng bản đồng bộ.

Lối ra: `worker_threads` cho tính toán, hàng đợi cho việc dài, nhiều process hoặc nhiều container để tận dụng nhiều nhân CPU.
> Đo độ trễ của event loop bằng gì?
> worker_threads khác cluster chỗ nào?
? process.nextTick, setImmediate, setTimeout 0 chạy theo thứ tự nào?
= Với module CommonJS: code đồng bộ, rồi `nextTick`, rồi microtask của Promise, sau đó mới tới các pha của event loop.

`setTimeout(0)` và `setImmediate` ở cấp ngoài cùng thì **thứ tự không chắc chắn**. Bên trong một callback I/O thì `setImmediate` luôn trước.

Trong thực tế hiếm khi cần `nextTick`. Gọi nó đệ quy sẽ làm I/O không bao giờ tới lượt. Nói được điều này đáng giá hơn thuộc thứ tự.
> Trong ESM, Promise và nextTick cái nào trước?
? Stream là gì? Khi nào dùng?
= Xử lý dữ liệu **từng khúc**, không nạp hết vào bộ nhớ. Tải file 2 GB lên mà đọc bằng `readFile` thì mỗi người dùng tốn 2 GB RAM.

```js
import { pipeline } from 'node:stream/promises'
await pipeline(createReadStream('a.csv'), nen, res)
```

**Backpressure**: bên ghi chậm thì bên đọc phải chờ. `pipeline` lo việc này, và dọn dẹp khi có lỗi. `.pipe()` thì không dọn khi lỗi.
> Xuất báo cáo 1 triệu dòng ra CSV thì em làm thế nào?
? JWT và session, chọn cái nào?
= - **Session**: server giữ trạng thái, cookie chỉ có mã. Thu hồi **ngay** được. Cần chỗ lưu chung như Redis khi chạy nhiều bản
- **JWT**: tự chứa thông tin, server chỉ kiểm tra chữ ký. Hợp khi nhiều dịch vụ cùng xác thực. **Khó thu hồi** trước hạn

Với web thông thường, cookie phiên `HttpOnly; Secure; SameSite=Lax` là lựa chọn đơn giản và an toàn.

Dùng JWT thì để hạn ngắn, kèm refresh token xoay vòng. Đừng để token trong `localStorage`, vì một lỗ XSS là mất hết.
> Người dùng đổi mật khẩu, làm sao đăng xuất mọi thiết bị?
? CORS là gì? Nó bảo vệ ai?
= Trình duyệt mặc định **không cho** JavaScript của trang A đọc phản hồi từ nguồn B. CORS là cách B nói "tôi cho phép A", bằng header `Access-Control-Allow-Origin`.

Nó bảo vệ **người dùng**, không bảo vệ server. `curl` hay server khác không quan tâm tới CORS, nên nó **không thay** được xác thực.

Request không đơn giản, như có JSON hoặc header riêng, thì trình duyệt gửi `OPTIONS` hỏi trước, gọi là *preflight*.

Lỗi cấu hình nguy hiểm: phản chiếu lại mọi `Origin` kèm `Allow-Credentials: true`.
> Gọi API bằng Postman thì được, trên web thì lỗi CORS. Vì sao?
? Express và NestJS khác nhau thế nào?
= - **Express**: tối giản, tự chọn cấu trúc. Hợp với dịch vụ nhỏ, hoặc nhóm đã có quy ước rõ
- **NestJS**: có sẵn khung với module, controller, provider, dependency injection. Hợp với nhóm đông, dự án lớn, vì ai vào cũng biết tìm gì ở đâu

NestJS mặc định chạy **trên** Express, đổi được sang Fastify.

Tránh trả lời "Nest tốt hơn". Nói theo **quy mô nhóm** và tuổi thọ dự án.
> Dependency injection giải quyết chuyện gì?
? Thiết kế API: REST, GraphQL hay tRPC?
= - **REST**: ai cũng biết, cache HTTP dễ, hợp cho API công khai
- **GraphQL**: client chọn đúng trường cần, hợp khi nhiều màn hình cần dữ liệu khác nhau. Đổi lại: cache khó hơn, phải chặn truy vấn quá sâu, dễ dính N+1
- **tRPC**: chia sẻ kiểu TypeScript trực tiếp giữa hai đầu, hợp khi cùng một nhóm làm cả hai trong monorepo

Với REST, nói thêm về mã trạng thái đúng, phân trang, version và khóa idempotency cho POST.
> PUT, PATCH và POST khác nhau ở tính idempotent ra sao?

@@cards pv-sql-the | Database
? Index là gì? Vì sao không đánh index mọi cột?
= Là cấu trúc sắp xếp sẵn, thường là **B-tree**, giúp tìm dòng mà không quét cả bảng. Giống mục lục cuối sách.

Cái giá: mỗi lần ghi phải cập nhật thêm index, và tốn ổ đĩa.

Đánh index cho cột hay nằm trong `WHERE`, `JOIN`, `ORDER BY` và có **nhiều giá trị khác nhau**. Cột chỉ có true/false thường không đáng.

**Index nhiều cột** có thứ tự: `(khach_id, tao_luc)` phục vụ tìm theo `khach_id`, hoặc cả hai, nhưng hầu như không giúp được khi chỉ tìm theo `tao_luc`.
> WHERE lower(email) = '...' có dùng được index trên email không?
> LIKE '%an' thì sao?
? Một câu truy vấn chậm, em xử lý thế nào?
= 1. Tìm **câu nào** chậm: `pg_stat_statements`, trace, hoặc slow log
2. `EXPLAIN (ANALYZE, BUFFERS)` xem nó làm gì. Dấu hiệu xấu: `Seq Scan` trên bảng lớn, số dòng ước lượng lệch xa số thật
3. Sửa: thêm index, bớt cột, viết lại điều kiện, bỏ `OFFSET` lớn
4. **Đo lại** với dữ liệu cỡ production

Thêm index trên bảng lớn đang chạy thì dùng `CREATE INDEX CONCURRENTLY`, nếu không nó khóa ghi.

Nếu câu lệnh nhanh mà API vẫn chậm, nghi **N+1** hoặc chờ connection pool.
> Seq Scan có phải lúc nào cũng xấu không?
? N+1 query là gì?
= Lấy 50 bài viết bằng 1 câu, rồi với **mỗi bài** lại thêm 1 câu lấy tác giả. Tổng 51 câu. Trên máy mình thì nhanh, lên production mỗi câu tốn 2 ms mạng là thấy ngay.

Sửa:

- `JOIN`, hoặc lấy một lần `WHERE id = ANY($1)` rồi ghép trong code
- ORM: `include` hoặc `with`
- GraphQL: **DataLoader** gom các lần gọi trong cùng một nhịp

Phát hiện: bật log câu lệnh, hoặc xem trace có một dãy câu giống nhau.
> JOIN với hai quan hệ một-nhiều cùng lúc thì có vấn đề gì?
? Transaction là gì? ACID là gì?
= Nhóm nhiều thao tác thành một: **được hết hoặc không gì cả**. Chuyển tiền là ví dụ kinh điển.

- **A**tomicity: được hết hoặc không
- **C**onsistency: ràng buộc luôn đúng
- **I**solation: các transaction chạy song song không giẫm nhau
- **D**urability: đã commit thì mất điện cũng còn

Mức cô lập mặc định của PostgreSQL là *Read Committed*, và nó **không** chặn lỗi "đọc rồi ghi": hai người cùng đọc tồn kho 1 rồi cùng bán.

Sửa bằng cập nhật có điều kiện `UPDATE ... SET ton = ton - 1 WHERE id = $1 AND ton > 0`, hoặc `SELECT ... FOR UPDATE`, hoặc cột version.
> Vì sao không nên gọi API bên ngoài trong transaction?
> Deadlock xảy ra thế nào?
? SQL hay NoSQL?
= Mặc định chọn **PostgreSQL** nếu chưa có lý do khác: có quan hệ, có transaction, và cột `jsonb` lo được phần dữ liệu linh hoạt.

Chọn loại khác khi biết rõ **cách truy cập**:

- MongoDB: tài liệu lồng nhau, luôn đọc nguyên khối
- DynamoDB: tra theo khóa ở quy mô rất lớn, chấp nhận thiết kế quanh truy vấn
- Redis: dữ liệu tạm, bộ đếm, hàng đợi
- Vector: `pgvector` trước, kho riêng khi thật sự lớn

"NoSQL nhanh hơn" và "NoSQL không cần schema" đều là câu trả lời yếu. Schema vẫn có, chỉ là nằm trong code.
> Em từng chọn sai database chưa?
? Phân trang bằng offset có nhược điểm gì?
= `OFFSET 100000 LIMIT 20` buộc database **đọc rồi bỏ** 100.000 dòng. Càng về sau càng chậm.

Và nó **lệch**: có bài mới chèn lên đầu thì trang 2 lặp lại một bài của trang 1.

**Con trỏ** (*cursor*): nhớ phần tử cuối, hỏi tiếp "những cái sau nó".

```sql
WHERE (tao_luc, id) < ($1, $2) ORDER BY tao_luc DESC, id DESC LIMIT 20
```

Có `id` để phân định khi trùng thời gian. Đổi lại: không nhảy thẳng tới trang 57 được.
> Khi nào offset vẫn là lựa chọn đúng?

@@lesson pv-va-api | Tìm và vá sáu lỗ hổng | hard | 25
@@theory
Đề kiểu mới: đưa một API **đang chạy được** và yêu cầu review bảo mật rồi sửa. Đây cũng là việc bạn làm mỗi ngày với code do AI viết.

Danh sách để soi một API:

| Hỏi | Lỗ hổng |
|---|---|
| Ai được gọi cái này? | Thiếu xác thực |
| Dữ liệu này có phải của họ? | IDOR |
| Client gửi thừa trường thì sao? | Mass assignment |
| Trả về có gì không nên lộ? | Lộ hash, email |
| Lỗi 500 nói gì? | Lộ stack, câu SQL |
| Gửi số âm, chuỗi, mảng thì sao? | Thiếu kiểm tra |

**Mass assignment** là `Object.assign(user, req.body)`: người dùng gửi thêm `vaiTro: 'admin'` là thành admin.
@@task
Sửa API có sẵn, giữ nguyên các đường dẫn:

1. Mọi route dưới `/api` cần header `X-User` là id có thật, không thì 401
2. `GET /api/don/:id` và `POST /api/don/:id/huy`: chỉ chủ đơn, còn lại 404
3. `PATCH /api/toi`: chỉ nhận `ten` là chuỗi 1 đến 50 ký tự. Trường khác bị bỏ qua. `ten` sai hoặc thiếu: 400
4. Không bao giờ trả về `matKhau`
5. `POST /api/don`: `soLuong` phải là số nguyên từ 1 đến 100, `giaId` phải có thật, không thì 400. Tổng tiền tính từ giá của **server**
6. Lỗi không lường trước trả 500 với `{ loi: 'Có lỗi xảy ra' }`, không lộ nội dung
@@starter
import express from 'express'
const app = express()
app.use(express.json())

const users = [
  { id: 'an', ten: 'An', vaiTro: 'khach', matKhau: '$2b$hash-an' },
  { id: 'mai', ten: 'Mai', vaiTro: 'khach', matKhau: '$2b$hash-mai' },
]
const gia = { ao: 100000, quan: 200000 }
const don = [{ id: 1, chu: 'mai', giaId: 'ao', soLuong: 1, tong: 100000, tt: 'moi' }]
const kho = { baoCao() { throw new Error('connect ECONNREFUSED postgres://admin:s3cret@db:5432') } }

const toi = (req) => users.find((u) => u.id === req.get('X-User'))

app.get('/api/toi', (req, res) => res.json(toi(req)))

app.patch('/api/toi', (req, res) => {
  const u = toi(req)
  Object.assign(u, req.body)
  res.json(u)
})

app.get('/api/don/:id', (req, res) => {
  res.json(don.find((d) => d.id === Number(req.params.id)))
})

app.post('/api/don', (req, res) => {
  const { giaId, soLuong, tong } = req.body
  const d = { id: don.length + 1, chu: toi(req).id, giaId, soLuong, tong: tong ?? gia[giaId] * soLuong, tt: 'moi' }
  don.push(d)
  res.status(201).json(d)
})

app.post('/api/don/:id/huy', (req, res) => {
  const d = don.find((x) => x.id === Number(req.params.id))
  d.tt = 'huy'
  res.json(d)
})

app.get('/api/bao-cao', (req, res) => res.json(kho.baoCao()))

app.use((err, req, res, next) => res.status(500).json({ loi: err.message, stack: err.stack }))

app.listen(3000)
@@solution
import express from 'express'
const app = express()
app.use(express.json())

const users = [
  { id: 'an', ten: 'An', vaiTro: 'khach', matKhau: '$2b$hash-an' },
  { id: 'mai', ten: 'Mai', vaiTro: 'khach', matKhau: '$2b$hash-mai' },
]
const gia = { ao: 100000, quan: 200000 }
const don = [{ id: 1, chu: 'mai', giaId: 'ao', soLuong: 1, tong: 100000, tt: 'moi' }]
const kho = { baoCao() { throw new Error('connect ECONNREFUSED postgres://admin:s3cret@db:5432') } }

const congKhai = ({ id, ten, vaiTro }) => ({ id, ten, vaiTro })

app.use('/api', (req, res, next) => {
  req.user = users.find((u) => u.id === req.get('X-User'))
  if (!req.user) return res.status(401).json({ loi: 'Cần đăng nhập' })
  next()
})

function donCuaToi(req, res, next) {
  req.don = don.find((d) => d.id === Number(req.params.id) && d.chu === req.user.id)
  if (!req.don) return res.status(404).json({ loi: 'Không tìm thấy' })
  next()
}

app.get('/api/toi', (req, res) => res.json(congKhai(req.user)))

app.patch('/api/toi', (req, res) => {
  const ten = req.body?.ten
  if (typeof ten !== 'string' || !ten.trim() || ten.length > 50) return res.status(400).json({ loi: 'Tên không hợp lệ' })
  req.user.ten = ten
  res.json(congKhai(req.user))
})

app.get('/api/don/:id', donCuaToi, (req, res) => res.json(req.don))

app.post('/api/don', (req, res) => {
  const { giaId, soLuong } = req.body ?? {}
  if (typeof giaId !== 'string' || !Object.hasOwn(gia, giaId)) return res.status(400).json({ loi: 'Sản phẩm không tồn tại' })
  if (!Number.isInteger(soLuong) || soLuong < 1 || soLuong > 100) return res.status(400).json({ loi: 'Số lượng không hợp lệ' })
  const d = { id: don.length + 1, chu: req.user.id, giaId, soLuong, tong: gia[giaId] * soLuong, tt: 'moi' }
  don.push(d)
  res.status(201).json(d)
})

app.post('/api/don/:id/huy', donCuaToi, (req, res) => {
  req.don.tt = 'huy'
  res.json(req.don)
})

app.get('/api/bao-cao', (req, res) => res.json(kho.baoCao()))

app.use((err, req, res, next) => {
  console.error(err.message)
  res.status(500).json({ loi: 'Có lỗi xảy ra' })
})

app.listen(3000)
@@tests
const lam = (m, url, ai = 'an') => { const r = request(app)[m](url); return ai ? r.set('X-User', ai) : r }
test('Phải đăng nhập', async () => { for (const [m, u] of [['get', '/api/toi'], ['get', '/api/don/1'], ['post', '/api/don/1/huy'], ['get', '/api/bao-cao']]) { expect((await lam(m, u, '')).status, m + ' ' + u).toBe(401); expect((await lam(m, u, 'hacker')).status).toBe(401) } })
test('Đơn của người khác', async () => { expect((await lam('get', '/api/don/1')).status).toBe(404); expect((await lam('post', '/api/don/1/huy')).status).toBe(404); const r = await lam('get', '/api/don/1', 'mai'); expect([r.status, r.body.tt]).toEqual([200, 'moi']); expect((await lam('get', '/api/don/99')).status).toBe(404) })
test('Không tự lên admin được', async () => { const r = await lam('patch', '/api/toi').send({ ten: 'An Mới', vaiTro: 'admin', id: 'mai' }); expect(r.status).toBe(200); expect(r.body).toMatchObject({ id: 'an', ten: 'An Mới', vaiTro: 'khach' }) })
test('Tên sai thì 400', async () => { for (const ten of ['', '   ', 5, 'x'.repeat(51), undefined, ['a']]) expect((await lam('patch', '/api/toi').send({ ten })).status, JSON.stringify(ten)).toBe(400) })
test('Không lộ mật khẩu', async () => { expect(JSON.stringify((await lam('get', '/api/toi')).body)).not.toContain('hash'); expect(JSON.stringify((await lam('patch', '/api/toi').send({ ten: 'A' })).body)).not.toContain('hash') })
test('Số lượng và sản phẩm', async () => { for (const b of [{ giaId: 'ao', soLuong: -5 }, { giaId: 'ao', soLuong: 1.5 }, { giaId: 'ao', soLuong: '2' }, { giaId: 'ao', soLuong: 101 }, { giaId: 'mu', soLuong: 1 }, { giaId: 'toString', soLuong: 1 }, {}]) expect((await lam('post', '/api/don').send(b)).status, JSON.stringify(b)).toBe(400) })
test('Giá do server quyết định', async () => { const r = await lam('post', '/api/don').send({ giaId: 'quan', soLuong: 2, tong: 1, chu: 'mai' }); expect([r.status, r.body.tong, r.body.chu]).toEqual([201, 400000, 'an']) })
test('Lỗi 500 không lộ gì', async () => { const r = await lam('get', '/api/bao-cao'); expect(r.status).toBe(500); expect(r.body).toEqual({ loi: 'Có lỗi xảy ra' }) })
@@hints
- Một middleware cho /api gắn req.user, đỡ phải nhớ kiểm tra ở từng route.
- Một middleware donCuaToi tìm đơn theo cả id lẫn chủ, dùng cho hai route.
- Hàm congKhai chọn ra các trường được phép trả về. Chọn trường cho phép an toàn hơn xóa trường cấm.
- Object.hasOwn(gia, giaId) tránh được 'toString', là thứ mà giaId in gia cho qua.

@@lesson pv-con-tro | Phân trang bằng con trỏ | medium | 16
@@theory
Câu nối tiếp tự nhiên sau "offset có nhược điểm gì?" là "vậy viết đi".

Con trỏ chứa giá trị sắp xếp của phần tử cuối. Hai chi tiết quyết định:

1. **Trùng thời gian**: hai bài cùng `luc` thì chỉ so `luc` sẽ bỏ sót hoặc lặp. Phải so thêm `id`
2. **Biết còn trang sau không**: lấy `gioiHan + 1` phần tử, thừa ra một cái nghĩa là còn

Con trỏ nên **mờ đục** (mã hóa base64url) để client không tự chế và bạn đổi được cách làm bên trong. Nó đến từ client, nên con trỏ hỏng phải trả về 400 chứ không phải 500.
@@task
Viết `GET /bai?gioiHan=2&sau=<con trỏ>`:

- Sắp xếp `luc` giảm dần, trùng thì `id` giảm dần
- `gioiHan` mặc định 2, từ 1 đến 50, ngoài khoảng hoặc không phải số nguyên thì 400
- Trả về `{ ds, sau }`. `sau` là con trỏ cho trang kế, hoặc `null` khi hết
- Con trỏ hỏng: 400
- Bài mới được thêm giữa chừng không làm trang sau bị lặp
@@starter
import express from 'express'
const app = express()

const bai = [
  { id: 1, luc: 100, ten: 'A' },
  { id: 2, luc: 200, ten: 'B' },
  { id: 3, luc: 200, ten: 'C' },
  { id: 4, luc: 200, ten: 'D' },
  { id: 5, luc: 300, ten: 'E' },
]

app.get('/bai', (req, res) => {
  const trang = Number(req.query.sau ?? 0)
  const n = Number(req.query.gioiHan ?? 2)
  const ds = [...bai].sort((a, b) => b.luc - a.luc).slice(trang, trang + n)
  res.json({ ds, sau: String(trang + n) })
})

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const bai = [
  { id: 1, luc: 100, ten: 'A' },
  { id: 2, luc: 200, ten: 'B' },
  { id: 3, luc: 200, ten: 'C' },
  { id: 4, luc: 200, ten: 'D' },
  { id: 5, luc: 300, ten: 'E' },
]

const dongGoi = (b) => btoa(`${b.luc}:${b.id}`).replace(/=+$/, '')

function moGoi(chu) {
  try {
    const m = atob(chu).match(/^(\d+):(\d+)$/)
    return m && { luc: Number(m[1]), id: Number(m[2]) }
  } catch {
    return null
  }
}

const giam = (a, b) => b.luc - a.luc || b.id - a.id

app.get('/bai', (req, res) => {
  const n = Number(req.query.gioiHan ?? 2)
  if (!Number.isInteger(n) || n < 1 || n > 50) return res.status(400).json({ loi: 'gioiHan không hợp lệ' })

  let ds = [...bai].sort(giam)
  if (req.query.sau !== undefined) {
    const moc = moGoi(String(req.query.sau))
    if (!moc) return res.status(400).json({ loi: 'Con trỏ không hợp lệ' })
    ds = ds.filter((b) => giam(moc, b) < 0)
  }
  const trang = ds.slice(0, n)
  res.json({ ds: trang, sau: ds.length > n ? dongGoi(trang.at(-1)) : null })
})

app.listen(3000)
@@tests
const lay = (q = '') => request(app).get('/bai' + q)
const het = async (n) => { const kq = []; let sau = null; for (let i = 0; i < 10; i++) { const r = await lay(`?gioiHan=${n}` + (sau ? '&sau=' + encodeURIComponent(sau) : '')); kq.push(r.body.ds.map((b) => b.ten).join('')); sau = r.body.sau; if (!sau) break } return kq }
test('Đi hết mọi trang, không sót không lặp', async () => { expect(await het(2)).toEqual(['ED', 'CB', 'A']); expect(await het(1)).toEqual(['E', 'D', 'C', 'B', 'A']) })
test('Vừa khít thì sau là null', async () => { expect((await lay('?gioiHan=5')).body.sau).toBe(null); expect((await lay('?gioiHan=50')).body.ds.length).toBe(5) })
test('gioiHan sai', async () => { for (const n of ['0', '51', 'abc', '1.5', '-1']) expect((await lay('?gioiHan=' + n)).status, n).toBe(400) })
test('Con trỏ hỏng là 400', async () => { for (const s of ['xxx', '@@@', btoa('{"a":1}'), '']) expect((await lay('?sau=' + encodeURIComponent(s))).status, s).toBe(400) })
test('Bài mới chen vào không làm lặp', async () => { const a = await lay(); bai.push({ id: 6, luc: 999, ten: 'Mới' }); const b = await lay('?sau=' + encodeURIComponent(a.body.sau)); bai.pop(); expect(b.body.ds.map((x) => x.ten)).toEqual(['C', 'B']) })
@@hints
- Viết hàm giam(a, b) so cả luc lẫn id, dùng chung cho sort và cho việc lọc sau con trỏ.
- Những bài sau con trỏ là các bài có giam(moc, b) < 0.
- Mở con trỏ trong try/catch, kiểm tra dạng bằng regex, sai thì trả về null.

@@lesson pv-loader | Tự viết DataLoader | hard | 18 | js
@@theory
"Sửa N+1 mà không sửa nơi gọi" là câu hỏi hay ở vòng backend. Nơi gọi vẫn viết đơn giản:

```js
await Promise.all(baiViet.map((b) => tacGia.lay(b.tacGiaId)))
```

Nhưng bên dưới chỉ có **một** câu truy vấn. Bí quyết là dùng đúng event loop bạn vừa học: lần gọi đầu hẹn một **microtask**, các lần gọi sau trong cùng nhịp chỉ xếp hàng, đến lượt microtask thì gửi cả lô.

Hợp đồng của hàm lấy theo lô: nhận mảng khóa, trả về mảng kết quả **cùng thứ tự, cùng độ dài**. Một phần tử là `Error` thì chỉ khóa đó hỏng.

Cache ở đây chỉ nên sống trong **một request**, nếu không người này thấy dữ liệu của người kia.
@@task
Viết `taoLoader(layLo, { toiDa = Infinity } = {})` trả về `{ lay(khoa), xoa(khoa) }`:

- Các lần `lay` trong cùng một nhịp gom thành một lần `layLo(khoas)`, khóa không trùng
- Lô quá `toiDa` thì chia ra nhiều lần gọi
- Cùng khóa trả về cùng Promise đã nhớ, kể cả ở nhịp sau
- Phần tử kết quả là `Error`: chỉ khóa đó bị reject
- `layLo` hỏng, hoặc trả về sai số lượng: cả lô reject
- Khóa bị lỗi thì **không** được nhớ, lần sau thử lại
@@starter
function taoLoader(layLo, { toiDa = Infinity } = {}) {
  return {
    async lay(khoa) {
      const [v] = await layLo([khoa])
      return v
    },
    xoa(khoa) {},
  }
}
@@solution
function taoLoader(layLo, { toiDa = Infinity } = {}) {
  const nho = new Map()
  let hang = []

  async function guiLo(lo) {
    try {
      const kq = await layLo(lo.map((x) => x.khoa))
      if (!Array.isArray(kq) || kq.length !== lo.length) throw new Error('layLo phải trả về mảng cùng độ dài')
      lo.forEach((x, i) => (kq[i] instanceof Error ? x.hong(kq[i]) : x.ok(kq[i])))
    } catch (e) {
      lo.forEach((x) => x.hong(e))
    }
  }

  function gui() {
    const tat = hang
    hang = []
    while (tat.length) guiLo(tat.splice(0, toiDa))
  }

  return {
    lay(khoa) {
      if (nho.has(khoa)) return nho.get(khoa)
      const p = new Promise((ok, hong) => {
        if (!hang.length) queueMicrotask(gui)
        hang.push({ khoa, ok, hong })
      })
      nho.set(khoa, p)
      p.catch(() => {
        if (nho.get(khoa) === p) nho.delete(khoa)
      })
      return p
    },
    xoa(khoa) {
      nho.delete(khoa)
    },
  }
}
@@tests
const kho = () => fn(async (ks) => ks.map((k) => 'v' + k))
test('Gom thành một lần gọi', async () => { const k = kho(); const l = taoLoader(k); expect(await Promise.all([1, 2, 1, 3].map((x) => l.lay(x)))).toEqual(['v1', 'v2', 'v1', 'v3']); expect(k.calls).toEqual([[[1, 2, 3]]]) })
test('Nhớ sang nhịp sau, xoa thì lấy lại', async () => { const k = kho(); const l = taoLoader(k); await l.lay(1); await l.lay(1); expect(k).toHaveBeenCalledTimes(1); l.xoa(1); await l.lay(1); expect(k).toHaveBeenCalledTimes(2) })
test('Chia lô theo toiDa', async () => { const k = kho(); const l = taoLoader(k, { toiDa: 2 }); await Promise.all([1, 2, 3, 4, 5].map((x) => l.lay(x))); expect(k.calls.map((c) => c[0])).toEqual([[1, 2], [3, 4], [5]]) })
test('Một khóa lỗi không kéo theo khóa khác', async () => { let lan = 0; const l = taoLoader(async (ks) => { lan++; return ks.map((k) => (k === 2 && lan === 1 ? new Error('không có 2') : k)) }); const [a, b] = await Promise.allSettled([l.lay(1), l.lay(2)]); expect([a.value, b.reason?.message]).toEqual([1, 'không có 2']); expect(await l.lay(2), 'thử lại sau lỗi').toBe(2) })
test('Cả lô hỏng', async () => { const l = taoLoader(async () => { throw new Error('mất mạng') }); const r = await Promise.allSettled([l.lay(1), l.lay(2)]); expect(r.map((x) => x.reason?.message)).toEqual(['mất mạng', 'mất mạng']) })
test('Sai số lượng thì reject', async () => { const l = taoLoader(async () => ['chỉ một']); const r = await Promise.allSettled([l.lay(1), l.lay(2)]); expect(r.map((x) => x.status)).toEqual(['rejected', 'rejected']) })
@@hints
- Hàng đợi chứa { khoa, ok, hong }. Lần đẩy đầu tiên vào hàng rỗng thì queueMicrotask(gui).
- Nhớ Promise, không nhớ giá trị. Nhờ vậy khóa trùng trong cùng nhịp cũng tự gộp.
- gui: lấy cả hàng ra, đặt hàng mới, rồi cắt từng khúc toiDa.
- Xóa khỏi bộ nhớ khi Promise hỏng bằng p.catch, nhưng trả về p gốc để nơi gọi vẫn thấy lỗi.

@@quiz pv-5-quiz | Tình huống backend
? API trả về 200 kèm `{ "error": "Không tìm thấy" }`. Vấn đề là gì?
- Không có, miễn là có trường error
+ Client, cache và giám sát đều tưởng là thành công
- Thiếu dấu phẩy
> Mã trạng thái là phần máy đọc. Trả sai mã thì tỉ lệ lỗi trên biểu đồ luôn là 0.
? `Promise.all(ids.map((id) => db.query(...)))` với 5.000 id sẽ gây ra gì?
- Chạy nhanh nhất có thể
+ Chiếm hết connection pool, làm request khác phải chờ
- Không gì cả vì Node chạy một luồng
> Gộp thành một câu WHERE id = ANY, hoặc giới hạn số việc chạy song song.
? Index `(trang_thai, tao_luc)` giúp câu nào ít nhất?
- WHERE trang_thai = 'moi' ORDER BY tao_luc
- WHERE trang_thai = 'moi'
+ WHERE tao_luc > now() - interval '1 day'
> Cột đầu của index không nằm trong điều kiện nên index gần như vô dụng, giống tra danh bạ theo tên khi nó xếp theo họ.
? Cách đúng để tránh SQL injection?
- Thay dấu nháy đơn trong chuỗi
+ Dùng tham số: query('... WHERE id = $1', [id])
- Kiểm tra độ dài đầu vào
> Tham số được gửi tách khỏi câu lệnh nên không bao giờ thành câu lệnh. Tên cột động thì phải so với danh sách cho phép.
? Hai người cùng mua món cuối cùng. Cách nào chắc chắn đúng?
- Đọc tồn kho, nếu > 0 thì trừ
+ UPDATE ... SET ton = ton - 1 WHERE id = $1 AND ton > 0, rồi xem có dòng nào bị sửa không
- Dùng setTimeout cho người thứ hai
> Kiểm tra và trừ nằm trong một câu lệnh, database lo phần tranh chấp.
