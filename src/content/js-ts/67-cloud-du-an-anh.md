@@unit da-anh | cloud | Dự án thực tế | Dịch vụ xử lý ảnh | js
@@summary
Người dùng tải ảnh lên, hệ thống tự tạo các cỡ nhỏ, đếm hạn mức và báo khi xong. Đây là kiến trúc serverless hướng sự kiện bạn sẽ gặp ở rất nhiều công ty.
@@brief
- Cấp link tải lên có kiểm tra loại file, dung lượng và hạn mức
- Có ảnh mới là tự tạo ba cỡ, không ai phải bấm gì
- Sự kiện tới hai lần cũng chỉ xử lý một lần
- Ảnh hỏng không làm kẹt những ảnh khác
- Trạng thái từng ảnh xem được, file cũ tự dọn
@@goals
- Nối nhiều hàm nhỏ bằng sự kiện thay vì gọi nhau trực tiếp
- Áp dụng idempotency và hạn mức vào một luồng thật
- Giải thích được kiến trúc này trong buổi phỏng vấn
@@guide
- Mọi dịch vụ cloud được đưa vào qua tham số dv, nên code của bạn gần như giữ nguyên khi chạy thật.
- Vẽ sơ đồ trước: trình duyệt, API, kho file, sự kiện, hàm xử lý, database.
- Mỗi bước giữ code của bước trước và viết thêm.
@@project
Dựng thật trên AWS bằng SST hoặc SAM: S3, Lambda với thư viện sharp, DynamoDB. Tất cả nằm trong hạn mức miễn phí nếu ít người dùng.
@@docs
- AWS: Process S3 events with Lambda | https://docs.aws.amazon.com/lambda/latest/dg/with-s3.html
- S3: Event message structure | https://docs.aws.amazon.com/AmazonS3/latest/userguide/notification-content-structure.html

@@lesson an-xin | Bước 1: xin link tải lên | medium | 14
@@theory
Trình duyệt không được cầm khóa của kho file. Nó xin một link có hạn, rồi tải thẳng lên (xem lại bài "Link tải có hạn").

Kiểm tra **trước khi** cấp link:

- Loại file nằm trong danh sách cho phép. Đừng cho `image/svg+xml`: SVG chứa được mã JavaScript
- Dung lượng hợp lý
- **Tên file do bạn đặt**, không dùng tên người dùng gửi. `../../index.html` hay một tên trùng có thể ghi đè file khác

Tham số `dv` gom các dịch vụ:

- `dv.db`: `doc(id)`, `ghi(id, duLieu)` (gộp vào dữ liệu cũ), `demCua(nguoi)` trả về số ảnh của người đó
- `dv.kho`: `kyLink(khoa, { loai, toiDa })`, và ở bước sau có `lay(khoa)`, `luu(khoa, byte)`, `xoa(khoa)`
- `dv.maMoi()`: trả về một mã ngẫu nhiên
@@task
Viết `taoDichVu(dv)` có `xinLink({ nguoi, loai, kb })`:

- `loai` phải là `image/jpeg`, `image/png` hoặc `image/webp`, không thì ném `Loại file không hỗ trợ`
- `kb` lớn hơn `5120` thì ném `Ảnh tối đa 5 MB`
- Người đã có `50` ảnh thì ném `Đã đủ 50 ảnh`
- Tạo `id` từ `dv.maMoi()`, khóa file là `goc/<nguoi>/<id>`
- Ghi vào db `{ nguoi, trangThai: 'cho-tai' }`
- Trả về `{ id, url }`, `url` lấy từ `dv.kho.kyLink(khoa, { loai, toiDa: kb })`
@@starter
function taoDichVu(dv) {
  return {
    async xinLink({ nguoi, loai, kb }) {
      return { id: '', url: '' }
    },
  }
}
@@solution
const LOAI = new Set(['image/jpeg', 'image/png', 'image/webp'])
const KB_TOI_DA = 5120
const ANH_TOI_DA = 50
const khoaGoc = (nguoi, id) => `goc/${nguoi}/${id}`

function taoDichVu(dv) {
  return {
    async xinLink({ nguoi, loai, kb }) {
      if (!LOAI.has(loai)) throw new Error('Loại file không hỗ trợ')
      if (kb > KB_TOI_DA) throw new Error('Ảnh tối đa 5 MB')
      if ((await dv.db.demCua(nguoi)) >= ANH_TOI_DA) throw new Error('Đã đủ 50 ảnh')
      const id = dv.maMoi()
      await dv.db.ghi(id, { nguoi, trangThai: 'cho-tai' })
      return { id, url: await dv.kho.kyLink(khoaGoc(nguoi, id), { loai, toiDa: kb }) }
    },
  }
}
@@tests
const moi = () => {
  const db = new Map(), file = new Map(); let n = 0
  const dv = {
    db: { doc: async (id) => db.has(id) ? { ...db.get(id) } : null, ghi: async (id, d) => void db.set(id, { ...db.get(id), ...d }), demCua: async (ng) => [...db.values()].filter((x) => x.nguoi === ng).length, tatCa: async () => [...db].map(([id, d]) => ({ id, ...d })), doiNeu: async (id, cu, toi) => { const d = db.get(id); if (!d || !cu.includes(d.trangThai)) return false; db.set(id, { ...d, trangThai: toi }); return true } },
    kho: { kyLink: fn(async (k) => 'https://kho/' + k), lay: fn(async (k) => { if (!file.has(k)) throw new Error('không có ' + k); return file.get(k) }), luu: fn(async (k, b) => void file.set(k, b)), xoa: fn(async (k) => void file.delete(k)) },
    maMoi: () => 'm' + ++n,
    thuNho: fn(async (b, rong) => { if (b === 'hỏng') throw new Error('không phải ảnh'); await delay(1); return b + '@' + rong }),
    bao: fn(async () => {}),
    gio: () => dv.bayGio, bayGio: 0,
  }
  return { dv, db, file, s: taoDichVu(dv) }
}
const xin = (s, o = {}) => s.xinLink({ nguoi: 'an', loai: 'image/png', kb: 900, ...o })
test('Cấp link và ghi trạng thái', async () => { const { s, db, dv } = moi(); expect(await xin(s)).toEqual({ id: 'm1', url: 'https://kho/goc/an/m1' }); expect(db.get('m1')).toMatchObject({ nguoi: 'an', trangThai: 'cho-tai' }); expect(dv.kho.kyLink).toHaveBeenCalledWith('goc/an/m1', { loai: 'image/png', toiDa: 900 }) })
test('Chặn file lạ và file to', async () => { const { s, db } = moi(); await expect(xin(s, { loai: 'image/svg+xml' })).rejects.toThrow('Loại file không hỗ trợ'); await expect(xin(s, { kb: 5121 })).rejects.toThrow('Ảnh tối đa 5 MB'); expect(db.size).toBe(0) })
test('Hạn mức tính riêng từng người', async () => { const { s, db } = moi(); for (let i = 0; i < 50; i++) db.set('x' + i, { nguoi: 'an' }); await expect(xin(s)).rejects.toThrow('Đã đủ 50 ảnh'); expect((await xin(s, { nguoi: 'binh' })).url).toContain('goc/binh/') })
@@hints
- Kiểm tra hết điều kiện rồi mới tạo id và ghi db.
- Dùng Set cho các loại file được phép.
- Khóa file ghép từ nguoi và id: goc/an/m1.

@@lesson an-su-kien | Bước 2: ảnh lên là tự chạy | medium | 15
@@theory
Khi file xuất hiện, kho **tự gọi** hàm của bạn. Không ai phải báo "tôi tải xong rồi", và trình duyệt tắt giữa chừng cũng không sao.

Sự kiện của S3 có dạng:

```js
{ Records: [{ s3: { object: { key: 'goc/an/m1' } } }] }
```

Cái bẫy có thật: `key` đã được **mã hóa kiểu URL**, dấu cách thành dấu `+`. Người dùng tên `an nguyen` sẽ có khóa `goc/an+nguyen/m1`. Quên giải mã thì tìm không thấy file, và chỉ hỏng với một số người, rất khó dò.

```js
decodeURIComponent(key.replaceAll('+', ' '))
```

Cái bẫy thứ hai đắt tiền: hàm ghi kết quả vào **cùng kho**, kho lại phát sự kiện, hàm lại chạy, và cứ thế mãi mãi. Phải bỏ qua mọi thứ nằm ngoài `goc/`.
@@task
Thêm `khiCoAnh(suKien)`:

- Với mỗi bản ghi, giải mã khóa. Khóa không bắt đầu bằng `goc/` thì bỏ qua
- Đọc file bằng `dv.kho.lay(khoa)`, tạo ba cỡ rộng `160`, `640`, `1280` bằng `dv.thuNho(byte, rong)`, chạy **song song**
- Lưu vào `nho/<nguoi>/<id>-<rong>.webp`
- Ghi db `{ trangThai: 'xong', co: [160, 640, 1280] }`
@@solution
const LOAI = new Set(['image/jpeg', 'image/png', 'image/webp'])
const KB_TOI_DA = 5120
const ANH_TOI_DA = 50
const khoaGoc = (nguoi, id) => `goc/${nguoi}/${id}`
const khoaNho = (nguoi, id, rong) => `nho/${nguoi}/${id}-${rong}.webp`
const CO = [160, 640, 1280]

const docKhoa = (suKien) =>
  suKien.Records
    .map((r) => decodeURIComponent(r.s3.object.key.replaceAll('+', ' ')))
    .filter((k) => k.startsWith('goc/'))

function taoDichVu(dv) {
  async function xuLy(khoa) {
    const [, nguoi, id] = khoa.split('/')
    const goc = await dv.kho.lay(khoa)
    await Promise.all(CO.map(async (rong) => {
      await dv.kho.luu(khoaNho(nguoi, id, rong), await dv.thuNho(goc, rong))
    }))
    await dv.db.ghi(id, { trangThai: 'xong', co: CO })
  }

  return {
    async xinLink({ nguoi, loai, kb }) {
      if (!LOAI.has(loai)) throw new Error('Loại file không hỗ trợ')
      if (kb > KB_TOI_DA) throw new Error('Ảnh tối đa 5 MB')
      if ((await dv.db.demCua(nguoi)) >= ANH_TOI_DA) throw new Error('Đã đủ 50 ảnh')
      const id = dv.maMoi()
      await dv.db.ghi(id, { nguoi, trangThai: 'cho-tai' })
      return { id, url: await dv.kho.kyLink(khoaGoc(nguoi, id), { loai, toiDa: kb }) }
    },

    async khiCoAnh(suKien) {
      for (const khoa of docKhoa(suKien)) await xuLy(khoa)
    },
  }
}
@@tests
const sk = (...k) => ({ Records: k.map((key) => ({ s3: { object: { key } } })) })
const tai = async (m, nguoi = 'an', byte = 'ảnh') => { const { id } = await xin(m.s, { nguoi }); m.file.set(`goc/${nguoi}/${id}`, byte); return id }
test('Tạo ba cỡ', async () => { const m = moi(); const id = await tai(m); await m.s.khiCoAnh(sk('goc/an/' + id)); expect([...m.file.keys()].filter((k) => k.startsWith('nho/')).toSorted()).toEqual(['nho/an/m1-1280.webp', 'nho/an/m1-160.webp', 'nho/an/m1-640.webp']); expect(m.file.get('nho/an/m1-640.webp')).toBe('ảnh@640') })
test('Cập nhật trạng thái', async () => { const m = moi(); const id = await tai(m); await m.s.khiCoAnh(sk('goc/an/' + id)); expect(m.db.get(id)).toMatchObject({ nguoi: 'an', trangThai: 'xong', co: [160, 640, 1280] }) })
test('Tên có dấu cách và tiếng Việt', async () => { const m = moi(); const id = await tai(m, 'an nguyễn'); await m.s.khiCoAnh(sk('goc/' + encodeURIComponent('an nguyễn').replaceAll('%20', '+') + '/' + id)); expect(m.db.get(id).trangThai).toBe('xong'); expect(m.file.has(`nho/an nguyễn/${id}-160.webp`)).toBe(true) })
test('Không tự gọi mình mãi mãi', async () => { const m = moi(); await m.s.khiCoAnh(sk('nho/an/m1-160.webp', 'khac.txt')); expect(m.dv.thuNho).toHaveBeenCalledTimes(0); expect(m.dv.kho.lay).toHaveBeenCalledTimes(0) })
@@hints
- Viết hàm docKhoa(suKien): lấy key, thay + bằng dấu cách, decodeURIComponent, lọc goc/.
- Tách khóa bằng split('/') để có nguoi và id.
- Promise.all(CO.map(async (rong) => ...)) để tạo ba cỡ cùng lúc.

@@lesson an-mot-lan | Bước 3: hai lần cũng như một | hard | 16
@@theory
Sự kiện có thể tới **hai lần**, và hai lần đó có thể chạy **cùng lúc** trên hai máy. Kiểm tra `trangThai === 'xong'` không đủ: cả hai cùng đọc thấy "chưa xong" rồi cùng làm.

Cần một thao tác **nguyên tử**: "đổi từ `cho-tai` sang `dang-xu-ly`, và cho tôi biết có đổi được không". Database nào cũng có:

```sql
UPDATE anh SET trang_thai = 'dang-xu-ly'
WHERE id = $1 AND trang_thai = 'cho-tai'   -- đổi được 1 dòng hay 0 dòng?
```

DynamoDB gọi là *conditional write*. Ở đây là `dv.db.doiNeu(id, cu, moi)`: trả về `true` nếu trạng thái đang là một trong mảng `cu` và đã đổi sang `moi`, ngược lại `false`.

Xử lý lỗi thì phải **trả lại** trạng thái, nếu không ảnh sẽ kẹt mãi ở `dang-xu-ly`.
@@task
Sửa `khiCoAnh` để mỗi ảnh chỉ được xử lý một lần:

- Trước khi làm, gọi `dv.db.doiNeu(id, ['cho-tai', 'loi'], 'dang-xu-ly')`. Trả về `false` thì bỏ qua ảnh đó
- Xử lý lỗi thì ghi `{ trangThai: 'loi', lyDo: <message> }` rồi ném tiếp lỗi
- Làm lại thành công thì `lyDo` là `null`
@@solution
const LOAI = new Set(['image/jpeg', 'image/png', 'image/webp'])
const KB_TOI_DA = 5120
const ANH_TOI_DA = 50
const khoaGoc = (nguoi, id) => `goc/${nguoi}/${id}`
const khoaNho = (nguoi, id, rong) => `nho/${nguoi}/${id}-${rong}.webp`
const CO = [160, 640, 1280]

const docKhoa = (suKien) =>
  suKien.Records
    .map((r) => decodeURIComponent(r.s3.object.key.replaceAll('+', ' ')))
    .filter((k) => k.startsWith('goc/'))

function taoDichVu(dv) {
  async function xuLy(khoa) {
    const [, nguoi, id] = khoa.split('/')
    const goc = await dv.kho.lay(khoa)
    await Promise.all(CO.map(async (rong) => {
      await dv.kho.luu(khoaNho(nguoi, id, rong), await dv.thuNho(goc, rong))
    }))
    await dv.db.ghi(id, { trangThai: 'xong', co: CO })
  }

  async function xuLyMotLan(khoa) {
    const id = khoa.split('/')[2]
    if (!(await dv.db.doiNeu(id, ['cho-tai', 'loi'], 'dang-xu-ly'))) return
    try {
      await xuLy(khoa)
      await dv.db.ghi(id, { lyDo: null })
    } catch (loi) {
      await dv.db.ghi(id, { trangThai: 'loi', lyDo: loi.message })
      throw loi
    }
  }

  return {
    async xinLink({ nguoi, loai, kb }) {
      if (!LOAI.has(loai)) throw new Error('Loại file không hỗ trợ')
      if (kb > KB_TOI_DA) throw new Error('Ảnh tối đa 5 MB')
      if ((await dv.db.demCua(nguoi)) >= ANH_TOI_DA) throw new Error('Đã đủ 50 ảnh')
      const id = dv.maMoi()
      await dv.db.ghi(id, { nguoi, trangThai: 'cho-tai' })
      return { id, url: await dv.kho.kyLink(khoaGoc(nguoi, id), { loai, toiDa: kb }) }
    },

    async khiCoAnh(suKien) {
      for (const khoa of docKhoa(suKien)) await xuLyMotLan(khoa)
    },
  }
}
@@tests
test('Sự kiện tới hai lần', async () => { const m = moi(); const id = await tai(m); await m.s.khiCoAnh(sk('goc/an/' + id)); await m.s.khiCoAnh(sk('goc/an/' + id)); expect(m.dv.thuNho).toHaveBeenCalledTimes(3) })
test('Hai máy nhận cùng lúc', async () => { const m = moi(); const id = await tai(m); await Promise.all([m.s.khiCoAnh(sk('goc/an/' + id)), m.s.khiCoAnh(sk('goc/an/' + id))]); expect(m.dv.thuNho).toHaveBeenCalledTimes(3) })
test('Lỗi thì ghi lại lý do và báo ra ngoài', async () => { const m = moi(); const id = await tai(m, 'an', 'hỏng'); await expect(m.s.khiCoAnh(sk('goc/an/' + id))).rejects.toThrow('không phải ảnh'); expect(m.db.get(id)).toMatchObject({ trangThai: 'loi', lyDo: 'không phải ảnh' }) })
test('Ảnh lỗi được thử lại', async () => { const m = moi(); const id = await tai(m, 'an', 'hỏng'); await m.s.khiCoAnh(sk('goc/an/' + id)).catch(() => {}); m.file.set('goc/an/' + id, 'ảnh'); await m.s.khiCoAnh(sk('goc/an/' + id)); expect(m.db.get(id)).toMatchObject({ trangThai: 'xong', lyDo: null }) })
@@hints
- Bọc hàm xử lý cũ trong một hàm mới: giành quyền trước, làm sau, lỗi thì ghi trạng thái loi.
- doiNeu trả về false nghĩa là người khác đang làm hoặc đã làm xong.

@@lesson an-lo | Bước 4: một ảnh hỏng không kéo theo cả lô | hard | 15
@@theory
Sự kiện giờ đi qua **hàng đợi** để chịu được lúc 10.000 ảnh tới cùng lúc. Mỗi tin trong lô có `messageId` và `body` là chuỗi JSON chứa sự kiện S3.

Như bài "Hàng đợi", bạn trả về danh sách tin hỏng để chỉ chúng quay lại. Hàng đợi tự đưa tin hỏng nhiều lần vào DLQ, bạn không phải viết phần đó.

Ảnh xong thì **báo** cho phần còn lại của hệ thống bằng `dv.bao(suKien, duLieu)`. Ai cần thì nghe: giao diện cập nhật, email, thống kê. Hàm xử lý ảnh không cần biết họ là ai.

Báo tin lỗi thì sao? Ảnh đã xong rồi, đừng vì thế mà xử lý lại từ đầu.
@@task
Thêm `xuLyLo(lo)`:

- `lo.Records` là mảng `{ messageId, body }`. Các tin xử lý song song
- Tin hỏng thì có trong kết quả `{ batchItemFailures: [{ itemIdentifier }] }`

Và mỗi ảnh xử lý **thành công** thì gọi `dv.bao('anh.xong', { id, nguoi })` đúng một lần. `dv.bao` lỗi thì bỏ qua.
@@solution
const LOAI = new Set(['image/jpeg', 'image/png', 'image/webp'])
const KB_TOI_DA = 5120
const ANH_TOI_DA = 50
const khoaGoc = (nguoi, id) => `goc/${nguoi}/${id}`
const khoaNho = (nguoi, id, rong) => `nho/${nguoi}/${id}-${rong}.webp`
const CO = [160, 640, 1280]

const docKhoa = (suKien) =>
  suKien.Records
    .map((r) => decodeURIComponent(r.s3.object.key.replaceAll('+', ' ')))
    .filter((k) => k.startsWith('goc/'))

function taoDichVu(dv) {
  async function xuLy(khoa) {
    const [, nguoi, id] = khoa.split('/')
    const goc = await dv.kho.lay(khoa)
    await Promise.all(CO.map(async (rong) => {
      await dv.kho.luu(khoaNho(nguoi, id, rong), await dv.thuNho(goc, rong))
    }))
    await dv.db.ghi(id, { trangThai: 'xong', co: CO })
  }

  async function xuLyMotLan(khoa) {
    const [, nguoi, id] = khoa.split('/')
    if (!(await dv.db.doiNeu(id, ['cho-tai', 'loi'], 'dang-xu-ly'))) return
    try {
      await xuLy(khoa)
      await dv.db.ghi(id, { lyDo: null })
    } catch (loi) {
      await dv.db.ghi(id, { trangThai: 'loi', lyDo: loi.message })
      throw loi
    }
    try {
      await dv.bao('anh.xong', { id, nguoi })
    } catch {
      // Ảnh đã xong, thiếu một lời báo không đáng để làm lại
    }
  }

  async function khiCoAnh(suKien) {
    for (const khoa of docKhoa(suKien)) await xuLyMotLan(khoa)
  }

  return {
    async xinLink({ nguoi, loai, kb }) {
      if (!LOAI.has(loai)) throw new Error('Loại file không hỗ trợ')
      if (kb > KB_TOI_DA) throw new Error('Ảnh tối đa 5 MB')
      if ((await dv.db.demCua(nguoi)) >= ANH_TOI_DA) throw new Error('Đã đủ 50 ảnh')
      const id = dv.maMoi()
      await dv.db.ghi(id, { nguoi, trangThai: 'cho-tai' })
      return { id, url: await dv.kho.kyLink(khoaGoc(nguoi, id), { loai, toiDa: kb }) }
    },

    khiCoAnh,

    async xuLyLo(lo) {
      const hong = await Promise.all(lo.Records.map(async ({ messageId, body }) => {
        try {
          await khiCoAnh(JSON.parse(body))
          return []
        } catch {
          return [{ itemIdentifier: messageId }]
        }
      }))
      return { batchItemFailures: hong.flat() }
    },
  }
}
@@tests
const tin = (messageId, ...k) => ({ messageId, body: JSON.stringify(sk(...k)) })
test('Cả lô ổn', async () => { const m = moi(); const a = await tai(m), b = await tai(m); expect(await m.s.xuLyLo({ Records: [tin('1', 'goc/an/' + a), tin('2', 'goc/an/' + b)] })).toEqual({ batchItemFailures: [] }); expect([m.db.get(a).trangThai, m.db.get(b).trangThai]).toEqual(['xong', 'xong']) })
test('Chỉ tin hỏng quay lại', async () => { const m = moi(); const a = await tai(m, 'an', 'hỏng'), b = await tai(m); expect(await m.s.xuLyLo({ Records: [tin('1', 'goc/an/' + a), tin('2', 'goc/an/' + b)] })).toEqual({ batchItemFailures: [{ itemIdentifier: '1' }] }); expect(m.db.get(b).trangThai).toBe('xong') })
test('Báo tin một lần khi xong', async () => { const m = moi(); const a = await tai(m); await m.s.xuLyLo({ Records: [tin('1', 'goc/an/' + a), tin('2', 'goc/an/' + a)] }); expect(m.dv.bao.calls).toEqual([['anh.xong', { id: a, nguoi: 'an' }]]) })
test('Báo tin lỗi không làm hỏng ảnh', async () => { const m = moi(); m.dv.bao = async () => { throw new Error('bus sập') }; const a = await tai(m); expect(await m.s.xuLyLo({ Records: [tin('1', 'goc/an/' + a)] })).toEqual({ batchItemFailures: [] }); expect(m.db.get(a).trangThai).toBe('xong') })
test('Ảnh hỏng thì không báo xong', async () => { const m = moi(); const a = await tai(m, 'an', 'hỏng'); await m.s.xuLyLo({ Records: [tin('1', 'goc/an/' + a)] }); expect(m.dv.bao).toHaveBeenCalledTimes(0) })
@@hints
- Gọi lại khiCoAnh(JSON.parse(body)) cho từng tin, trong try/catch riêng.
- Báo tin sau khi đã ghi trạng thái xong, và nằm ngoài khối try của phần xử lý, để lỗi báo tin không đổi ảnh thành loi.
- Tách khiCoAnh thành hàm riêng để xuLyLo gọi được.

@@lesson an-don | Bước 5: xem trạng thái và dọn rác | medium | 14
@@theory
Có người xin link rồi tắt trình duyệt, để lại bản ghi `cho-tai` mãi mãi. Có ảnh kẹt ở `dang-xu-ly` vì máy chết giữa chừng. Hệ thống nào chạy lâu cũng cần một **việc định kỳ** đi dọn, thường gọi là cron job.

Hai điều cần nhớ về việc định kỳ:

- Nó cũng có thể chạy **hai lần**, nên xóa thứ không còn tồn tại phải là bình thường
- Đừng dọn thứ còn mới. Người dùng mạng chậm có thể mất vài phút để tải

Để biết cũ hay mới, bản ghi cần thời điểm. Ta thêm trường `luc` vào lúc xin link.

Ở phía đọc, chỉ chủ ảnh được xem. Ảnh của người khác thì trả lời giống hệt như **không tồn tại**, để không ai dò được mã nào có thật.
@@task
- `xinLink` ghi thêm `luc: dv.gio()`
- `xem({ id, nguoi })`: trả `{ trangThai, anh }`, `anh` là object `{ 160: khoa, 640: khoa, 1280: khoa }` khi đã xong, chưa xong thì `null`. Không có hoặc không phải chủ thì trả `null`
- `donDep()`: với mọi ảnh từ `dv.db.tatCa()` có trạng thái `cho-tai` hoặc `dang-xu-ly` mà `luc` đã quá **1 giờ**: xóa file gốc bằng `dv.kho.xoa`, ghi `trangThai: 'het-han'`. Trả về số ảnh đã dọn
@@solution
const LOAI = new Set(['image/jpeg', 'image/png', 'image/webp'])
const KB_TOI_DA = 5120
const ANH_TOI_DA = 50
const khoaGoc = (nguoi, id) => `goc/${nguoi}/${id}`
const khoaNho = (nguoi, id, rong) => `nho/${nguoi}/${id}-${rong}.webp`
const CO = [160, 640, 1280]

const docKhoa = (suKien) =>
  suKien.Records
    .map((r) => decodeURIComponent(r.s3.object.key.replaceAll('+', ' ')))
    .filter((k) => k.startsWith('goc/'))
const MOT_GIO = 3600_000

function taoDichVu(dv) {
  async function xuLy(khoa) {
    const [, nguoi, id] = khoa.split('/')
    const goc = await dv.kho.lay(khoa)
    await Promise.all(CO.map(async (rong) => {
      await dv.kho.luu(khoaNho(nguoi, id, rong), await dv.thuNho(goc, rong))
    }))
    await dv.db.ghi(id, { trangThai: 'xong', co: CO })
  }

  async function xuLyMotLan(khoa) {
    const [, nguoi, id] = khoa.split('/')
    if (!(await dv.db.doiNeu(id, ['cho-tai', 'loi'], 'dang-xu-ly'))) return
    try {
      await xuLy(khoa)
      await dv.db.ghi(id, { lyDo: null })
    } catch (loi) {
      await dv.db.ghi(id, { trangThai: 'loi', lyDo: loi.message })
      throw loi
    }
    try {
      await dv.bao('anh.xong', { id, nguoi })
    } catch {
      // Ảnh đã xong, thiếu một lời báo không đáng để làm lại
    }
  }

  async function khiCoAnh(suKien) {
    for (const khoa of docKhoa(suKien)) await xuLyMotLan(khoa)
  }

  return {
    async xinLink({ nguoi, loai, kb }) {
      if (!LOAI.has(loai)) throw new Error('Loại file không hỗ trợ')
      if (kb > KB_TOI_DA) throw new Error('Ảnh tối đa 5 MB')
      if ((await dv.db.demCua(nguoi)) >= ANH_TOI_DA) throw new Error('Đã đủ 50 ảnh')
      const id = dv.maMoi()
      await dv.db.ghi(id, { nguoi, trangThai: 'cho-tai', luc: dv.gio() })
      return { id, url: await dv.kho.kyLink(khoaGoc(nguoi, id), { loai, toiDa: kb }) }
    },

    khiCoAnh,

    async xuLyLo(lo) {
      const hong = await Promise.all(lo.Records.map(async ({ messageId, body }) => {
        try {
          await khiCoAnh(JSON.parse(body))
          return []
        } catch {
          return [{ itemIdentifier: messageId }]
        }
      }))
      return { batchItemFailures: hong.flat() }
    },

    async xem({ id, nguoi }) {
      const d = await dv.db.doc(id)
      if (d?.nguoi !== nguoi) return null
      const xong = d.trangThai === 'xong'
      return { trangThai: d.trangThai, anh: xong ? Object.fromEntries(d.co.map((r) => [r, khoaNho(nguoi, id, r)])) : null }
    },

    async donDep() {
      const cu = (await dv.db.tatCa()).filter(
        (d) => ['cho-tai', 'dang-xu-ly'].includes(d.trangThai) && dv.gio() - d.luc > MOT_GIO,
      )
      await Promise.all(cu.map(async ({ id, nguoi }) => {
        await dv.kho.xoa(khoaGoc(nguoi, id))
        await dv.db.ghi(id, { trangThai: 'het-han' })
      }))
      return cu.length
    },
  }
}
@@tests
test('Xem ảnh đang chờ và đã xong', async () => { const m = moi(); const id = await tai(m); expect(await m.s.xem({ id, nguoi: 'an' })).toEqual({ trangThai: 'cho-tai', anh: null }); await m.s.khiCoAnh(sk('goc/an/' + id)); expect(await m.s.xem({ id, nguoi: 'an' })).toEqual({ trangThai: 'xong', anh: { 160: `nho/an/${id}-160.webp`, 640: `nho/an/${id}-640.webp`, 1280: `nho/an/${id}-1280.webp` } }) })
test('Ảnh của người khác như không tồn tại', async () => { const m = moi(); const id = await tai(m); expect(await m.s.xem({ id, nguoi: 'binh' })).toBeNull(); expect(await m.s.xem({ id: 'khong-co', nguoi: 'binh' })).toBeNull() })
test('Dọn ảnh bỏ dở quá một giờ', async () => { const m = moi(); const cu = await tai(m); m.dv.bayGio = 3000000; const moiHon = await tai(m); m.dv.bayGio = 3600001; expect(await m.s.donDep()).toBe(1); expect(m.db.get(cu).trangThai).toBe('het-han'); expect(m.file.has('goc/an/' + cu)).toBe(false); expect(m.db.get(moiHon).trangThai).toBe('cho-tai') })
test('Không đụng ảnh đã xong, chạy lại không sao', async () => { const m = moi(); const id = await tai(m); await m.s.khiCoAnh(sk('goc/an/' + id)); await tai(m); m.dv.bayGio = 9e6; expect(await m.s.donDep()).toBe(1); expect(await m.s.donDep()).toBe(0); expect(m.db.get(id).trangThai).toBe('xong') })
@@hints
- xem: so d?.nguoi với nguoi. Cả hai trường hợp không có và không phải chủ đều trả null.
- donDep: lọc theo trạng thái và tuổi, rồi Promise.all xóa file và ghi trạng thái.
- Một hàm nhỏ khoaGoc(nguoi, id) giúp không phải viết lại 'goc/...' ở nhiều nơi.
