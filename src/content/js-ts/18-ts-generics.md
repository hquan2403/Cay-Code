@@unit ts-3 | ts | TypeScript chuyên sâu | Generics | ts
@@summary
Viết code dùng được với nhiều kiểu mà vẫn giữ thông tin kiểu chính xác. Mọi thư viện TypeScript đều dựa vào generics.
@@goals
- Viết hàm có tham số kiểu
- Giới hạn tham số kiểu bằng extends và keyof
- Tạo class và type generic
@@guide
- Đọc <T> là "với một kiểu T nào đó". T là tham số, nhưng là tham số của kiểu.
- Nếu T chỉ xuất hiện một lần trong chữ ký hàm, có lẽ bạn không cần generic.
@@project
Viết hàm groupBy<T, K>(ds, layKhoa) trả về Map<K, T[]> với kiểu đầy đủ, rồi dùng nó nhóm học sinh theo lớp.
@@docs
- Generics | https://www.typescriptlang.org/docs/handbook/2/generics.html

@@lesson ts-generic | Hàm generic đầu tiên | medium | 6
@@theory
Hàm lấy phần tử đầu của mảng nên trả về kiểu gì? Nếu dùng `any`, ta mất hết thông tin. **Generic** cho phép hàm nhớ kiểu đã đưa vào:

```ts run
function boc<T>(x: T): { giaTri: T } {
  return { giaTri: x }
}
const a = boc(5)
const b = boc('hi')
console.log(a.giaTri.toFixed(1), b.giaTri.toUpperCase())
```

`T` là một chỗ trống cho kiểu. Khi gọi `boc(5)`, TypeScript tự điền `T = number`, nên `a.giaTri` là `number`.

Bạn không cần viết `boc<number>(5)`, trừ khi TypeScript không suy ra được.
@@task
Viết hàm generic `cuoi` nhận mảng các phần tử kiểu `T`, trả về phần tử cuối cùng hoặc `undefined` nếu mảng rỗng. Kiểu trả về là `T | undefined`.
@@starter
function cuoi(mang: any[]): any {

}

console.log(cuoi([1, 2, 3]))
@@solution
function cuoi<T>(mang: T[]): T | undefined {
  return mang[mang.length - 1]
}

console.log(cuoi([1, 2, 3]))
@@tests
test('Mảng số', () => { expect(cuoi([1, 2, 3])).toBe(3) })
test('Mảng chuỗi', () => { expect(cuoi(['a'])).toBe('a') })
test('Mảng rỗng', () => { expect(cuoi([])).toBeUndefined() })
@@types
// Giữ đúng kiểu phần tử
const _a = cuoi([1, 2])
type _1 = Expect<Equal<typeof _a, number | undefined>>
const _b = cuoi([{ ten: 'An' }])
type _2 = Expect<Equal<typeof _b, { ten: string } | undefined>>
@@hints
- Khai báo tham số kiểu ngay sau tên hàm: function cuoi<T>(...)
- Tham số là T[], trả về T | undefined.

@@lesson ts-keyof | Ràng buộc với extends và keyof | medium | 7
@@theory
Đôi khi `T` không thể là bất cứ thứ gì. `extends` đặt điều kiện:

```ts run
function daiHon<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b
}
console.log(daiHon('xin', 'chào'), daiHon([1, 2], [3]))
```

`keyof T` là union tên các khóa của `T`. `T[K]` là kiểu của giá trị tại khóa `K`.

```ts
interface User { id: number; ten: string }
type Khoa = keyof User        // 'id' | 'ten'
type KieuTen = User['ten']    // string
```

Ghép lại, `<T, K extends keyof T>` nghĩa là "K phải là một khóa có thật của T".
@@task
Viết hàm `layCot(ds, khoa)`: nhận mảng object và tên một khóa, trả về mảng giá trị tại khóa đó.

- `layCot(users, 'ten')` phải có kiểu `string[]`
- `layCot(users, 'abc')` phải báo lỗi kiểu
@@starter
function layCot(ds: any[], khoa: string) {
  return ds.map((x) => x[khoa])
}

const users = [{ id: 1, ten: 'An' }, { id: 2, ten: 'Mai' }]
console.log(layCot(users, 'ten'))
@@solution
function layCot<T, K extends keyof T>(ds: T[], khoa: K): T[K][] {
  return ds.map((x) => x[khoa])
}

const users = [{ id: 1, ten: 'An' }, { id: 2, ten: 'Mai' }]
console.log(layCot(users, 'ten'))
@@tests
test('Cột tên', () => { expect(layCot([{ id: 1, ten: 'An' }, { id: 2, ten: 'Mai' }], 'ten')).toEqual(['An', 'Mai']) })
test('Cột id', () => { expect(layCot([{ id: 1 }, { id: 2 }], 'id')).toEqual([1, 2]) })
@@types
// Kiểu kết quả theo đúng khóa
const _t = layCot([{ id: 1, ten: 'An' }], 'ten')
type _1 = Expect<Equal<typeof _t, string[]>>
const _i = layCot([{ id: 1, ten: 'An' }], 'id')
type _2 = Expect<Equal<typeof _i, number[]>>
// Khóa không tồn tại thì báo lỗi
// @ts-expect-error
layCot([{ id: 1 }], 'abc')
@@hints
- Cần hai tham số kiểu: T cho object, K cho khóa.
- K extends keyof T, và kiểu trả về là mảng của T[K], viết là T[K][]

@@lesson ts-stack | Class generic | medium | 7
@@theory
Class, interface, type đều nhận tham số kiểu:

```ts run
class Hop<T> {
  constructor(private x: T) {}
  mo(): T { return this.x }
}
const h = new Hop(['a', 'b'])
console.log(h.mo().length)
```

Khi khởi tạo rỗng, TypeScript không đoán được `T`, bạn phải ghi rõ: `new Set<string>()`, `new Map<string, number>()`.

`private x: T` trong constructor là cách viết tắt: vừa khai báo thuộc tính, vừa gán giá trị.
@@task
Viết class `NganXep<T>`:

- `day(x: T)`: thêm vào đỉnh, trả về `this` để gọi nối tiếp
- `lay()`: lấy ra và trả về phần tử ở đỉnh, kiểu `T | undefined`
- `dinh`: getter xem phần tử ở đỉnh mà không lấy ra
- `soLuong`: getter cho số phần tử
@@starter
class NganXep {

}

@@solution
class NganXep<T> {
  private ds: T[] = []

  day(x: T): this {
    this.ds.push(x)
    return this
  }

  lay(): T | undefined {
    return this.ds.pop()
  }

  get dinh(): T | undefined {
    return this.ds[this.ds.length - 1]
  }

  get soLuong(): number {
    return this.ds.length
  }
}

console.log(new NganXep<number>().day(1).day(2).dinh)
@@tests
test('Vào sau ra trước', () => { const s = new NganXep<number>(); s.day(1).day(2); expect(s.lay()).toBe(2); expect(s.lay()).toBe(1); expect(s.lay()).toBeUndefined() })
test('dinh không lấy phần tử ra', () => { const s = new NganXep<string>(); s.day('a'); expect(s.dinh).toBe('a'); expect(s.soLuong).toBe(1) })
@@types
// Giữ đúng kiểu phần tử
const _s = new NganXep<string>().day('a')
const _x = _s.lay()
type _1 = Expect<Equal<typeof _x, string | undefined>>
type _2 = Expect<Equal<typeof _s.soLuong, number>>
// Đẩy sai kiểu thì báo lỗi
// @ts-expect-error
new NganXep<string>().day(5)
@@hints
- Khai báo class NganXep<T> và một mảng riêng tư private ds: T[] = []
- day kết thúc bằng return this để gọi nối tiếp.

@@lesson ts-result | Kiểu Result cho lỗi | hard | 9
@@theory
`throw` không hiện trong kiểu của hàm, nên người gọi dễ quên bắt lỗi. Một cách khác là **trả về lỗi như một giá trị**:

```ts
type Result<T, E = Error> =
  | { ok: true; giaTri: T }
  | { ok: false; loi: E }
```

`E = Error` là tham số kiểu **mặc định**, giống tham số mặc định của hàm.

Người gọi buộc phải kiểm tra `ok` trước khi đụng tới `giaTri`. Discriminated union lo phần còn lại.

```ts
const r = chia(10, 0)
if (r.ok) console.log(r.giaTri)
else console.log(r.loi.message)
```
@@task
1. Khai báo `Result<T, E = Error>` như trên
2. Viết `thu<T>(ham: () => T): Result<T>`: chạy `ham`, gói kết quả hoặc lỗi. Nếu thứ bị ném ra không phải `Error`, bọc nó bằng `new Error(String(x))`
3. Viết `hoac<T>(r: Result<T>, macDinh: T): T`: lấy giá trị, hoặc dùng mặc định khi lỗi
@@starter
type Result<T> = any

function thu(ham: any): any {

}

function hoac(r: any, macDinh: any): any {

}

console.log(thu(() => JSON.parse('{hỏng')))
@@solution
type Result<T, E = Error> = { ok: true; giaTri: T } | { ok: false; loi: E }

function thu<T>(ham: () => T): Result<T> {
  try {
    return { ok: true, giaTri: ham() }
  } catch (e) {
    return { ok: false, loi: e instanceof Error ? e : new Error(String(e)) }
  }
}

function hoac<T>(r: Result<T>, macDinh: T): T {
  return r.ok ? r.giaTri : macDinh
}

console.log(thu(() => JSON.parse('{hỏng')))
@@tests
test('Thành công', () => { expect(thu(() => 5)).toEqual({ ok: true, giaTri: 5 }) })
test('Thất bại', () => { const r: any = thu(() => { throw new Error('hỏng') }); expect(r.ok).toBe(false); expect(r.loi.message).toBe('hỏng') })
test('Ném ra thứ không phải Error', () => { const r: any = thu(() => { throw 'chuỗi' }); expect(r.loi).toBeInstanceOf(Error); expect(r.loi.message).toBe('chuỗi') })
test('hoac', () => { expect(hoac(thu(() => 1), 0)).toBe(1); expect(hoac(thu<number>(() => { throw 1 }), 0)).toBe(0) })
@@types
// Result có hai nhánh, E mặc định là Error
type _1 = Expect<Equal<Result<number>, { ok: true; giaTri: number } | { ok: false; loi: Error }>>
type _2 = Expect<Equal<Result<number, string>, { ok: true; giaTri: number } | { ok: false; loi: string }>>
// thu giữ kiểu trả về của hàm
const _r = thu(() => 'x')
type _3 = Expect<Equal<typeof _r, Result<string>>>
// hoac trả về T
const _h = hoac(thu(() => 1), 0)
type _4 = Expect<Equal<typeof _h, number>>
@@hints
- Trong catch, biến e có kiểu unknown. Dùng instanceof Error để thu hẹp.
- hoac chỉ cần một toán tử ba ngôi trên r.ok.

@@quiz ts-3-quiz | Ôn tập: Generics
? keyof { a: number; b: string } là gì?
- number | string
+ 'a' | 'b'
- ['a', 'b']
- string
> keyof lấy tên các khóa. Muốn lấy kiểu các giá trị, viết T[keyof T].
? T extends { id: number } nghĩa là gì?
- T phải là đúng { id: number }
+ T có ít nhất trường id kiểu number
- T kế thừa một class
- T có thể thiếu id
> T được phép có thêm các trường khác. Điều kiện chỉ nói phần tối thiểu.
? Vì sao new Map() nên viết thành new Map<string, number>()?
- Để chạy nhanh hơn
+ Vì Map rỗng không cho TypeScript manh mối để suy luận
- Vì Map chỉ nhận chuỗi
- Không cần thiết trong mọi trường hợp
> Không ghi rõ, bạn nhận được Map<any, any> và mất hết kiểm tra kiểu.
