@@unit cl-1 | cloud | Nền tảng cloud | Serverless, quyền và hóa đơn | js
@@summary
Ba thứ khiến người mới dùng cloud gặp rắc rối: không biết code của mình chạy ở đâu, cấp quyền quá rộng, và hóa đơn cuối tháng. Bạn xử lý cả ba.
@@goals
- Viết hàm serverless và hiểu cold start
- Viết chính sách quyền tối thiểu, và hiểu cloud xét quyền ra sao
- Ước lượng chi phí trước khi bấm nút tạo
@@guide
- Chương này không cần tài khoản cloud. Khi nào sẵn sàng, tạo tài khoản và đặt cảnh báo ngân sách ngay phút đầu tiên.
- Tên gọi ở AWS, Google Cloud và Azure khác nhau, ý tưởng thì giống. Học kỹ một nơi là đủ.
- Đừng cố nhớ 200 dịch vụ. Khoảng 10 dịch vụ gánh hầu hết ứng dụng web.
@@project
Mở trang tính giá của AWS hoặc Google Cloud. Ước lượng chi phí mỗi tháng cho app của bạn với 1.000 và 100.000 người dùng. Phần nào tăng nhanh nhất?
@@docs
- AWS Lambda: Best practices | https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html
- AWS: Well-Architected | https://aws.amazon.com/architecture/well-architected/
- IAM: Policy evaluation logic | https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html

@@lesson cl-handler | Hàm serverless đầu tiên | easy | 10
@@theory
**Serverless** nghĩa là bạn chỉ viết hàm, nhà cung cấp lo máy chủ. Có request thì hàm chạy, không có thì không tốn tiền.

```js
export const handler = async (event) => {
  return { statusCode: 200, body: JSON.stringify({ chao: 'bạn' }) }
}
```

API Gateway gọi hàm với một `event`:

```js
{
  requestContext: { http: { method: 'POST' } },
  rawPath: '/ghi-chu',
  body: '{"noiDung":"mua sữa"}',   // luôn là chuỗi
  isBase64Encoded: false,
}
```

**Cold start**: lần gọi đầu, cloud phải dựng môi trường rồi chạy phần code **ngoài** handler. Những lần sau dùng lại môi trường đó, nên chỉ handler chạy. Vì vậy:

- Kết nối database, đọc cấu hình: đặt **ngoài** handler để dùng lại
- Dữ liệu của người dùng: **không bao giờ** để ngoài handler, vì người sau có thể nhìn thấy
- Đừng nhớ gì quan trọng trong bộ nhớ. Hai request có thể vào hai môi trường khác nhau
@@task
Viết `taoHandler(taoKetNoi)` trả về handler cho API ghi chú:

- `taoKetNoi()` là hàm async tốn kém. Chỉ gọi **một lần** cho nhiều request, và chỉ gọi khi có request đầu tiên
- `POST` với `{ noiDung }` hợp lệ: gọi `db.them(noiDung)`, trả `201` và kết quả
- Thiếu `noiDung` hoặc body không phải JSON: `400` và `{ loi: 'Dữ liệu không hợp lệ' }`
- Phương thức khác: `405` và `{ loi: 'Chỉ nhận POST' }`
- `db` ném lỗi: `500` và `{ loi: 'Lỗi hệ thống' }`, in lỗi thật bằng `console.error`

Mọi phản hồi có header `content-type` là `application/json`.
@@starter
function taoHandler(taoKetNoi) {
  return async (event) => {
    const db = await taoKetNoi()
    const { noiDung } = JSON.parse(event.body)
    return { statusCode: 200, body: await db.them(noiDung) }
  }
}
@@solution
const tra = (statusCode, duLieu) => ({
  statusCode,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(duLieu),
})

function docBody(event) {
  try {
    return JSON.parse(event.body)
  } catch {
    return null
  }
}

function taoHandler(taoKetNoi) {
  let ketNoi = null
  return async (event) => {
    if (event.requestContext.http.method !== 'POST') return tra(405, { loi: 'Chỉ nhận POST' })
    const noiDung = docBody(event)?.noiDung
    if (typeof noiDung !== 'string' || !noiDung.trim()) return tra(400, { loi: 'Dữ liệu không hợp lệ' })
    try {
      const db = await (ketNoi ??= taoKetNoi())
      return tra(201, await db.them(noiDung))
    } catch (loi) {
      console.error(loi)
      return tra(500, { loi: 'Lỗi hệ thống' })
    }
  }
}
@@tests
const sk = (body, method = 'POST') => ({ requestContext: { http: { method } }, rawPath: '/', body: typeof body === 'string' ? body : JSON.stringify(body) })
const bo = (them = async (n) => ({ id: 1, noiDung: n })) => { const tao = fn(async () => ({ them })); return { tao, h: taoHandler(tao) } }
const doc = (r) => [r.statusCode, JSON.parse(r.body)]
test('Thêm ghi chú', async () => { const r = await bo().h(sk({ noiDung: 'mua sữa' })); expect(doc(r)).toEqual([201, { id: 1, noiDung: 'mua sữa' }]); expect(r.headers['content-type']).toBe('application/json') })
test('Dùng lại kết nối', async () => { const { h, tao } = bo(); expect(tao).toHaveBeenCalledTimes(0); await Promise.all([h(sk({ noiDung: 'a' })), h(sk({ noiDung: 'b' }))]); await h(sk({ noiDung: 'c' })); expect(tao).toHaveBeenCalledTimes(1) })
test('Dữ liệu hỏng', async () => { const { h } = bo(); for (const b of ['không phải json', '{}', '{"noiDung":"  "}', 'null', '{"noiDung":5}']) expect(doc(await h(sk(b)))).toEqual([400, { loi: 'Dữ liệu không hợp lệ' }]) })
test('Sai phương thức', async () => { expect(doc(await bo().h(sk('', 'GET')))).toEqual([405, { loi: 'Chỉ nhận POST' }]) })
test('Lỗi database không lộ ra ngoài', async () => { const r = await bo(async () => { throw new Error('mật khẩu sai: abc') }).h(sk({ noiDung: 'a' })); expect(doc(r)).toEqual([500, { loi: 'Lỗi hệ thống' }]); expect(logs.join(' ')).toContain('mật khẩu sai') })
@@hints
- Biến ketNoi khai báo ngoài handler nhưng trong taoHandler. Cất Promise, như ở bài singleton.
- Viết hàm nhỏ tra(ma, duLieu) để mọi phản hồi cùng một dạng.
- JSON.parse('null') chạy được và trả về null, nên dùng ?. khi đọc noiDung.

@@lesson cl-iam | Quyền tối thiểu | medium | 12 | yaml
@@theory
**IAM** quyết định *ai* được làm *gì* trên *tài nguyên nào*. Lỗi cấu hình ở đây là nguyên nhân của rất nhiều vụ rò rỉ dữ liệu.

```yaml
Version: "2012-10-17"
Statement:
  - Sid: DocBaoCao
    Effect: Allow
    Action: s3:GetObject
    Resource: arn:aws:s3:::bao-cao-2026/*
```

- `Action`: `dịch vụ:hành động`. Dấu `*` là tất cả
- `Resource`: địa chỉ tài nguyên (ARN)

Một cái bẫy của S3: **kho** và **file trong kho** là hai tài nguyên khác nhau.

- `s3:ListBucket` (liệt kê) áp dụng cho kho: `arn:aws:s3:::ten-kho`
- `s3:GetObject`, `s3:PutObject` áp dụng cho file: `arn:aws:s3:::ten-kho/*`

`Condition` thu hẹp thêm, ví dụ chỉ cho liệt kê trong một thư mục.

Chính sách thật thường viết bằng JSON. YAML dùng trong CloudFormation và SAM, cùng cấu trúc.

Quy tắc: bắt đầu bằng **không có quyền nào**, thiếu gì thêm nấy.
@@task
Hàm xử lý ảnh cần đúng ba việc. Viết chính sách thay cho bản "cho tất" dưới đây:

- Đọc file trong `goc/` của kho `caycode-anh` (`s3:GetObject`)
- Ghi file vào `nho/` của kho đó (`s3:PutObject`)
- Liệt kê kho `caycode-anh` (`s3:ListBucket`)

Không dùng `*` trong `Action`. Không cho đọc hay ghi ngoài hai thư mục đó. Không cho xóa.
@@file
policy.yaml
@@starter
Version: "2012-10-17"
Statement:
  - Effect: Allow
    Action: "*"
    Resource: "*"
@@solution
Version: "2012-10-17"
Statement:
  - Sid: DocAnhGoc
    Effect: Allow
    Action: s3:GetObject
    Resource: arn:aws:s3:::caycode-anh/goc/*
  - Sid: GhiAnhNho
    Effect: Allow
    Action: s3:PutObject
    Resource: arn:aws:s3:::caycode-anh/nho/*
  - Sid: LietKe
    Effect: Allow
    Action: s3:ListBucket
    Resource: arn:aws:s3:::caycode-anh
@@tests
const cau = [config?.Statement ?? []].flat()
const khop = (mau, s) => new RegExp('^' + String(mau).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i').test(s)
const duoc = (viec, noi) => { const k = cau.filter((c) => [c.Action].flat().some((a) => khop(a, viec)) && [c.Resource].flat().some((r) => khop(r, noi))); return k.some((c) => c.Effect === 'Allow') && !k.some((c) => c.Effect === 'Deny') }
const kho = 'arn:aws:s3:::caycode-anh'
test('Đọc được ảnh gốc', () => { expect(duoc('s3:GetObject', kho + '/goc/meo.png'), 's3:GetObject trên goc/meo.png').toBe(true) })
test('Ghi được ảnh nhỏ', () => { expect(duoc('s3:PutObject', kho + '/nho/meo.webp'), 's3:PutObject trên nho/meo.webp').toBe(true) })
test('Liệt kê được kho', () => { expect(duoc('s3:ListBucket', kho), 's3:ListBucket trên kho').toBe(true) })
test('Không đọc, ghi nhầm chỗ', () => { expect(duoc('s3:GetObject', kho + '/bi-mat/luong.csv'), 'đọc bi-mat/').toBe(false); expect(duoc('s3:PutObject', kho + '/goc/meo.png'), 'ghi đè ảnh gốc').toBe(false); expect(duoc('s3:GetObject', 'arn:aws:s3:::kho-khac/goc/a.png'), 'đọc kho khác').toBe(false) })
test('Không xóa, không đụng dịch vụ khác', () => { expect(duoc('s3:DeleteObject', kho + '/goc/meo.png'), 'xóa ảnh').toBe(false); expect(duoc('iam:CreateUser', '*'), 'tạo người dùng').toBe(false) })
test('Không dùng * trong Action', () => { expect(cau.length > 0 && cau.every((c) => [c.Action].flat().every((a) => !String(a).includes('*'))), 'mọi Action ghi rõ tên').toBe(true) })
@@hints
- Ba câu lệnh riêng, vì mỗi việc ứng với một Resource khác nhau.
- File trong thư mục: arn:aws:s3:::caycode-anh/goc/*
- ListBucket dùng ARN của kho, không có dấu / phía sau.

@@lesson cl-iam-xet | Cloud xét quyền thế nào | hard | 16
@@theory
Một người có thể dính nhiều chính sách cùng lúc. Kết quả được quyết theo thứ tự:

1. Có câu `Deny` nào khớp không? Có thì **từ chối**, bất kể còn gì khác
2. Có câu `Allow` nào khớp không? Có thì **cho phép**
3. Không có gì khớp thì **từ chối** (gọi là *implicit deny*)

Nhớ gọn: **Deny thắng Allow, không nói gì là không được**.

`Action` và `Resource` là chuỗi hoặc mảng chuỗi, có thể chứa ký tự đại diện:

- `*`: bất kỳ chuỗi nào, kể cả rỗng, kể cả có dấu `/`
- `?`: đúng một ký tự

Biến mẫu này thành regex thì phải **thoát** các ký tự đặc biệt khác trước. Nếu không, dấu `.` trong tên kho sẽ khớp với mọi ký tự, và `anh.vn` khớp luôn cả `anhxvn`. Đây là một lỗi bảo mật có thật.

`Action` không phân biệt hoa thường, `Resource` thì có.
@@task
Viết `xetQuyen(chinhSach, { viec, noi })`:

- `chinhSach` là mảng câu lệnh `{ Effect, Action, Resource }`
- Trả về `{ duoc, vi }`, `vi` là `'cam'` (có Deny khớp), `'cho'` (có Allow khớp) hoặc `'khong-noi'`
@@starter
function xetQuyen(chinhSach, { viec, noi }) {
  for (const cau of chinhSach) {
    if (cau.Action === viec && cau.Resource === noi) return { duoc: cau.Effect === 'Allow', vi: 'cho' }
  }
  return { duoc: true, vi: 'khong-noi' }
}
@@solution
const mang = (x) => (Array.isArray(x) ? x : [x])

function khop(mau, chuoi, boQuaHoaThuong) {
  const re = mau
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replaceAll('*', '.*')
    .replaceAll('?', '.')
  return new RegExp(`^${re}$`, boQuaHoaThuong ? 'is' : 's').test(chuoi)
}

function xetQuyen(chinhSach, { viec, noi }) {
  const lienQuan = chinhSach.filter(
    (c) => mang(c.Action).some((a) => khop(a, viec, true)) && mang(c.Resource).some((r) => khop(r, noi, false)),
  )
  if (lienQuan.some((c) => c.Effect === 'Deny')) return { duoc: false, vi: 'cam' }
  if (lienQuan.some((c) => c.Effect === 'Allow')) return { duoc: true, vi: 'cho' }
  return { duoc: false, vi: 'khong-noi' }
}
@@tests
const cho = (Action, Resource) => ({ Effect: 'Allow', Action, Resource })
const cam = (Action, Resource) => ({ Effect: 'Deny', Action, Resource })
test('Không nói gì là không được', () => { expect(xetQuyen([], { viec: 's3:GetObject', noi: 'a' })).toEqual({ duoc: false, vi: 'khong-noi' }) })
test('Allow khớp', () => { expect(xetQuyen([cho('s3:GetObject', 'kho/a.png')], { viec: 's3:GetObject', noi: 'kho/a.png' })).toEqual({ duoc: true, vi: 'cho' }) })
test('Deny thắng Allow, dù đứng ở đâu', () => { const h = { viec: 's3:DeleteObject', noi: 'kho/a' }; expect(xetQuyen([cho('*', '*'), cam('s3:Delete*', '*')], h)).toEqual({ duoc: false, vi: 'cam' }); expect(xetQuyen([cam('s3:Delete*', '*'), cho('*', '*')], h).duoc).toBe(false) })
test('Ký tự đại diện', () => { const c = [cho(['s3:Get*', 's3:List*'], ['kho/goc/*', 'kho/anh-?.png'])]; const x = (viec, noi) => xetQuyen(c, { viec, noi }).duoc; expect([x('s3:GetObject', 'kho/goc/a/b.png'), x('s3:PutObject', 'kho/goc/a'), x('s3:ListBucket', 'kho/anh-7.png'), x('s3:ListBucket', 'kho/anh-77.png')]).toEqual([true, false, true, false]) })
test('Dấu chấm chỉ khớp dấu chấm', () => { expect(xetQuyen([cho('s3:GetObject', 'anh.vn/*')], { viec: 's3:GetObject', noi: 'anhxvn/a' }).duoc).toBe(false) })
test('Action không phân biệt hoa thường, Resource thì có', () => { expect(xetQuyen([cho('S3:getobject', 'Kho')], { viec: 's3:GetObject', noi: 'Kho' }).duoc).toBe(true); expect(xetQuyen([cho('*', 'Kho')], { viec: 's3:GetObject', noi: 'kho' }).duoc).toBe(false) })
@@hints
- Lọc ra các câu lệnh liên quan trước, rồi mới xét Deny, sau đó Allow.
- Đưa Action và Resource về mảng: Array.isArray(x) ? x : [x].
- Thoát ký tự đặc biệt của regex trước, rồi mới đổi * thành .* và ? thành dấu chấm.

@@lesson cl-chi-phi | Đọc hóa đơn trước khi nó tới | medium | 13
@@theory
Mỗi dịch vụ tính tiền theo cách riêng, nhưng thường gồm: **số lần gọi**, **thời gian × bộ nhớ**, **dung lượng lưu**, và **dữ liệu ra internet** (*egress*). Cái cuối hay bị quên nhất và hay đắt nhất.

Hàm serverless tính theo **GB-giây**: 512 MB chạy 200 ms là `0,5 × 0,2 = 0,1` GB-giây.

So với máy chủ thuê nguyên tháng: serverless rẻ khi ít hoặc thất thường, máy chủ rẻ khi tải cao và đều. **Điểm hòa vốn** là số request mà hai bên bằng nhau.

Giá dưới đây chỉ là con số ví dụ. Giá thật khác theo vùng và thay đổi theo thời gian.
@@task
Bảng `GIA` tính bằng USD. Viết:

- `chiPhi({ request, ms, mb, gbRa })` trả về `{ goi, tinhToan, mang, tong }`:
  - `goi`: `trieuRequest` cho mỗi 1 triệu lần, miễn phí `mienPhiRequest` lần đầu
  - `tinhToan`: theo GB-giây, 1 GB = 1024 MB, miễn phí `mienPhiGbGiay` đầu
  - `mang`: theo GB ra ngoài, miễn phí `mienPhiGbRa` đầu
  - Mọi số làm tròn 2 chữ số
- `hoaVon({ ms, mb, mayChu })`: số request nhỏ nhất mỗi tháng (tròn **100.000**) mà tổng tiền serverless **lớn hơn** `mayChu` USD, không tính tiền mạng
@@starter
const GIA = {
  trieuRequest: 0.2, mienPhiRequest: 1_000_000,
  gbGiay: 0.0000166667, mienPhiGbGiay: 400_000,
  gbRa: 0.12, mienPhiGbRa: 100,
}

function chiPhi({ request, ms, mb, gbRa }) {
  return { goi: 0, tinhToan: 0, mang: 0, tong: 0 }
}

function hoaVon({ ms, mb, mayChu }) {
  return 0
}

console.log(chiPhi({ request: 5_000_000, ms: 200, mb: 512, gbRa: 300 }))
@@solution
const GIA = {
  trieuRequest: 0.2, mienPhiRequest: 1_000_000,
  gbGiay: 0.0000166667, mienPhiGbGiay: 400_000,
  gbRa: 0.12, mienPhiGbRa: 100,
}

const tron = (x) => Math.round(x * 100) / 100
const vuot = (dung, mienPhi) => Math.max(0, dung - mienPhi)

function chiPhi({ request, ms, mb, gbRa }) {
  const goi = (vuot(request, GIA.mienPhiRequest) / 1e6) * GIA.trieuRequest
  const gbGiay = request * (ms / 1000) * (mb / 1024)
  const tinhToan = vuot(gbGiay, GIA.mienPhiGbGiay) * GIA.gbGiay
  const mang = vuot(gbRa, GIA.mienPhiGbRa) * GIA.gbRa
  return { goi: tron(goi), tinhToan: tron(tinhToan), mang: tron(mang), tong: tron(goi + tinhToan + mang) }
}

function hoaVon({ ms, mb, mayChu }) {
  const BUOC = 100_000
  let request = BUOC
  while (chiPhi({ request, ms, mb, gbRa: 0 }).tong <= mayChu) request += BUOC
  return request
}
@@tests
test('Trong hạn mức miễn phí', () => { expect(chiPhi({ request: 900000, ms: 100, mb: 128, gbRa: 50 })).toEqual({ goi: 0, tinhToan: 0, mang: 0, tong: 0 }) })
test('Tính từng phần', () => { expect(chiPhi({ request: 5000000, ms: 200, mb: 512, gbRa: 300 })).toEqual({ goi: 0.8, tinhToan: 1.67, mang: 24, tong: 26.47 }) })
test('Tăng bộ nhớ gấp đôi, tiền không chỉ gấp đôi', () => { const a = chiPhi({ request: 5000000, ms: 200, mb: 512, gbRa: 0 }).tinhToan; const b = chiPhi({ request: 5000000, ms: 200, mb: 1024, gbRa: 0 }).tinhToan; expect([a, b]).toEqual([1.67, 10]) })
test('Điểm hòa vốn', () => { const o = { ms: 100, mb: 1024, mayChu: 20 }; const n = hoaVon(o); expect(n % 100000).toBe(0); expect(chiPhi({ request: n, ms: 100, mb: 1024, gbRa: 0 }).tong > 20 && chiPhi({ request: n - 100000, ms: 100, mb: 1024, gbRa: 0 }).tong <= 20, `${n} là điểm đầu tiên vượt 20 USD`).toBe(true) })
@@hints
- Phần phải trả = Math.max(0, đã dùng - miễn phí).
- GB-giây = request × (ms / 1000) × (mb / 1024).
- Cộng tổng từ các số chưa làm tròn, cuối cùng mới làm tròn.
- hoaVon: tăng dần từng 100.000 cho tới khi tổng vượt mayChu.

@@quiz cl-1-quiz | Bản đồ dịch vụ
? Cần lưu 2 triệu ảnh người dùng tải lên. Chọn gì?
- Cột BLOB trong PostgreSQL
+ Object storage như S3, Cloud Storage hoặc R2
- Ổ đĩa của máy chủ web
> Object storage rẻ, gần như không giới hạn và không gắn với máy nào. Database chỉ lưu đường dẫn.
? Việc nào **không** hợp với hàm serverless?
- Tạo ảnh thu nhỏ khi có ảnh mới
- API ít người dùng, lúc có lúc không
+ Máy chủ game giữ kết nối liên tục nhiều giờ
> Hàm serverless có giới hạn thời gian chạy và không giữ trạng thái giữa các lần gọi.
? Theo mô hình trách nhiệm chung, ai chịu trách nhiệm khi bạn để kho S3 mở công khai?
+ Bạn
- AWS
- Không ai
> Nhà cung cấp lo bảo mật **của** cloud, bạn lo bảo mật những gì bạn đặt **trong** cloud.
? Region và Availability Zone khác nhau thế nào?
+ Region là một khu vực địa lý, bên trong có nhiều AZ là các trung tâm dữ liệu tách biệt
- AZ lớn hơn region
- Region chỉ dùng cho database
> Chạy trên nhiều AZ để chịu được một trung tâm dữ liệu hỏng. Chạy nhiều region thì đắt và khó hơn hẳn.
? Cold start của một hàm Node là 1,5 giây. Cách nào hiệu quả?
- Viết thêm nhiều hàm
+ Giảm kích thước gói bằng bundle, bỏ thư viện nặng, giữ sẵn vài môi trường nếu cần
- Chuyển hết code vào trong handler
> Phần lớn cold start là tải và chạy code khởi tạo. Gói nhỏ thì nhanh.
? Việc đầu tiên nên làm với một tài khoản cloud mới?
- Tạo khóa truy cập cho tài khoản root
- Tạo database lớn nhất
+ Bật xác thực hai lớp cho root và đặt cảnh báo ngân sách
> Tài khoản root lộ là mất tất cả. Cảnh báo ngân sách giúp phát hiện sớm khóa bị lộ hoặc vòng lặp vô hạn.
