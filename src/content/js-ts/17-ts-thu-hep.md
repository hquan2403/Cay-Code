@@unit ts-2 | ts | Nền tảng TypeScript | Thu hẹp kiểu | ts
@@summary
Từ "có thể là A hoặc B" đến "chắc chắn là A". Đây là kỹ năng dùng hằng ngày khi viết TypeScript.
@@goals
- Thu hẹp union bằng typeof, in, ===
- Thiết kế dữ liệu với discriminated union
- Viết type guard cho dữ liệu không rõ nguồn gốc
@@guide
- TypeScript đọc if và return của bạn. Cứ viết JavaScript tự nhiên, kiểu sẽ tự thu hẹp theo.
- Khi định dùng as để ép kiểu, dừng lại và thử thu hẹp trước.
@@project
Mô hình hóa một đơn hàng bằng discriminated union: mới tạo, đang giao (có mã vận đơn), đã giao (có ngày nhận), đã hủy (có lý do). Viết hàm hiển thị cho từng trạng thái.
@@docs
- Narrowing | https://www.typescriptlang.org/docs/handbook/2/narrowing.html

@@lesson ts-narrow | Thu hẹp với typeof | easy | 5
@@theory
Sau mỗi phép kiểm tra, TypeScript hiểu thêm về biến:

```ts run
function doDai(x: string | string[] | null) {
  if (x === null) return 0
  if (typeof x === 'string') return x.trim().length
  return x.length
}
console.log(doDai(' hi '), doDai(['a']), doDai(null))
```

Ở dòng cuối, `x` chắc chắn là `string[]`, vì hai khả năng kia đã `return`.

Các cách thu hẹp: `typeof x === '...'`, `x === null`, `Array.isArray(x)`, `x instanceof Date`, `'khoa' in x`.
@@task
Viết hàm `dinhDang(x)` nhận `number | string | Date | null`, trả về `string`:

- `null`: `'Trống'`
- Số: cố định 2 chữ số thập phân, dùng `toFixed(2)`
- Chuỗi: viết hoa
- `Date`: lấy năm, dạng `'Năm 2026'`

Không dùng `as` hay `any`.
@@starter
function dinhDang(x: number | string | Date | null): string {
  return ''
}

console.log(dinhDang(3.14159))
@@solution
function dinhDang(x: number | string | Date | null): string {
  if (x === null) return 'Trống'
  if (typeof x === 'number') return x.toFixed(2)
  if (typeof x === 'string') return x.toUpperCase()
  return `Năm ${x.getFullYear()}`
}

console.log(dinhDang(3.14159))
@@tests
test('Số', () => { expect(dinhDang(3.14159)).toBe('3.14') })
test('Chuỗi', () => { expect(dinhDang('abc')).toBe('ABC') })
test('Ngày', () => { expect(dinhDang(new Date(2026, 5, 1))).toBe('Năm 2026') })
test('null', () => { expect(dinhDang(null)).toBe('Trống') })
test('Không ép kiểu', () => { expect(/\bas\s+\w|\bany\b/.test(source), 'code có dùng as hoặc any').toBe(false) })
@@types
// Chữ ký hàm giữ nguyên
type _1 = Expect<Equal<typeof dinhDang, (x: number | string | Date | null) => string>>
@@hints
- Loại null đầu tiên bằng x === null.
- Sau khi loại null, number và string, x chỉ còn có thể là Date.

@@lesson ts-discriminated | Discriminated union | medium | 7
@@theory
Mẫu thiết kế quan trọng nhất của TypeScript. Mỗi trường hợp có chung một trường **nhãn** với giá trị khác nhau:

```ts run
type TaiDuLieu =
  | { trangThai: 'dangTai' }
  | { trangThai: 'xong'; data: string[] }
  | { trangThai: 'loi'; thongBao: string }

function ve(t: TaiDuLieu) {
  switch (t.trangThai) {
    case 'dangTai': return 'Đang tải...'
    case 'xong': return `${t.data.length} mục`
    case 'loi': return `Lỗi: ${t.thongBao}`
  }
}
console.log(ve({ trangThai: 'xong', data: ['a'] }))
```

Trong nhánh `'xong'`, TypeScript biết chắc có `data`. Ở nhánh khác, đọc `data` là báo lỗi.

So với một object có `data?`, `loi?`, `dangTai?`, cách này khiến các trạng thái vô lý như "vừa lỗi vừa có dữ liệu" **không thể viết ra được**.
@@task
1. Khai báo type `Hinh` gồm ba dạng, nhãn là `loai`:
   - `'tron'` với `banKinh: number`
   - `'vuong'` với `canh: number`
   - `'chuNhat'` với `dai: number` và `rong: number`
2. Viết hàm `dienTich(h: Hinh): number`
@@starter
type Hinh = any

function dienTich(h: Hinh): number {
  return 0
}

console.log(dienTich({ loai: 'vuong', canh: 4 }))
@@solution
type Hinh =
  | { loai: 'tron'; banKinh: number }
  | { loai: 'vuong'; canh: number }
  | { loai: 'chuNhat'; dai: number; rong: number }

function dienTich(h: Hinh): number {
  switch (h.loai) {
    case 'tron':
      return Math.PI * h.banKinh ** 2
    case 'vuong':
      return h.canh ** 2
    case 'chuNhat':
      return h.dai * h.rong
  }
}

console.log(dienTich({ loai: 'vuong', canh: 4 }))
@@tests
test('Hình tròn', () => { expect(dienTich({ loai: 'tron', banKinh: 2 })).toBeCloseTo(12.566) })
test('Hình vuông', () => { expect(dienTich({ loai: 'vuong', canh: 4 })).toBe(16) })
test('Hình chữ nhật', () => { expect(dienTich({ loai: 'chuNhat', dai: 5, rong: 3 })).toBe(15) })
@@types
// Nhãn loai gồm ba giá trị
type _1 = Expect<Equal<Hinh['loai'], 'tron' | 'vuong' | 'chuNhat'>>
// Mỗi dạng có đúng trường của nó
type _2 = Expect<Equal<Extract<Hinh, { loai: 'chuNhat' }>, { loai: 'chuNhat'; dai: number; rong: number }>>
// Trộn sai trường thì báo lỗi
// @ts-expect-error
const _h: Hinh = { loai: 'tron', canh: 3 }
@@hints
- Mỗi dạng là một object, nối với nhau bằng |
- switch (h.loai), trong từng case TypeScript chỉ cho dùng trường của dạng đó.

@@lesson ts-never | Kiểm tra đủ trường hợp với never | medium | 6
@@theory
`never` là kiểu **không có giá trị nào**. Khi bạn đã xử lý hết các trường hợp, biến còn lại có kiểu `never`.

```ts
function khongTheToi(x: never): never {
  throw new Error(`Chưa xử lý: ${JSON.stringify(x)}`)
}
```

Đặt nó ở nhánh `default`. Hôm nay mọi thứ vẫn ổn. Ngày mai có người thêm một giá trị vào union mà quên cập nhật, chỗ này **báo lỗi ngay khi biên dịch**, vì giá trị mới không gán được cho `never`.

```ts
default:
  return khongTheToi(mau)
```
@@task
Hệ thống vừa thêm phương thức thanh toán `'momo'` nhưng hàm `phi` chưa cập nhật, nên TypeScript đang báo lỗi. Hãy thêm nhánh còn thiếu:

- `'tienMat'`: phí `0`
- `'the'`: phí 2% của số tiền
- `'momo'`: phí 1% của số tiền

Giữ nguyên nhánh `default`.
@@starter
type ThanhToan = 'tienMat' | 'the' | 'momo'

function khongTheToi(x: never): never {
  throw new Error(`Chưa xử lý: ${x}`)
}

function phi(cach: ThanhToan, tien: number): number {
  switch (cach) {
    case 'tienMat':
      return 0
    case 'the':
      return tien * 0.02
    default:
      return khongTheToi(cach)
  }
}

console.log(phi('the', 1000))
@@solution
type ThanhToan = 'tienMat' | 'the' | 'momo'

function khongTheToi(x: never): never {
  throw new Error(`Chưa xử lý: ${x}`)
}

function phi(cach: ThanhToan, tien: number): number {
  switch (cach) {
    case 'tienMat':
      return 0
    case 'the':
      return tien * 0.02
    case 'momo':
      return tien * 0.01
    default:
      return khongTheToi(cach)
  }
}

console.log(phi('the', 1000))
@@tests
test('Tiền mặt', () => { expect(phi('tienMat', 1000)).toBe(0) })
test('Thẻ', () => { expect(phi('the', 1000)).toBe(20) })
test('MoMo', () => { expect(phi('momo', 1000)).toBe(10) })
test('Vẫn giữ nhánh default', () => { expect(/default:\s*return khongTheToi\(cach\)/.test(source), 'còn nhánh default').toBe(true) })
@@types
// ThanhToan vẫn đủ ba giá trị
type _1 = Expect<Equal<ThanhToan, 'tienMat' | 'the' | 'momo'>>
@@hints
- Đọc lỗi ở dòng khongTheToi(cach): nó nói thẳng giá trị nào chưa được xử lý.

@@lesson ts-guard | unknown và type guard | medium | 8
@@theory
Dữ liệu từ bên ngoài (API, `JSON.parse`, localStorage) có thể là bất cứ thứ gì. Kiểu trung thực cho nó là `unknown`: khác với `any`, bạn phải kiểm tra trước khi dùng.

**Type guard** là hàm trả về `boolean` với kiểu đặc biệt `x is T`:

```ts run
function laChuoi(x: unknown): x is string {
  return typeof x === 'string'
}
const thu: unknown = 'hello'
if (laChuoi(thu)) console.log(thu.toUpperCase())
```

Khi hàm trả về `true`, TypeScript coi `x` là `string` trong nhánh đó.

Với object, kiểm tra theo thứ tự: là object, không phải `null`, có khóa, khóa đúng kiểu.

```ts
typeof x === 'object' && x !== null && 'id' in x && typeof x.id === 'number'
```
@@task
1. Viết type guard `laUser(x: unknown): x is User`, kiểm tra `x` có `id` là số và `ten` là chuỗi
2. Viết hàm `docUser(json: string): User | null`: phân tích JSON, trả về user nếu hợp lệ. JSON hỏng hoặc sai hình dạng thì trả về `null`
@@starter
interface User {
  id: number
  ten: string
}

function laUser(x: unknown): boolean {
  return true
}

function docUser(json: string): User | null {
  return JSON.parse(json)
}

console.log(docUser('{"id":1,"ten":"An"}'))
@@solution
interface User {
  id: number
  ten: string
}

function laUser(x: unknown): x is User {
  return (
    typeof x === 'object' && x !== null &&
    'id' in x && typeof x.id === 'number' &&
    'ten' in x && typeof x.ten === 'string'
  )
}

function docUser(json: string): User | null {
  try {
    const x: unknown = JSON.parse(json)
    return laUser(x) ? x : null
  } catch {
    return null
  }
}

console.log(docUser('{"id":1,"ten":"An"}'))
@@tests
test('User hợp lệ', () => { expect(docUser('{"id":1,"ten":"An"}')).toEqual({ id: 1, ten: 'An' }) })
test('Sai kiểu trường', () => { expect(docUser('{"id":"1","ten":"An"}')).toBeNull() })
test('Thiếu trường, null, số', () => { expect(docUser('{"id":1}')).toBeNull(); expect(docUser('null')).toBeNull(); expect(docUser('5')).toBeNull() })
test('JSON hỏng', () => { expect(docUser('{abc')).toBeNull() })
@@types
// laUser là type guard
type _1 = Expect<Equal<typeof laUser, (x: unknown) => x is User>>
// docUser trả về User | null
type _2 = Expect<Equal<ReturnType<typeof docUser>, User | null>>
@@hints
- Đổi kiểu trả về từ boolean sang x is User.
- typeof null là 'object', nên phải loại null riêng.
- JSON.parse ném lỗi khi chuỗi hỏng, bọc nó trong try/catch.

@@quiz ts-2-quiz | Ôn tập: Thu hẹp kiểu
? unknown khác any ở điểm nào?
- unknown chỉ dùng cho object
+ unknown bắt bạn kiểm tra trước khi dùng
- unknown chạy nhanh hơn
- Hai cái giống nhau
> any cho phép làm mọi thứ mà không kiểm tra gì. unknown an toàn vì buộc phải thu hẹp trước.
? Trường nhãn trong discriminated union nên có kiểu gì?
- string
- boolean | string
+ Literal type, ví dụ 'xong' | 'loi'
- any
> Mỗi nhánh cần giá trị nhãn khác nhau, cố định, để TypeScript phân biệt được.
? Sau if (!user) return, kiểu của user: User | undefined là gì?
+ User
- User | undefined
- undefined
- never
> Nhánh undefined đã thoát khỏi hàm, nên phía dưới chỉ còn User.
