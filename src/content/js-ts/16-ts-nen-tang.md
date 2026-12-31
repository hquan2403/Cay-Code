@@unit ts-1 | ts | Nền tảng TypeScript | Kiểu dữ liệu cơ bản | ts
@@summary
Ghi rõ dữ liệu có hình dạng gì, để trình soạn thảo báo lỗi ngay khi bạn gõ thay vì khi người dùng bấm.
@@goals
- Ghi kiểu cho biến, tham số, giá trị trả về
- Mô tả object bằng interface và type
- Dùng union và literal type để giới hạn giá trị
@@guide
- Rê chuột lên một biến trong trình soạn thảo để xem TypeScript hiểu nó là kiểu gì. Đây là công cụ học tốt nhất.
- Gạch đỏ là bạn, không phải thù. Đọc dòng cuối của thông báo trước.
- Bài ở chặng này chấm cả kiểu. Dùng any để qua mặt sẽ bị phát hiện.
@@project
Lấy một bài JavaScript bạn từng làm, đổi đuôi file sang .ts, bật strict và sửa cho hết lỗi.
@@docs
- TypeScript cho người biết JavaScript | https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html
- Các kiểu hằng ngày | https://www.typescriptlang.org/docs/handbook/2/everyday-types.html

@@lesson ts-ghi-kieu | Ghi chú kiểu | easy | 5
@@theory
TypeScript là JavaScript cộng thêm **kiểu**. Kiểu viết sau dấu hai chấm:

```ts run
function nhanDoi(n: number): number {
  return n * 2
}
const ten: string = 'An'
let tuoi = 20
console.log(nhanDoi(21), ten, tuoi)
```

- `n: number`: tham số phải là số
- `): number`: hàm trả về số
- `tuoi` không cần ghi kiểu, TypeScript tự **suy luận** ra `number`

Quy tắc thực tế: **ghi kiểu cho tham số hàm**, còn biến cục bộ cứ để TypeScript suy luận.

Trước khi chạy, mọi kiểu bị xóa đi và chỉ còn JavaScript. Kiểu không làm chương trình chậm hơn, cũng không kiểm tra dữ liệu lúc chạy.
@@task
Ghi kiểu cho hàm `gioiThieu`:

- `ten` là chuỗi, `tuoi` là số, `laSinhVien` là boolean và **không bắt buộc** (viết `laSinhVien?: boolean`)
- Hàm trả về chuỗi

Nội dung trả về: `'An, 20 tuổi'`, thêm `' (sinh viên)'` nếu `laSinhVien` là `true`.
@@starter
function gioiThieu(ten, tuoi, laSinhVien) {
  return `${ten}, ${tuoi} tuổi`
}

console.log(gioiThieu('An', 20, true))
@@solution
function gioiThieu(ten: string, tuoi: number, laSinhVien?: boolean): string {
  return `${ten}, ${tuoi} tuổi${laSinhVien ? ' (sinh viên)' : ''}`
}

console.log(gioiThieu('An', 20, true))
@@tests
test('Không phải sinh viên', () => { expect(gioiThieu('An', 20)).toBe('An, 20 tuổi') })
test('Là sinh viên', () => { expect(gioiThieu('Mai', 19, true)).toBe('Mai, 19 tuổi (sinh viên)') })
@@types
// Kiểu tham số và kiểu trả về đúng yêu cầu
type _1 = Expect<Equal<typeof gioiThieu, (ten: string, tuoi: number, laSinhVien?: boolean) => string>>
// Truyền sai kiểu thì báo lỗi
// @ts-expect-error
gioiThieu(123, 'hai mươi')
@@hints
- Gạch đỏ dưới ten nói "implicitly has an 'any' type": tham số đang thiếu kiểu.
- Tham số không bắt buộc có dấu ? ngay sau tên: laSinhVien?: boolean

@@lesson ts-mang-object | Mảng, tuple và object | easy | 5
@@theory
```ts run
const diem: number[] = [8, 9]
const toaDo: [number, number] = [10.7, 106.6]
const sach: { ten: string; trang: number } = { ten: 'Đắc nhân tâm', trang: 320 }
console.log(diem, toaDo, sach.ten)
```

- `number[]`: mảng số, dài bao nhiêu cũng được
- `[number, number]`: **tuple**, đúng hai phần tử với kiểu từng vị trí
- `{ ten: string; trang: number }`: object có đúng các trường đó

Kết hợp thoải mái: `{ ten: string }[]` là mảng các object.
@@task
Viết hàm `caoNhat(ds)`:

- `ds` là mảng object `{ ten: string; diem: number }`
- Trả về **tuple** `[tên, điểm]` của người điểm cao nhất

Giả sử mảng luôn có ít nhất một phần tử.
@@starter
function caoNhat(ds: any): any {

}

console.log(caoNhat([{ ten: 'An', diem: 7 }, { ten: 'Mai', diem: 9 }]))
@@solution
function caoNhat(ds: { ten: string; diem: number }[]): [string, number] {
  const nhat = ds.reduce((a, b) => (b.diem > a.diem ? b : a))
  return [nhat.ten, nhat.diem]
}

console.log(caoNhat([{ ten: 'An', diem: 7 }, { ten: 'Mai', diem: 9 }]))
@@tests
test('Tìm đúng người', () => { expect(caoNhat([{ ten: 'An', diem: 7 }, { ten: 'Mai', diem: 9 }, { ten: 'Tú', diem: 5 }])).toEqual(['Mai', 9]) })
test('Một người', () => { expect(caoNhat([{ ten: 'An', diem: 1 }])).toEqual(['An', 1]) })
@@types
// Tham số là mảng object
type _1 = Expect<Equal<Parameters<typeof caoNhat>[0], { ten: string; diem: number }[]>>
// Trả về tuple [string, number]
type _2 = Expect<Equal<ReturnType<typeof caoNhat>, [string, number]>>
@@hints
- Kiểu trả về là [string, number], không phải (string | number)[].
- reduce không có giá trị khởi đầu sẽ bắt đầu từ phần tử đầu tiên.

@@lesson ts-interface | interface và type | easy | 6
@@theory
Đặt tên cho hình dạng dữ liệu để dùng lại:

```ts run
interface User {
  readonly id: number
  ten: string
  email?: string
}
type ID = string | number

interface Admin extends User {
  quyen: string[]
}
const a: Admin = { id: 1, ten: 'Hà', quyen: ['xoa'] }
console.log(a)
```

- `?`: có thể vắng mặt. `readonly`: không gán lại được.
- `interface` mở rộng bằng `extends`. `type` đặt tên cho **mọi** loại kiểu, kể cả union.

Chọn cái nào? Với object, cả hai đều được. Nhiều nhóm dùng `interface` cho object và `type` cho phần còn lại.
@@task
1. Khai báo interface `SanPham`: `id` (số, chỉ đọc), `ten` (chuỗi), `gia` (số), `moTa` (chuỗi, không bắt buộc)
2. Khai báo interface `SanPhamGiamGia` mở rộng `SanPham`, thêm `phanTram` (số)
3. Viết hàm `giaCuoi(sp)` nhận `SanPhamGiamGia`, trả về giá sau khi giảm
@@starter
interface SanPham {

}

function giaCuoi(sp: any) {
  return 0
}

console.log(giaCuoi({ id: 1, ten: 'Áo', gia: 200, phanTram: 25 }))
@@solution
interface SanPham {
  readonly id: number
  ten: string
  gia: number
  moTa?: string
}

interface SanPhamGiamGia extends SanPham {
  phanTram: number
}

function giaCuoi(sp: SanPhamGiamGia): number {
  return sp.gia * (1 - sp.phanTram / 100)
}

console.log(giaCuoi({ id: 1, ten: 'Áo', gia: 200, phanTram: 25 }))
@@tests
test('Giảm 25%', () => { expect(giaCuoi({ id: 1, ten: 'Áo', gia: 200, phanTram: 25 })).toBe(150) })
test('Không giảm', () => { expect(giaCuoi({ id: 1, ten: 'Áo', gia: 99, phanTram: 0 })).toBe(99) })
@@types
// SanPham đúng hình dạng
type _1 = Expect<Equal<SanPham, { readonly id: number; ten: string; gia: number; moTa?: string }>>
// SanPhamGiamGia mở rộng SanPham
type _2 = Expect<Equal<SanPhamGiamGia['phanTram'], number>>
type _3 = Expect<SanPhamGiamGia extends SanPham ? true : false>
// giaCuoi nhận SanPhamGiamGia
type _4 = Expect<Equal<typeof giaCuoi, (sp: SanPhamGiamGia) => number>>
@@hints
- readonly đứng trước tên trường: readonly id: number
- Giảm 25% nghĩa là còn 75%: gia * (1 - phanTram / 100)

@@lesson ts-union | Union và literal type | easy | 6
@@theory
**Union** (`|`) nghĩa là "một trong các kiểu này". **Literal type** là kiểu chỉ có đúng một giá trị.

```ts run
type CoAo = 'S' | 'M' | 'L'
type KetQua = number | null

const co: CoAo = 'M'
function inID(id: string | number) {
  console.log(typeof id === 'string' ? id.toUpperCase() : id)
}
inID('abc')
inID(7)
console.log(co)
```

`CoAo` an toàn hơn hẳn `string`: gõ nhầm `'XM'` là báo lỗi ngay, và trình soạn thảo gợi ý sẵn các lựa chọn.

Với union, bạn chỉ dùng được những gì **chung** cho mọi kiểu, cho tới khi kiểm tra bằng `typeof`.
@@task
1. Khai báo type `TrangThai` gồm đúng ba giá trị: `'cho'`, `'giao'`, `'xong'`
2. Viết hàm `tiepTheo(t)` nhận và trả về `TrangThai`: `cho` sang `giao`, `giao` sang `xong`, `xong` giữ nguyên
@@starter
type TrangThai = string

function tiepTheo(t: TrangThai): TrangThai {
  return t
}

console.log(tiepTheo('cho'))
@@solution
type TrangThai = 'cho' | 'giao' | 'xong'

function tiepTheo(t: TrangThai): TrangThai {
  return t === 'cho' ? 'giao' : 'xong'
}

console.log(tiepTheo('cho'))
@@tests
test('cho sang giao', () => { expect(tiepTheo('cho')).toBe('giao') })
test('giao sang xong', () => { expect(tiepTheo('giao')).toBe('xong') })
test('xong giữ nguyên', () => { expect(tiepTheo('xong')).toBe('xong') })
@@types
// TrangThai chỉ gồm ba giá trị
type _1 = Expect<Equal<TrangThai, 'cho' | 'giao' | 'xong'>>
// Giá trị lạ bị từ chối
// @ts-expect-error
tiepTheo('huy')
@@hints
- Nối các chuỗi bằng dấu |: 'cho' | 'giao' | 'xong'

@@lesson ts-ham | Kiểu của hàm | medium | 6
@@theory
Hàm cũng có kiểu: danh sách tham số, mũi tên, kiểu trả về.

```ts run
type PhepTinh = (a: number, b: number) => number

const cong: PhepTinh = (a, b) => a + b
const thu = (x: number, y: number, f: PhepTinh) => f(x, y)
console.log(thu(3, 4, cong), thu(3, 4, (a, b) => a * b))
```

Khi đã khai báo `cong: PhepTinh`, bạn không cần ghi kiểu cho `a`, `b` nữa. TypeScript suy ra từ ngữ cảnh.

`void` là kiểu trả về của hàm không trả về gì đáng dùng, thường gặp ở hàm xử lý sự kiện: `() => void`.
@@task
1. Khai báo type `DieuKien`: hàm nhận một `number`, trả về `boolean`
2. Viết hàm `dem(mang, dieuKien)` trả về số phần tử thỏa điều kiện
3. Tạo hằng `laDuong` kiểu `DieuKien`, kiểm tra số lớn hơn 0
@@starter
type DieuKien = any

function dem(mang, dieuKien) {

}

const laDuong = 0

@@solution
type DieuKien = (n: number) => boolean

function dem(mang: number[], dieuKien: DieuKien): number {
  return mang.filter(dieuKien).length
}

const laDuong: DieuKien = (n) => n > 0

console.log(dem([1, -2, 3], laDuong))
@@tests
test('Đếm số dương', () => { expect(dem([1, -2, 3, 0], laDuong)).toBe(2) })
test('Điều kiện khác', () => { expect(dem([1, 2, 3, 4], (n) => n % 2 === 0)).toBe(2) })
test('Mảng rỗng', () => { expect(dem([], laDuong)).toBe(0) })
@@types
// DieuKien là hàm nhận number, trả về boolean
type _1 = Expect<Equal<DieuKien, (n: number) => boolean>>
// dem có kiểu đầy đủ
type _2 = Expect<Equal<typeof dem, (mang: number[], dieuKien: DieuKien) => number>>
// laDuong có kiểu DieuKien
type _3 = Expect<Equal<typeof laDuong, DieuKien>>
@@hints
- Kiểu hàm viết với dấu =>, ví dụ (n: number) => boolean
- filter nhận đúng một hàm như vậy, sau đó lấy .length

@@quiz ts-1-quiz | Ôn tập: Kiểu cơ bản
? Kiểu của TypeScript còn tồn tại khi chương trình chạy không?
- Có, để kiểm tra dữ liệu từ API
+ Không, chúng bị xóa khi biên dịch
- Chỉ interface còn lại
- Tùy trình duyệt
> Vì thế dữ liệu từ bên ngoài vẫn cần kiểm tra lúc chạy, ví dụ bằng Zod mà bạn sẽ gặp ở chặng Express.
? [string, number] là gì?
- Mảng chứa chuỗi hoặc số, dài tùy ý
+ Tuple có đúng 2 phần tử: chuỗi rồi số
- Object có hai khóa
- Union của hai kiểu
> Mảng dài tùy ý chứa cả hai kiểu viết là (string | number)[].
? Vì sao nên tránh any?
- any làm chương trình chạy chậm
+ any tắt kiểm tra kiểu ở mọi nơi nó chạm tới
- any không dùng được với object
- any đã bị xóa
> any lây lan: giá trị lấy ra từ any cũng là any. Nếu chưa biết kiểu, dùng unknown.
