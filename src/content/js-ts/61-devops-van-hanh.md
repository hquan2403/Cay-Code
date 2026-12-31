@@unit do-5 | devops | Vận hành | Giữ cho hệ thống sống | js
@@summary
Deploy xong mới là bắt đầu. Bạn viết phần code giúp app tắt êm, tự khai bệnh, đo được độ chậm, và quyết định khi nào phải lùi bản.
@@goals
- Viết health check đúng cách
- Tắt app mà không làm rơi request nào
- Đọc p95, p99 thay vì số trung bình
- Hiểu SLO, error budget và Infrastructure as Code
@@guide
- Bài đầu dùng Express, các bài sau là JavaScript thuần.
- Với mỗi bài, tự hỏi: "nếu thứ này hỏng lúc 3 giờ sáng thì ai biết, và biết bằng cách nào?"
- Đọc thử một bài postmortem công khai của GitHub hoặc Cloudflare. Chúng rất đáng học.
@@project
Gắn Prometheus và Grafana vào một app của bạn bằng compose. Vẽ ba biểu đồ: số request, tỷ lệ lỗi, p95. Rồi cố tình làm app chậm và xem biểu đồ.
@@docs
- Google SRE Book: Service Level Objectives | https://sre.google/sre-book/service-level-objectives/
- OpenTelemetry cho JavaScript | https://opentelemetry.io/docs/languages/js/
- OpenTofu | https://opentofu.org/docs/

@@lesson do-health | Health check nói thật | medium | 11 | express
@@theory
Hai câu hỏi khác nhau thì cần hai endpoint:

- `/health/live`: tiến trình còn chạy không? Chỉ cần trả 200. **Không** đụng tới database
- `/health/ready`: phục vụ khách được chưa? Kiểm tra những thứ **bắt buộc** phải có

Ba lỗi hay gặp ở `ready`:

- Luôn trả 200 kể cả khi database chết. Load balancer vẫn đẩy khách vào chỗ hỏng
- Không có **giới hạn thời gian**: database treo thì health check cũng treo theo
- Coi mọi thứ là bắt buộc: Redis chết mà app vẫn chạy chậm được thì không nên báo hỏng

Mã trả về khi chưa sẵn sàng là **503 Service Unavailable**.

Chạy mọi kiểm tra **song song**, và ghi rõ cái nào hỏng để người trực đọc là hiểu.
@@task
Viết `taoApp(kiemTra, hanMs)`, với `kiemTra` là object `{ ten: { chay: async () => ..., batBuoc: boolean } }`:

- `GET /health/live` luôn trả `200` và `{ ok: true }`, không gọi kiểm tra nào
- `GET /health/ready` chạy mọi kiểm tra song song. Trả `{ ok, chiTiet: { ten: 'ok' | 'loi' } }`
- Kiểm tra ném lỗi hoặc lâu hơn `hanMs` là `loi`
- `ok` là `false` và mã `503` chỉ khi có kiểm tra **bắt buộc** bị lỗi

Cuối file giữ `export default taoApp(...)` để thử ở thẻ API.
@@starter
import express from 'express'

export function taoApp(kiemTra, hanMs = 1000) {
  const app = express()

  app.get('/health/live', async (req, res) => {
    res.json({ ok: true })
  })

  app.get('/health/ready', (req, res) => {
    res.json({ ok: true })
  })

  return app
}

const app = taoApp({
  db: { batBuoc: true, chay: async () => {} },
  redis: { batBuoc: false, chay: async () => { throw new Error('mất kết nối') } },
})
app.listen(3000)
export default app
@@solution
import express from 'express'

const trongHan = (hua, ms) => {
  let hen
  const het = new Promise((_, hong) => {
    hen = setTimeout(() => hong(new Error('quá giờ')), ms)
  })
  return Promise.race([hua, het]).finally(() => clearTimeout(hen))
}

export function taoApp(kiemTra, hanMs = 1000) {
  const app = express()

  app.get('/health/live', (req, res) => {
    res.json({ ok: true })
  })

  app.get('/health/ready', async (req, res) => {
    const muc = await Promise.all(
      Object.entries(kiemTra).map(async ([ten, { chay, batBuoc }]) => {
        try {
          await trongHan(chay(), hanMs)
          return { ten, kq: 'ok', hong: false }
        } catch {
          return { ten, kq: 'loi', hong: batBuoc }
        }
      }),
    )
    const ok = !muc.some((m) => m.hong)
    res.status(ok ? 200 : 503).json({ ok, chiTiet: Object.fromEntries(muc.map((m) => [m.ten, m.kq])) })
  })

  return app
}

const app = taoApp({
  db: { batBuoc: true, chay: async () => {} },
  redis: { batBuoc: false, chay: async () => { throw new Error('mất kết nối') } },
})
app.listen(3000)
export default app
@@tests
const tot = async () => {}
const hong = async () => { throw new Error('x') }
test('live không đụng tới database', async () => { const chay = fn(hong); const r = await request(taoApp({ db: { batBuoc: true, chay } })).get('/health/live'); expect([r.status, r.body]).toEqual([200, { ok: true }]); expect(chay).toHaveBeenCalledTimes(0) })
test('Mọi thứ ổn', async () => { const r = await request(taoApp({ db: { batBuoc: true, chay: tot } })).get('/health/ready'); expect([r.status, r.body]).toEqual([200, { ok: true, chiTiet: { db: 'ok' } }]) })
test('Thứ bắt buộc hỏng thì 503', async () => { const r = await request(taoApp({ db: { batBuoc: true, chay: hong }, redis: { batBuoc: false, chay: tot } })).get('/health/ready'); expect([r.status, r.body]).toEqual([503, { ok: false, chiTiet: { db: 'loi', redis: 'ok' } }]) })
test('Thứ không bắt buộc hỏng thì vẫn 200', async () => { const r = await request(taoApp({ db: { batBuoc: true, chay: tot }, redis: { batBuoc: false, chay: hong } })).get('/health/ready'); expect([r.status, r.body]).toEqual([200, { ok: true, chiTiet: { db: 'ok', redis: 'loi' } }]) })
test('Database treo thì vẫn trả lời', async () => { const r = await request(taoApp({ db: { batBuoc: true, chay: () => new Promise(() => {}) } }, 20)).get('/health/ready'); expect([r.status, r.body.chiTiet.db]).toEqual([503, 'loi']) })
test('Chạy song song', async () => { const cham = () => delay(60); const t = Date.now(); await request(taoApp({ a: { batBuoc: true, chay: cham }, b: { batBuoc: true, chay: cham }, c: { batBuoc: true, chay: cham } })).get('/health/ready'); expect(Date.now() - t).toBeLessThan(150) })
@@hints
- Object.entries(kiemTra).map(async ...) rồi await Promise.all để chạy song song.
- Giới hạn thời gian: Promise.race giữa chay() và một Promise tự reject sau hanMs.
- Mỗi kiểm tra tự try/catch, trả về ok hoặc loi. Sau đó mới xét có cái bắt buộc nào hỏng không.

@@lesson do-tat-em | Tắt êm khi có lệnh SIGTERM | hard | 16
@@theory
Mỗi lần deploy, bản cũ bị tắt. Docker và Kubernetes gửi tín hiệu **SIGTERM**, chờ một lúc (Kubernetes mặc định 30 giây), rồi **SIGKILL** không thương tiếc.

App không xử lý SIGTERM thì khách đang thanh toán dở sẽ bị cắt ngang. Trình tự đúng:

1. Đánh dấu **chưa sẵn sàng**, để `/health/ready` trả 503
2. **Đợi vài giây** cho load balancer kịp biết và ngừng gửi khách mới
3. Ngừng nhận kết nối mới: `server.close()`
4. Chờ request đang chạy xong
5. Đóng database, hàng đợi
6. Thoát với mã `0`

Quá hạn thì thoát với mã `1`, còn hơn là bị giết không kịp ghi log.

```js
process.on('SIGTERM', tat)
process.on('SIGINT', tat)   // Ctrl + C
```

Bước 2 hay bị quên. Không có nó, load balancer vẫn gửi khách tới cánh cửa vừa đóng.
@@task
Viết `taoTatEm({ server, dong, cho, han, thoat })`, trả về `{ sanSang, tat }`:

- `sanSang()`: `true` cho tới khi `tat` được gọi
- `tat()`: đợi `cho` mili giây, gọi `server.close(xong)` và chờ `xong`, rồi chạy **lần lượt** các hàm trong mảng `dong`, cuối cùng `thoat(0)`
- Một hàm trong `dong` lỗi thì vẫn chạy tiếp các hàm sau, và thoát với mã `1`
- Cả quá trình lâu hơn `han` mili giây thì gọi `thoat(1)` ngay
- Nhận tín hiệu hai lần thì chỉ tắt một lần. `thoat` chỉ được gọi **một** lần
@@starter
function taoTatEm({ server, dong, cho, han, thoat }) {
  return {
    sanSang: () => true,
    async tat() {
      server.close()
      for (const d of dong) await d()
      thoat(0)
    },
  }
}
@@solution
const ngu = (ms) => new Promise((ok) => setTimeout(ok, ms))

function taoTatEm({ server, dong, cho, han, thoat }) {
  let dangTat = null
  let daThoat = false
  const roiDi = (ma) => {
    if (daThoat) return
    daThoat = true
    thoat(ma)
  }

  async function chay() {
    const bom = setTimeout(() => roiDi(1), han)
    let ma = 0
    await ngu(cho)
    await new Promise((ok) => server.close(ok))
    for (const d of dong) {
      try {
        await d()
      } catch {
        ma = 1
      }
    }
    clearTimeout(bom)
    roiDi(ma)
  }

  return {
    sanSang: () => !dangTat,
    tat: () => (dangTat ??= chay()),
  }
}
@@tests
const bo = (them = {}) => { const vet = []; const thoat = fn((m) => { vet.push('thoát ' + m) }); const o = { server: { close: (xong) => { vet.push('close'); setTimeout(() => xong?.(), 5) } }, dong: [async () => { await delay(2); vet.push('db') }, async () => { vet.push('hàng đợi') }], cho: 10, han: 500, thoat, ...them }; return { ...taoTatEm(o), vet, thoat } }
test('Đúng trình tự', async () => { const b = bo(); await b.tat(); expect(b.vet).toEqual(['close', 'db', 'hàng đợi', 'thoát 0']) })
test('Báo chưa sẵn sàng ngay, trước khi đóng cửa', async () => { const b = bo({ cho: 30 }); expect(b.sanSang()).toBe(true); const p = b.tat(); expect(b.sanSang()).toBe(false); await delay(10); expect(b.vet, 'đang đợi load balancer').toEqual([]); await p })
test('Tín hiệu tới hai lần', async () => { const b = bo(); await Promise.all([b.tat(), b.tat()]); expect(b.vet.filter((v) => v === 'close').length).toBe(1); expect(b.thoat).toHaveBeenCalledTimes(1) })
test('Đóng một thứ lỗi thì vẫn đóng thứ sau', async () => { const sau = fn(); const b = bo({ dong: [async () => { throw new Error('x') }, sau] }); await b.tat(); expect(sau).toHaveBeenCalledTimes(1); expect(b.vet.at(-1)).toBe('thoát 1') })
test('Quá hạn thì thoát mã 1, một lần duy nhất', async () => { const b = bo({ han: 30, server: { close: (xong) => setTimeout(() => xong?.(), 60) } }); b.tat(); await delay(45); expect(b.vet).toEqual(['thoát 1']); await delay(50); expect(b.thoat).toHaveBeenCalledTimes(1) })
@@hints
- Cất Promise của lần tắt đầu tiên: tat: () => (dangTat ??= chay()). Lần gọi sau nhận lại chính nó.
- Biến server.close(callback) thành Promise: new Promise((ok) => server.close(ok)).
- Đặt setTimeout(() => roiDi(1), han) ngay từ đầu, và xóa nó khi xong.
- Hàm roiDi giữ cờ daThoat để thoat không bao giờ bị gọi lần hai.

@@lesson do-p95 | Trung bình là số nói dối | medium | 13
@@theory
99 request mất 50 ms, một request mất 10 giây. Trung bình là 149 ms, nghe ổn. Nhưng một người trong một trăm đã bỏ đi.

**Phân vị**: p95 = 300 ms nghĩa là 95% request nhanh bằng hoặc hơn 300 ms. Người ta theo dõi p50 (người dùng điển hình), p95 và p99 (người xui xẻo, thường là khách có nhiều dữ liệu nhất).

Cách tính *nearest-rank*: sắp tăng dần, lấy phần tử thứ `ceil(p / 100 * n)`.

Bốn tín hiệu vàng cần theo dõi: **độ trễ**, **lưu lượng**, **tỷ lệ lỗi**, **độ bão hòa** (CPU, RAM, hàng đợi đầy tới đâu).

Prometheus không giữ từng số đo, nó đếm theo **xô** (*histogram*): bao nhiêu request dưới 100 ms, bao nhiêu dưới 300 ms... Mỗi xô **cộng dồn** các xô nhỏ hơn. Nhờ vậy số liệu từ 20 máy cộng lại được, điều không làm được với p95 đã tính sẵn: **trung bình của các p95 không phải là p95**.
@@task
Viết:

- `phanVi(so, p)`: theo cách nearest-rank, không sửa mảng gốc. Mảng rỗng trả `null`
- `taoHistogram(moc)`: `moc` là mảng tăng dần như `[100, 300, 1000]`, có:
  - `ghi(ms)`
  - `xuat()`: các dòng theo định dạng Prometheus, ví dụ `do_tre_bucket{le="100"} 2`, xô cuối là `le="+Inf"`, rồi `do_tre_sum` và `do_tre_count`, nối bằng `\n`
@@starter
function phanVi(so, p) {
  return so.reduce((a, b) => a + b, 0) / so.length
}

function taoHistogram(moc) {
  return {
    ghi(ms) {},
    xuat: () => '',
  }
}
@@solution
function phanVi(so, p) {
  if (!so.length) return null
  const sap = so.toSorted((a, b) => a - b)
  return sap[Math.max(0, Math.ceil((p / 100) * sap.length) - 1)]
}

function taoHistogram(moc) {
  const dem = moc.map(() => 0)
  let tong = 0
  let so = 0
  return {
    ghi(ms) {
      moc.forEach((m, i) => {
        if (ms <= m) dem[i]++
      })
      tong += ms
      so++
    },
    xuat: () =>
      [
        ...moc.map((m, i) => `do_tre_bucket{le="${m}"} ${dem[i]}`),
        `do_tre_bucket{le="+Inf"} ${so}`,
        `do_tre_sum ${tong}`,
        `do_tre_count ${so}`,
      ].join('\n'),
  }
}
@@tests
test('p50, p95, p99', () => { const s = Array.from({ length: 100 }, (_, i) => i + 1); expect([50, 95, 99, 100].map((p) => phanVi(s, p))).toEqual([50, 95, 99, 100]) })
test('Sắp theo số, không theo chữ, không sửa mảng gốc', () => { const s = [100, 9, 20]; expect(phanVi(s, 50)).toBe(20); expect(s).toEqual([100, 9, 20]) })
test('Ít số đo', () => { expect(phanVi([7], 99)).toBe(7); expect(phanVi([], 95)).toBeNull() })
test('Xô cộng dồn', () => { const h = taoHistogram([100, 300]); [50, 100, 250, 5000].forEach((x) => h.ghi(x)); expect(h.xuat()).toBe('do_tre_bucket{le="100"} 2\ndo_tre_bucket{le="300"} 3\ndo_tre_bucket{le="+Inf"} 4\ndo_tre_sum 5400\ndo_tre_count 4') })
test('Chưa có số đo', () => { expect(taoHistogram([1]).xuat()).toBe('do_tre_bucket{le="1"} 0\ndo_tre_bucket{le="+Inf"} 0\ndo_tre_sum 0\ndo_tre_count 0') })
@@hints
- phanVi: sắp bằng toSorted((a, b) => a - b), vị trí là Math.ceil(p / 100 * n) - 1.
- ghi: một số đo tăng mọi xô có mốc lớn hơn hoặc bằng nó, không phải chỉ một xô.
- Xô +Inf luôn bằng tổng số lần ghi.

@@lesson do-canary | Canary: tự biết đường lùi | medium | 13
@@theory
Đưa bản mới cho 5% khách trước, nhìn số liệu, ổn thì tăng dần. Hỏng thì chỉ 5% bị ảnh hưởng. Đó là **canary**. Các cách khác:

- **Rolling**: thay dần từng máy. Mặc định của Kubernetes
- **Blue/green**: dựng cả môi trường mới rồi gạt công tắc. Lùi rất nhanh, tốn gấp đôi máy
- **Feature flag**: code đã lên nhưng tắt, bật cho từng nhóm. Tách *deploy* khỏi *release*

Máy có thể tự quyết định dựa trên số liệu. Chỗ tinh tế: phải so bản mới với **bản cũ cùng lúc**, không so với hôm qua. Nếu database đang chậm thì cả hai cùng xấu, không phải lỗi của bản mới.

Và phải đủ mẫu. 1 lỗi trong 3 request không nói lên điều gì.
@@task
Viết `quyetDinh({ cu, moi, phanTram })`, với `cu` và `moi` là `{ tong, loi, p95 }`:

- `moi.tong` dưới `100`: trả `{ viec: 'cho', phanTram }`
- Tỷ lệ lỗi của bản mới cao hơn bản cũ **quá 1 điểm phần trăm**, hoặc `p95` cao hơn **quá 20%**: trả `{ viec: 'lui', phanTram: 0, lyDo }`, với `lyDo` là `'lỗi'` hoặc `'chậm'`, xét lỗi trước
- Còn lại: tăng lên mức kế tiếp trong `5, 25, 50, 100`, trả `{ viec: 'tang', phanTram }`. Đang ở 100 thì trả `{ viec: 'xong', phanTram: 100 }`
@@starter
const MUC = [5, 25, 50, 100]

function quyetDinh({ cu, moi, phanTram }) {
  if (moi.loi > 0) return { viec: 'lui', phanTram: 0, lyDo: 'lỗi' }
  return { viec: 'tang', phanTram: 100 }
}
@@solution
const MUC = [5, 25, 50, 100]
const DU_MAU = 100

const tyLeLoi = ({ tong, loi }) => (tong ? loi / tong : 0)

function quyetDinh({ cu, moi, phanTram }) {
  if (moi.tong < DU_MAU) return { viec: 'cho', phanTram }
  if (tyLeLoi(moi) - tyLeLoi(cu) > 0.01) return { viec: 'lui', phanTram: 0, lyDo: 'lỗi' }
  if (moi.p95 > cu.p95 * 1.2) return { viec: 'lui', phanTram: 0, lyDo: 'chậm' }
  const tiep = MUC.find((m) => m > phanTram)
  return tiep ? { viec: 'tang', phanTram: tiep } : { viec: 'xong', phanTram: 100 }
}
@@tests
const cu = { tong: 9500, loi: 19, p95: 200 }
test('Chưa đủ mẫu thì chờ', () => { expect(quyetDinh({ cu, moi: { tong: 3, loi: 1, p95: 900 }, phanTram: 5 })).toEqual({ viec: 'cho', phanTram: 5 }) })
test('Ổn thì tăng dần', () => { const moi = { tong: 500, loi: 1, p95: 210 }; expect([5, 25, 50].map((p) => quyetDinh({ cu, moi, phanTram: p }).phanTram)).toEqual([25, 50, 100]); expect(quyetDinh({ cu, moi, phanTram: 100 })).toEqual({ viec: 'xong', phanTram: 100 }) })
test('Lỗi nhiều hơn thì lùi', () => { expect(quyetDinh({ cu, moi: { tong: 500, loi: 15, p95: 200 }, phanTram: 25 })).toEqual({ viec: 'lui', phanTram: 0, lyDo: 'lỗi' }) })
test('Chậm hơn hẳn thì lùi', () => { expect(quyetDinh({ cu, moi: { tong: 500, loi: 0, p95: 260 }, phanTram: 25 })).toEqual({ viec: 'lui', phanTram: 0, lyDo: 'chậm' }) })
test('Cả hai cùng xấu thì không đổ oan', () => { expect(quyetDinh({ cu: { tong: 9000, loi: 450, p95: 900 }, moi: { tong: 500, loi: 26, p95: 950 }, phanTram: 5 }).viec).toBe('tang') })
@@hints
- So tỷ lệ, không so số lượng: loi / tong. Hai bản có lượng khách rất khác nhau.
- Hiệu hai tỷ lệ lớn hơn 0.01 nghĩa là hơn 1 điểm phần trăm.
- Mức kế tiếp: MUC.find((m) => m > phanTram).

@@lesson do-iac | Terraform nghĩ gì khi chạy plan | hard | 17
@@theory
Bấm chuột trong bảng điều khiển cloud thì không ai nhớ đã bấm gì. **Infrastructure as Code** mô tả hạ tầng bằng file, đưa vào Git, review như code. Hai công cụ dùng chung ngôn ngữ HCL là **Terraform** và bản mã nguồn mở **OpenTofu**:

```text
resource "aws_s3_bucket" "anh" {
  bucket = "caycode-anh"
}
```

Ba thứ cần phân biệt:

- **Mong muốn**: file bạn viết
- **State**: những gì công cụ nhớ là nó đã tạo
- **Thực tế**: những gì đang có trên cloud. Lệch với state gọi là *drift*, thường do ai đó sửa bằng tay

`plan` so sánh rồi in kế hoạch: `+` tạo, `~` sửa tại chỗ, `-` xóa, `-/+` **xóa rồi tạo lại**. Cái cuối cùng nguy hiểm nhất: đổi `engine` của database là mất dữ liệu. Vì vậy phải đọc kỹ plan trước khi `apply`.

State chứa cả bí mật, và hai người cùng apply thì hỏng. Nên để state ở kho chung có **khóa**, không commit vào Git.
@@task
Viết `lapKeHoach(muon, dangCo, phaiTaoLai)`:

- `muon` và `dangCo` là object `{ ten: { thuocTinh: giaTri } }`
- `phaiTaoLai` là mảng tên các thuộc tính không sửa tại chỗ được
- Trả về mảng `{ ten, viec, doi }`, `viec` là `'+'`, `'~'`, `'-'`, `'-/+'`. `doi` là mảng tên thuộc tính khác nhau, sắp theo bảng chữ cái, với `+` và `-` thì là `[]`
- Giống hệt thì không có trong kết quả. Kết quả sắp theo `ten`
- Giá trị có thể là object hay mảng lồng nhau, so theo nội dung
@@starter
function lapKeHoach(muon, dangCo, phaiTaoLai = []) {
  const kq = []
  for (const ten in muon) {
    if (!dangCo[ten]) kq.push({ ten, viec: '+', doi: [] })
    else if (muon[ten] !== dangCo[ten]) kq.push({ ten, viec: '~', doi: [] })
  }
  return kq
}
@@solution
const giong = (a, b) => {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false
  const khoa = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...khoa].every((k) => giong(a[k], b[k]))
}

function lapKeHoach(muon, dangCo, phaiTaoLai = []) {
  const ten = [...new Set([...Object.keys(muon), ...Object.keys(dangCo)])].sort()
  return ten.flatMap((t) => {
    const moi = muon[t]
    const cu = dangCo[t]
    if (!cu) return { ten: t, viec: '+', doi: [] }
    if (!moi) return { ten: t, viec: '-', doi: [] }
    const doi = [...new Set([...Object.keys(moi), ...Object.keys(cu)])].filter((k) => !giong(moi[k], cu[k])).sort()
    if (!doi.length) return []
    return { ten: t, viec: doi.some((k) => phaiTaoLai.includes(k)) ? '-/+' : '~', doi }
  })
}
@@tests
test('Tạo mới và xóa', () => { expect(lapKeHoach({ kho: { ten: 'a' } }, { cu: { ten: 'b' } })).toEqual([{ ten: 'cu', viec: '-', doi: [] }, { ten: 'kho', viec: '+', doi: [] }]) })
test('Sửa tại chỗ, nói rõ đổi gì', () => { expect(lapKeHoach({ may: { ram: 2, cpu: 1, ten: 'x' } }, { may: { ram: 1, cpu: 2, ten: 'x' } })).toEqual([{ ten: 'may', viec: '~', doi: ['cpu', 'ram'] }]) })
test('Đổi thuộc tính nguy hiểm thì phải tạo lại', () => { expect(lapKeHoach({ db: { engine: 'pg', gb: 20 } }, { db: { engine: 'mysql', gb: 20 } }, ['engine'])).toEqual([{ ten: 'db', viec: '-/+', doi: ['engine'] }]) })
test('Giống nội dung thì không làm gì', () => { expect(lapKeHoach({ a: { the: { x: 1 }, ds: [1, 2] } }, { a: { ds: [1, 2], the: { x: 1 } } })).toEqual([]) })
test('Thêm và bỏ thuộc tính', () => { expect(lapKeHoach({ a: { x: 1 } }, { a: { y: 1 } })[0].doi).toEqual(['x', 'y']) })
test('Mảng khác thứ tự là khác', () => { expect(lapKeHoach({ a: { ds: [1, 2] } }, { a: { ds: [2, 1] } })[0].viec).toBe('~') })
@@hints
- Gom tên từ cả hai bên vào một Set, sắp xếp, rồi xét từng tên.
- Viết hàm so sánh sâu. Bạn đã làm ở bài "So sánh sâu bằng đệ quy".
- flatMap cho phép trả về [] khi không có thay đổi.

@@quiz do-5-quiz | Ôn tập
? SLO là 99,9% trong 30 ngày. Bạn được phép "hỏng" khoảng bao lâu?
- 7 giờ
+ 43 phút
- 4 phút
> 0,1% của 43.200 phút là 43,2 phút. Khoảng đó gọi là error budget.
? Đã dùng hết error budget giữa tháng thì đội nên làm gì?
- Hạ SLO xuống
+ Tạm dừng tính năng mới, ưu tiên độ ổn định
- Tắt cảnh báo
> Error budget biến cuộc cãi nhau giữa "nhanh" và "ổn định" thành một con số chung.
? Log, metric, trace. Muốn biết một request chậm ở service nào trong tám service thì xem gì?
- Metric
- Log của service đầu tiên
+ Trace
> Trace nối các chặng của cùng một request bằng một traceId. OpenTelemetry là chuẩn chung cho việc này.
? Vì sao liveness probe không nên kiểm tra database?
+ Database chậm sẽ làm mọi bản app bị khởi động lại cùng lúc
- Vì database không trả lời HTTP
- Vì tốn RAM
> Khởi động lại app không chữa được database, chỉ làm mất thêm người phục vụ.
? Postmortem "không đổ lỗi" nghĩa là gì?
- Không ghi tên ai vào báo cáo và không làm gì thêm
+ Tìm xem hệ thống nào đã cho phép lỗi đó xảy ra, rồi sửa hệ thống
- Chỉ viết khi mất tiền
> Nếu một người gõ nhầm mà sập được production, vấn đề là ở chỗ gõ nhầm được.
