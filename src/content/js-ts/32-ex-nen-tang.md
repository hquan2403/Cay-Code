@@unit ex-1 | express | Nền tảng server | Server và HTTP | express
@@summary
Từ người gọi API trở thành người viết API. Express là framework web lâu đời và phổ biến nhất của Node.js.
@@goals
- Hiểu request và response gồm những gì
- Tạo route, đọc tham số đường dẫn và query
- Trả về đúng mã trạng thái
@@guide
- Bấm Chạy rồi mở thẻ API ở khung dưới để tự gửi request, giống như dùng Postman.
- Mỗi request chỉ được trả lời đúng một lần. Nhớ return sau khi gửi phản hồi sớm.
- Server trong trang này là bản Express thu nhỏ chạy ngay trong trình duyệt. Code bạn viết chạy được y nguyên trên Express 5 thật.
@@project
Cài Node.js, chạy npm init -y rồi npm install express, chép lời giải bài đầu tiên vào index.js và mở http://localhost:3000 bằng trình duyệt.
@@docs
- Express: Bắt đầu | https://expressjs.com/en/starter/hello-world.html
- MDN: Tổng quan HTTP | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview

@@lesson ex-hello | Server đầu tiên | easy | 5
@@theory
Trình duyệt gửi **request**, server trả về **response**. Express giúp bạn nói: "khi có người hỏi đường dẫn này, trả lời thế này".

```js
import express from 'express'
const app = express()

app.get('/chao', (req, res) => {
  res.send('Xin chào!')
})

app.listen(3000, () => console.log('Server chạy ở cổng 3000'))
```

- `app.get(duongDan, ham)`: xử lý request kiểu GET tới đường dẫn đó
- `req`: mọi thứ người gọi gửi lên
- `res`: công cụ để trả lời. `res.send` gửi chữ, `res.json` gửi dữ liệu JSON

Đường dẫn nào không khai báo thì Express tự trả về 404.
@@task
Tạo server có hai route:

- `GET /`: trả về chữ `Chào mừng tới quán!`
- `GET /menu`: trả về JSON `{ "mon": ["Phở", "Bún chả"] }`
@@starter
import express from 'express'
const app = express()

// viết route ở đây

app.listen(3000, () => console.log('Server chạy ở cổng 3000'))
@@solution
import express from 'express'
const app = express()

app.get('/', (req, res) => {
  res.send('Chào mừng tới quán!')
})

app.get('/menu', (req, res) => {
  res.json({ mon: ['Phở', 'Bún chả'] })
})

app.listen(3000, () => console.log('Server chạy ở cổng 3000'))
@@tests
test('GET / trả về lời chào', async () => { const res = await request(app).get('/'); expect(res.status).toBe(200); expect(res.text).toBe('Chào mừng tới quán!') })
test('GET /menu trả về JSON', async () => { const res = await request(app).get('/menu'); expect(res.body).toEqual({ mon: ['Phở', 'Bún chả'] }); expect(res.headers['content-type']).toMatch(/json/) })
test('Đường dẫn lạ là 404', async () => { const res = await request(app).get('/abc'); expect(res.status).toBe(404) })
@@hints
- Dùng app.get hai lần, mỗi lần một đường dẫn.
- Với JSON, truyền object vào res.json(). Không cần JSON.stringify.

@@lesson ex-params | Tham số đường dẫn | easy | 6
@@theory
Dấu hai chấm đánh dấu phần thay đổi trong đường dẫn:

```js
app.get('/users/:id', (req, res) => {
  res.send(`User số ${req.params.id}`)
})
```

Gọi `/users/42` thì `req.params.id` là `'42'`. Luôn là **chuỗi**, nhớ đổi sang số khi so sánh.

Khi không tìm thấy dữ liệu, trả về mã 404 kèm thông báo:

```js
return res.status(404).json({ loi: 'Không tìm thấy' })
```

Thứ tự khai báo quan trọng. `/users/toi` phải đứng **trước** `/users/:id`, nếu không `toi` bị hiểu là một id.
@@task
Với mảng `sach` cho sẵn:

- `GET /sach/moi-nhat`: trả về cuốn cuối cùng trong mảng
- `GET /sach/:id`: trả về cuốn có id đó
- Không có: mã `404` và `{ loi: 'Không tìm thấy sách' }`
@@starter
import express from 'express'
const app = express()

const sach = [
  { id: 1, ten: 'Dế Mèn phiêu lưu ký' },
  { id: 2, ten: 'Số đỏ' },
  { id: 3, ten: 'Mắt biếc' },
]

app.get('/sach/:id', (req, res) => {
  res.json({})
})

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const sach = [
  { id: 1, ten: 'Dế Mèn phiêu lưu ký' },
  { id: 2, ten: 'Số đỏ' },
  { id: 3, ten: 'Mắt biếc' },
]

app.get('/sach/moi-nhat', (req, res) => {
  res.json(sach.at(-1))
})

app.get('/sach/:id', (req, res) => {
  const cuon = sach.find((s) => s.id === Number(req.params.id))
  if (!cuon) return res.status(404).json({ loi: 'Không tìm thấy sách' })
  res.json(cuon)
})

app.listen(3000)
@@tests
test('Lấy theo id', async () => { const res = await request(app).get('/sach/2'); expect(res.body).toEqual({ id: 2, ten: 'Số đỏ' }) })
test('Không tìm thấy', async () => { const res = await request(app).get('/sach/99'); expect(res.status).toBe(404); expect(res.body).toEqual({ loi: 'Không tìm thấy sách' }) })
test('Route moi-nhat không bị nhầm là id', async () => { const res = await request(app).get('/sach/moi-nhat'); expect(res.status).toBe(200); expect(res.body.id).toBe(3) })
@@hints
- req.params.id là chuỗi, còn id trong mảng là số. Dùng Number().
- Đặt /sach/moi-nhat lên trên /sach/:id
- return res.status(404)... để hàm dừng lại, tránh trả lời hai lần.

@@lesson ex-query | Tìm kiếm với query string | easy | 7
@@theory
Phần sau dấu `?` trên URL là **query string**, dùng cho các tùy chọn: tìm kiếm, lọc, sắp xếp, phân trang.

`/phim?theLoai=hai&sapXep=nam` cho ra:

```js
req.query   // { theLoai: 'hai', sapXep: 'nam' }
```

Khi nào dùng params, khi nào dùng query?

- `/users/42`: **xác định** một thứ cụ thể, dùng params
- `/users?tuoi=20`: **lọc** danh sách, tùy chọn, dùng query

Mọi giá trị trong query cũng là chuỗi, và có thể vắng mặt.
@@task
`GET /phim` trả về mảng phim, hỗ trợ các query tùy chọn, kết hợp được với nhau:

- `tim`: tên phim có chứa chuỗi này, không phân biệt hoa thường
- `tuNam`: chỉ lấy phim từ năm này trở đi
- `sapXep=nam`: sắp xếp theo năm tăng dần

Không có query nào thì trả về tất cả theo thứ tự gốc.
@@starter
import express from 'express'
const app = express()

const phim = [
  { ten: 'Bố Già', nam: 2021 },
  { ten: 'Mắt Biếc', nam: 2019 },
  { ten: 'Hai Phượng', nam: 2019 },
  { ten: 'Mai', nam: 2024 },
]

app.get('/phim', (req, res) => {
  res.json(phim)
})

app.listen(3000)
@@solution
import express from 'express'
const app = express()

const phim = [
  { ten: 'Bố Già', nam: 2021 },
  { ten: 'Mắt Biếc', nam: 2019 },
  { ten: 'Hai Phượng', nam: 2019 },
  { ten: 'Mai', nam: 2024 },
]

app.get('/phim', (req, res) => {
  const { tim, tuNam, sapXep } = req.query
  let kq = [...phim]
  if (tim) kq = kq.filter((p) => p.ten.toLowerCase().includes(tim.toLowerCase()))
  if (tuNam) kq = kq.filter((p) => p.nam >= Number(tuNam))
  if (sapXep === 'nam') kq.sort((a, b) => a.nam - b.nam)
  res.json(kq)
})

app.listen(3000)
@@tests
const ten = (r) => r.body.map((p) => p.ten)
test('Không có query', async () => { const res = await request(app).get('/phim'); expect(ten(res), 'tên các phim').toEqual(['Bố Già', 'Mắt Biếc', 'Hai Phượng', 'Mai']) })
test('Tìm theo tên', async () => { const res = await request(app).get('/phim?tim=ma'); expect(ten(res), 'kết quả ?tim=ma').toEqual(['Mai']) })
test('Lọc theo năm', async () => { const res = await request(app).get('/phim?tuNam=2021'); expect(ten(res), 'kết quả ?tuNam=2021').toEqual(['Bố Già', 'Mai']) })
test('Kết hợp nhiều query', async () => { const res = await request(app).get('/phim?tuNam=2020&sapXep=nam&tim=a'); expect(ten(res), 'kết quả kết hợp').toEqual(['Mai']) })
test('Sắp xếp không làm hỏng dữ liệu gốc', async () => { await request(app).get('/phim?sapXep=nam'); const res = await request(app).get('/phim'); expect(ten(res)[0], 'phim đầu tiên').toBe('Bố Già') })
@@hints
- Bắt đầu từ bản sao [...phim], rồi áp từng bộ lọc nếu có query tương ứng.
- sort thay đổi mảng gốc. Nếu quên sao chép, request sau sẽ nhận thứ tự sai.

@@lesson ex-status | Mã trạng thái và header | easy | 6
@@theory
Mã trạng thái cho bên gọi biết chuyện gì đã xảy ra mà không cần đọc nội dung.

| Mã | Nghĩa |
|---|---|
| 200 | Thành công |
| 201 | Đã tạo mới |
| 204 | Thành công, không có nội dung |
| 301 / 302 | Chuyển hướng vĩnh viễn / tạm thời |
| 400 | Dữ liệu gửi lên sai |
| 401 | Chưa đăng nhập |
| 403 | Đã đăng nhập nhưng không có quyền |
| 404 | Không tìm thấy |
| 500 | Lỗi phía server |

Nhớ nhanh: 2xx là ổn, 4xx là **bên gọi** sai, 5xx là **server** sai.

```js
res.status(201).json(moi)
res.set('Cache-Control', 'no-store')
res.redirect(301, '/moi')
res.sendStatus(204)
```
@@task
Viết các route:

- `GET /cu`: chuyển hướng **vĩnh viễn** (301) sang `/moi`
- `GET /moi`: trả về JSON `{ ok: true }` kèm header `X-Phien-Ban: 2`
- `GET /chia?a=10&b=2`: trả về `{ kq: 5 }`. Nếu `a` hoặc `b` không phải số, hoặc `b` bằng 0: mã 400 và `{ loi: 'Tham số không hợp lệ' }`
@@starter
import express from 'express'
const app = express()

app.listen(3000)
@@solution
import express from 'express'
const app = express()

app.get('/cu', (req, res) => {
  res.redirect(301, '/moi')
})

app.get('/moi', (req, res) => {
  res.set('X-Phien-Ban', '2').json({ ok: true })
})

app.get('/chia', (req, res) => {
  const a = Number(req.query.a)
  const b = Number(req.query.b)
  if (Number.isNaN(a) || Number.isNaN(b) || b === 0) {
    return res.status(400).json({ loi: 'Tham số không hợp lệ' })
  }
  res.json({ kq: a / b })
})

app.listen(3000)
@@tests
test('Chuyển hướng 301', async () => { const res = await request(app).get('/cu'); expect(res.status).toBe(301); expect(res.headers.location).toBe('/moi') })
test('Header tùy chỉnh', async () => { const res = await request(app).get('/moi'); expect(res.headers['x-phien-ban']).toBe('2'); expect(res.body).toEqual({ ok: true }) })
test('Chia được', async () => { const res = await request(app).get('/chia?a=10&b=2'); expect(res.body).toEqual({ kq: 5 }) })
test('Tham số sai là 400', async () => { for (const q of ['a=1&b=0', 'a=x&b=2', 'a=1']) { const res = await request(app).get('/chia?' + q); expect(res.status, `status khi ${q}`).toBe(400) } })
@@hints
- Number(undefined) là NaN, nên kiểm tra NaN bắt được cả trường hợp thiếu tham số.
- NaN === NaN là false. Dùng Number.isNaN().

@@quiz ex-1-quiz | Ôn tập: HTTP
? Người dùng gửi form thiếu email. Trả về mã nào?
- 200
+ 400
- 404
- 500
> Lỗi nằm ở dữ liệu bên gọi gửi lên, nên là 4xx.
? /san-pham?gia=100. Trong Express, req.query.gia có kiểu gì?
- number
+ string
- object
- Tùy giá trị
> URL chỉ là chữ. Muốn tính toán thì đổi bằng Number().
? Khác nhau giữa 401 và 403?
- Không khác
+ 401: chưa biết bạn là ai. 403: biết rồi nhưng không cho phép
- 401 là lỗi server
- 403 là không tìm thấy
> 401 thì đăng nhập có thể giải quyết được. 403 thì đăng nhập lại cũng vô ích.
? Lỗi "Cannot set headers after they are sent" nghĩa là gì?
- Thiếu header
+ Đã trả lời request này rồi mà lại trả lời lần nữa
- Server chưa listen
- JSON sai định dạng
> Thường do quên return sau res.status(404).json(...).
