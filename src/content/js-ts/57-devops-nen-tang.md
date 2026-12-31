@@unit do-1 | devops | Nền tảng vận hành | Trước khi có Docker | js
@@summary
DevOps bắt đầu từ những việc rất đời thường: cấu hình sai thì app phải báo ngay, log phải đọc được, phiên bản phải có nghĩa. Bạn viết các công cụ đó bằng JavaScript.
@@goals
- Kiểm tra biến môi trường ngay lúc khởi động
- Đọc log của nginx và tìm ra đường dẫn đang lỗi
- Hiểu semver, dấu ^ và dấu ~ trong package.json
- Biết các lệnh Linux và Git hay dùng khi có sự cố
@@guide
- Mở terminal và gõ thử mỗi lệnh bạn thấy trong phần lý thuyết. Trên Windows hãy cài WSL.
- Học Git bằng cách tự làm hỏng một repo nháp rồi sửa nó.
- DevOps là văn hóa: người viết code cũng lo việc code đó chạy ra sao. Công cụ đến sau.
@@project
Thuê hoặc xin một máy ảo Linux miễn phí. Tự đăng nhập bằng SSH key, cài Node, chạy một app Express và xem được nó từ điện thoại.
@@docs
- roadmap.sh: DevOps | https://roadmap.sh/devops
- The Twelve-Factor App | https://12factor.net/
- Pro Git | https://git-scm.com/book/en/v2

@@lesson do-env | Thiếu cấu hình thì đừng chạy | easy | 9
@@theory
Cấu hình thay đổi theo môi trường (địa chỉ database, khóa bí mật) phải nằm ở **biến môi trường**, không nằm trong code. Nhờ vậy cùng một bản build chạy được ở cả staging lẫn production.

```bash
export DATABASE_URL=postgres://...
node server.js
# hoặc: node --env-file=.env server.js
```

Lỗi hay gặp: quên một biến, app vẫn khởi động, đến 2 giờ sáng mới sập khi có người dùng tính năng đó. Nguyên tắc là **fail fast**: thiếu thì dừng ngay lúc khởi động, và báo **tất cả** những gì thiếu trong một lần.

Mọi biến môi trường đều là **chuỗi**. `Boolean('false')` là `true`, đây là nguồn của rất nhiều sự cố.

File `.env` không bao giờ được commit. Commit `.env.example` chỉ có tên biến.
@@task
Viết `docCauHinh(env)` trả về `{ url, cong, debug, moiTruong }`:

- `url` từ `DATABASE_URL`, bắt buộc
- `cong` từ `PORT`, là số, mặc định `3000`, phải là số nguyên từ 1 đến 65535
- `debug` từ `DEBUG`, là boolean: chỉ `'true'` và `'1'` là đúng
- `moiTruong` từ `NODE_ENV`, một trong `development`, `test`, `production`, mặc định `development`

Có lỗi thì ném **một** `Error` gộp mọi lỗi, nối bằng `; `:

- `Thiếu DATABASE_URL`
- `PORT không hợp lệ: abc`
- `NODE_ENV không hợp lệ: prod`
@@starter
function docCauHinh(env) {
  return {
    url: env.DATABASE_URL,
    cong: env.PORT || 3000,
    debug: Boolean(env.DEBUG),
    moiTruong: env.NODE_ENV,
  }
}

console.log(docCauHinh({ PORT: 'abc', DEBUG: 'false' }))
@@solution
const MOI_TRUONG = ['development', 'test', 'production']

function docCauHinh(env) {
  const loi = []
  if (!env.DATABASE_URL) loi.push('Thiếu DATABASE_URL')

  const cong = Number(env.PORT ?? 3000)
  if (!Number.isInteger(cong) || cong < 1 || cong > 65535) loi.push(`PORT không hợp lệ: ${env.PORT}`)

  const moiTruong = env.NODE_ENV ?? 'development'
  if (!MOI_TRUONG.includes(moiTruong)) loi.push(`NODE_ENV không hợp lệ: ${moiTruong}`)

  if (loi.length) throw new Error(loi.join('; '))
  return { url: env.DATABASE_URL, cong, debug: ['true', '1'].includes(env.DEBUG), moiTruong }
}
@@tests
const ok = { DATABASE_URL: 'pg://a' }
test('Giá trị mặc định', () => { expect(docCauHinh(ok)).toEqual({ url: 'pg://a', cong: 3000, debug: false, moiTruong: 'development' }) })
test('Đổi chuỗi sang đúng kiểu', () => { expect(docCauHinh({ ...ok, PORT: '8080', DEBUG: '1', NODE_ENV: 'production' })).toEqual({ url: 'pg://a', cong: 8080, debug: true, moiTruong: 'production' }) })
test("DEBUG='false' phải là false", () => { expect(docCauHinh({ ...ok, DEBUG: 'false' }).debug).toBe(false) })
test('Thiếu biến bắt buộc', () => { expect(() => docCauHinh({})).toThrow('Thiếu DATABASE_URL') })
test('Cổng sai', () => { for (const p of ['abc', '0', '70000', '80.5']) expect(() => docCauHinh({ ...ok, PORT: p })).toThrow('PORT không hợp lệ: ' + p) })
test('Báo mọi lỗi trong một lần', () => { expect(() => docCauHinh({ PORT: 'x', NODE_ENV: 'prod' })).toThrow('Thiếu DATABASE_URL; PORT không hợp lệ: x; NODE_ENV không hợp lệ: prod') })
@@hints
- Gom lỗi vào một mảng, cuối hàm mới ném nếu mảng có phần tử.
- Number('abc') là NaN, và Number.isInteger(NaN) là false.
- debug: ['true', '1'].includes(env.DEBUG).

@@lesson do-log | Đọc log tìm thủ phạm | medium | 13
@@theory
Khách báo "web chậm". Việc đầu tiên là đọc log. Trên máy chủ Linux:

```bash
tail -f access.log                     # xem log đang chảy
grep ' 500 ' access.log | wc -l        # đếm lỗi 500
awk '{print $7}' access.log | sort | uniq -c | sort -rn | head   # đường dẫn hay gọi nhất
ss -ltnp                               # cổng nào đang mở, ai mở
df -h && free -h                       # hết đĩa, hết RAM?
journalctl -u api --since '10 min ago' # log của service
```

Dòng log của nginx trông như sau, phần cuối là số giây xử lý:

```text
1.2.3.4 - - [31/Dec/2026:09:00:01 +0700] "GET /api/sach?trang=2 HTTP/1.1" 200 512 0.042
```

Khi thống kê, bỏ phần `?...` để gom các lời gọi cùng một đường dẫn.

Trong ứng dụng mới, hãy ghi log dạng **JSON mỗi dòng một object**, có `requestId`. Máy đọc được thì mới tìm kiếm và vẽ biểu đồ được.
@@task
Viết `phanTich(log)` nhận cả đoạn log, trả về mảng `{ duong, soLan, loi, cham }`:

- Gom theo phương thức và đường dẫn đã bỏ query, ví dụ `GET /api/sach`
- `loi`: số lần có mã từ 500 trở lên
- `cham`: thời gian lâu nhất, đổi ra mili giây, làm tròn
- Sắp xếp nhiều lỗi nhất trước, bằng nhau thì `cham` lớn hơn trước
- Bỏ qua dòng không đúng dạng
@@starter
function phanTich(log) {
  const dong = log.split('\n')
  return []
}

const mau = `1.2.3.4 - - [31/Dec/2026:09:00:01 +0700] "GET /api/sach?trang=2 HTTP/1.1" 200 512 0.042
5.6.7.8 - - [31/Dec/2026:09:00:02 +0700] "POST /api/don HTTP/1.1" 500 87 1.210`
console.log(phanTich(mau))
@@solution
const MAU = /"(\w+) ([^\s?"]+)[^"]*" (\d{3}) \d+ ([\d.]+)\s*$/

function phanTich(log) {
  const gom = new Map()
  for (const dong of log.split('\n')) {
    const m = dong.match(MAU)
    if (!m) continue
    const [, phuongThuc, url, ma, giay] = m
    const duong = `${phuongThuc} ${url}`
    const cu = gom.get(duong) ?? { duong, soLan: 0, loi: 0, cham: 0 }
    gom.set(duong, {
      duong,
      soLan: cu.soLan + 1,
      loi: cu.loi + (Number(ma) >= 500 ? 1 : 0),
      cham: Math.max(cu.cham, Math.round(Number(giay) * 1000)),
    })
  }
  return [...gom.values()].sort((a, b) => b.loi - a.loi || b.cham - a.cham)
}
@@tests
const d = (viec, ma, s) => `1.2.3.4 - - [31/Dec/2026:09:00:01 +0700] "${viec} HTTP/1.1" ${ma} 512 ${s}`
test('Một dòng', () => { expect(phanTich(d('GET /a', 200, '0.042'))).toEqual([{ duong: 'GET /a', soLan: 1, loi: 0, cham: 42 }]) })
test('Gom theo đường dẫn, bỏ query', () => { const r = phanTich([d('GET /s?trang=1', 200, '0.010'), d('GET /s?trang=2', 200, '0.300'), d('POST /s', 201, '0.020')].join('\n')); expect(r.map((x) => [x.duong, x.soLan, x.cham])).toEqual([['GET /s', 2, 300], ['POST /s', 1, 20]]) })
test('Nhiều lỗi đứng trước', () => { const r = phanTich([d('GET /cham', 200, '9.000'), d('GET /hong', 502, '0.001'), d('GET /hong', 500, '0.002')].join('\n')); expect(r[0]).toEqual({ duong: 'GET /hong', soLan: 2, loi: 2, cham: 2 }) })
test('404 không phải lỗi server', () => { expect(phanTich(d('GET /x', 404, '0.001'))[0].loi).toBe(0) })
test('Bỏ qua dòng rác', () => { expect(phanTich('xin chào\n\n' + d('GET /a', 200, '0.1') + '\n').length).toBe(1) })
@@hints
- Một regex có bốn nhóm: phương thức, đường dẫn (dừng ở dấu ?), mã, số giây.
- Gom bằng Map, khóa là "GET /api/sach".
- Sắp xếp hai tiêu chí: b.loi - a.loi || b.cham - a.cham.

@@lesson do-semver | Phiên bản có nghĩa | medium | 13
@@theory
Semver có dạng `MAJOR.MINOR.PATCH`:

- **PATCH** `1.4.2 → 1.4.3`: sửa lỗi, không đổi cách dùng
- **MINOR** `1.4.2 → 1.5.0`: thêm tính năng, code cũ vẫn chạy
- **MAJOR** `1.4.2 → 2.0.0`: có thay đổi **phá vỡ** code cũ

Trong `package.json`:

- `^1.4.2` nhận mọi bản từ `1.4.2` tới dưới `2.0.0`
- `~1.4.2` nhận từ `1.4.2` tới dưới `1.5.0`
- `1.4.2` chỉ nhận đúng bản đó

Với bản `0.x`, chữ số giữa được coi như MAJOR: `^0.3.1` chỉ nhận tới dưới `0.4.0`.

**Vì sao cần lockfile?** `^` cho phép bản mới tự lọt vào. `package-lock.json` ghi chính xác bản nào đã cài, và `npm ci` trong CI cài đúng như vậy. Khi một gói bị chiếm quyền và phát hành bản độc, lockfile là thứ giữ bạn an toàn tới khi bạn chủ động cập nhật. 

npm còn có tùy chọn `min-release-age` để không cài những bản vừa ra lò.
@@task
Viết:

- `tangPhienBan(v, commit)`: nhận phiên bản và mảng thông điệp commit theo Conventional Commits. Có commit chứa `!:` hoặc `BREAKING CHANGE` thì tăng MAJOR, có `feat` thì tăng MINOR, có `fix` thì tăng PATCH, còn lại giữ nguyên. Lấy mức cao nhất
- `hopLe(v, khoang)`: `true` nếu bản `v` nằm trong khoảng dạng `^`, `~` hoặc chính xác
@@starter
function tangPhienBan(v, commit) {
  return v
}

function hopLe(v, khoang) {
  return v === khoang
}

console.log(tangPhienBan('1.4.2', ['feat: thêm giỏ hàng', 'fix(api): sai tổng tiền']))
@@solution
const tach = (v) => v.split('.').map(Number)

function tangPhienBan(v, commit) {
  const [lon, vua, nho] = tach(v)
  const co = (mau) => commit.some((c) => mau.test(c))
  if (co(/^\w+(\(.+?\))?!:|BREAKING CHANGE/m)) return `${lon + 1}.0.0`
  if (co(/^feat(\(.+?\))?:/)) return `${lon}.${vua + 1}.0`
  if (co(/^fix(\(.+?\))?:/)) return `${lon}.${vua}.${nho + 1}`
  return v
}

const soSanh = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

function hopLe(v, khoang) {
  const kieu = /^[\^~]/.test(khoang) ? khoang[0] : ''
  const day = tach(khoang.slice(kieu.length))
  const ban = tach(v)
  if (!kieu) return soSanh(ban, day) === 0
  const [lon, vua, nho] = day
  const tran = kieu === '~' ? [lon, vua + 1, 0]
    : lon > 0 ? [lon + 1, 0, 0]
    : vua > 0 ? [0, vua + 1, 0]
    : [0, 0, nho + 1]
  return soSanh(ban, day) >= 0 && soSanh(ban, tran) < 0
}
@@tests
test('fix, feat, phá vỡ', () => { expect(tangPhienBan('1.4.2', ['fix: a'])).toBe('1.4.3'); expect(tangPhienBan('1.4.2', ['fix: a', 'feat(gio): b'])).toBe('1.5.0'); expect(tangPhienBan('1.4.2', ['feat(api)!: đổi tên trường'])).toBe('2.0.0') })
test('BREAKING CHANGE trong phần thân', () => { expect(tangPhienBan('1.9.9', ['feat: x\n\nBREAKING CHANGE: bỏ v1'])).toBe('2.0.0') })
test('Chỉ sửa tài liệu thì giữ nguyên', () => { expect(tangPhienBan('1.4.2', ['docs: sửa chính tả', 'chore: feat gì đó'])).toBe('1.4.2') })
test('Dấu ^', () => { expect(['1.4.2', '1.10.0', '2.0.0', '1.4.1'].map((v) => hopLe(v, '^1.4.2'))).toEqual([true, true, false, false]) })
test('Dấu ~', () => { expect(['1.4.9', '1.5.0'].map((v) => hopLe(v, '~1.4.2'))).toEqual([true, false]) })
test('^ với bản 0.x', () => { expect(['0.3.9', '0.4.0'].map((v) => hopLe(v, '^0.3.1'))).toEqual([true, false]); expect(['0.0.3', '0.0.4'].map((v) => hopLe(v, '^0.0.3'))).toEqual([true, false]) })
test('Chính xác', () => { expect(hopLe('1.4.2', '1.4.2')).toBe(true); expect(hopLe('1.4.3', '1.4.2')).toBe(false) })
@@hints
- Kiểm tra theo thứ tự từ mức cao nhất. Gặp mức nào trước thì trả về luôn.
- So sánh từng số, đừng so chuỗi: '1.10.0' < '1.4.2' nếu so như chữ.
- hopLe: tính bản thấp nhất và "trần" không được chạm tới, rồi kiểm tra v nằm giữa.

@@quiz do-1-quiz | Linux, Git và DevOps
? Bạn lỡ commit file `.env` có mật khẩu và đã push. Việc đầu tiên cần làm?
- Xóa file rồi commit lại
- Đổi repo sang private
+ Đổi ngay mật khẩu và khóa trong file đó
> Khi đã push thì coi như đã lộ. Xóa khỏi lịch sử Git làm sau cũng được, nhưng khóa cũ phải hết hiệu lực trước.
? `git revert` khác `git reset --hard` ở điểm nào?
+ revert tạo commit mới đảo ngược thay đổi, lịch sử giữ nguyên
- revert chỉ dùng được trên máy mình
- Hai lệnh như nhau
> Trên nhánh dùng chung hãy dùng revert. reset viết lại lịch sử và làm khổ người khác.
? Khi nào không nên `rebase`?
- Khi nhánh có nhiều hơn năm commit
+ Khi nhánh đó đã có người khác cùng làm trên đó
- Khi chưa từng push
> Rebase tạo commit mới thay commit cũ, người đang giữ bản cũ sẽ bị xung đột.
? Cổng 3000 báo `EADDRINUSE`. Lệnh nào giúp tìm chương trình đang giữ cổng trên Linux?
- df -h
+ ss -ltnp
- tail -f 3000
> ss liệt kê các cổng đang mở, cờ -p hiện tên tiến trình.
? Bốn chỉ số DORA đo điều gì?
- Số dòng code mỗi người viết
- Dung lượng máy chủ
+ Tốc độ và độ ổn định của việc đưa code ra production
> Gồm tần suất triển khai, thời gian từ commit tới production, tỷ lệ triển khai gây lỗi và thời gian khôi phục.
? File script chạy báo `Permission denied`. Sửa thế nào?
+ chmod +x script.sh
- chown root script.sh
- sudo rm script.sh
> Thiếu quyền thực thi. chmod +x thêm quyền x cho file.
