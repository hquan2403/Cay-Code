@@unit dp-3 | pattern | Pattern kinh điển | Nhóm cấu trúc | ts
@@summary
Structural pattern là cách lắp các mảnh vào nhau: nối thứ không khớp, bọc thêm khả năng, che bớt phức tạp, xử lý cây như một phần tử.
@@goals
- Nối thư viện bên ngoài vào code của bạn bằng adapter
- Thêm log, cache, đo giờ mà không sửa hàm gốc
- Phân biệt adapter, decorator, proxy và facade
@@guide
- Bốn pattern này đều "bọc" một thứ khác. Khác nhau ở mục đích, không phải ở hình dạng code.
- Viết xong thì tự hỏi: nơi gọi có phải đổi gì không? Với decorator và proxy, câu trả lời phải là không.
- Thứ tự bọc có ý nghĩa. Thử đổi chỗ hai lớp và đoán kết quả.
@@project
Bọc `fetch` bằng ba lớp: đo thời gian, thử lại khi lỗi mạng, cache GET trong 30 giây. Mỗi lớp là một hàm nhận fetch và trả về fetch.
@@docs
- Refactoring Guru: Structural Patterns | https://refactoring.guru/design-patterns/structural-patterns
- Patterns.dev: Proxy Pattern | https://www.patterns.dev/vanilla/proxy-pattern/

@@lesson dp-adapter | Adapter: nối hai thứ không khớp | easy | 9
@@theory
Ứng dụng của bạn đã có interface riêng, còn thư viện bên ngoài thì nói "ngôn ngữ" khác. **Adapter** đứng giữa phiên dịch.

```ts
// Ứng dụng cần
interface KhoFile { luu(ten: string, noiDung: string): Promise<string> }

// SDK thật có: putObject({ Bucket, Key, Body }, callback)
```

Lợi ích lớn nhất đến sau này: khi đổi nhà cung cấp, bạn chỉ viết adapter mới. Mọi nơi gọi `kho.luu(...)` giữ nguyên.

Nguyên tắc: **không để kiểu dữ liệu của bên thứ ba lan vào nghiệp vụ**. Ngày họ đổi tên trường, bạn chỉ sửa một file.
@@task
Ứng dụng dùng `ThoiTiet` với độ C và km/h. Nhà cung cấp trả về `ApiMy` với độ F và dặm/giờ, qua callback.

Viết `chuyenApiMy(api)` trả về một `NguonThoiTiet`:

- `lay(thanhPho)` là Promise, reject khi callback có lỗi
- Độ C = `(F - 32) * 5 / 9`, km/h = dặm/giờ × 1.609, đều làm tròn bằng `Math.round`
- `mua` là `true` khi `conditions` có chứa `rain`, không phân biệt hoa thường
@@starter
interface ThoiTiet {
  doC: number
  gioKmh: number
  mua: boolean
}
interface NguonThoiTiet {
  lay(thanhPho: string): Promise<ThoiTiet>
}

interface ApiMy {
  fetchCity(
    query: { city: string },
    done: (err: Error | null, data?: { temp_f: number; wind_mph: number; conditions: string }) => void,
  ): void
}

function chuyenApiMy(api: ApiMy): NguonThoiTiet {
  return {
    lay: async (thanhPho) => ({ doC: 0, gioKmh: 0, mua: false }),
  }
}
@@solution
interface ThoiTiet {
  doC: number
  gioKmh: number
  mua: boolean
}
interface NguonThoiTiet {
  lay(thanhPho: string): Promise<ThoiTiet>
}

interface ApiMy {
  fetchCity(
    query: { city: string },
    done: (err: Error | null, data?: { temp_f: number; wind_mph: number; conditions: string }) => void,
  ): void
}

function chuyenApiMy(api: ApiMy): NguonThoiTiet {
  return {
    lay: (thanhPho) =>
      new Promise((ok, hong) => {
        api.fetchCity({ city: thanhPho }, (err, data) => {
          if (err || !data) return hong(err ?? new Error('Không có dữ liệu'))
          ok({
            doC: Math.round(((data.temp_f - 32) * 5) / 9),
            gioKmh: Math.round(data.wind_mph * 1.609),
            mua: /rain/i.test(data.conditions),
          })
        })
      }),
  }
}
@@tests
const api = (kq, loi = null) => ({ fetchCity: fn((q, xong) => setTimeout(() => xong(loi, kq), 1)) })
test('Đổi đơn vị và tên trường', async () => { expect(await chuyenApiMy(api({ temp_f: 86, wind_mph: 10, conditions: 'Light Rain' })).lay('Huế')).toEqual({ doC: 30, gioKmh: 16, mua: true }) })
test('Trời quang', async () => { expect((await chuyenApiMy(api({ temp_f: 32, wind_mph: 0, conditions: 'Clear' })).lay('Sa Pa'))).toEqual({ doC: 0, gioKmh: 0, mua: false }) })
test('Gọi API đúng dạng của họ', async () => { const a = api({ temp_f: 70, wind_mph: 1, conditions: '' }); await chuyenApiMy(a).lay('Đà Lạt'); expect(a.fetchCity.calls[0][0]).toEqual({ city: 'Đà Lạt' }) })
test('Lỗi trở thành reject', async () => { await expect(chuyenApiMy(api(undefined, new Error('hết lượt'))).lay('X')).rejects.toThrow('hết lượt') })
@@hints
- Bọc lời gọi callback trong new Promise((ok, hong) => ...).
- Trong callback: có err thì gọi hong(err), không thì gọi ok(...) với object đã đổi đơn vị.
- /rain/i.test(chuoi) kiểm tra không phân biệt hoa thường.

@@lesson dp-decorator | Decorator: bọc thêm khả năng | medium | 12
@@theory
Bạn muốn đo giờ, ghi log, thử lại cho hàm gọi mạng. Nhét hết vào hàm gốc thì nó phình ra. **Decorator** nhận một thứ và trả về thứ **cùng hình dạng** nhưng có thêm khả năng:

```ts
const taiCoLog = coLog(taiDuLieu, console.log)
await taiCoLog('/api/sach') // gọi y như cũ
```

Vì cùng hình dạng nên xếp chồng được:

```ts
const tai = coLog(coThuLai(taiDuLieu, 3), ghi)
```

Đọc từ trong ra ngoài. Ở đây log ghi **một** lần cho cả chuỗi thử lại. Đảo lại, `coThuLai(coLog(...))` thì log ghi **mỗi lần thử**.

Cú pháp `@decorator` cho class trong TypeScript và NestJS cũng là ý tưởng này, viết gọn hơn. Higher-order component của React cũng vậy.
@@task
Viết hai decorator cho hàm bất đồng bộ, giữ nguyên kiểu tham số và kết quả:

- `coThuLai(ham, soLan)`: thử tối đa `soLan` lần, hết lượt thì ném lỗi **cuối cùng**
- `coLog(ham, ghi)`: xong thì gọi `ghi('ok', thamSo)`, lỗi thì gọi `ghi('loi', thamSo)` rồi **ném tiếp** lỗi đó. `thamSo` là mảng tham số
@@starter
type Ham<A extends unknown[], R> = (...a: A) => Promise<R>

function coThuLai<A extends unknown[], R>(ham: Ham<A, R>, soLan: number): Ham<A, R> {
  return ham
}

function coLog<A extends unknown[], R>(ham: Ham<A, R>, ghi: (ketQua: 'ok' | 'loi', thamSo: A) => void): Ham<A, R> {
  return ham
}
@@solution
type Ham<A extends unknown[], R> = (...a: A) => Promise<R>

function coThuLai<A extends unknown[], R>(ham: Ham<A, R>, soLan: number): Ham<A, R> {
  return async (...a) => {
    for (let lan = 1; ; lan++) {
      try {
        return await ham(...a)
      } catch (loi) {
        if (lan >= soLan) throw loi
      }
    }
  }
}

function coLog<A extends unknown[], R>(ham: Ham<A, R>, ghi: (ketQua: 'ok' | 'loi', thamSo: A) => void): Ham<A, R> {
  return async (...a) => {
    try {
      const kq = await ham(...a)
      ghi('ok', a)
      return kq
    } catch (loi) {
      ghi('loi', a)
      throw loi
    }
  }
}
@@tests
const hay = (n) => { let i = 0; return fn(async (x) => { if (++i <= n) throw new Error('lỗi ' + i); return x * 2 }) }
test('Thử lại tới khi được', async () => { const h = hay(2); expect(await coThuLai(h, 3)(5)).toBe(10); expect(h).toHaveBeenCalledTimes(3) })
test('Hết lượt thì ném lỗi cuối', async () => { const h = hay(9); await expect(coThuLai(h, 3)(5)).rejects.toThrow('lỗi 3'); expect(h).toHaveBeenCalledTimes(3) })
test('Mỗi lần gọi có đủ lượt thử', async () => { const h = hay(2); const t = coThuLai(h, 2); await expect(t(1)).rejects.toThrow('lỗi 2'); expect(await t(1)).toBe(2) })
test('Log khi thành công', async () => { const ghi = fn(); expect(await coLog(hay(0), ghi)(4)).toBe(8); expect(ghi.calls).toEqual([['ok', [4]]]) })
test('Log khi lỗi, lỗi vẫn ra ngoài', async () => { const ghi = fn(); await expect(coLog(hay(1), ghi)(4)).rejects.toThrow('lỗi 1'); expect(ghi.calls).toEqual([['loi', [4]]]) })
test('Thứ tự bọc cho kết quả khác nhau', async () => {
  const ngoai = fn(); await coLog(coThuLai(hay(2), 3), ngoai)(1)
  const trong = fn(); await coThuLai(coLog(hay(2), trong), 3)(1)
  expect([ngoai.calls.length, trong.calls.length]).toEqual([1, 3])
})
@@types
// Kiểu tham số và kết quả được giữ nguyên
declare const goc: (id: string, trang: number) => Promise<{ ten: string }>
const boc = coLog(coThuLai(goc, 2), () => {})
type A = Expect<Equal<Parameters<typeof boc>, [id: string, trang: number]>>
type B = Expect<Equal<Awaited<ReturnType<typeof boc>>, { ten: string }>>
@@hints
- Cả hai đều trả về async (...a) => { ... } và bên trong gọi await ham(...a).
- Nhớ return await trong try. Thiếu await thì lỗi thoát ra ngoài, catch không bắt được.
- coThuLai: trong catch, nếu lan >= soLan thì throw loi, còn không thì vòng lặp chạy tiếp.

@@lesson dp-proxy | Proxy: người gác cửa | medium | 12
@@theory
**Proxy** cũng có cùng interface với vật thật, nhưng nhiệm vụ là **kiểm soát việc truy cập**: có cho vào không, có cần gọi thật không.

- *Caching proxy*: có sẵn thì trả luôn
- *Protection proxy*: kiểm tra quyền trước
- *Virtual proxy*: chỉ tạo vật nặng khi thật sự dùng tới

Khác với decorator: decorator thêm việc quanh lời gọi, còn proxy có thể **không gọi** vật thật.

Bạn gặp proxy ở CDN, nginx, ORM lazy loading và ở `new Proxy()` của JavaScript thứ Vue dùng để biết dữ liệu vừa đổi.

Cache bất đồng bộ có cùng cái bẫy ở bài singleton: hai người hỏi cùng lúc thì chỉ nên gọi một lần. Người ta gọi đó là *request coalescing*.
@@task
Viết `khoCoCache(that, { ttl, gio })` cho kho sản phẩm:

- `lay(id)`: còn hạn thì trả từ cache. Hai lời gọi cùng `id` cùng lúc chỉ gọi kho thật một lần
- Hết hạn sau `ttl` mili giây kể từ lúc gọi kho thật, giờ lấy từ `gio()`
- Lỗi thì **không** được cache
- `luu(sp)`: gọi kho thật, xong thì xóa cache của `id` đó
@@starter
interface SanPham {
  id: number
  ten: string
}
interface Kho {
  lay(id: number): Promise<SanPham>
  luu(sp: SanPham): Promise<void>
}

function khoCoCache(that: Kho, { ttl, gio }: { ttl: number; gio: () => number }): Kho {
  return {
    lay: (id) => that.lay(id),
    luu: (sp) => that.luu(sp),
  }
}
@@solution
interface SanPham {
  id: number
  ten: string
}
interface Kho {
  lay(id: number): Promise<SanPham>
  luu(sp: SanPham): Promise<void>
}

function khoCoCache(that: Kho, { ttl, gio }: { ttl: number; gio: () => number }): Kho {
  const cache = new Map<number, { hua: Promise<SanPham>; het: number }>()
  return {
    lay(id) {
      const co = cache.get(id)
      if (co && gio() < co.het) return co.hua
      const hua = that.lay(id)
      const muc = { hua, het: gio() + ttl }
      cache.set(id, muc)
      hua.catch(() => {
        if (cache.get(id) === muc) cache.delete(id)
      })
      return hua
    },
    async luu(sp) {
      await that.luu(sp)
      cache.delete(sp.id)
    },
  }
}
@@tests
const dung = (loi = 0) => { let t = 0; let n = 0; const that = { lay: fn(async (id) => { await delay(3); if (++n <= loi) throw new Error('sập'); return { id, ten: 'v' + n } }), luu: fn(async () => {}) }; return { that, kho: khoCoCache(that, { ttl: 1000, gio: () => t }), toi: (x) => (t = x) } }
test('Lần hai không gọi kho thật', async () => { const { that, kho } = dung(); await kho.lay(1); expect((await kho.lay(1)).ten).toBe('v1'); expect(that.lay).toHaveBeenCalledTimes(1) })
test('Mỗi id một mục riêng', async () => { const { that, kho } = dung(); await kho.lay(1); await kho.lay(2); expect(that.lay).toHaveBeenCalledTimes(2) })
test('Hai người hỏi cùng lúc', async () => { const { that, kho } = dung(); await Promise.all([kho.lay(1), kho.lay(1)]); expect(that.lay).toHaveBeenCalledTimes(1) })
test('Hết hạn thì hỏi lại', async () => { const { that, kho, toi } = dung(); await kho.lay(1); toi(999); await kho.lay(1); expect(that.lay).toHaveBeenCalledTimes(1); toi(1000); await kho.lay(1); expect(that.lay).toHaveBeenCalledTimes(2) })
test('Lưu xong thì đọc được bản mới', async () => { const { kho } = dung(); await kho.lay(1); await kho.luu({ id: 1, ten: 'x' }); expect((await kho.lay(1)).ten).toBe('v2') })
test('Không cache lỗi', async () => { const { kho } = dung(1); await expect(kho.lay(1)).rejects.toThrow('sập'); expect((await kho.lay(1)).ten).toBe('v2') })
@@hints
- Map từ id sang { hua, het }, trong đó hua là Promise chưa chờ xong cũng được.
- Còn hạn khi gio() < het. Khi đó trả về hua luôn.
- hua.catch(...) để xóa mục hỏng. Vẫn return hua để người gọi nhận được lỗi.

@@lesson dp-composite | Composite: cây thư mục | medium | 10
@@theory
Thư mục chứa file **và** thư mục khác. Menu có mục con, comment có trả lời, React có component lồng nhau. **Composite** cho phần tử đơn và nhóm **cùng một interface**, nên nơi dùng không cần phân biệt.

```ts
type Nut = File | ThuMuc

const kichThuoc = (n: Nut): number =>
  n.loai === 'file' ? n.kb : n.con.reduce((t, c) => t + kichThuoc(c), 0)
```

Trong TypeScript, discriminated union cộng đệ quy thường gọn hơn class. Cả hai đều là composite.
@@task
Viết hai hàm cho cây thư mục:

- `kichThuoc(nut)`: tổng KB của mọi file bên trong
- `timDuong(nut, dieuKien)`: mảng **đường dẫn** của các file thỏa điều kiện, dạng `goc/anh/meo.png`, theo thứ tự duyệt từ trên xuống
@@starter
interface TapTin { loai: 'file'; ten: string; kb: number }
interface ThuMuc { loai: 'thumuc'; ten: string; con: Nut[] }
type Nut = TapTin | ThuMuc

function kichThuoc(nut: Nut): number {
  return 0
}

function timDuong(nut: Nut, dieuKien: (f: TapTin) => boolean): string[] {
  return []
}
@@solution
interface TapTin { loai: 'file'; ten: string; kb: number }
interface ThuMuc { loai: 'thumuc'; ten: string; con: Nut[] }
type Nut = TapTin | ThuMuc

function kichThuoc(nut: Nut): number {
  return nut.loai === 'file' ? nut.kb : nut.con.reduce((t, c) => t + kichThuoc(c), 0)
}

function timDuong(nut: Nut, dieuKien: (f: TapTin) => boolean): string[] {
  if (nut.loai === 'file') return dieuKien(nut) ? [nut.ten] : []
  return nut.con.flatMap((c) => timDuong(c, dieuKien)).map((d) => `${nut.ten}/${d}`)
}
@@tests
const f = (ten, kb) => ({ loai: 'file', ten, kb })
const d = (ten, ...con) => ({ loai: 'thumuc', ten, con })
const cay = d('goc', f('doc.md', 2), d('anh', f('meo.png', 300), d('nho', f('meo.webp', 40))), d('trong'))
test('File đơn', () => { expect(kichThuoc(f('a', 7))).toBe(7) })
test('Cả cây', () => { expect(kichThuoc(cay)).toBe(342) })
test('Thư mục rỗng', () => { expect(kichThuoc(d('x'))).toBe(0) })
test('Tìm theo tên', () => { expect(timDuong(cay, (x) => x.ten.startsWith('meo'))).toEqual(['goc/anh/meo.png', 'goc/anh/nho/meo.webp']) })
test('Tìm theo dung lượng', () => { expect(timDuong(cay, (x) => x.kb > 999)).toEqual([]); expect(timDuong(f('a', 1), () => true)).toEqual(['a']) })
@@hints
- Cả hai hàm đều có hai nhánh: file thì trả lời ngay, thư mục thì hỏi từng con rồi gộp lại.
- timDuong của thư mục: flatMap kết quả của các con, rồi thêm tên thư mục vào trước mỗi đường dẫn.

@@quiz dp-3-quiz | Ôn tập
? Bạn viết class bọc SDK của cổng thanh toán để nó khớp interface `ThanhToan` của mình. Đó là gì?
+ Adapter
- Decorator
- Facade
- Proxy
> Mục đích là đổi interface này thành interface khác.
? `coLog(coThuLai(goi, 3))` và `coThuLai(coLog(goi), 3)`. Cách nào ghi log cho từng lần thử?
- Cách một
+ Cách hai
- Hai cách như nhau
> Lớp nằm trong bị gọi lại mỗi lần thử, nên log phải nằm trong.
? Hàm `datHang()` gọi lần lượt kho, thanh toán, vận chuyển và email, để controller chỉ cần một lời gọi. Đó là gì?
- Proxy
- Composite
+ Facade
> Facade che nhiều hệ thống con sau một cửa đơn giản.
? Điểm khác nhau giữa proxy và decorator?
- Proxy viết bằng class, decorator viết bằng hàm
+ Proxy kiểm soát việc có gọi vật thật hay không, decorator thêm việc quanh lời gọi
- Decorator đổi interface, proxy giữ nguyên
> Cả hai giữ nguyên interface. Khác nhau ở mục đích.
? Vì sao cây component của React là composite?
- Vì React dùng class
- Vì mỗi component có state
+ Vì một thẻ đơn và cả một nhóm lồng nhau đều được render theo cùng một cách
> Cha không cần biết children là một nút hay cả trang.
