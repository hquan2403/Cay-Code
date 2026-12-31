@@unit da-thanh-toan | pattern | Dự án thực tế | Hệ thống thanh toán | ts
@@summary
Một module thanh toán nhận nhiều cổng, tính phí, tự đổi cổng khi lỗi và báo cho phần còn lại của ứng dụng. Mỗi bước dùng một pattern vì thật sự cần tới nó.
@@brief
- Nhận hai cổng thanh toán có API khác hẳn nhau
- Tính phí theo từng phương thức, thêm phương thức mới không sửa code cũ
- Đơn hàng chỉ đi theo những bước hợp lệ
- Tự chuyển sang cổng dự phòng khi cổng chính lỗi
- Kho, email, thống kê tự nhận tin mà không dính vào thanh toán
@@goals
- Ghép nhiều pattern trong cùng một module
- Phân biệt lỗi thử lại được và lỗi không được thử lại
- Viết code tiền bạc với số nguyên
@@guide
- Mỗi bước giữ nguyên code của bước trước và viết thêm.
- Tiền luôn là số nguyên đồng. Làm tròn ngay khi tính phí.
- Trước mỗi bước, thử tự đoán pattern nào hợp trước khi đọc phần lý thuyết.
@@project
Thêm cổng thứ ba theo ý bạn và một phương thức trả góp. Đếm xem phải sửa bao nhiêu dòng code cũ. Nếu bằng 0 thì thiết kế của bạn tốt.
@@docs
- Stripe: Idempotent requests | https://docs.stripe.com/api/idempotent_requests
- Refactoring Guru: Catalog | https://refactoring.guru/design-patterns/catalog

@@lesson tt-cong | Bước 1: hai cổng, một interface | medium | 14
@@theory
Hai cổng thanh toán, hai kiểu API:

- `ViNhanh`: `pay({ amount, ref })` trả về Promise `{ code: 0, txn: 'V1' }`. `code` khác 0 là thất bại
- `NganHangXanh`: `createCharge(soXu, moTa)` nhận tiền theo **xu** (đồng × 100), trả về `{ ok: true, id: 9 }`, và **ném lỗi** khi hỏng

Bạn cần **adapter** để cả hai trông giống nhau.

Phân biệt hai loại lỗi ngay từ đầu, vì bước 4 sẽ cần: lỗi do **khách** (hết tiền) thì đổi cổng cũng vô ích, còn lỗi do **hệ thống** (cổng sập) thì nên thử cổng khác.
@@task
Viết hai adapter theo interface `Cong`:

- `congVi(sdk)`: có `ten: 'vi'`. `code` là `0` thì trả mã `txn`. `code` là `51` thì ném `LoiKhach('Không đủ tiền')`. Mã khác thì ném `LoiCong('Ví báo lỗi <code>')`
- `congNganHang(sdk)`: có `ten: 'nganhang'`. Trả mã `NH<id>`. SDK ném lỗi thì ném `LoiCong` với cùng thông báo
@@starter
class LoiKhach extends Error { name = 'LoiKhach' }
class LoiCong extends Error { name = 'LoiCong' }

interface Cong {
  ten: string
  /** Trả về mã giao dịch */
  thu(soTien: number, maDon: string): Promise<string>
}

interface ViNhanh { pay(o: { amount: number; ref: string }): Promise<{ code: number; txn?: string }> }
interface NganHangXanh { createCharge(soXu: number, moTa: string): Promise<{ ok: boolean; id: number }> }

function congVi(sdk: ViNhanh): Cong {
  return { ten: 'vi', thu: async () => '' }
}

function congNganHang(sdk: NganHangXanh): Cong {
  return { ten: 'nganhang', thu: async () => '' }
}
@@solution
class LoiKhach extends Error { name = 'LoiKhach' }
class LoiCong extends Error { name = 'LoiCong' }

interface Cong {
  ten: string
  /** Trả về mã giao dịch */
  thu(soTien: number, maDon: string): Promise<string>
}

interface ViNhanh { pay(o: { amount: number; ref: string }): Promise<{ code: number; txn?: string }> }
interface NganHangXanh { createCharge(soXu: number, moTa: string): Promise<{ ok: boolean; id: number }> }

function congVi(sdk: ViNhanh): Cong {
  return {
    ten: 'vi',
    async thu(soTien, maDon) {
      const { code, txn } = await sdk.pay({ amount: soTien, ref: maDon })
      if (code === 51) throw new LoiKhach('Không đủ tiền')
      if (code !== 0 || !txn) throw new LoiCong(`Ví báo lỗi ${code}`)
      return txn
    },
  }
}

function congNganHang(sdk: NganHangXanh): Cong {
  return {
    ten: 'nganhang',
    async thu(soTien, maDon) {
      try {
        const { id } = await sdk.createCharge(soTien * 100, maDon)
        return `NH${id}`
      } catch (loi) {
        throw new LoiCong((loi as Error).message)
      }
    },
  }
}
@@tests
const bat = (p) => p.then(() => null, (e) => e)
test('Ví: gọi đúng và trả mã', async () => { const pay = fn(async () => ({ code: 0, txn: 'V1' })); expect(await congVi({ pay }).thu(50000, 'D1')).toBe('V1'); expect(pay).toHaveBeenCalledWith({ amount: 50000, ref: 'D1' }) })
test('Ví: hết tiền là lỗi của khách', async () => { const e = await bat(congVi({ pay: async () => ({ code: 51 }) }).thu(1, 'D')); expect(e instanceof LoiKhach).toBe(true); expect(e.message).toBe('Không đủ tiền') })
test('Ví: mã khác là lỗi cổng', async () => { const e = await bat(congVi({ pay: async () => ({ code: 99 }) }).thu(1, 'D')); expect(e instanceof LoiCong).toBe(true); expect(e.message).toBe('Ví báo lỗi 99') })
test('Ngân hàng: đổi sang xu', async () => { const createCharge = fn(async () => ({ ok: true, id: 9 })); expect(await congNganHang({ createCharge }).thu(50000, 'D1')).toBe('NH9'); expect(createCharge).toHaveBeenCalledWith(5000000, 'D1') })
test('Ngân hàng: lỗi SDK thành LoiCong', async () => { const e = await bat(congNganHang({ createCharge: async () => { throw new Error('bảo trì') } }).thu(1, 'D')); expect([e instanceof LoiCong, e.message]).toEqual([true, 'bảo trì']) })
@@hints
- congVi: await sdk.pay({ amount: soTien, ref: maDon }) rồi xét code theo thứ tự 51, khác 0, còn lại.
- congNganHang: nhân 100 trước khi gọi. Bọc try/catch rồi ném LoiCong mới với cùng message.

@@lesson tt-phi | Bước 2: tính phí | medium | 12
@@theory
Mỗi phương thức có phí riêng và danh sách này còn dài ra. Đây là chỗ của **strategy** trong một **bảng tra**.

Điều hay gặp trong code tiền bạc: `100000 * 0.011` ra `1100.0000000000001`. Vì vậy tính xong là **làm tròn ngay** về số nguyên đồng, một lần duy nhất, ở một chỗ duy nhất.
@@task
Viết `taoBangPhi(bang)` nhận object `{ tenPhuongThuc: (tien) => phi }`, trả về hàm `(phuongThuc, tien)` cho ra `{ tien, phi, tong }`:

- `phi` làm tròn bằng `Math.round`, không bao giờ âm
- Tên lạ thì ném `Không hỗ trợ <ten>`

Rồi khai báo `PHI` gồm:

- `vi`: miễn phí
- `the`: 1,1% cộng 1.100đ
- `nganhang`: 0,5%, tối thiểu 2.000đ, tối đa 20.000đ
@@solution
class LoiKhach extends Error { name = 'LoiKhach' }
class LoiCong extends Error { name = 'LoiCong' }

interface Cong {
  ten: string
  /** Trả về mã giao dịch */
  thu(soTien: number, maDon: string): Promise<string>
}

interface ViNhanh { pay(o: { amount: number; ref: string }): Promise<{ code: number; txn?: string }> }
interface NganHangXanh { createCharge(soXu: number, moTa: string): Promise<{ ok: boolean; id: number }> }

function congVi(sdk: ViNhanh): Cong {
  return {
    ten: 'vi',
    async thu(soTien, maDon) {
      const { code, txn } = await sdk.pay({ amount: soTien, ref: maDon })
      if (code === 51) throw new LoiKhach('Không đủ tiền')
      if (code !== 0 || !txn) throw new LoiCong(`Ví báo lỗi ${code}`)
      return txn
    },
  }
}

function congNganHang(sdk: NganHangXanh): Cong {
  return {
    ten: 'nganhang',
    async thu(soTien, maDon) {
      try {
        const { id } = await sdk.createCharge(soTien * 100, maDon)
        return `NH${id}`
      } catch (loi) {
        throw new LoiCong((loi as Error).message)
      }
    },
  }
}

type TinhPhi = (tien: number) => number

function taoBangPhi(bang: Record<string, TinhPhi>) {
  return (phuongThuc: string, tien: number) => {
    if (!Object.hasOwn(bang, phuongThuc)) throw new Error(`Không hỗ trợ ${phuongThuc}`)
    const phi = Math.max(0, Math.round(bang[phuongThuc](tien)))
    return { tien, phi, tong: tien + phi }
  }
}

const PHI: Record<string, TinhPhi> = {
  vi: () => 0,
  the: (tien) => tien * 0.011 + 1100,
  nganhang: (tien) => Math.min(20000, Math.max(2000, tien * 0.005)),
}
@@tests
test('Ba phương thức', () => { const t = taoBangPhi(PHI); expect(t('vi', 100000)).toEqual({ tien: 100000, phi: 0, tong: 100000 }); expect(t('the', 100000)).toEqual({ tien: 100000, phi: 2200, tong: 102200 }); expect(t('nganhang', 1000000).phi).toBe(5000) })
test('Trần và sàn của ngân hàng', () => { const t = taoBangPhi(PHI); expect(t('nganhang', 50000).phi).toBe(2000); expect(t('nganhang', 90000000).phi).toBe(20000) })
test('Phí luôn là số nguyên', () => { expect(Number.isInteger(taoBangPhi(PHI)('the', 33333).phi)).toBe(true) })
test('Phương thức lạ', () => { expect(() => taoBangPhi(PHI)('trachgop', 1)).toThrow('Không hỗ trợ trachgop') })
test('Thêm phương thức từ ngoài', () => { expect(taoBangPhi({ ...PHI, trachgop: (t) => t * 0.03 })('trachgop', 1000000).phi).toBe(30000) })
@@hints
- taoBangPhi trả về một hàm. Hàm đó tìm strategy trong bảng theo tên.
- Làm tròn và chặn số âm trong taoBangPhi, để từng strategy không phải lo.
- Tối thiểu và tối đa: Math.min(20000, Math.max(2000, tien * 0.005)).

@@lesson tt-don | Bước 3: đơn hàng là máy trạng thái | medium | 14
@@theory
Đơn đã trả tiền không được trả lần nữa. Đơn đã hủy không được thu tiền. Thay vì rải `if` khắp nơi, đặt mọi quy tắc vào **bảng chuyển trạng thái**.

```text
cho -> dangThu -> daTra -> daHoan
 |        |
 v        v
daHuy    cho   (thu hỏng thì quay về chờ, khách được thử lại)
```

Trạng thái `dangThu` trông thừa nhưng rất quan trọng: trong lúc chờ cổng trả lời, khách bấm nút lần hai sẽ bị chặn.

Mỗi lần chuyển trả về **đơn mới**, không sửa đơn cũ. So sánh trước và sau, ghi nhật ký, hay hoàn tác đều dễ hơn.
@@task
Viết `chuyen(don, toi)`:

- Đi được thì trả về đơn mới với `trangThai` mới, và `lichSu` có thêm trạng thái đó
- Không đi được thì ném `Đơn <id> không thể từ <hiện tại> sang <tới>`
- Không sửa đơn truyền vào

Và `taoDon(id, tien)` trả về đơn ở trạng thái `cho`, `lichSu` là `['cho']`.
@@solution
class LoiKhach extends Error { name = 'LoiKhach' }
class LoiCong extends Error { name = 'LoiCong' }

interface Cong {
  ten: string
  /** Trả về mã giao dịch */
  thu(soTien: number, maDon: string): Promise<string>
}

interface ViNhanh { pay(o: { amount: number; ref: string }): Promise<{ code: number; txn?: string }> }
interface NganHangXanh { createCharge(soXu: number, moTa: string): Promise<{ ok: boolean; id: number }> }

function congVi(sdk: ViNhanh): Cong {
  return {
    ten: 'vi',
    async thu(soTien, maDon) {
      const { code, txn } = await sdk.pay({ amount: soTien, ref: maDon })
      if (code === 51) throw new LoiKhach('Không đủ tiền')
      if (code !== 0 || !txn) throw new LoiCong(`Ví báo lỗi ${code}`)
      return txn
    },
  }
}

function congNganHang(sdk: NganHangXanh): Cong {
  return {
    ten: 'nganhang',
    async thu(soTien, maDon) {
      try {
        const { id } = await sdk.createCharge(soTien * 100, maDon)
        return `NH${id}`
      } catch (loi) {
        throw new LoiCong((loi as Error).message)
      }
    },
  }
}

type TinhPhi = (tien: number) => number

function taoBangPhi(bang: Record<string, TinhPhi>) {
  return (phuongThuc: string, tien: number) => {
    if (!Object.hasOwn(bang, phuongThuc)) throw new Error(`Không hỗ trợ ${phuongThuc}`)
    const phi = Math.max(0, Math.round(bang[phuongThuc](tien)))
    return { tien, phi, tong: tien + phi }
  }
}

const PHI: Record<string, TinhPhi> = {
  vi: () => 0,
  the: (tien) => tien * 0.011 + 1100,
  nganhang: (tien) => Math.min(20000, Math.max(2000, tien * 0.005)),
}

type TrangThai = 'cho' | 'dangThu' | 'daTra' | 'daHoan' | 'daHuy'

interface Don {
  id: string
  tien: number
  trangThai: TrangThai
  lichSu: TrangThai[]
}

const DUONG: Record<TrangThai, TrangThai[]> = {
  cho: ['dangThu', 'daHuy'],
  dangThu: ['daTra', 'cho'],
  daTra: ['daHoan'],
  daHoan: [],
  daHuy: [],
}

const taoDon = (id: string, tien: number): Don => ({ id, tien, trangThai: 'cho', lichSu: ['cho'] })

function chuyen(don: Don, toi: TrangThai): Don {
  if (!DUONG[don.trangThai].includes(toi)) throw new Error(`Đơn ${don.id} không thể từ ${don.trangThai} sang ${toi}`)
  return { ...don, trangThai: toi, lichSu: [...don.lichSu, toi] }
}
@@tests
test('Đường đi bình thường', () => { let d = taoDon('D1', 1000); for (const t of ['dangThu', 'daTra', 'daHoan']) d = chuyen(d, t); expect(d.lichSu).toEqual(['cho', 'dangThu', 'daTra', 'daHoan']) })
test('Thu hỏng thì quay về chờ', () => { expect(chuyen(chuyen(taoDon('D1', 1), 'dangThu'), 'cho').trangThai).toBe('cho') })
test('Chặn bước sai', () => { expect(() => chuyen(taoDon('D7', 1), 'daTra')).toThrow('Đơn D7 không thể từ cho sang daTra'); expect(() => chuyen(chuyen(taoDon('D7', 1), 'daHuy'), 'dangThu')).toThrow('từ daHuy sang dangThu') })
test('Đang thu thì không thu lần nữa và không hủy', () => { const d = chuyen(taoDon('D1', 1), 'dangThu'); expect(() => chuyen(d, 'dangThu')).toThrow(); expect(() => chuyen(d, 'daHuy')).toThrow() })
test('Không sửa đơn cũ', () => { const d = taoDon('D1', 1); chuyen(d, 'dangThu'); expect(d).toEqual({ id: 'D1', tien: 1, trangThai: 'cho', lichSu: ['cho'] }) })
@@types
// Chỉ nhận trạng thái có thật
// @ts-expect-error
chuyen(taoDon('a', 1), 'bay')
@@hints
- Bảng DUONG: mỗi trạng thái ứng với mảng các trạng thái đi tới được. Trạng thái cuối là mảng rỗng.
- Trả về { ...don, trangThai: toi, lichSu: [...don.lichSu, toi] }.
- Kiểu TrangThai là union các chuỗi, dùng nó cho cả khóa lẫn giá trị của bảng.

@@lesson tt-du-phong | Bước 4: cổng dự phòng | hard | 16
@@theory
Cổng chính sập thì thử cổng tiếp theo: một **chain of responsibility**. Nhưng không phải lỗi nào cũng chuyển tiếp:

- `LoiKhach`: hết tiền thì cổng nào cũng hết tiền. **Dừng ngay**
- `LoiCong`: cổng này hỏng, **thử cổng khác**
- Lỗi lạ: là bug của mình. **Dừng ngay**, đừng che nó đi

Trong thực tế còn một trường hợp khó: hết thời gian chờ. Tiền **có thể đã bị trừ**, nên phải hỏi lại trạng thái giao dịch trước khi chuyển cổng. Bạn sẽ gặp câu này khi phỏng vấn.

Kết quả là một `Cong` như mọi cổng khác, nên phần còn lại của ứng dụng không biết có bao nhiêu cổng phía sau. Đó là **composite**.
@@task
Viết `congDuPhong(...cacCong)` trả về một `Cong`:

- `ten` là tên các cổng nối bằng `+`, ví dụ `vi+nganhang`
- `thu`: thử lần lượt, chỉ chuyển cổng khi gặp `LoiCong`
- Mọi cổng đều hỏng: ném `LoiCong` với nội dung `Mọi cổng đều lỗi: <vi: ...>; <nganhang: ...>`, ví dụ `Mọi cổng đều lỗi: vi: sập; nganhang: bảo trì`
@@solution
class LoiKhach extends Error { name = 'LoiKhach' }
class LoiCong extends Error { name = 'LoiCong' }

interface Cong {
  ten: string
  /** Trả về mã giao dịch */
  thu(soTien: number, maDon: string): Promise<string>
}

interface ViNhanh { pay(o: { amount: number; ref: string }): Promise<{ code: number; txn?: string }> }
interface NganHangXanh { createCharge(soXu: number, moTa: string): Promise<{ ok: boolean; id: number }> }

function congVi(sdk: ViNhanh): Cong {
  return {
    ten: 'vi',
    async thu(soTien, maDon) {
      const { code, txn } = await sdk.pay({ amount: soTien, ref: maDon })
      if (code === 51) throw new LoiKhach('Không đủ tiền')
      if (code !== 0 || !txn) throw new LoiCong(`Ví báo lỗi ${code}`)
      return txn
    },
  }
}

function congNganHang(sdk: NganHangXanh): Cong {
  return {
    ten: 'nganhang',
    async thu(soTien, maDon) {
      try {
        const { id } = await sdk.createCharge(soTien * 100, maDon)
        return `NH${id}`
      } catch (loi) {
        throw new LoiCong((loi as Error).message)
      }
    },
  }
}

type TinhPhi = (tien: number) => number

function taoBangPhi(bang: Record<string, TinhPhi>) {
  return (phuongThuc: string, tien: number) => {
    if (!Object.hasOwn(bang, phuongThuc)) throw new Error(`Không hỗ trợ ${phuongThuc}`)
    const phi = Math.max(0, Math.round(bang[phuongThuc](tien)))
    return { tien, phi, tong: tien + phi }
  }
}

const PHI: Record<string, TinhPhi> = {
  vi: () => 0,
  the: (tien) => tien * 0.011 + 1100,
  nganhang: (tien) => Math.min(20000, Math.max(2000, tien * 0.005)),
}

type TrangThai = 'cho' | 'dangThu' | 'daTra' | 'daHoan' | 'daHuy'

interface Don {
  id: string
  tien: number
  trangThai: TrangThai
  lichSu: TrangThai[]
}

const DUONG: Record<TrangThai, TrangThai[]> = {
  cho: ['dangThu', 'daHuy'],
  dangThu: ['daTra', 'cho'],
  daTra: ['daHoan'],
  daHoan: [],
  daHuy: [],
}

const taoDon = (id: string, tien: number): Don => ({ id, tien, trangThai: 'cho', lichSu: ['cho'] })

function chuyen(don: Don, toi: TrangThai): Don {
  if (!DUONG[don.trangThai].includes(toi)) throw new Error(`Đơn ${don.id} không thể từ ${don.trangThai} sang ${toi}`)
  return { ...don, trangThai: toi, lichSu: [...don.lichSu, toi] }
}

function congDuPhong(...cacCong: Cong[]): Cong {
  return {
    ten: cacCong.map((c) => c.ten).join('+'),
    async thu(soTien, maDon) {
      const loi: string[] = []
      for (const cong of cacCong) {
        try {
          return await cong.thu(soTien, maDon)
        } catch (e) {
          if (!(e instanceof LoiCong)) throw e
          loi.push(`${cong.ten}: ${e.message}`)
        }
      }
      throw new LoiCong(`Mọi cổng đều lỗi: ${loi.join('; ')}`)
    },
  }
}
@@tests
const gia = (ten, lam) => ({ ten, thu: fn(lam) })
const sap = (ten, m) => gia(ten, async () => { throw new LoiCong(m) })
test('Cổng đầu chạy được thì không đụng cổng sau', async () => { const a = gia('a', async () => 'A1'); const b = gia('b', async () => 'B1'); const c = congDuPhong(a, b); expect(c.ten).toBe('a+b'); expect(await c.thu(5, 'D')).toBe('A1'); expect(b.thu).toHaveBeenCalledTimes(0) })
test('Cổng đầu sập thì sang cổng sau', async () => { const b = gia('b', async () => 'B1'); expect(await congDuPhong(sap('a', 'x'), b).thu(5, 'D')).toBe('B1'); expect(b.thu).toHaveBeenCalledWith(5, 'D') })
test('Khách hết tiền thì dừng', async () => { const b = gia('b', async () => 'B1'); const e = await congDuPhong(gia('a', async () => { throw new LoiKhach('Không đủ tiền') }), b).thu(1, 'D').catch((x) => x); expect(e instanceof LoiKhach).toBe(true); expect(b.thu).toHaveBeenCalledTimes(0) })
test('Bug của mình không bị che', async () => { await expect(congDuPhong(gia('a', async () => { throw new TypeError('x is not a function') }), gia('b', async () => 'B')).thu(1, 'D')).rejects.toThrow('x is not a function') })
test('Sập hết', async () => { const e = await congDuPhong(sap('vi', 'sập'), sap('nganhang', 'bảo trì')).thu(1, 'D').catch((x) => x); expect(e instanceof LoiCong).toBe(true); expect(e.message).toBe('Mọi cổng đều lỗi: vi: sập; nganhang: bảo trì') })
test('Lồng được vào nhau', async () => { expect(await congDuPhong(congDuPhong(sap('a', '1'), sap('b', '2')), gia('c', async () => 'C')).thu(1, 'D')).toBe('C') })
@@hints
- Vòng for...of trên cacCong, trong đó try { return await cong.thu(...) }.
- Trong catch: không phải LoiCong thì throw ngay. Là LoiCong thì ghi lại rồi để vòng lặp đi tiếp.
- Ra khỏi vòng lặp nghĩa là mọi cổng đều hỏng.

@@lesson tt-ghep | Bước 5: ghép lại và báo tin | hard | 20
@@theory
Trả tiền xong thì kho phải trừ hàng, email phải gửi, thống kê phải cộng. Nếu `thanhToan` gọi thẳng ba thứ đó, nó sẽ biết hết mọi phòng ban. **Observer** đảo lại: thanh toán chỉ hô "đã trả tiền", ai quan tâm thì tự nghe.

Hai điều phải giữ:

- Người nghe **lỗi** thì không được làm hỏng thanh toán. Tiền đã trừ rồi
- Chỉ hô khi đã **chắc chắn** xong

Bước này cũng là **facade**: bên ngoài chỉ gọi `thanhToan(id, phuongThuc)`, không cần biết về phí, trạng thái hay cổng.
@@task
Viết `taoThanhToan({ cacCong, tinhPhi })`, trong đó `cacCong` là object `{ phuongThuc: Cong }`, trả về:

- `them(don)`, `xem(id)`: lưu và đọc đơn
- `khi(suKien, nghe)`: đăng ký nghe `'daTra'` hoặc `'hong'`, trả về hàm hủy
- `thanhToan(id, phuongThuc)`: chuyển sang `dangThu`, thu `tong` (đã gồm phí) qua cổng, xong thì sang `daTra`, báo `daTra` với `{ don, maGiaoDich, phi }` và trả về mã giao dịch. Thu hỏng thì về `cho`, báo `hong` với `{ don, loi }` rồi ném lại lỗi

Phương thức không có phí hoặc không có cổng thì ném lỗi **trước khi** đổi trạng thái đơn. Lỗi trong người nghe bị bỏ qua.
@@solution
class LoiKhach extends Error { name = 'LoiKhach' }
class LoiCong extends Error { name = 'LoiCong' }

interface Cong {
  ten: string
  /** Trả về mã giao dịch */
  thu(soTien: number, maDon: string): Promise<string>
}

interface ViNhanh { pay(o: { amount: number; ref: string }): Promise<{ code: number; txn?: string }> }
interface NganHangXanh { createCharge(soXu: number, moTa: string): Promise<{ ok: boolean; id: number }> }

function congVi(sdk: ViNhanh): Cong {
  return {
    ten: 'vi',
    async thu(soTien, maDon) {
      const { code, txn } = await sdk.pay({ amount: soTien, ref: maDon })
      if (code === 51) throw new LoiKhach('Không đủ tiền')
      if (code !== 0 || !txn) throw new LoiCong(`Ví báo lỗi ${code}`)
      return txn
    },
  }
}

function congNganHang(sdk: NganHangXanh): Cong {
  return {
    ten: 'nganhang',
    async thu(soTien, maDon) {
      try {
        const { id } = await sdk.createCharge(soTien * 100, maDon)
        return `NH${id}`
      } catch (loi) {
        throw new LoiCong((loi as Error).message)
      }
    },
  }
}

type TinhPhi = (tien: number) => number

function taoBangPhi(bang: Record<string, TinhPhi>) {
  return (phuongThuc: string, tien: number) => {
    if (!Object.hasOwn(bang, phuongThuc)) throw new Error(`Không hỗ trợ ${phuongThuc}`)
    const phi = Math.max(0, Math.round(bang[phuongThuc](tien)))
    return { tien, phi, tong: tien + phi }
  }
}

const PHI: Record<string, TinhPhi> = {
  vi: () => 0,
  the: (tien) => tien * 0.011 + 1100,
  nganhang: (tien) => Math.min(20000, Math.max(2000, tien * 0.005)),
}

type TrangThai = 'cho' | 'dangThu' | 'daTra' | 'daHoan' | 'daHuy'

interface Don {
  id: string
  tien: number
  trangThai: TrangThai
  lichSu: TrangThai[]
}

const DUONG: Record<TrangThai, TrangThai[]> = {
  cho: ['dangThu', 'daHuy'],
  dangThu: ['daTra', 'cho'],
  daTra: ['daHoan'],
  daHoan: [],
  daHuy: [],
}

const taoDon = (id: string, tien: number): Don => ({ id, tien, trangThai: 'cho', lichSu: ['cho'] })

function chuyen(don: Don, toi: TrangThai): Don {
  if (!DUONG[don.trangThai].includes(toi)) throw new Error(`Đơn ${don.id} không thể từ ${don.trangThai} sang ${toi}`)
  return { ...don, trangThai: toi, lichSu: [...don.lichSu, toi] }
}

function congDuPhong(...cacCong: Cong[]): Cong {
  return {
    ten: cacCong.map((c) => c.ten).join('+'),
    async thu(soTien, maDon) {
      const loi: string[] = []
      for (const cong of cacCong) {
        try {
          return await cong.thu(soTien, maDon)
        } catch (e) {
          if (!(e instanceof LoiCong)) throw e
          loi.push(`${cong.ten}: ${e.message}`)
        }
      }
      throw new LoiCong(`Mọi cổng đều lỗi: ${loi.join('; ')}`)
    },
  }
}

interface SuKien {
  daTra: { don: Don; maGiaoDich: string; phi: number }
  hong: { don: Don; loi: Error }
}

function taoThanhToan({ cacCong, tinhPhi }: { cacCong: Record<string, Cong>; tinhPhi: ReturnType<typeof taoBangPhi> }) {
  const cacDon = new Map<string, Don>()
  const nghe: { [K in keyof SuKien]: Set<(tin: SuKien[K]) => void> } = { daTra: new Set(), hong: new Set() }

  const xem = (id: string): Don => {
    const don = cacDon.get(id)
    if (!don) throw new Error(`Không có đơn ${id}`)
    return don
  }
  const doi = (id: string, toi: TrangThai): Don => {
    const don = chuyen(xem(id), toi)
    cacDon.set(id, don)
    return don
  }
  function bao<K extends keyof SuKien>(suKien: K, tin: SuKien[K]) {
    for (const f of nghe[suKien]) {
      try {
        f(tin)
      } catch {
        // Người nghe hỏng thì mặc họ, tiền đã thu xong
      }
    }
  }

  return {
    them: (don: Don): void => void cacDon.set(don.id, don),
    xem,
    khi<K extends keyof SuKien>(suKien: K, f: (tin: SuKien[K]) => void): () => void {
      nghe[suKien].add(f)
      return () => void nghe[suKien].delete(f)
    },
    async thanhToan(id: string, phuongThuc: string): Promise<string> {
      const { phi, tong } = tinhPhi(phuongThuc, xem(id).tien)
      const cong = cacCong[phuongThuc]
      if (!cong) throw new Error(`Không hỗ trợ ${phuongThuc}`)
      doi(id, 'dangThu')
      let maGiaoDich: string
      try {
        maGiaoDich = await cong.thu(tong, id)
      } catch (loi) {
        bao('hong', { don: doi(id, 'cho'), loi: loi as Error })
        throw loi
      }
      bao('daTra', { don: doi(id, 'daTra'), maGiaoDich, phi })
      return maGiaoDich
    },
  }
}
@@tests
const he = (thu = async () => 'M1') => { const cong = { ten: 'x', thu: fn(thu) }; const h = taoThanhToan({ cacCong: { the: cong, vi: cong }, tinhPhi: taoBangPhi(PHI) }); h.them(taoDon('D1', 100000)); return { h, cong } }
test('Thu cả phí, đơn thành daTra', async () => { const { h, cong } = he(); expect(await h.thanhToan('D1', 'the')).toBe('M1'); expect(cong.thu).toHaveBeenCalledWith(102200, 'D1'); expect(h.xem('D1').lichSu).toEqual(['cho', 'dangThu', 'daTra']) })
test('Báo tin cho người nghe', async () => { const { h } = he(); const nghe = fn(); h.khi('daTra', nghe); await h.thanhToan('D1', 'the'); const tin = nghe.calls[0][0]; expect([tin.maGiaoDich, tin.phi, tin.don.trangThai]).toEqual(['M1', 2200, 'daTra']) })
test('Bấm hai lần chỉ thu một lần', async () => { const { h, cong } = he(async () => { await delay(5); return 'M' }); const kq = await Promise.allSettled([h.thanhToan('D1', 'vi'), h.thanhToan('D1', 'vi')]); expect(kq.map((k) => k.status)).toEqual(['fulfilled', 'rejected']); expect(cong.thu).toHaveBeenCalledTimes(1) })
test('Thu hỏng thì về chờ và báo hong', async () => { const { h } = he(async () => { throw new LoiKhach('Không đủ tiền') }); const nghe = fn(); h.khi('hong', nghe); await expect(h.thanhToan('D1', 'vi')).rejects.toThrow('Không đủ tiền'); expect(h.xem('D1').trangThai).toBe('cho'); expect(nghe.calls[0][0].loi.message).toBe('Không đủ tiền') })
test('Người nghe hỏng không làm hỏng thanh toán', async () => { const { h } = he(); const sau = fn(); h.khi('daTra', () => { throw new Error('email sập') }); h.khi('daTra', sau); expect(await h.thanhToan('D1', 'vi')).toBe('M1'); expect(sau).toHaveBeenCalledTimes(1) })
test('Hủy nghe', async () => { const { h } = he(); const nghe = fn(); h.khi('daTra', nghe)(); await h.thanhToan('D1', 'vi'); expect(nghe).toHaveBeenCalledTimes(0) })
test('Thiếu cổng thì đơn không bị kẹt', async () => { const { h } = he(); await expect(h.thanhToan('D1', 'nganhang')).rejects.toThrow('Không hỗ trợ nganhang'); await expect(h.thanhToan('D1', 'xu')).rejects.toThrow('Không hỗ trợ xu'); expect(h.xem('D1').trangThai).toBe('cho') })
@@hints
- Lưu đơn trong Map. Mỗi lần chuyển trạng thái thì cacDon.set(id, chuyen(...)).
- Tính phí và tìm cổng trước, rồi mới chuyển sang dangThu. Nhờ vậy lỗi cấu hình không làm kẹt đơn.
- Chuyển sang dangThu phải xảy ra trước await đầu tiên. Đó là thứ chặn lần bấm thứ hai.
- Mỗi sự kiện có một Set người nghe. Gọi từng người trong try/catch riêng.
- Chỉ bọc cong.thu trong try. Nếu bọc cả phần báo daTra thì lỗi ở đó sẽ đưa đơn về chờ dù đã thu tiền.
