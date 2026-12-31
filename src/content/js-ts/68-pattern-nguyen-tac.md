@@unit dp-1 | pattern | Nền tảng thiết kế | SOLID qua code thật | ts
@@summary
Trước khi học tên các pattern, bạn cần biết chúng chống lại điều gì: sửa một chỗ mà hỏng ba chỗ. SOLID là năm nguyên tắc giúp nhận ra điều đó sớm.
@@goals
- Nhìn ra một hàm hay class đang ôm quá nhiều việc
- Thêm tính năng mới mà không đụng vào code cũ
- Tách nghiệp vụ khỏi thời gian, mạng, cơ sở dữ liệu để test được
@@guide
- Chạy code khởi đầu trước. Nó đều chạy được, vấn đề nằm ở chỗ nó khó sửa.
- Với mỗi bài, tự hỏi: "tuần sau sếp đổi yêu cầu thì mình phải sửa mấy chỗ?"
- Đừng áp dụng SOLID cho mọi dòng code. Một script 30 dòng không cần năm interface.
@@project
Mở một file cũ dài nhất bạn từng viết. Gạch chân từng đoạn theo "lý do nó có thể phải sửa", rồi tách theo các lý do đó.
@@docs
- Refactoring Guru: Design Patterns | https://refactoring.guru/design-patterns
- Patterns.dev | https://www.patterns.dev/

@@lesson dp-srp | Một hàm, một lý do để sửa | medium | 10
@@theory
**S** trong SOLID là *Single Responsibility*: mỗi khối code chỉ nên có **một lý do để thay đổi**.

Hàm dưới đây có ba lý do: cách tính giảm giá, cách viết số tiền, và mẫu in hóa đơn. Ba người khác nhau trong công ty có thể yêu cầu sửa nó.

```ts
function hoaDon(mon: Mon[]) {
  let tong = 0
  for (const m of mon) tong += m.gia * m.soLuong
  if (tong >= 500000) tong = tong * 0.9
  return 'Tổng: ' + tong.toLocaleString('vi-VN') + 'đ'
}
```

Cách sửa không phải là chẻ nhỏ cho nhiều, mà là tách theo **người yêu cầu thay đổi**:

- Tính tiền: chỉ trả về số, không biết gì về chữ
- Viết số tiền: nhận số, trả chuỗi
- Ghép hóa đơn: gọi hai hàm trên

Dấu hiệu nhận biết nhanh: tên hàm cần chữ "và", hoặc muốn test phép tính mà phải đi so chuỗi in ra.
@@task
Tách `hoaDon` thành ba hàm:

- `tinhTong(mon)` trả về **số**: tổng `gia * soLuong`, từ `500000` trở lên thì giảm 10%
- `dinhDang(so)` trả về dạng `1.250.000đ`
- `hoaDon(mon)` ghép lại, mỗi món một dòng `Tên x2: 90.000đ`, dòng cuối `Tổng: 90.000đ`, nối bằng `\n`
@@starter
interface Mon {
  ten: string
  gia: number
  soLuong: number
}

function hoaDon(mon: Mon[]): string {
  let tong = 0
  let chu = ''
  for (const m of mon) {
    tong += m.gia * m.soLuong
    chu += m.ten + ' x' + m.soLuong + ': ' + String(m.gia * m.soLuong).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ\n'
  }
  if (tong >= 500000) tong = tong * 0.9
  return chu + 'Tổng: ' + String(tong).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ'
}
@@solution
interface Mon {
  ten: string
  gia: number
  soLuong: number
}

const NGUONG_GIAM = 500_000

function tinhTong(mon: Mon[]): number {
  const tong = mon.reduce((t, m) => t + m.gia * m.soLuong, 0)
  return tong >= NGUONG_GIAM ? tong * 0.9 : tong
}

const dinhDang = (so: number): string => String(so).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ'

function hoaDon(mon: Mon[]): string {
  const dong = mon.map((m) => `${m.ten} x${m.soLuong}: ${dinhDang(m.gia * m.soLuong)}`)
  return [...dong, `Tổng: ${dinhDang(tinhTong(mon))}`].join('\n')
}
@@tests
const pho = { ten: 'Phở', gia: 45000, soLuong: 2 }
test('tinhTong trả về số', () => { expect(tinhTong([pho])).toBe(90000) })
test('Đúng 500.000 thì được giảm', () => { expect(tinhTong([{ ten: 'A', gia: 500000, soLuong: 1 }])).toBe(450000) })
test('Giỏ rỗng', () => { expect(tinhTong([])).toBe(0) })
test('dinhDang chỉ lo việc viết số', () => { expect(dinhDang(1250000)).toBe('1.250.000đ'); expect(dinhDang(0)).toBe('0đ') })
test('hoaDon ghép đúng', () => { expect(hoaDon([pho])).toBe('Phở x2: 90.000đ\nTổng: 90.000đ') })
@@types
// tinhTong trả về number, dinhDang trả về string
type A = Expect<Equal<ReturnType<typeof tinhTong>, number>>
type B = Expect<Equal<ReturnType<typeof dinhDang>, string>>
@@hints
- Bắt đầu từ dinhDang: đoạn .replace(...) đang bị chép hai lần, đưa nó ra một hàm.
- tinhTong không được nhắc tới chuỗi nào. Dùng reduce rồi so với 500000.
- hoaDon: mon.map(...) ra mảng dòng, thêm dòng Tổng, rồi join('\n').

@@lesson dp-ocp | Thêm loại mới, không sửa code cũ | medium | 10
@@theory
**O** là *Open/Closed*: **mở** để thêm tính năng, **đóng** với việc sửa code đang chạy tốt.

```ts
function phiShip(kieu: string, kg: number) {
  if (kieu === 'thuong') return 15000 + kg * 3000
  if (kieu === 'nhanh') return 30000 + kg * 5000
  // thêm hãng mới: lại mở hàm này ra sửa, lại phải test lại tất cả
}
```

Đổi chuỗi `if` thành **bảng tra**. Loại mới chỉ là thêm một dòng dữ liệu:

```ts
const BANG = {
  thuong: (kg: number) => 15000 + kg * 3000,
  nhanh: (kg: number) => 30000 + kg * 5000,
}
type Kieu = keyof typeof BANG
```

Ở bài này ta đi thêm một bước: cho phép **nơi khác** đăng ký loại mới, giống cách ESLint, Vite hay VS Code nhận plugin.
@@task
Viết `taoBangPhi()` trả về object có:

- `dangKy(ten, tinh)`: thêm một kiểu giao hàng. Trùng tên thì ném lỗi `Đã có kiểu <ten>`
- `tinh(ten, kg)`: trả về phí. Tên lạ thì ném lỗi `Không có kiểu <ten>`
- `danhSach()`: mảng tên các kiểu theo thứ tự đăng ký

Hàm này không được chứa tên của bất kỳ kiểu giao hàng nào.
@@starter
type TinhPhi = (kg: number) => number

function taoBangPhi() {
  return {
    dangKy(ten: string, tinh: TinhPhi): void {
    },
    tinh(ten: string, kg: number): number {
      if (ten === 'thuong') return 15000 + kg * 3000
      return 0
    },
    danhSach(): string[] {
      return []
    },
  }
}
@@solution
type TinhPhi = (kg: number) => number

function taoBangPhi() {
  const bang = new Map<string, TinhPhi>()
  return {
    dangKy(ten: string, tinh: TinhPhi): void {
      if (bang.has(ten)) throw new Error(`Đã có kiểu ${ten}`)
      bang.set(ten, tinh)
    },
    tinh(ten: string, kg: number): number {
      const tinhPhi = bang.get(ten)
      if (!tinhPhi) throw new Error(`Không có kiểu ${ten}`)
      return tinhPhi(kg)
    },
    danhSach: (): string[] => [...bang.keys()],
  }
}
@@tests
const moi = () => { const b = taoBangPhi(); b.dangKy('thuong', (kg) => 15000 + kg * 3000); b.dangKy('nhanh', (kg) => 30000 + kg * 5000); return b }
test('Tính theo kiểu đã đăng ký', () => { const b = moi(); expect(b.tinh('thuong', 2)).toBe(21000); expect(b.tinh('nhanh', 2)).toBe(40000) })
test('Thêm kiểu mới từ bên ngoài', () => { const b = moi(); b.dangKy('drone', () => 99000); expect(b.tinh('drone', 1)).toBe(99000) })
test('Tên lạ thì báo lỗi', () => { expect(() => moi().tinh('tau', 1)).toThrow('Không có kiểu tau') })
test('Không cho đăng ký trùng', () => { expect(() => moi().dangKy('nhanh', () => 0)).toThrow('Đã có kiểu nhanh') })
test('Danh sách theo thứ tự, mỗi bảng độc lập', () => { expect(moi().danhSach()).toEqual(['thuong', 'nhanh']); expect(taoBangPhi().danhSach()).toEqual([]) })
@@hints
- Cất các hàm tính phí trong một Map khai báo bên trong taoBangPhi, để mỗi bảng có dữ liệu riêng.
- Lấy hàm bằng bang.get(ten). Nếu undefined thì ném lỗi, còn có thì gọi nó với kg.

@@lesson dp-dip | Đảo chiều phụ thuộc | medium | 12
@@theory
**D** là *Dependency Inversion*: nghiệp vụ không nên tự tạo ra thứ nó cần. Nó nói **"tôi cần thứ có hình dạng này"**, còn bên ngoài đưa vào.

```ts
// Khó test: phải chờ tới tối và gửi email thật
async function nhacHoc(user: User) {
  if (new Date().getHours() >= 20) await new Gmail().send(user.email, '...')
}
```

Hai thứ đang bị gắn chặt là **đồng hồ** và **Gmail**. Ta biến chúng thành tham số:

```ts
interface KenhGui { gui(toi: string, noiDung: string): Promise<void> }

function taoNhacHoc(kenh: KenhGui, gio: () => number) { ... }
```

Khi chạy thật thì đưa Gmail và `() => new Date().getHours()`. Khi test thì đưa hàm giả và `() => 21`. Đổi Gmail sang Zalo cũng không phải sửa nghiệp vụ.

Hai chữ còn lại của SOLID:

- **L** (*Liskov*): class con phải thay được class cha mà không gây bất ngờ. Ví dụ `ChimCanhCut extends Chim` rồi ném lỗi ở `bay()` là vi phạm.
- **I** (*Interface Segregation*): interface nhỏ, đúng thứ người dùng nó cần. Hàm chỉ gửi tin thì đừng đòi cả object `User` 30 trường.
@@task
Viết `taoNhacHoc({ kenh, gio })` trả về hàm `nhac(dsHocVien)`:

- Trước 20 giờ: không gửi gì, trả về `0`
- Từ 20 giờ: gửi cho học viên có `daHoc === false`, nội dung `Chào <ten>, còn kịp giữ chuỗi <chuoi> ngày!`
- Một người gửi lỗi thì vẫn gửi tiếp cho người khác
- Trả về số tin gửi **thành công**

Không được dùng `new Date()` trong hàm.
@@starter
interface HocVien {
  ten: string
  email: string
  chuoi: number
  daHoc: boolean
}
interface KenhGui {
  gui(toi: string, noiDung: string): Promise<void>
}

function taoNhacHoc({ kenh, gio }: { kenh: KenhGui; gio: () => number }) {
  return async (ds: HocVien[]): Promise<number> => {
    if (new Date().getHours() < 20) return 0
    return ds.length
  }
}
@@solution
interface HocVien {
  ten: string
  email: string
  chuoi: number
  daHoc: boolean
}
interface KenhGui {
  gui(toi: string, noiDung: string): Promise<void>
}

function taoNhacHoc({ kenh, gio }: { kenh: KenhGui; gio: () => number }) {
  return async (ds: HocVien[]): Promise<number> => {
    if (gio() < 20) return 0
    const canNhac = ds.filter((h) => !h.daHoc)
    const kq = await Promise.allSettled(
      canNhac.map((h) => kenh.gui(h.email, `Chào ${h.ten}, còn kịp giữ chuỗi ${h.chuoi} ngày!`)),
    )
    return kq.filter((k) => k.status === 'fulfilled').length
  }
}
@@tests
const an = { ten: 'An', email: 'an@vd.vn', chuoi: 5, daHoc: false }
const binh = { ten: 'Bình', email: 'binh@vd.vn', chuoi: 2, daHoc: false }
const chi = { ten: 'Chi', email: 'chi@vd.vn', chuoi: 9, daHoc: true }
test('Chưa tới 20 giờ thì im lặng', async () => { const gui = fn(async () => {}); expect(await taoNhacHoc({ kenh: { gui }, gio: () => 19 })([an])).toBe(0); expect(gui).toHaveBeenCalledTimes(0) })
test('Đúng 20 giờ thì nhắc người chưa học', async () => {
  const gui = fn(async () => {})
  expect(await taoNhacHoc({ kenh: { gui }, gio: () => 20 })([an, chi])).toBe(1)
  expect(gui).toHaveBeenCalledTimes(1)
  expect(gui).toHaveBeenCalledWith('an@vd.vn', 'Chào An, còn kịp giữ chuỗi 5 ngày!')
})
test('Một người lỗi không chặn người sau', async () => {
  const gui = fn(async (toi) => { if (toi === 'an@vd.vn') throw new Error('hộp thư đầy') })
  expect(await taoNhacHoc({ kenh: { gui }, gio: () => 22 })([an, binh])).toBe(1)
  expect(gui).toHaveBeenCalledTimes(2)
})
test('Không gọi thẳng đồng hồ thật', () => { expect(source.includes('new Date')).toBe(false) })
@@hints
- Hỏi giờ bằng gio(), không phải new Date().
- Promise.allSettled chờ tất cả xong và không ném lỗi khi vài cái hỏng.
- Mỗi kết quả có status là 'fulfilled' hoặc 'rejected'. Đếm số 'fulfilled'.

@@quiz dp-1-quiz | Ôn tập
? Dấu hiệu nào cho thấy một class vi phạm Single Responsibility?
- Class có hơn ba phương thức
+ Đội kế toán và đội giao diện cùng phải sửa nó, vì hai lý do khác nhau
- Class được dùng ở nhiều file
- Class có hàm khởi tạo nhận tham số
> Đếm lý do để thay đổi, không đếm số dòng hay số phương thức.
? Bạn thay chuỗi `if (loai === ...)` bằng bảng tra. Nguyên tắc nào được cải thiện rõ nhất?
+ Open/Closed
- Liskov Substitution
- Interface Segregation
> Loại mới được thêm vào bảng, code tính toán không phải mở ra sửa.
? Vì sao hàm nghiệp vụ nên nhận `gio: () => number` thay vì gọi `new Date()`?
- Vì new Date() chạy chậm
- Vì new Date() không dùng được trong TypeScript
+ Vì test có thể đưa vào giờ bất kỳ, không phải chờ tới tối
> Đồng hồ, số ngẫu nhiên và mạng là ba thứ nên đưa từ ngoài vào để kết quả lặp lại được.
? `class HinhVuong extends HinhChuNhat`, gọi `setRong(5)` thì chiều cao cũng đổi theo. Đây là vi phạm gì?
- Single Responsibility
+ Liskov Substitution
- Dependency Inversion
> Code đang dùng HinhChuNhat tin rằng đổi chiều rộng không ảnh hưởng chiều cao. Class con phá vỡ niềm tin đó.
? Một hàm 20 dòng chạy ổn, một năm chưa sửa lần nào. Nên làm gì?
+ Để yên
- Tách thành năm class cho đúng SOLID
- Thêm interface cho từng tham số
> SOLID giúp việc thay đổi rẻ hơn. Chỗ không thay đổi thì tách ra chỉ thêm việc cho người đọc.
