@@unit sv-1 | server | Xây server | HTTP từ con số 0 | js
@@summary
Express giấu đi rất nhiều thứ. Chương này bạn tự viết những phần nó giấu: đọc request, viết response, tìm đường dẫn, trả file. Sau đó mọi server đều hết bí ẩn.
@@goals
- Đọc và viết được HTTP ở dạng chữ thô
- Tự viết bộ định tuyến có tham số
- Trả file tĩnh mà không để lộ file bí mật
@@guide
- HTTP chỉ là chữ. Mỗi bài ở đây là một hàm nhận chữ, trả chữ.
- Mở F12, thẻ Network, chọn một request rồi bấm Raw để xem đúng thứ bạn đang xử lý.
- Cả bốn bài ghép lại là một server hoàn chỉnh. Phần Tự làm thêm sẽ nhờ bạn ghép nó thật.
@@project
Ghép bốn hàm của chương với module net của Node: net.createServer nhận socket, đọc chữ, gọi các hàm của bạn rồi ghi trả lại. Mở http://localhost:8080 bằng trình duyệt thật.
@@docs
- MDN: Tổng quan HTTP | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview
- Node.js: HTTP | https://nodejs.org/api/http.html
- OWASP: Path Traversal | https://owasp.org/www-community/attacks/Path_Traversal

@@lesson sv-doc-request | Đọc một request | medium | 14
@@theory
Trình duyệt gửi tới server một đoạn chữ như sau:

```
POST /api/sach?nguon=web HTTP/1.1
Host: tiemsach.example
Content-Type: application/json
Content-Length: 20

{"ten":"Số đỏ"}
```

Cấu trúc luôn là:

1. **Dòng đầu**: phương thức, đường dẫn, phiên bản
2. **Các header**, mỗi dòng một cái: tên, dấu hai chấm, giá trị
3. **Một dòng trống**
4. **Thân** (body), có thể không có

Hai điều hay bị quên:

- Xuống dòng trong HTTP là `\r\n`, không phải `\n`
- **Tên header không phân biệt hoa thường**. `Content-Type` và `content-type` là một. Node đổi hết về chữ thường, nên ta cũng làm vậy.

Giá trị header có thể chứa dấu hai chấm (`Host: localhost:3000`), nên chỉ cắt ở dấu **đầu tiên**.

Query string đã có sẵn `URLSearchParams` lo, kể cả giải mã `%20` và dấu `+`:

```js run
const q = new URLSearchParams('tu=s%E1%BB%91+%C4%91%E1%BB%8F&trang=2')
console.log(Object.fromEntries(q))
```
@@task
Viết hàm `docRequest(chu)` trả về:

```js
{ method, path, query, headers, body }
```

- `path` không gồm phần sau dấu `?`, và đã giải mã bằng `decodeURIComponent`
- `query` là object, không có thì `{}`
- `headers` có tên viết thường, giá trị bỏ khoảng trắng thừa
- `body`: nếu `content-type` bắt đầu bằng `application/json` thì `JSON.parse`, còn lại để nguyên chữ. Không có thân thì là `''`.
- Dòng đầu không đủ ba phần thì ném lỗi có thông điệp `400`
@@starter
function docRequest(chu) {
  const dong = chu.split('\n')
  const [method, path] = dong[0].split(' ')
  return { method, path, query: {}, headers: {}, body: '' }
}
@@solution
function docRequest(chu) {
  const cat = chu.indexOf('\r\n\r\n')
  const dau = cat < 0 ? chu : chu.slice(0, cat)
  const than = cat < 0 ? '' : chu.slice(cat + 4)

  const [dongDau, ...dongHeader] = dau.split('\r\n')
  const phan = dongDau.split(' ')
  if (phan.length !== 3) throw new Error('400')
  const [method, url] = phan

  const headers = {}
  for (const d of dongHeader) {
    const i = d.indexOf(':')
    if (i > 0) headers[d.slice(0, i).trim().toLowerCase()] = d.slice(i + 1).trim()
  }

  const [path, q = ''] = url.split('?')
  const laJson = headers['content-type']?.startsWith('application/json')
  return {
    method,
    path: decodeURIComponent(path),
    query: Object.fromEntries(new URLSearchParams(q)),
    headers,
    body: laJson && than ? JSON.parse(than) : than,
  }
}
@@tests
const r = (...d) => d.join('\r\n')
test('GET đơn giản', () => expect(docRequest(r('GET / HTTP/1.1', 'Host: a.vn', '', ''))).toEqual({ method: 'GET', path: '/', query: {}, headers: { host: 'a.vn' }, body: '' }))
test('Query và đường dẫn có dấu', () => { const x = docRequest(r('GET /sach/s%E1%BB%91%20%C4%91%E1%BB%8F?trang=2&tu=a+b HTTP/1.1', '', '')); expect(x.path).toBe('/sach/số đỏ'); expect(x.query).toEqual({ trang: '2', tu: 'a b' }) })
test('Tên header viết thường, giá trị có dấu hai chấm', () => expect(docRequest(r('GET / HTTP/1.1', 'HOST:  localhost:3000 ', 'X-Thu: a: b', '', '')).headers).toEqual({ host: 'localhost:3000', 'x-thu': 'a: b' }))
test('Thân JSON', () => expect(docRequest(r('POST /api HTTP/1.1', 'content-type: application/json; charset=utf-8', '', '{"ten":"Số đỏ","gia":80}')).body).toEqual({ ten: 'Số đỏ', gia: 80 }))
test('Thân không phải JSON thì giữ nguyên, kể cả có dòng trống', () => expect(docRequest(r('POST / HTTP/1.1', 'Content-Type: text/plain', '', 'dòng 1', '', 'dòng 3')).body).toBe('dòng 1\r\n\r\ndòng 3'))
test('Dòng đầu hỏng', () => { expect(() => docRequest('xin chào')).toThrow('400'); expect(() => docRequest(r('GET /', '', ''))).toThrow('400') })
@@hints
- Tìm vị trí của '\r\n\r\n' đầu tiên để tách phần đầu và thân. Đừng split, vì thân cũng có thể có dòng trống.
- Header: cắt ở indexOf(':') đầu tiên.
- Object.fromEntries(new URLSearchParams(q)) cho ra object query.

@@lesson sv-viet-response | Viết một response | medium | 12
@@theory
Response cũng là chữ, cùng cấu trúc:

```
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 18

{"ten":"Số đỏ"}
```

**Content-Length tính bằng byte, không phải bằng ký tự.** Chữ `đ` là một ký tự nhưng hai byte. Ghi thiếu thì trình duyệt cắt cụt câu trả lời, ghi thừa thì nó ngồi chờ mãi.

```js run
const s = 'Số đỏ'
console.log(s.length, new TextEncoder().encode(s).length)
```

Dòng đầu có mã trạng thái và câu mô tả. Trình duyệt chỉ đọc con số.

**Chèn header (header injection)**: nếu giá trị header lấy từ người dùng mà có `\r\n`, họ chèn thêm được header, thậm chí cả một response giả. Node từ chối những giá trị như vậy, và bạn cũng nên thế.
@@task
Viết `vietResponse({ status = 200, headers = {}, body })` trả về chuỗi response:

- `body` là object hoặc mảng: đổi thành JSON, thêm `Content-Type: application/json; charset=utf-8`
- `body` là chuỗi: `Content-Type: text/html; charset=utf-8`
- Người gọi tự đặt `Content-Type` trong `headers` thì dùng của họ, dù viết hoa hay thường
- Luôn có `Content-Length` đúng số **byte**
- `body` là `undefined`: không có `Content-Type`, `Content-Length: 0`
- Giá trị header có `\r` hoặc `\n` thì ném lỗi
- Câu mô tả tra trong bảng `MO_TA`, không có thì để trống
@@starter
const MO_TA = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 400: 'Bad Request', 404: 'Not Found', 500: 'Internal Server Error' }

function vietResponse({ status = 200, headers = {}, body }) {
  return `HTTP/1.1 ${status} OK\nContent-Length: ${body.length}\n\n${body}`
}
@@solution
const MO_TA = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 400: 'Bad Request', 404: 'Not Found', 500: 'Internal Server Error' }

function vietResponse({ status = 200, headers = {}, body }) {
  const laChu = typeof body === 'string'
  const than = body === undefined ? '' : laChu ? body : JSON.stringify(body)
  const h = { ...headers }

  const daCo = Object.keys(h).some((k) => k.toLowerCase() === 'content-type')
  if (body !== undefined && !daCo) {
    h['Content-Type'] = `${laChu ? 'text/html' : 'application/json'}; charset=utf-8`
  }
  h['Content-Length'] = new TextEncoder().encode(than).length

  const dong = Object.entries(h).map(([k, v]) => {
    if (/[\r\n]/.test(k + v)) throw new Error(`Header ${k} có ký tự xuống dòng`)
    return `${k}: ${v}`
  })
  return [`HTTP/1.1 ${status} ${MO_TA[status] ?? ''}`, ...dong, '', than].join('\r\n')
}
@@tests
const tach = (s) => { const i = s.indexOf('\r\n\r\n'); const [dau, ...h] = s.slice(0, i).split('\r\n'); return { dau, h: Object.fromEntries(h.map((x) => [x.slice(0, x.indexOf(':')).toLowerCase(), x.slice(x.indexOf(':') + 2)])), than: s.slice(i + 4) } }
test('Object thành JSON, độ dài tính bằng byte', () => { const r = tach(vietResponse({ body: { ten: 'Số đỏ' } })); expect(r.dau).toBe('HTTP/1.1 200 OK'); expect(r.h).toEqual({ 'content-type': 'application/json; charset=utf-8', 'content-length': '20' }); expect(r.than).toBe('{"ten":"Số đỏ"}') })
test('Chuỗi là HTML', () => { const r = tach(vietResponse({ status: 404, body: '<h1>Không thấy</h1>' })); expect(r.dau).toBe('HTTP/1.1 404 Not Found'); expect(r.h['content-type']).toBe('text/html; charset=utf-8'); expect(r.h['content-length']).toBe('22') })
test('Tôn trọng Content-Type của người gọi', () => { const r = vietResponse({ headers: { 'content-type': 'text/css' }, body: 'a{}' }); expect(r.toLowerCase().split('content-type').length - 1, 'số header Content-Type').toBe(1); expect(tach(r).h['content-type']).toBe('text/css') })
test('Không có thân', () => { const r = tach(vietResponse({ status: 301, headers: { Location: '/moi' } })); expect(r.h).toEqual({ location: '/moi', 'content-length': '0' }); expect(r.than).toBe('') })
test('Mảng và số 0 là dữ liệu hợp lệ', () => { expect(tach(vietResponse({ body: [] })).than).toBe('[]'); expect(tach(vietResponse({ body: 0 })).than).toBe('0') })
test('Chặn chèn header', () => expect(() => vietResponse({ headers: { Location: '/a\r\nSet-Cookie: admin=1' } })).toThrow())
@@hints
- Số byte: new TextEncoder().encode(than).length
- Kiểm tra đã có Content-Type chưa bằng cách so tên header viết thường.
- Ghép các dòng bằng join('\r\n'), nhớ một phần tử rỗng làm dòng trống trước thân.

@@lesson sv-dinh-tuyen | Bộ định tuyến | hard | 18
@@theory
`app.get('/sach/:id', ...)` hoạt động thế nào? Express đổi mẫu thành biểu thức chính quy rồi thử từng cái theo thứ tự đăng ký.

```js run
const mau = '/sach/:id/anh/:so'
const ten = []
const re = new RegExp('^' + mau.replace(/:(\w+)/g, (_, t) => { ten.push(t); return '([^/]+)' }) + '$')
console.log(re, ten)
console.log('/sach/42/anh/3'.match(re).slice(1))
```

`[^/]+` nghĩa là "một đoạn không chứa dấu gạch chéo", nên `:id` không nuốt luôn phần sau.

Phân biệt hai tình huống:

- **404**: không có đường dẫn nào như vậy
- **405**: có đường dẫn đó nhưng không nhận phương thức này. Response phải kèm header `Allow` liệt kê những phương thức được nhận.

Thứ tự đăng ký quan trọng: `/sach/moi` phải đứng trước `/sach/:id`, nếu không `moi` bị hiểu là một id.
@@task
Viết class `Router`:

- `them(method, mau, xuLy)`: đăng ký, trả về chính nó để gọi nối tiếp
- `tim(method, path)`: trả về
  - `{ xuLy, params }` nếu khớp, `params` đã giải mã
  - `{ status: 405, allow: 'GET, POST' }` nếu đường dẫn có nhưng sai phương thức, theo thứ tự đăng ký, không lặp
  - `{ status: 404 }` nếu không có
- Mẫu kết thúc bằng `/*` khớp mọi thứ phía sau, để trong `params['*']`: `/anh/*` khớp `/anh/a/b.jpg` với `'a/b.jpg'`
- Dấu `/` thừa ở cuối đường dẫn được bỏ qua: `/sach/` như `/sach`
- Ký tự đặc biệt trong mẫu là chữ thường: `/file.txt` không được khớp `/fileXtxt`
@@starter
class Router {
  duong = []

  them(method, mau, xuLy) {
    this.duong.push({ method, mau, xuLy })
    return this
  }

  tim(method, path) {
    const d = this.duong.find((x) => x.method === method && x.mau === path)
    return d ? { xuLy: d.xuLy, params: {} } : { status: 404 }
  }
}
@@solution
class Router {
  duong = []

  them(method, mau, xuLy) {
    const ten = []
    const than = mau
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/:(\w+)/g, (_, t) => { ten.push(t); return '([^/]+)' })
      .replace(/\/\*$/, () => { ten.push('*'); return '/(.*)' })
    this.duong.push({ method, xuLy, ten, re: new RegExp(`^${than}$`) })
    return this
  }

  tim(method, path) {
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)
    const duocNhan = new Set()
    for (const d of this.duong) {
      const m = path.match(d.re)
      if (!m) continue
      if (d.method === method) {
        const params = Object.fromEntries(d.ten.map((t, i) => [t, decodeURIComponent(m[i + 1])]))
        return { xuLy: d.xuLy, params }
      }
      duocNhan.add(d.method)
    }
    return duocNhan.size ? { status: 405, allow: [...duocNhan].join(', ') } : { status: 404 }
  }
}
@@tests
const R = () => new Router().them('GET', '/', 'nha').them('GET', '/sach', 'ds').them('POST', '/sach', 'them').them('GET', '/sach/moi', 'moi').them('GET', '/sach/:id', 'mot').them('DELETE', '/sach/:id', 'xoa').them('GET', '/sach/:id/anh/:so', 'anh').them('GET', '/tep/*', 'tep').them('GET', '/file.txt', 'txt')
test('Đường dẫn cố định', () => { expect(R().tim('GET', '/')).toEqual({ xuLy: 'nha', params: {} }); expect(R().tim('POST', '/sach').xuLy).toBe('them') })
test('Tham số', () => { expect(R().tim('GET', '/sach/42')).toEqual({ xuLy: 'mot', params: { id: '42' } }); expect(R().tim('GET', '/sach/42/anh/3')).toEqual({ xuLy: 'anh', params: { id: '42', so: '3' } }) })
test('Đăng ký trước thì khớp trước', () => expect(R().tim('GET', '/sach/moi').xuLy).toBe('moi'))
test('Tham số không nuốt dấu gạch chéo', () => expect(R().tim('GET', '/sach/42/khac')).toEqual({ status: 404 }))
test('Giải mã tham số', () => expect(R().tim('GET', '/sach/s%E1%BB%91%20%C4%91%E1%BB%8F').params.id).toBe('số đỏ'))
test('405 kèm danh sách phương thức', () => { expect(R().tim('PUT', '/sach')).toEqual({ status: 405, allow: 'GET, POST' }); expect(R().tim('PUT', '/sach/moi')).toEqual({ status: 405, allow: 'GET, DELETE' }) })
test('Dấu sao', () => expect(R().tim('GET', '/tep/a/b.jpg')).toEqual({ xuLy: 'tep', params: { '*': 'a/b.jpg' } }))
test('Gạch chéo thừa ở cuối', () => { expect(R().tim('GET', '/sach/').xuLy).toBe('ds'); expect(R().tim('GET', '/').xuLy).toBe('nha') })
test('Dấu chấm là dấu chấm', () => { expect(R().tim('GET', '/file.txt').xuLy).toBe('txt'); expect(R().tim('GET', '/fileXtxt').status).toBe(404) })
@@hints
- Đổi mẫu thành RegExp ngay lúc đăng ký. Thoát ký tự đặc biệt trước, rồi mới thay :ten bằng ([^/]+).
- Dấu * không nằm trong danh sách ký tự cần thoát, vì bạn xử lý nó riêng ở cuối.
- Lúc tìm: khớp đường dẫn nhưng khác phương thức thì ghi phương thức đó vào Set rồi đi tiếp. Hết vòng mà Set có gì thì là 405.

@@lesson sv-file-tinh | Trả file, giấu bí mật | hard | 16
@@theory
Trả file nghe đơn giản: lấy đường dẫn trong URL, ghép vào thư mục gốc, đọc file. Và đây là lỗ hổng kinh điển:

```
GET /../../etc/passwd
GET /%2e%2e/.env
```

`/var/www/public` ghép với `/../../../etc/passwd` thành `/etc/passwd`. Đây là **path traversal**. Kẻ tấn công còn mã hóa dấu chấm thành `%2e` để lách qua các bộ lọc tìm chữ `..`.

Cách chặn đúng: **giải mã trước, rút gọn đường dẫn, rồi kiểm tra kết quả còn nằm trong thư mục gốc không**. Đừng cố xóa chữ `..` khỏi chuỗi.

Ngoài ra server file tĩnh cần:

- **Content-Type** theo đuôi file. Gửi CSS với kiểu `text/plain` thì trình duyệt từ chối dùng.
- **Trang dự phòng của SPA**: React Router có đường dẫn `/sach/42` mà không có file nào tên như vậy. Trả về `index.html` để React tự xử lý. Nhưng file thật bị thiếu (`/assets/a.js`) thì phải trả 404, nếu không trình duyệt nhận HTML mà tưởng là JavaScript, và bạn gặp lỗi khó hiểu `Unexpected token '<'`.
@@task
Viết `timFile(url, tep)`, với `tep` là object chứa các file có trong thư mục gốc, ví dụ `{ 'index.html': '...', 'assets/a.js': '...' }`. Trả về `{ status, type, body }`:

- Có file: `200`, `type` theo đuôi trong bảng `KIEU`, không biết thì `application/octet-stream`
- `/` hoặc thư mục có `index.html` bên trong: trả file `index.html` đó
- Ra ngoài thư mục gốc, hoặc có phần nào bắt đầu bằng dấu chấm (`.env`, `.git/config`): `403`
- Không có file, đường dẫn **không có đuôi**: trả `index.html` gốc với `200`
- Không có file, đường dẫn có đuôi: `404`
- URL mã hóa hỏng (`%E0%A4%A`): `400`

Với các lỗi, `body` là `''` và `type` là `text/plain`. Bỏ qua phần sau dấu `?`.
@@starter
const KIEU = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', json: 'application/json' }

function timFile(url, tep) {
  const ten = url.slice(1) || 'index.html'
  if (tep[ten] === undefined) return { status: 404, type: 'text/plain', body: '' }
  return { status: 200, type: KIEU[ten.split('.')[1]], body: tep[ten] }
}
@@solution
const KIEU = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', json: 'application/json' }
const loi = (status) => ({ status, type: 'text/plain', body: '' })

function timFile(url, tep) {
  let duong
  try {
    duong = decodeURIComponent(url.split('?')[0])
  } catch {
    return loi(400)
  }

  const phan = []
  for (const p of duong.split(/[/\\]/)) {
    if (!p || p === '.') continue
    if (p === '..') {
      if (!phan.length) return loi(403)
      phan.pop()
    } else phan.push(p)
  }
  if (phan.some((p) => p.startsWith('.'))) return loi(403)

  const ten = phan.join('/')
  const coDuoi = phan.at(-1)?.includes('.')
  const ung = [ten, ten ? `${ten}/index.html` : 'index.html', ...(coDuoi ? [] : ['index.html'])]
  const co = ung.find((t) => Object.hasOwn(tep, t))
  if (co === undefined) return loi(404)
  const duoi = co.split('.').at(-1)
  return { status: 200, type: KIEU[duoi] ?? 'application/octet-stream', body: tep[co] }
}
@@tests
const T = { 'index.html': 'NHÀ', 'assets/a.js': 'JS', 'assets/a.min.css': 'CSS', 'tai-lieu/index.html': 'TL', 'nhac.mp3': 'MP3', '.env': 'MATKHAU', '.git/config': 'GIT' }
const t = (u) => { const r = timFile(u, T); return [r.status, r.body] }
test('File thật và trang chủ', () => { expect(t('/')).toEqual([200, 'NHÀ']); expect(t('/assets/a.js?v=3')).toEqual([200, 'JS']) })
test('Đúng Content-Type', () => { expect(timFile('/assets/a.min.css', T).type).toBe('text/css'); expect(timFile('/nhac.mp3', T).type).toBe('application/octet-stream'); expect(timFile('/', T).type).toBe('text/html') })
test('Thư mục có index.html', () => { expect(t('/tai-lieu')).toEqual([200, 'TL']); expect(t('/tai-lieu/')).toEqual([200, 'TL']) })
test('Đường dẫn của React Router', () => expect(t('/sach/42')).toEqual([200, 'NHÀ']))
test('File bị thiếu là 404', () => { expect(t('/assets/b.js')).toEqual([404, '']); expect(timFile('/assets/b.js', T).type).toBe('text/plain') })
test('Không ra khỏi thư mục gốc', () => { for (const u of ['/../../etc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/assets/../../x', '/..%2f..%2fetc/passwd', '/..\\..\\windows']) expect(t(u), u).toEqual([403, '']) })
test('.. bên trong thư mục gốc thì được', () => expect(t('/assets/../assets/a.js')).toEqual([200, 'JS']))
test('File ẩn bị giấu', () => { for (const u of ['/.env', '/%2eenv', '/.git/config', '/assets/../.env']) expect(t(u), u).toEqual([403, '']) })
test('Mã hóa hỏng', () => expect(t('/%E0%A4%A')).toEqual([400, '']))
@@hints
- Bọc decodeURIComponent trong try, lỗi thì 400.
- Tách theo / rồi dùng một mảng: gặp .. thì pop, mảng đang rỗng mà gặp .. là ra ngoài, trả 403.
- Kiểm tra phần bắt đầu bằng dấu chấm sau khi đã rút gọn.
- Thử lần lượt: chính nó, nó/index.html, rồi index.html gốc nếu không có đuôi.

@@quiz sv-1-quiz | Dưới nắp capo
? Vì sao Content-Length không dùng `chuoi.length`?
- length chậm với chuỗi dài
+ length đếm ký tự, còn HTTP cần số byte, mà chữ có dấu chiếm hơn một byte
- length không tính dấu xuống dòng
> Trong Node dùng Buffer.byteLength(chuoi).
? `GET /sach` có, nhưng client gửi `PATCH /sach`. Trả gì?
- 404
- 400
+ 405 kèm header Allow
> 405 báo cho người gọi biết đường dẫn đúng rồi, chỉ sai phương thức.
? Trang React chạy tốt, nhưng F5 ở `/sach/42` thì 404. Vì sao?
+ Server đi tìm file tên sach/42 vì chưa có trang dự phòng index.html
- React Router bị lỗi
- Trình duyệt giữ bản cũ
> Bấm link thì React Router xử lý ngay trong trang. F5 thì request thật sự tới server.
? Cách nào chặn path traversal chắc chắn nhất?
- Xóa mọi chuỗi .. trong URL
- Chỉ nhận đường dẫn chữ thường
+ Giải mã, rút gọn đường dẫn rồi kiểm tra còn nằm trong thư mục gốc
> Xóa .. một lần thì chuỗi ....// lại trở thành ../ sau khi xóa.
? Console báo `Unexpected token '<'` ở dòng 1 của một file .js. Chuyện gì xảy ra?
- Code dùng JSX chưa build
+ Server trả về HTML thay cho file JavaScript
- Thiếu dấu chấm phẩy
> Thường là file đã đổi tên sau khi deploy và server trả trang dự phòng index.html thay vì 404.
