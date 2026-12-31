@@unit cl-2 | cloud | Dữ liệu trên cloud | Lưu trữ, CDN và chia tải | js
@@summary
File lớn không đi qua server của bạn, file tĩnh nằm sát người dùng, và dữ liệu được chia đều cho nhiều máy. Bạn viết phần cốt lõi của cả ba.
@@goals
- Cho người dùng tải file thẳng lên kho bằng link ký có hạn
- Đặt Cache-Control đúng cho từng loại file
- Thiết kế khóa cho NoSQL và chia dữ liệu bằng consistent hashing
@@guide
- Bài link ký dùng Web Crypto, API mật mã có sẵn trong cả trình duyệt lẫn Node.
- Mở thẻ Network của DevTools ở một trang lớn, xem header cache-control của từng loại file.
- Bài consistent hashing hay được hỏi trong vòng system design. Hãy tự vẽ vòng tròn ra giấy.
@@project
Thêm tính năng đổi ảnh đại diện cho một app của bạn, tải thẳng lên Cloudflare R2 hoặc S3 bằng presigned URL, giới hạn 2 MB và chỉ nhận ảnh.
@@docs
- MDN: Cache-Control | https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control
- S3: Presigned URLs | https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html
- DynamoDB: Single-table design | https://aws.amazon.com/blogs/compute/creating-a-single-table-design-with-amazon-dynamodb/

@@lesson cl-link-ky | Link tải có hạn | hard | 17
@@theory
Người dùng gửi video 500 MB. Nếu đi qua API của bạn thì server giữ kết nối vài phút, tốn RAM và tốn tiền hai lần. Cách làm chuẩn là **presigned URL**:

1. Trình duyệt hỏi API: "tôi muốn tải lên `meo.mp4`"
2. API kiểm tra quyền, tạo link có **chữ ký** và **hạn dùng**
3. Trình duyệt gửi file **thẳng** lên kho bằng link đó

Kho tin link vì chữ ký chỉ người có khóa bí mật mới tạo được. Sửa một chữ trong link là chữ ký sai.

Chữ ký là **HMAC**: hàm băm trộn với khóa bí mật. Tính bằng Web Crypto:

```js
const ma = new TextEncoder()
const khoa = await crypto.subtle.importKey(
  'raw', ma.encode(biMat), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
const byte = await crypto.subtle.sign('HMAC', khoa, ma.encode('nội dung'))
const hex = [...new Uint8Array(byte)].map((b) => b.toString(16).padStart(2, '0')).join('')
```

Phải ký **mọi thứ** quan trọng: phương thức, đường dẫn, hạn. Quên ký phương thức thì link để xem có thể bị dùng để ghi đè.

Khi so chữ ký, dùng cách so **không dừng sớm**. So bằng `===` dừng ở ký tự sai đầu tiên, và kẻ tấn công đo thời gian để đoán dần.
@@task
Viết:

- `kyLink({ phuongThuc, duong, het }, biMat)`: trả về `<duong>?het=<het>&chuky=<hex>`, chữ ký HMAC-SHA256 của chuỗi `PHUONGTHUC\nduong\nhet`
- `kiemLink({ phuongThuc, url }, biMat, bayGio)`: trả về `'ok'`, `'het-han'` hoặc `'sai'`

Thứ tự kiểm tra: chữ ký trước, hạn sau. Còn hạn khi `bayGio <= het`. Thiếu tham số thì `'sai'`.
@@starter
async function kyLink({ phuongThuc, duong, het }, biMat) {
  return `${duong}?het=${het}&chuky=${btoa(biMat)}`
}

async function kiemLink({ phuongThuc, url }, biMat, bayGio) {
  return 'ok'
}
@@solution
const ma = new TextEncoder()

async function chuKy(noiDung, biMat) {
  const khoa = await crypto.subtle.importKey('raw', ma.encode(biMat), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const byte = await crypto.subtle.sign('HMAC', khoa, ma.encode(noiDung))
  return [...new Uint8Array(byte)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function giong(a, b) {
  if (a.length !== b.length) return false
  let khac = 0
  for (let i = 0; i < a.length; i++) khac |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return khac === 0
}

async function kyLink({ phuongThuc, duong, het }, biMat) {
  return `${duong}?het=${het}&chuky=${await chuKy(`${phuongThuc}\n${duong}\n${het}`, biMat)}`
}

async function kiemLink({ phuongThuc, url }, biMat, bayGio) {
  const [duong, hoi = ''] = url.split('?')
  const q = new URLSearchParams(hoi)
  const het = q.get('het')
  const gui = q.get('chuky')
  if (!het || !gui) return 'sai'
  if (!giong(gui, await chuKy(`${phuongThuc}\n${duong}\n${het}`, biMat))) return 'sai'
  return bayGio <= Number(het) ? 'ok' : 'het-han'
}
@@tests
const o = { phuongThuc: 'PUT', duong: '/anh/meo.png', het: 2000 }
test('Đúng dạng, chữ ký 64 ký tự hex', async () => { expect(await kyLink(o, 'k')).toMatch(/^\/anh\/meo\.png\?het=2000&chuky=[0-9a-f]{64}$/) })
test('Đúng HMAC-SHA256', async () => { expect((await kyLink({ phuongThuc: 'GET', duong: '/a', het: 1 }, 'khoa')).endsWith('d4caa41462b5c520e7b000d621ba13ed65e76b2fe49d1e65d7ffc2a5a03f810e')).toBe(true) })
test('Link vừa ký dùng được', async () => { const url = await kyLink(o, 'k'); expect(await kiemLink({ phuongThuc: 'PUT', url }, 'k', 2000)).toBe('ok') })
test('Hết hạn', async () => { const url = await kyLink(o, 'k'); expect(await kiemLink({ phuongThuc: 'PUT', url }, 'k', 2001)).toBe('het-han') })
test('Sửa hạn, sửa đường dẫn, đổi phương thức, sai khóa', async () => { const url = await kyLink(o, 'k'); const x = (u, p = 'PUT', k = 'k') => kiemLink({ phuongThuc: p, url: u }, k, 1); expect(await Promise.all([x(url.replace('het=2000', 'het=9999')), x(url.replace('meo', 'cho')), x(url, 'DELETE'), x(url, 'PUT', 'khac')])).toEqual(['sai', 'sai', 'sai', 'sai']) })
test('Thiếu chữ ký', async () => { expect(await kiemLink({ phuongThuc: 'PUT', url: '/anh/meo.png' }, 'k', 1)).toBe('sai') })
@@hints
- Tách hàm chuKy(noiDung, biMat) dùng chung cho cả hai, chép từ phần lý thuyết.
- Nội dung ký là ba phần nối bằng \n: phương thức, đường dẫn, hạn.
- kiemLink: tách url ở dấu ?, đọc tham số bằng URLSearchParams, tính lại chữ ký rồi so.

@@lesson cl-cache-control | CDN và Cache-Control | medium | 11
@@theory
**CDN** đặt bản sao file ở hàng trăm thành phố. Người ở Cần Thơ lấy file từ máy gần đó thay vì từ Singapore. CDN và trình duyệt đều nghe theo header `Cache-Control`:

- `max-age=60`: dùng lại 60 giây không cần hỏi
- `s-maxage=600`: giống vậy, nhưng chỉ cho CDN
- `no-cache`: được lưu, nhưng **phải hỏi lại** trước khi dùng. Không phải là "không lưu"
- `no-store`: không lưu ở đâu cả
- `private`: chỉ trình duyệt được lưu, CDN thì không
- `immutable`: file này không bao giờ đổi
- `stale-while-revalidate=300`: hết hạn thì cứ dùng bản cũ trong lúc tải bản mới

Mẹo của mọi công cụ build hiện nay: tên file có **mã băm nội dung**, như `app.B7xK2p9Q.js`. Nội dung đổi thì tên đổi, nên cache một năm cũng không sao. Còn `index.html` thì luôn hỏi lại, vì nó chỉ tới tên file mới.

Nhầm hai cái này là chuyện kinh điển: cache `index.html` một năm, và người dùng kẹt mãi ở bản cũ.

Nguy hiểm nhất là để CDN lưu trang **có đăng nhập**: người này nhìn thấy dữ liệu của người kia.
@@task
Viết `cacheControl({ duong, dangNhap })` trả về giá trị header, xét theo thứ tự:

- File tĩnh có mã băm (tên có dạng `ten.<8 ký tự trở lên gồm chữ, số, _ hoặc ->.<đuôi>` trong `/assets/`): `public, max-age=31536000, immutable`
- Bắt đầu bằng `/api/` và đang đăng nhập: `private, no-store`
- Bắt đầu bằng `/api/`, không đăng nhập: `public, max-age=0, s-maxage=60, stale-while-revalidate=300`
- Trang HTML (đường dẫn kết thúc bằng `/`, `.html` hoặc không có đuôi): `no-cache`, đang đăng nhập thì `private, no-cache`
- Còn lại (ảnh, font không có mã băm): `public, max-age=3600`
@@starter
function cacheControl({ duong, dangNhap }) {
  return 'public, max-age=31536000'
}
@@solution
const CO_MA_BAM = /^\/assets\/.*\.[\w-]{8,}\.\w+$/

function cacheControl({ duong, dangNhap }) {
  if (CO_MA_BAM.test(duong)) return 'public, max-age=31536000, immutable'
  if (duong.startsWith('/api/')) return dangNhap ? 'private, no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=300'
  const ten = duong.split('/').at(-1)
  if (!ten.includes('.') || ten.endsWith('.html')) return dangNhap ? 'private, no-cache' : 'no-cache'
  return 'public, max-age=3600'
}
@@tests
const c = (duong, dangNhap = false) => cacheControl({ duong, dangNhap })
test('File có mã băm thì giữ một năm', () => { expect(c('/assets/app.B7xK2p9Q.js')).toBe('public, max-age=31536000, immutable'); expect(c('/assets/css/trang.a1b2c3d4.css', true)).toBe('public, max-age=31536000, immutable') })
test('Trang HTML luôn hỏi lại', () => { for (const d of ['/', '/index.html', '/bai-viet/hello', '/blog/']) expect(c(d)).toBe('no-cache') })
test('Trang của người đã đăng nhập không vào CDN', () => { expect(c('/tai-khoan', true)).toBe('private, no-cache') })
test('API công khai và API riêng tư', () => { expect(c('/api/sach')).toBe('public, max-age=0, s-maxage=60, stale-while-revalidate=300'); expect(c('/api/toi', true)).toBe('private, no-store') })
test('File tĩnh không có mã băm', () => { expect(c('/logo.png')).toBe('public, max-age=3600'); expect(c('/assets/logo.png')).toBe('public, max-age=3600') })
@@hints
- Regex cho file có mã băm: bắt đầu bằng /assets/, rồi dấu chấm, 8 ký tự trở lên, dấu chấm, đuôi.
- Lấy phần cuối đường dẫn bằng split('/').at(-1). Không có dấu chấm thì là trang.

@@lesson cl-dynamo | Thiết kế khóa cho NoSQL | medium | 14
@@theory
Với SQL, bạn thiết kế bảng trước rồi viết câu truy vấn nào cũng được. Với DynamoDB và các NoSQL dạng khóa, bạn làm **ngược lại**: liệt kê các câu hỏi trước, rồi thiết kế khóa để trả lời được chúng.

Mỗi mục có hai khóa:

- **PK** (*partition key*): quyết định dữ liệu nằm ở máy nào. Phải biết chính xác mới đọc được
- **SK** (*sort key*): thứ tự bên trong. Tìm được theo **tiền tố** và theo khoảng

Kỹ thuật *single-table* đặt nhiều loại dữ liệu vào một bảng, khóa có tiền tố:

```text
PK          SK                      dữ liệu
USER#7      HOSO                    { ten: 'An' }
USER#7      DON#2026-12-30#A91      { tong: 90000 }
USER#7      DON#2026-12-31#B02      { tong: 45000 }
```

Đọc `PK = USER#7` là có hồ sơ **và** đơn hàng trong một lần. Thêm `SK bắt đầu bằng DON#2026-12` là đơn của tháng 12.

SK được sắp theo **thứ tự chữ**, nên ngày phải viết `YYYY-MM-DD` và số phải thêm số 0 ở đầu.

Chọn PK sai thì sinh ra **hot partition**: đặt PK là ngày thì mọi người ghi vào cùng một máy.
@@task
`bang` có sẵn hai hàm giả lập: `ghi(muc)` và `hoi({ pk, dau, giam, toiDa })`. Viết các hàm trả lời ba câu hỏi, **không** dùng `filter` hay đọc cả bảng:

- `luuHoSo(id, hoSo)` và `luuDon(don)`, với `don` là `{ ma, khach, ngay, tong }`
- `hoSoVaDon(id)`: `{ hoSo, don }` bằng **một** lần hỏi. `don` là mảng `{ ma, ngay, tong }`, cũ trước mới sau
- `donThang(id, thang)`: đơn của tháng `'2026-12'`, một lần hỏi
- `donMoiNhat(id, n)`: `n` đơn mới nhất, mới trước cũ sau, một lần hỏi
@@starter
function taoKho(bang) {
  return {
    luuHoSo(id, hoSo) {
      bang.ghi({ pk: 'USER#' + id, sk: 'HOSO', ...hoSo })
    },
    luuDon({ ma, khach, ngay, tong }) {
      bang.ghi({ pk: 'DON', sk: ma, khach, ngay, tong })
    },
    hoSoVaDon(id) {
      return { hoSo: null, don: [] }
    },
    donThang(id, thang) {
      return []
    },
    donMoiNhat(id, n) {
      return []
    },
  }
}
@@solution
const raDon = ({ sk, tong }) => {
  const [, ngay, ma] = sk.split('#')
  return { ma, ngay, tong }
}

function taoKho(bang) {
  return {
    luuHoSo(id, hoSo) {
      bang.ghi({ pk: `USER#${id}`, sk: 'HOSO', ...hoSo })
    },
    luuDon({ ma, khach, ngay, tong }) {
      bang.ghi({ pk: `USER#${khach}`, sk: `DON#${ngay}#${ma}`, tong })
    },
    hoSoVaDon(id) {
      const hoSo = { muc: null, don: [] }
      for (const muc of bang.hoi({ pk: `USER#${id}` })) {
        if (muc.sk === 'HOSO') hoSo.muc = muc
        else hoSo.don.push(raDon(muc))
      }
      if (!hoSo.muc) return { hoSo: null, don: hoSo.don }
      const { pk, sk, ...duLieu } = hoSo.muc
      return { hoSo: duLieu, don: hoSo.don }
    },
    donThang: (id, thang) => bang.hoi({ pk: `USER#${id}`, dau: `DON#${thang}` }).map(raDon),
    donMoiNhat: (id, n) => bang.hoi({ pk: `USER#${id}`, dau: 'DON#', giam: true, toiDa: n }).map(raDon),
  }
}
@@tests
const moi = () => { const m = new Map(); let hoi = 0; const bang = { ghi: (x) => m.set(x.pk + '|' + x.sk, x), hoi({ pk, dau = '', giam = false, toiDa = Infinity }) { if (!pk) throw new Error('Phải có pk'); hoi++; const r = [...m.values()].filter((x) => x.pk === pk && x.sk.startsWith(dau)).sort((a, b) => (a.sk < b.sk ? -1 : 1)); if (giam) r.reverse(); return structuredClone(r.slice(0, toiDa)) } }; const k = taoKho(bang); k.luuHoSo(7, { ten: 'An' }); k.luuHoSo(8, { ten: 'Bình' }); for (const [ma, khach, ngay, tong] of [['B02', 7, '2026-12-31', 45000], ['A91', 7, '2026-12-30', 90000], ['C11', 7, '2026-11-02', 10000], ['D00', 8, '2026-12-01', 1]]) k.luuDon({ ma, khach, ngay, tong }); return { k, soLan: () => { const x = hoi; hoi = 0; return x } } }
test('Hồ sơ và đơn trong một lần hỏi', () => { const { k, soLan } = moi(); const r = k.hoSoVaDon(7); expect(soLan()).toBe(1); expect(r.hoSo).toEqual({ ten: 'An' }); expect(r.don).toEqual([{ ma: 'C11', ngay: '2026-11-02', tong: 10000 }, { ma: 'A91', ngay: '2026-12-30', tong: 90000 }, { ma: 'B02', ngay: '2026-12-31', tong: 45000 }]) })
test('Đơn trong tháng', () => { const { k, soLan } = moi(); expect(k.donThang(7, '2026-12').map((d) => d.ma)).toEqual(['A91', 'B02']); expect(soLan()).toBe(1) })
test('Đơn mới nhất', () => { const { k, soLan } = moi(); expect(k.donMoiNhat(7, 2).map((d) => d.ma)).toEqual(['B02', 'A91']); expect(soLan()).toBe(1) })
test('Không lẫn khách khác, không lẫn hồ sơ', () => { const { k } = moi(); expect(k.donMoiNhat(8, 9)).toEqual([{ ma: 'D00', ngay: '2026-12-01', tong: 1 }]); expect(k.hoSoVaDon(99)).toEqual({ hoSo: null, don: [] }) })
test('Không lọc bằng tay', () => { expect(source.includes('.filter(')).toBe(false) })
@@hints
- PK của đơn phải là khách hàng, để hồ sơ và đơn của họ nằm cùng chỗ: USER#7.
- SK của đơn là DON#<ngày>#<mã>. Ngày đứng trước nên tự sắp theo thời gian.
- Đơn tháng 12: dau là DON#2026-12. Mới nhất: thêm giam và toiDa.

@@lesson cl-vong-bam | Consistent hashing | hard | 18
@@theory
Bạn có 4 máy cache và chia khóa bằng `bam(khoa) % 4`. Thêm máy thứ 5 thì phép tính thành `% 5`, và khoảng **80%** khóa đổi chỗ. Cache trống gần hết trong một giây, database nhận toàn bộ tải và sập.

**Consistent hashing**: đặt cả máy và khóa lên một **vòng tròn** số. Mỗi khóa thuộc về máy đầu tiên gặp khi đi **theo chiều kim đồng hồ**. Thêm một máy chỉ lấy đi một cung tròn, khoảng `1/n` số khóa.

Vấn đề còn lại: vài máy đặt ngẫu nhiên thì cung dài cung ngắn. Cách chữa là **nút ảo**: mỗi máy có mặt ở 100 điểm trên vòng tròn.

```text
bam('m1#0'), bam('m1#1'), ... bam('m1#99')   đều trỏ về m1
```

Tìm máy cho một khóa là tìm điểm nhỏ nhất **lớn hơn hoặc bằng** `bam(khoa)`. Các điểm đã sắp xếp nên dùng tìm kiếm nhị phân. Đi hết vòng thì quay về điểm đầu tiên.

DynamoDB, Cassandra và nhiều bộ cân bằng tải dùng ý tưởng này.
@@task
Hàm `bam` cho sẵn. Viết `taoVong(soAo)` có:

- `them(may)`, `bo(may)`
- `tim(khoa)`: tên máy phụ trách, `null` nếu chưa có máy nào. Dùng tìm kiếm nhị phân
- `timNhieu(khoa, n)`: `n` máy **khác nhau** kế tiếp trên vòng, để lưu bản sao. Không đủ máy thì trả hết những máy có
@@starter
function bam(chuoi) {
  let h = 0x811c9dc5
  for (let i = 0; i < chuoi.length; i++) h = Math.imul(h ^ chuoi.charCodeAt(i), 0x01000193)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  return h >>> 0
}

function taoVong(soAo = 100) {
  const may = []
  return {
    them: (m) => void may.push(m),
    bo: (m) => void may.splice(may.indexOf(m), 1),
    tim: (khoa) => may[bam(khoa) % may.length] ?? null,
    timNhieu: (khoa, n) => may.slice(0, n),
  }
}
@@solution
function bam(chuoi) {
  let h = 0x811c9dc5
  for (let i = 0; i < chuoi.length; i++) h = Math.imul(h ^ chuoi.charCodeAt(i), 0x01000193)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  return h >>> 0
}

function taoVong(soAo = 100) {
  let diem = []

  const viTri = (khoa) => {
    const h = bam(khoa)
    let trai = 0
    let phai = diem.length
    while (trai < phai) {
      const giua = (trai + phai) >> 1
      if (diem[giua].h < h) trai = giua + 1
      else phai = giua
    }
    return trai % diem.length
  }

  const timNhieu = (khoa, n) => {
    const kq = new Set()
    if (!diem.length) return []
    const dau = viTri(khoa)
    for (let i = 0; i < diem.length && kq.size < n; i++) kq.add(diem[(dau + i) % diem.length].may)
    return [...kq]
  }

  return {
    them(may) {
      for (let i = 0; i < soAo; i++) diem.push({ h: bam(`${may}#${i}`), may })
      diem.sort((a, b) => a.h - b.h)
    },
    bo(may) {
      diem = diem.filter((d) => d.may !== may)
    },
    tim: (khoa) => timNhieu(khoa, 1)[0] ?? null,
    timNhieu,
  }
}
@@tests
const KHOA = Array.from({ length: 5000 }, (_, i) => 'khoa-' + i)
const vong = (...m) => { const v = taoVong(150); m.forEach((x) => v.them(x)); return v }
const chia = (v) => KHOA.map((k) => v.tim(k))
test('Chưa có máy', () => { expect(taoVong(10).tim('a')).toBeNull(); expect(taoVong(10).timNhieu('a', 2)).toEqual([]) })
test('Cùng khóa luôn ra cùng máy, không phụ thuộc thứ tự thêm', () => { expect(chia(vong('a', 'b', 'c'))).toEqual(chia(vong('c', 'a', 'b'))) })
test('Chia khá đều', () => { const d = Object.groupBy(chia(vong('a', 'b', 'c', 'd')), (m) => m); const n = Object.values(d).map((x) => x.length); expect(n.length).toBe(4); expect(Math.min(...n)).toBeGreaterThan(800); expect(Math.max(...n)).toBeLessThan(1800) })
test('Thêm một máy thì chỉ một phần khóa chuyển đi, và chỉ chuyển tới máy mới', () => { const v = vong('a', 'b', 'c', 'd'); const truoc = chia(v); v.them('e'); const sau = chia(v); const doi = sau.filter((m, i) => m !== truoc[i]); expect(doi.length).toBeLessThan(1600); expect(doi.length).toBeGreaterThan(400); expect(doi.every((m) => m === 'e'), 'khóa chỉ chuyển tới máy mới').toBe(true) })
test('Bỏ một máy thì khóa của máy khác đứng yên', () => { const v = vong('a', 'b', 'c'); const truoc = chia(v); v.bo('b'); const sau = chia(v); expect(sau.every((m, i) => m !== 'b' && (truoc[i] === 'b' || m === truoc[i])), 'chỉ khóa của b chuyển').toBe(true) })
test('Bản sao nằm trên các máy khác nhau', () => { const v = vong('a', 'b', 'c'); const r = v.timNhieu('khoa-1', 2); expect(new Set(r).size).toBe(2); expect(r[0]).toBe(v.tim('khoa-1')); expect(v.timNhieu('khoa-1', 9).toSorted()).toEqual(['a', 'b', 'c']) })
@@hints
- Giữ mảng diem gồm { h, may }, luôn sắp tăng theo h.
- Tìm nhị phân điểm đầu tiên có h lớn hơn hoặc bằng bam(khoa). Nếu vượt quá cuối mảng thì về 0, dùng phép % để gọn.
- timNhieu: đi tiếp trên vòng, bỏ vào Set cho tới khi đủ n máy. tim chính là timNhieu với n = 1.

@@quiz cl-2-quiz | Ôn tập
? `Cache-Control: no-cache` nghĩa là gì?
- Không được lưu ở đâu cả
+ Được lưu, nhưng phải hỏi lại server trước khi dùng
- Chỉ CDN được lưu
> Muốn không lưu thì dùng no-store. Hai tên này bị nhầm rất nhiều.
? Vì sao presigned URL phải ký cả phương thức HTTP?
+ Để link chỉ cho tải xuống không bị dùng để ghi đè file
- Để link ngắn hơn
- Vì trình duyệt yêu cầu
> Thứ gì không nằm trong chữ ký thì người dùng sửa được.
? Bảng ghi log lấy PK là ngày hôm nay. Vấn đề là gì?
- Không đọc được theo ngày
+ Mọi lần ghi trong ngày dồn vào một phân vùng
- Tốn dung lượng
> Đó là hot partition. Thường thêm một hậu tố ngẫu nhiên hoặc chọn khóa phân tán hơn.
? Database đọc nhiều gấp 20 lần ghi và đang quá tải. Nên thử gì trước?
- Chia nhỏ dữ liệu ra 50 máy
- Chuyển hết sang NoSQL
+ Thêm index còn thiếu và cache, rồi tới bản sao chỉ đọc
> Sharding rất tốn công vận hành. Làm những việc rẻ trước.
? Bản sao chỉ đọc trễ 2 giây. Người dùng vừa đổi tên xong thì thấy tên cũ. Cách xử lý phổ biến?
+ Sau khi ghi, cho người đó đọc từ máy chính trong vài giây
- Bắt người dùng tải lại trang
- Bỏ bản sao đi
> Gọi là read-your-own-writes. Người khác thấy trễ 2 giây thì thường không sao.
