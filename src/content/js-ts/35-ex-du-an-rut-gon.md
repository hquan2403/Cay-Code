@@unit da-rut-gon | express | Dự án thực tế | API rút gọn link | express
@@summary
Dịch vụ giống Bitly: nhận link dài, trả về link ngắn, chuyển hướng và đếm lượt bấm. Đề bài quen thuộc trong các vòng phỏng vấn backend.
@@brief
- Tạo link ngắn, chuyển hướng bằng mã 302
- Tự chọn tên link
- Thống kê lượt bấm theo nguồn
- Link tự hết hạn
- Sửa, xóa bằng mã bí mật
@@goals
- Thiết kế API từ yêu cầu bằng lời
- Chọn đúng mã trạng thái cho từng tình huống
- Mở rộng API mà không làm hỏng người đang dùng
@@guide
- Dùng thẻ API để tự gửi request thử sau mỗi thay đổi.
- Đọc kỹ mã trạng thái trong đề. Với API, đó là một phần của tính năng.
@@project
Thay mảng trong bộ nhớ bằng SQLite hoặc PostgreSQL, thêm mã QR, rồi đưa lên Render hoặc Fly.io.
@@docs
- MDN: Mã trạng thái HTTP | https://developer.mozilla.org/en-US/docs/Web/HTTP/Status
- MDN: URL | https://developer.mozilla.org/en-US/docs/Web/API/URL

@@lesson rg-tao | Bước 1: Tạo link và chuyển hướng | medium | 15
@@theory
Hai đường dẫn làm nên cả dịch vụ:

- `POST /api/links` tạo link ngắn
- `GET /:code` chuyển người dùng tới link gốc

**Kiểm tra địa chỉ.** Đừng tự viết regex cho URL. Dùng `URL` có sẵn, nó ném lỗi nếu chuỗi không hợp lệ:

```js
const u = new URL('https://vnexpress.net/tin') // ổn
new URL('abc')                                  // TypeError
```

`javascript:alert(1)` cũng là URL hợp lệ, nên phải kiểm tra thêm `u.protocol` chỉ là `http:` hoặc `https:`.

**301 hay 302?** 301 là vĩnh viễn: trình duyệt nhớ luôn và lần sau không hỏi server nữa, thế là bạn không đếm được lượt bấm. Dịch vụ rút gọn dùng **302**, cũng là mặc định của `res.redirect(url)`.
@@task
- `POST /api/links` nhận `{ url }`: 201 và `{ code, url, shortUrl }`. `code` gồm 6 chữ cái hoặc số, `shortUrl` là `http://localhost:3000/<code>`
- `url` thiếu, không hợp lệ hoặc không phải http/https: 400 và `{ error }`
- `GET /:code`: chuyển hướng 302 tới `url`. Mã không tồn tại: 404 và `{ error }`
@@starter
import express from 'express'

const app = express()
app.use(express.json())

const links = new Map()

app.listen(3000, () => console.log('Sẵn sàng rút gọn'))
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const BASE = 'http://localhost:3000'
const links = new Map()

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function checkUrl(url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new HttpError(400, 'Địa chỉ không hợp lệ')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new HttpError(400, 'Chỉ nhận địa chỉ http hoặc https')
  return url
}

const CHARS = 'abcdefghijkmnpqrstuvwxyz23456789'
function randomCode() {
  const code = Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('')
  return links.has(code) ? randomCode() : code
}

const view = ({ code, url }) => ({ code, url, shortUrl: `${BASE}/${code}` })

function findLink(code) {
  const link = links.get(code)
  if (!link) throw new HttpError(404, 'Không có link này')
  return link
}

app.post('/api/links', (req, res) => {
  const url = checkUrl(req.body?.url)
  const link = { code: randomCode(), url }
  links.set(link.code, link)
  res.status(201).json(view(link))
})

app.get('/:code', (req, res) => {
  const link = findLink(req.params.code)
  res.redirect(link.url)
})

app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ error: err.status ? err.message : 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('Sẵn sàng rút gọn'))
@@tests
const U = 'https://vnexpress.net/bai-viet?id=1'
const tao = (body) => request(app).post('/api/links').send(body)
test('Tạo link ngắn', async () => { const res = await tao({ url: U }); expect(res.status).toBe(201); expect(res.body.url).toBe(U); expect(res.body.code).toMatch(/^[a-zA-Z0-9]{6}$/); expect(res.body.shortUrl).toBe('http://localhost:3000/' + res.body.code) })
test('Mỗi link một mã khác nhau', async () => { const a = await tao({ url: U + '&a' }), b = await tao({ url: U + '&b' }); expect(a.body.code === b.body.code, 'hai mã trùng nhau').toBe(false) })
test('Từ chối địa chỉ sai', async () => { for (const url of [undefined, 'abc', 'javascript:alert(1)', 'ftp://x.vn/a']) { const res = await tao({ url }); expect(res.status, `status khi url là ${url}`).toBe(400); expect(typeof res.body.error, 'kiểu của error').toBe('string') } })
test('Chuyển hướng 302', async () => { const { body } = await tao({ url: U + '&go' }); const res = await request(app).get('/' + body.code); expect(res.status).toBe(302); expect(res.headers.location, 'header Location').toBe(U + '&go') })
test('Mã không tồn tại', async () => { const res = await request(app).get('/khongco'); expect(res.status).toBe(404); expect(typeof res.body.error, 'kiểu của error').toBe('string') })
@@hints
- Viết hàm checkUrl(url): new URL trong try/catch, rồi kiểm tra protocol. Sai thì throw lỗi có status 400.
- Một middleware lỗi bốn tham số ở cuối file biến mọi lỗi có status thành JSON.
- Sinh mã: chọn ngẫu nhiên 6 ký tự từ một chuỗi. Bỏ các ký tự dễ nhầm như l, 1, o, 0 cho người dùng dễ đọc.

@@lesson rg-ten | Bước 2: Tự chọn tên link | medium | 15
@@theory
`/sale-tet` dễ nhớ hơn `/k3x9ab`. Cho người dùng tự chọn mã kéo theo vài câu hỏi thiết kế:

- Tên sai định dạng: **400**, lỗi của người gửi
- Tên đúng nhưng đã có người dùng: **409 Conflict**, xung đột với dữ liệu đang có
- Tên trùng với đường dẫn của chính server, như `api`: cũng không thể cho

Và một câu hỏi tinh tế hơn: gửi **cùng một link hai lần** thì sao? Tạo mã mới mỗi lần sẽ làm đầy kho bằng bản sao. Trả lại link cũ với **200** thay vì 201: "không tạo gì mới, đây là cái bạn cần".
@@task
Mở rộng `POST /api/links`, nhận thêm `code` tùy chọn:

- `code` phải gồm 3 đến 30 ký tự `a-z`, `0-9`, `-`. Sai: 400
- `code` đã tồn tại hoặc là `api`: 409
- Không gửi `code` mà `url` đã được rút gọn trước đó **bằng mã tự sinh**: trả về link cũ với status 200
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const BASE = 'http://localhost:3000'
const links = new Map()

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function checkUrl(url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new HttpError(400, 'Địa chỉ không hợp lệ')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new HttpError(400, 'Chỉ nhận địa chỉ http hoặc https')
  return url
}

const CHARS = 'abcdefghijkmnpqrstuvwxyz23456789'
function randomCode() {
  const code = Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('')
  return links.has(code) ? randomCode() : code
}

const view = ({ code, url }) => ({ code, url, shortUrl: `${BASE}/${code}` })

function findLink(code) {
  const link = links.get(code)
  if (!link) throw new HttpError(404, 'Không có link này')
  return link
}

function checkCode(code) {
  if (typeof code !== 'string' || !/^[a-z0-9-]{3,30}$/.test(code)) {
    throw new HttpError(400, 'Tên link gồm 3 đến 30 ký tự a-z, 0-9 và dấu gạch ngang')
  }
  if (code === 'api' || links.has(code)) throw new HttpError(409, 'Tên link đã có người dùng')
  return code
}

app.post('/api/links', (req, res) => {
  const url = checkUrl(req.body?.url)
  const custom = req.body.code !== undefined
  if (!custom) {
    const old = [...links.values()].find((l) => l.url === url && !l.custom)
    if (old) return res.json(view(old))
  }
  const link = { code: custom ? checkCode(req.body.code) : randomCode(), url, custom }
  links.set(link.code, link)
  res.status(201).json(view(link))
})

app.get('/:code', (req, res) => {
  const link = findLink(req.params.code)
  res.redirect(link.url)
})

app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ error: err.status ? err.message : 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('Sẵn sàng rút gọn'))
@@tests
let dem = 0
const moi = () => `https://web.vn/${++dem}`
test('Tên tự chọn', async () => { const res = await tao({ url: moi(), code: 'sale-tet' }); expect(res.status).toBe(201); expect(res.body.code).toBe('sale-tet'); expect((await request(app).get('/sale-tet')).status, 'status khi mở link').toBe(302) })
test('Tên sai định dạng', async () => { for (const code of ['ab', 'Có Dấu', 'a_b_c', 'x'.repeat(31), 123]) expect((await tao({ url: moi(), code })).status, `status khi code là ${code}`).toBe(400) })
test('Tên đã có người dùng', async () => { await tao({ url: moi(), code: 'trung-ten' }); const res = await tao({ url: moi(), code: 'trung-ten' }); expect(res.status).toBe(409); expect((await tao({ url: moi(), code: 'api' })).status, 'status khi code là api').toBe(409) })
test('Cùng link thì trả lại mã cũ', async () => { const url = moi(); const a = await tao({ url }), b = await tao({ url }); expect([a.status, b.status], 'hai status').toEqual([201, 200]); expect(b.body.code, 'mã lần hai').toBe(a.body.code) })
test('Mã tự chọn không bị trả cho người khác', async () => { const url = moi(); await tao({ url, code: 'cua-rieng-toi' }); const res = await tao({ url }); expect(res.status).toBe(201); expect(res.body.code === 'cua-rieng-toi', 'dùng lại mã tự chọn').toBe(false) })
@@hints
- Đánh dấu link có mã tự chọn bằng trường custom: true để phân biệt khi tìm link cũ.
- Thứ tự kiểm tra: định dạng trước (400), trùng tên sau (409).
- view() chỉ chọn code, url, shortUrl nên trường custom không lộ ra ngoài.

@@lesson rg-thong-ke | Bước 3: Đếm lượt bấm | medium | 15
@@theory
Người dùng rút gọn link phần lớn vì muốn biết **có bao nhiêu người bấm, từ đâu tới**.

Trình duyệt gửi kèm header `Referer`, là địa chỉ trang chứa link. Tên header này viết sai chính tả từ năm 1996 và không ai sửa được nữa. Từ địa chỉ đầy đủ, ta chỉ lấy tên miền:

```js
new URL('https://facebook.com/groups/1').hostname // 'facebook.com'
```

Gõ thẳng vào thanh địa chỉ thì không có header này. Client cũng có thể gửi rác, và một header rác **không được** làm hỏng việc chuyển hướng: việc chính vẫn phải chạy khi việc phụ thất bại.
@@task
- Mỗi lần `GET /:code` thành công thì cộng một lượt
- `GET /api/links/:code/stats` trả về `{ code, url, clicks, lastClickAt, sources }`
  - `lastClickAt`: chuỗi ISO của lần bấm cuối, `null` nếu chưa ai bấm
  - `sources`: số lượt theo tên miền trong `Referer`, ví dụ `{ "facebook.com": 2, "direct": 1 }`. Không có hoặc không đọc được thì tính vào `direct`
- Mã không tồn tại: 404
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const BASE = 'http://localhost:3000'
const links = new Map()

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function checkUrl(url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new HttpError(400, 'Địa chỉ không hợp lệ')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new HttpError(400, 'Chỉ nhận địa chỉ http hoặc https')
  return url
}

const CHARS = 'abcdefghijkmnpqrstuvwxyz23456789'
function randomCode() {
  const code = Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('')
  return links.has(code) ? randomCode() : code
}

const view = ({ code, url }) => ({ code, url, shortUrl: `${BASE}/${code}` })

function findLink(code) {
  const link = links.get(code)
  if (!link) throw new HttpError(404, 'Không có link này')
  return link
}

function checkCode(code) {
  if (typeof code !== 'string' || !/^[a-z0-9-]{3,30}$/.test(code)) {
    throw new HttpError(400, 'Tên link gồm 3 đến 30 ký tự a-z, 0-9 và dấu gạch ngang')
  }
  if (code === 'api' || links.has(code)) throw new HttpError(409, 'Tên link đã có người dùng')
  return code
}

app.post('/api/links', (req, res) => {
  const url = checkUrl(req.body?.url)
  const custom = req.body.code !== undefined
  if (!custom) {
    const old = [...links.values()].find((l) => l.url === url && !l.custom)
    if (old) return res.json(view(old))
  }
  const link = { code: custom ? checkCode(req.body.code) : randomCode(), url, custom, clicks: 0, lastClickAt: null, sources: {} }
  links.set(link.code, link)
  res.status(201).json(view(link))
})

function sourceOf(req) {
  try {
    return new URL(req.get('Referer')).hostname
  } catch {
    return 'direct'
  }
}

app.get('/api/links/:code/stats', (req, res) => {
  const { code, url, clicks, lastClickAt, sources } = findLink(req.params.code)
  res.json({ code, url, clicks, lastClickAt, sources })
})

app.get('/:code', (req, res) => {
  const link = findLink(req.params.code)
  const source = sourceOf(req)
  link.clicks++
  link.lastClickAt = new Date().toISOString()
  link.sources[source] = (link.sources[source] ?? 0) + 1
  res.redirect(link.url)
})

app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ error: err.status ? err.message : 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('Sẵn sàng rút gọn'))
@@tests
const bam = (code, referer) => { const r = request(app).get('/' + code); return referer ? r.set('Referer', referer) : r }
const xem = async (code) => (await request(app).get(`/api/links/${code}/stats`)).body
test('Chưa ai bấm', async () => { const { body } = await tao({ url: moi() }); expect(await xem(body.code), 'thống kê').toEqual({ code: body.code, url: body.url, clicks: 0, lastClickAt: null, sources: {} }) })
test('Đếm theo nguồn', async () => { const { code } = (await tao({ url: moi() })).body; await bam(code, 'https://facebook.com/groups/1'); await bam(code, 'https://facebook.com/'); await bam(code); const s = await xem(code); expect(s.clicks, 'clicks').toBe(3); expect(s.sources, 'sources').toEqual({ 'facebook.com': 2, direct: 1 }); expect(Number.isNaN(Date.parse(s.lastClickAt)), 'lastClickAt không đọc được').toBe(false) })
test('Referer rác vẫn chuyển hướng', async () => { const { code } = (await tao({ url: moi() })).body; expect((await bam(code, 'linh tinh'.replace(' ', '-'))).status, 'status').toBe(302); expect((await xem(code)).sources, 'sources').toEqual({ direct: 1 }) })
test('Thống kê mã không tồn tại', async () => { expect((await request(app).get('/api/links/khongco/stats')).status).toBe(404) })
@@hints
- req.get('Referer') trả về undefined nếu không có. new URL(undefined) ném lỗi, nên một try/catch lo được cả hai trường hợp.
- Khởi tạo clicks: 0, lastClickAt: null, sources: {} ngay lúc tạo link.

@@lesson rg-het-han | Bước 4: Link tự hết hạn | medium | 12
@@theory
Link khuyến mãi nên tự tắt khi chương trình kết thúc. Cách ngây thơ là đặt `setTimeout` để xóa, nhưng server khởi động lại là mất hẹn. Cách bền hơn: **lưu thời điểm hết hạn** và so sánh mỗi khi có người dùng tới.

Trả về mã gì khi link đã hết hạn? 404 là "không có". Còn **410 Gone** là "đã từng có, giờ không còn nữa", chính xác hơn và công cụ tìm kiếm sẽ gỡ link khỏi kết quả.

Dùng `Date.now()` để lấy thời điểm hiện tại. Bài chấm sẽ tua nhanh đồng hồ bằng cách thay hàm này.
@@task
`POST /api/links` nhận thêm `expiresIn` tùy chọn, tính bằng **giây**:

- Phải là số nguyên dương, sai thì 400
- Link có `expiresIn` trả thêm `expiresAt` là chuỗi ISO. Link không có thì không có trường này
- Mở link đã hết hạn: 410 và `{ error }`, không tính lượt bấm. Xem thống kê vẫn được
- Link có hạn không được trả lại cho người gửi cùng `url` sau đó, họ nhận link mới
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const BASE = 'http://localhost:3000'
const links = new Map()

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function checkUrl(url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new HttpError(400, 'Địa chỉ không hợp lệ')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new HttpError(400, 'Chỉ nhận địa chỉ http hoặc https')
  return url
}

const CHARS = 'abcdefghijkmnpqrstuvwxyz23456789'
function randomCode() {
  const code = Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('')
  return links.has(code) ? randomCode() : code
}

const view = ({ code, url, expiresAt }) => ({
  code,
  url,
  shortUrl: `${BASE}/${code}`,
  ...(expiresAt && { expiresAt: new Date(expiresAt).toISOString() }),
})

function findLink(code) {
  const link = links.get(code)
  if (!link) throw new HttpError(404, 'Không có link này')
  return link
}

function checkCode(code) {
  if (typeof code !== 'string' || !/^[a-z0-9-]{3,30}$/.test(code)) {
    throw new HttpError(400, 'Tên link gồm 3 đến 30 ký tự a-z, 0-9 và dấu gạch ngang')
  }
  if (code === 'api' || links.has(code)) throw new HttpError(409, 'Tên link đã có người dùng')
  return code
}

function checkExpires(seconds) {
  if (seconds === undefined) return null
  if (!Number.isInteger(seconds) || seconds <= 0) throw new HttpError(400, 'expiresIn phải là số nguyên dương')
  return Date.now() + seconds * 1000
}

app.post('/api/links', (req, res) => {
  const url = checkUrl(req.body?.url)
  const expiresAt = checkExpires(req.body.expiresIn)
  const custom = req.body.code !== undefined
  if (!custom && !expiresAt) {
    const old = [...links.values()].find((l) => l.url === url && !l.custom && !l.expiresAt)
    if (old) return res.json(view(old))
  }
  const link = { code: custom ? checkCode(req.body.code) : randomCode(), url, custom, expiresAt, clicks: 0, lastClickAt: null, sources: {} }
  links.set(link.code, link)
  res.status(201).json(view(link))
})

function sourceOf(req) {
  try {
    return new URL(req.get('Referer')).hostname
  } catch {
    return 'direct'
  }
}

app.get('/api/links/:code/stats', (req, res) => {
  const { code, url, clicks, lastClickAt, sources } = findLink(req.params.code)
  res.json({ code, url, clicks, lastClickAt, sources })
})

app.get('/:code', (req, res) => {
  const link = findLink(req.params.code)
  if (link.expiresAt && Date.now() >= link.expiresAt) throw new HttpError(410, 'Link đã hết hạn')
  const source = sourceOf(req)
  link.clicks++
  link.lastClickAt = new Date().toISOString()
  link.sources[source] = (link.sources[source] ?? 0) + 1
  res.redirect(link.url)
})

app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ error: err.status ? err.message : 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('Sẵn sàng rút gọn'))
@@tests
const tuaNhanh = async (giay, viec) => { const cu = Date.now; Date.now = () => cu() + giay * 1000; try { return await viec() } finally { Date.now = cu } }
test('Trả về thời điểm hết hạn', async () => { const co = (await tao({ url: moi(), expiresIn: 60 })).body; const lech = Math.abs(Date.parse(co.expiresAt) - Date.now() - 60000); expect(lech, 'độ lệch so với 60 giây nữa (ms)').toBeLessThan(2000); expect('expiresAt' in (await tao({ url: moi() })).body, 'link thường có expiresAt').toBe(false) })
test('Hết hạn thì 410', async () => { const { code } = (await tao({ url: moi(), expiresIn: 60 })).body; expect((await bam(code)).status, 'status khi còn hạn').toBe(302); expect((await tuaNhanh(61, () => bam(code))).status, 'status khi hết hạn').toBe(410); expect((await xem(code)).clicks, 'clicks').toBe(1) })
test('Thời hạn sai', async () => { for (const expiresIn of [0, -5, 1.5, '60']) expect((await tao({ url: moi(), expiresIn })).status, `status khi expiresIn là ${expiresIn}`).toBe(400) })
test('Không dùng lại link có hạn', async () => { const url = moi(); const a = (await tao({ url, expiresIn: 60 })).body; const b = await tao({ url }); expect(b.status).toBe(201); expect(b.body.code === a.code, 'dùng lại mã có hạn').toBe(false) })
@@hints
- Lưu expiresAt dạng số mili giây: Date.now() + expiresIn * 1000. Chỉ đổi sang ISO lúc trả về.
- Number.isInteger('60') là false, nên chuỗi cũng bị từ chối.
- Thêm trường có điều kiện: ...(expiresAt && { expiresAt: ... })

@@lesson rg-quan-ly | Bước 5: Sửa và xóa bằng mã bí mật | hard | 20
@@theory
Dịch vụ này không có tài khoản, vậy làm sao biết ai được sửa link? Một mẫu phổ biến: lúc tạo, trả về một **mã bí mật**, ai giữ mã thì người đó là chủ. Link chỉnh sửa của nhiều công cụ hoạt động như vậy.

Quy tắc với mã bí mật:

- Chỉ hiện **một lần**, lúc tạo. Các API khác không bao giờ trả về
- Gửi qua **header**, không qua địa chỉ. Địa chỉ nằm lại trong lịch sử trình duyệt và nhật ký server
- Phải khó đoán: `crypto.randomUUID()`

Phân biệt hai mã lỗi: thiếu mã bí mật là **401** (tôi chưa biết bạn là ai), sai mã là **403** (biết rồi, nhưng bạn không được phép).
@@task
- `POST /api/links` khi tạo mới (201) trả thêm `secret`. Khi trả lại link cũ (200) thì **không** kèm `secret`
- `PATCH /api/links/:code` nhận `{ url }`: đổi địa chỉ đích, trả về link như lúc tạo nhưng không có `secret`. `url` sai: 400
- `DELETE /api/links/:code`: 204, sau đó mở link là 404
- Cả hai cần header `X-Secret`. Thiếu: 401. Sai: 403. Mã link không tồn tại: 404
@@solution
import express from 'express'

const app = express()
app.use(express.json())

const BASE = 'http://localhost:3000'
const links = new Map()

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function checkUrl(url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new HttpError(400, 'Địa chỉ không hợp lệ')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new HttpError(400, 'Chỉ nhận địa chỉ http hoặc https')
  return url
}

const CHARS = 'abcdefghijkmnpqrstuvwxyz23456789'
function randomCode() {
  const code = Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('')
  return links.has(code) ? randomCode() : code
}

const view = ({ code, url, expiresAt }) => ({
  code,
  url,
  shortUrl: `${BASE}/${code}`,
  ...(expiresAt && { expiresAt: new Date(expiresAt).toISOString() }),
})

function findLink(code) {
  const link = links.get(code)
  if (!link) throw new HttpError(404, 'Không có link này')
  return link
}

function checkCode(code) {
  if (typeof code !== 'string' || !/^[a-z0-9-]{3,30}$/.test(code)) {
    throw new HttpError(400, 'Tên link gồm 3 đến 30 ký tự a-z, 0-9 và dấu gạch ngang')
  }
  if (code === 'api' || links.has(code)) throw new HttpError(409, 'Tên link đã có người dùng')
  return code
}

function checkExpires(seconds) {
  if (seconds === undefined) return null
  if (!Number.isInteger(seconds) || seconds <= 0) throw new HttpError(400, 'expiresIn phải là số nguyên dương')
  return Date.now() + seconds * 1000
}

app.post('/api/links', (req, res) => {
  const url = checkUrl(req.body?.url)
  const expiresAt = checkExpires(req.body.expiresIn)
  const custom = req.body.code !== undefined
  if (!custom && !expiresAt) {
    const old = [...links.values()].find((l) => l.url === url && !l.custom && !l.expiresAt)
    if (old) return res.json(view(old))
  }
  const link = { code: custom ? checkCode(req.body.code) : randomCode(), url, custom, expiresAt, secret: crypto.randomUUID(), clicks: 0, lastClickAt: null, sources: {} }
  links.set(link.code, link)
  res.status(201).json({ ...view(link), secret: link.secret })
})

function requireOwner(req, res, next) {
  const link = findLink(req.params.code)
  const secret = req.get('X-Secret')
  if (!secret) throw new HttpError(401, 'Thiếu header X-Secret')
  if (secret !== link.secret) throw new HttpError(403, 'Mã bí mật không đúng')
  req.link = link
  next()
}

app.patch('/api/links/:code', requireOwner, (req, res) => {
  req.link.url = checkUrl(req.body?.url)
  res.json(view(req.link))
})

app.delete('/api/links/:code', requireOwner, (req, res) => {
  links.delete(req.link.code)
  res.sendStatus(204)
})

function sourceOf(req) {
  try {
    return new URL(req.get('Referer')).hostname
  } catch {
    return 'direct'
  }
}

app.get('/api/links/:code/stats', (req, res) => {
  const { code, url, clicks, lastClickAt, sources } = findLink(req.params.code)
  res.json({ code, url, clicks, lastClickAt, sources })
})

app.get('/:code', (req, res) => {
  const link = findLink(req.params.code)
  if (link.expiresAt && Date.now() >= link.expiresAt) throw new HttpError(410, 'Link đã hết hạn')
  const source = sourceOf(req)
  link.clicks++
  link.lastClickAt = new Date().toISOString()
  link.sources[source] = (link.sources[source] ?? 0) + 1
  res.redirect(link.url)
})

app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ error: err.status ? err.message : 'Lỗi hệ thống' })
})

app.listen(3000, () => console.log('Sẵn sàng rút gọn'))
@@tests
const goi = (m, code, secret, body) => { let r = request(app)[m](`/api/links/${code}`); if (secret) r = r.set('X-Secret', secret); return body ? r.send(body) : r }
test('Mã bí mật chỉ hiện lúc tạo', async () => { const url = moi(); const a = (await tao({ url })).body; expect(typeof a.secret, 'kiểu của secret').toBe('string'); expect(a.secret.length, 'độ dài secret').toBeGreaterThan(15); expect('secret' in (await tao({ url })).body, 'secret khi trả lại link cũ').toBe(false); expect('secret' in (await xem(a.code)), 'secret trong thống kê').toBe(false) })
test('Đổi địa chỉ đích', async () => { const { code, secret } = (await tao({ url: moi() })).body; const res = await goi('patch', code, secret, { url: 'https://moi.vn/' }); expect(res.status).toBe(200); expect('secret' in res.body, 'secret trong phản hồi').toBe(false); expect((await bam(code)).headers.location, 'nơi link dẫn tới').toBe('https://moi.vn/'); expect((await goi('patch', code, secret, { url: 'abc' })).status, 'status khi url sai').toBe(400) })
test('Xóa link', async () => { const { code, secret } = (await tao({ url: moi() })).body; expect((await goi('delete', code, secret)).status, 'status khi xóa').toBe(204); expect((await bam(code)).status, 'status khi mở link đã xóa').toBe(404) })
test('401, 403 và 404', async () => { const { code } = (await tao({ url: moi() })).body; expect((await goi('delete', code)).status, 'thiếu mã bí mật').toBe(401); expect((await goi('delete', code, 'doan-mo')).status, 'sai mã bí mật').toBe(403); expect((await goi('delete', 'khongco', 'x')).status, 'link không tồn tại').toBe(404); expect((await bam(code)).status, 'link vẫn còn sống').toBe(302) })
@@hints
- Viết middleware requireOwner dùng chung cho PATCH và DELETE: tìm link, kiểm tra header, gắn req.link rồi next().
- view() không có secret, chỉ thêm nó ở đúng một chỗ: phản hồi 201.
