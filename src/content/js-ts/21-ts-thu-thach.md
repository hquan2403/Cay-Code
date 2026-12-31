@@unit ts-5 | ts | Để dành | TypeScript nâng cao: viết thư viện | ts
@@summary
Khi dùng thư viện tốt, bạn gõ sai một chữ là nó báo ngay, dù chẳng khai báo kiểu gì. Chương này bạn đứng ở phía bên kia: người viết ra những kiểu đó.
@@later
Khi đã dùng TypeScript trong một dự án React hoặc Express. Lúc đó bạn sẽ thấy vì sao cần những kiểu phức tạp này.
@@goals
- Viết kiểu đệ quy cho dữ liệu lồng nhau
- Để kiểu tự suy ra từ cách người dùng gọi hàm
- Tự làm một thư viện kiểm tra dữ liệu giống Zod
@@guide
- Rê chuột lên tên biến và type trong trình soạn thảo để xem TypeScript đang hiểu gì.
- Viết trường hợp đơn giản nhất trước, rồi mới thêm đệ quy.
- Bên trong thư viện đôi khi cần ép kiểu bằng as. Điều đó chấp nhận được khi mặt ngoài vẫn chính xác.
@@project
Làm vài bài trong bộ type-challenges, bắt đầu từ mức Easy.
@@docs
- type-challenges | https://github.com/type-challenges/type-challenges
- Total TypeScript | https://www.totaltypescript.com

@@lesson ts-brand | Kiểu có nhãn: không nhầm hai loại id | medium | 12
@@theory
TypeScript so kiểu theo **cấu trúc**, không theo tên. Vì vậy đoạn này không báo lỗi:

```ts
type UserId = number
type OrderId = number
function xoaDon(id: OrderId) {}
const user: UserId = 7
xoaDon(user) // xóa nhầm đơn số 7
```

Mẹo của nhiều dự án lớn: gắn thêm một **nhãn** chỉ tồn tại trong kiểu, lúc chạy không có gì cả.

```ts
type Nhan<T, N extends string> = T & { readonly __nhan: N }
type UserId = Nhan<number, 'UserId'>
```

Giờ `number` thường không gán được vào `UserId`, nên phải đi qua một hàm tạo. Hàm đó là chỗ duy nhất dùng `as`, và cũng là chỗ tốt nhất để kiểm tra dữ liệu. Có trong tay một `Email` nghĩa là nó **chắc chắn đã được kiểm tra**.
@@task
1. Viết `Nhan<T, N extends string>` như trên
2. Khai báo `UserId` và `OrderId` từ `number`, `Email` từ `string`, nhãn trùng tên kiểu
3. Viết `taoUserId(n: number): UserId`, ném lỗi nếu `n` không phải số nguyên dương
4. Viết type guard `laEmail(s: string): s is Email`, chuỗi có dạng `x@y.z`
@@starter
type Nhan<T, N extends string> = T
type UserId = number
type OrderId = number
type Email = string

function taoUserId(n: number): UserId {
  return n
}

function laEmail(s: string): boolean {
  return true
}
@@solution
type Nhan<T, N extends string> = T & { readonly __nhan: N }
type UserId = Nhan<number, 'UserId'>
type OrderId = Nhan<number, 'OrderId'>
type Email = Nhan<string, 'Email'>

function taoUserId(n: number): UserId {
  if (!Number.isInteger(n) || n <= 0) throw new Error('Id phải là số nguyên dương')
  return n as UserId
}

function laEmail(s: string): s is Email {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
}
@@tests
test('taoUserId trả về đúng số', () => { expect(taoUserId(7)).toBe(7) })
test('taoUserId từ chối số sai', () => { for (const n of [0, -1, 1.5, NaN]) expect(() => taoUserId(n), `taoUserId(${n})`).toThrow() })
test('laEmail', () => { expect(laEmail('lan@mail.vn')).toBe(true); for (const s of ['lan', 'lan@', '@mail.vn', 'lan@mail', 'a b@c.vn']) expect(laEmail(s), `laEmail('${s}')`).toBe(false) })
@@types
// Số thường không phải UserId
type _br1 = Expect<Equal<number extends UserId ? true : false, false>>
// UserId vẫn dùng được như number
type _br2 = Expect<Equal<UserId extends number ? true : false, true>>
// UserId và OrderId không lẫn vào nhau
type _br3 = Expect<Equal<UserId extends OrderId ? true : false, false>>
// laEmail thu hẹp kiểu
const _s = 'a@b.vn' as string
const _e = laEmail(_s) ? _s : null
type _br4 = Expect<Equal<typeof _e, Email | null>>
@@hints
- T & { readonly __nhan: N } là giao của giá trị thật với một trường chỉ có trong kiểu.
- Ép kiểu một lần duy nhất trong hàm tạo: return n as UserId
- Kiểu trả về s is Email biến hàm boolean thành type guard.

@@lesson ts-deep | Kiểu đệ quy cho object lồng nhau | hard | 15
@@theory
`Partial<T>` chỉ có tác dụng ở **lớp ngoài cùng**:

```ts
type C = { giaoDien: { mau: string; co: number } }
const c: Partial<C> = { giaoDien: { mau: 'đỏ' } } // lỗi: thiếu co
```

Với cấu hình nhiều lớp, ta muốn ghi đè đúng một trường sâu bên trong. Cần kiểu **gọi lại chính nó**:

```ts
type Sau<T> = { [K in keyof T]?: Sau<T[K]> }
```

Có hai thứ phải chừa ra. **Hàm** cũng là object, đi vào trong sẽ làm hỏng nó. **Mảng** thì nên thay cả mảng, chứ ghi đè nửa mảng rất khó hiểu.

Phía code chạy cũng đệ quy y như vậy: hai bên cùng là object thường thì gộp tiếp, còn lại thì lấy giá trị mới.
@@task
1. `TuyChonSau<T>`: mọi trường ở mọi lớp đều tùy chọn. Hàm và mảng giữ nguyên
2. `ghiDe<T extends object>(goc: T, moi: TuyChonSau<T>): T`: trả về object mới đã gộp, không sửa `goc`. Mảng thì thay cả mảng. Giá trị `undefined` thì bỏ qua, giữ bản gốc
@@starter
type TuyChonSau<T> = Partial<T>

function ghiDe<T extends object>(goc: T, moi: TuyChonSau<T>): T {
  return { ...goc, ...moi }
}

const macDinh = { giaoDien: { mau: 'cam', co: 14 }, phim: ['ctrl', 's'] }
console.log(ghiDe(macDinh, { giaoDien: { co: 16 } }))
@@solution
type TuyChonSau<T> = T extends ((...a: any[]) => any) | readonly any[]
  ? T
  : T extends object
    ? { [K in keyof T]?: TuyChonSau<T[K]> }
    : T

const laObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x)

function ghiDe<T extends object>(goc: T, moi: TuyChonSau<T>): T {
  const ra = { ...goc } as Record<string, unknown>
  for (const [k, v] of Object.entries(moi as object)) {
    if (v === undefined) continue
    const cu = ra[k]
    ra[k] = laObject(cu) && laObject(v) ? ghiDe(cu, v) : v
  }
  return ra as T
}

const macDinh = { giaoDien: { mau: 'cam', co: 14 }, phim: ['ctrl', 's'] }
console.log(ghiDe(macDinh, { giaoDien: { co: 16 } }))
@@tests
const G = () => ({ a: { b: { c: 1, d: 2 }, e: 'x' }, m: [1, 2, 3] })
test('Ghi đè trường nằm sâu', () => { expect(ghiDe(G(), { a: { b: { c: 9 } } })).toEqual({ a: { b: { c: 9, d: 2 }, e: 'x' }, m: [1, 2, 3] }) })
test('Mảng thay cả mảng', () => { expect(ghiDe(G(), { m: [7] }).m).toEqual([7]) })
test('undefined giữ bản gốc', () => { expect(ghiDe(G(), { a: { e: undefined } }).a.e).toBe('x') })
test('Không sửa bản gốc', () => { const g = G(); ghiDe(g, { a: { b: { c: 9 } } }); expect(g).toEqual(G()) })
@@types
type _Goc = { a: { b: number; c: string }; ds: number[]; f: () => void }
// Tùy chọn ở mọi lớp
type _dp1 = Expect<Equal<TuyChonSau<_Goc>['a'], { b?: number; c?: string } | undefined>>
// Mảng và hàm giữ nguyên
type _dp2 = Expect<Equal<TuyChonSau<_Goc>['ds'], number[] | undefined>>
type _dp3 = Expect<Equal<TuyChonSau<_Goc>['f'], (() => void) | undefined>>
@@hints
- Ba nhánh: hàm hoặc mảng thì giữ T, object thì mapped type có dấu ? gọi lại TuyChonSau, còn lại thì T.
- Viết type guard laObject loại null và mảng ra, dùng cho cả hai vế.
- Trong ghiDe, làm việc với Record<string, unknown> rồi as T ở dòng cuối.

@@lesson ts-path | Đường dẫn an toàn kiểu | hard | 20
@@theory
Nhiều thư viện nhận đường dẫn dạng chuỗi: `form.watch('user.address.city')`, `t('home.title')`. Gõ sai một chữ mà vẫn báo đỏ, vì chúng tính ra **mọi đường dẫn hợp lệ** từ kiểu dữ liệu.

Hai mảnh ghép:

**Sinh đường dẫn.** Với mỗi khóa `K`, đường dẫn là `K`, hoặc `K` nối dấu chấm với một đường dẫn bên trong `T[K]`. Mapped type tạo ra một object, rồi `[keyof T]` ở cuối lấy ra union mọi giá trị.

**Lấy kiểu ở cuối đường.** Tách chuỗi bằng `infer`:

```ts
type Dau<P> = P extends `${infer K}.${infer Con}` ? K : P
type A = Dau<'user.name'> // 'user'
```

Bóc từng đoạn, đi sâu vào `T[K]`, tới khi hết dấu chấm.
@@task
1. `DuongDan<T>`: union mọi đường dẫn, gồm cả các chặng giữa. Với `{ a: { b: number } }` là `'a' | 'a.b'`. Chỉ cần đi vào object thường, mảng thì dừng lại
2. `GiaTriTai<T, P>`: kiểu của giá trị tại đường dẫn `P`
3. `lay(obj, duongDan)`: trả về giá trị tại đó, kiểu chính xác
@@starter
type DuongDan<T> = string
type GiaTriTai<T, P> = any

function lay<T extends object, P extends DuongDan<T>>(obj: T, duongDan: P): GiaTriTai<T, P> {
  return undefined
}

const nguoi = { ten: 'Lan', diaChi: { pho: 'Hàng Bạc', so: 12 } }
console.log(lay(nguoi, 'diaChi.pho'))
@@solution
type DuongDan<T> = {
  [K in keyof T & string]: T[K] extends readonly any[]
    ? K
    : T[K] extends object
      ? K | `${K}.${DuongDan<T[K]>}`
      : K
}[keyof T & string]

type GiaTriTai<T, P> = P extends `${infer K}.${infer Con}`
  ? K extends keyof T
    ? GiaTriTai<T[K], Con>
    : never
  : P extends keyof T
    ? T[P]
    : never

function lay<T extends object, P extends DuongDan<T>>(obj: T, duongDan: P): GiaTriTai<T, P> {
  let x: any = obj
  for (const k of (duongDan as string).split('.')) x = x[k]
  return x
}

const nguoi = { ten: 'Lan', diaChi: { pho: 'Hàng Bạc', so: 12 } }
console.log(lay(nguoi, 'diaChi.pho'))
@@tests
const D = { ten: 'Lan', diaChi: { pho: 'Hàng Bạc', toaDo: { x: 1, y: 2 } }, the: ['a'] }
test('Một đoạn', () => { expect(lay(D, 'ten')).toBe('Lan') })
test('Nhiều đoạn', () => { expect(lay(D, 'diaChi.toaDo.y')).toBe(2) })
test('Chặng giữa', () => { expect(lay(D, 'diaChi.toaDo')).toEqual({ x: 1, y: 2 }) })
test('Dừng ở mảng', () => { expect(lay(D, 'the')).toEqual(['a']) })
@@types
type _D = { ten: string; diaChi: { pho: string; toaDo: { x: number } }; the: string[] }
// DuongDan liệt kê đủ
type _pa1 = Expect<Equal<DuongDan<_D>, 'ten' | 'diaChi' | 'diaChi.pho' | 'diaChi.toaDo' | 'diaChi.toaDo.x' | 'the'>>
// GiaTriTai
type _pa2 = Expect<Equal<GiaTriTai<_D, 'diaChi.toaDo.x'>, number>>
type _pa3 = Expect<Equal<GiaTriTai<_D, 'diaChi.toaDo'>, { x: number }>>
type _pa4 = Expect<Equal<GiaTriTai<_D, 'the'>, string[]>>
// lay suy ra đúng kiểu
const _kq = lay({ a: { b: 'x' } }, 'a.b')
type _pa5 = Expect<Equal<typeof _kq, string>>
@@hints
- keyof T & string loại các khóa kiểu number và symbol, để ghép được vào template literal.
- Khuôn của DuongDan: { [K in keyof T & string]: K | `${K}.${DuongDan<T[K]>}` }[keyof T & string], thêm điều kiện để dừng ở giá trị thường và mảng.
- GiaTriTai: nếu P khớp `${infer K}.${infer Con}` thì đi vào T[K] với phần còn lại, không thì là T[P].

@@lesson ts-emitter | Bộ phát sự kiện có kiểu | hard | 15
@@theory
Bộ phát sự kiện bình thường nhận tên sự kiện là chuỗi và dữ liệu bất kỳ. Gõ nhầm tên hay gửi sai dữ liệu đều im lặng, và bạn mất cả buổi chiều đi tìm.

Cho người dùng khai báo một **bảng sự kiện** một lần:

```ts
type SuKien = {
  dangNhap: { ten: string }
  dangXuat: undefined
}
```

Từ đó mọi thứ còn lại suy ra được: tên hợp lệ là `keyof SuKien`, dữ liệu của sự kiện `K` là `SuKien[K]`.

Còn một chi tiết: `phat('dangXuat')` không nên đòi tham số thứ hai. Tham số **rest có kiểu điều kiện** làm được:

```ts
phat<K extends keyof T>(ten: K, ...a: T[K] extends undefined ? [] : [duLieu: T[K]]): void
```
@@task
Viết class `BoPhat<T>`, với `T` là bảng sự kiện:

- `nghe(ten, ham)`: đăng ký, trả về hàm để hủy đăng ký. `ham` nhận đúng kiểu dữ liệu của sự kiện
- `phat(ten, duLieu)`: gọi mọi hàm đang nghe theo thứ tự đăng ký. Sự kiện có dữ liệu `undefined` thì gọi không cần tham số thứ hai
- `motLan(ten, ham)`: chỉ nghe lần phát đầu tiên
@@starter
class BoPhat<T> {
  nghe(ten: string, ham: (d: any) => void): () => void {
    return () => {}
  }

  phat(ten: string, duLieu?: any): void {}

  motLan(ten: string, ham: (d: any) => void): void {}
}

const b = new BoPhat<{ dangNhap: { ten: string }; dangXuat: undefined }>()
b.nghe('dangNhap', (d) => console.log('Chào', d.ten))
b.phat('dangNhap', { ten: 'Lan' })
@@solution
class BoPhat<T> {
  private ds: { [K in keyof T]?: Set<(d: T[K]) => void> } = {}

  nghe<K extends keyof T>(ten: K, ham: (d: T[K]) => void): () => void {
    const tap = (this.ds[ten] ??= new Set())
    tap.add(ham)
    return () => void tap.delete(ham)
  }

  phat<K extends keyof T>(ten: K, ...a: T[K] extends undefined ? [] : [duLieu: T[K]]): void {
    for (const ham of [...(this.ds[ten] ?? [])]) ham(a[0] as T[K])
  }

  motLan<K extends keyof T>(ten: K, ham: (d: T[K]) => void): void {
    const huy = this.nghe(ten, (d) => {
      huy()
      ham(d)
    })
  }
}

const b = new BoPhat<{ dangNhap: { ten: string }; dangXuat: undefined }>()
b.nghe('dangNhap', (d) => console.log('Chào', d.ten))
b.phat('dangNhap', { ten: 'Lan' })
@@tests
type SK = { tin: string; so: number; het: undefined }
test('Nghe và phát', () => { const p = new BoPhat<SK>(); const thay: unknown[] = []; p.nghe('tin', (x) => thay.push('1' + x)); p.nghe('tin', (x) => thay.push('2' + x)); p.phat('tin', 'a'); expect(thay, 'đã nhận').toEqual(['1a', '2a']) })
test('Sự kiện khác không bị gọi', () => { const p = new BoPhat<SK>(); let lan = 0; p.nghe('so', () => { lan++ }); p.phat('tin', 'a'); p.phat('het'); expect(lan, 'số lần gọi').toBe(0) })
test('Hủy đăng ký', () => { const p = new BoPhat<SK>(); let lan = 0; const huy = p.nghe('so', () => { lan++ }); p.phat('so', 1); huy(); p.phat('so', 2); expect(lan, 'số lần gọi').toBe(1) })
test('motLan', () => { const p = new BoPhat<SK>(); const thay: number[] = []; p.motLan('so', (x) => { thay.push(x) }); p.phat('so', 1); p.phat('so', 2); expect(thay, 'đã nhận').toEqual([1]) })
test('Hủy trong lúc đang phát không làm sót ai', () => { const p = new BoPhat<SK>(); const thay: string[] = []; p.motLan('het', () => { thay.push('a') }); p.nghe('het', () => { thay.push('b') }); p.phat('het'); expect(thay, 'đã nhận').toEqual(['a', 'b']) })
@@types
type _SK = { tin: string; het: undefined }
const _p = new BoPhat<_SK>()
// Dữ liệu trong hàm nghe có đúng kiểu
_p.nghe('tin', (d) => { type _em1 = Expect<Equal<typeof d, string>> })
// Từ chối tên sự kiện lạ
// @ts-expect-error
_p.phat('lạ', 1)
// Từ chối dữ liệu sai kiểu hoặc thiếu
// @ts-expect-error
_p.phat('tin', 5)
// @ts-expect-error
_p.phat('tin')
@@hints
- Kho lưu: { [K in keyof T]?: Set<(d: T[K]) => void> }
- Mỗi phương thức có type parameter riêng K extends keyof T, nhờ vậy T[K] biết chính xác dữ liệu nào.
- phat lặp trên bản sao của Set, vì motLan sẽ xóa phần tử giữa chừng.

@@lesson ts-builder | Builder nhớ kiểu qua từng bước | hard | 18
@@theory
Thư viện truy vấn cơ sở dữ liệu cho phép viết:

```ts
bang(users).chon('id', 'ten').loc((u) => u.id > 1).chay()
// kiểu: { id: number; ten: string }[]
```

Kết quả chỉ có đúng hai cột đã chọn, và TypeScript biết điều đó. Bí quyết: mỗi phương thức **trả về một builder có kiểu mới**.

```ts
class TruyVan<T, R> {
  chon<K extends keyof T>(...cot: K[]): TruyVan<T, Pick<T, K>>
}
```

`T` là kiểu của hàng gốc, `R` là kiểu của kết quả. `chon` giữ nguyên `T` nhưng thay `R`.

Mỗi bước trả về builder **mới** thay vì sửa chính nó. Nhờ vậy một truy vấn nền dùng lại được cho nhiều truy vấn khác nhau.
@@task
Viết class `TruyVan<T, R>` và hàm `bang<T>(hang: T[]): TruyVan<T, T>`:

- `loc(dk: (x: T) => boolean)`: gọi nhiều lần thì phải thỏa **tất cả**. Điều kiện xem được mọi cột, kể cả cột không chọn
- `chon(...cot)`: chỉ giữ các cột đó trong kết quả
- `xep(cot, chieu: 'tang' | 'giam' = 'tang')`: sắp theo một cột của hàng gốc
- `chay(): R[]`

Mỗi phương thức trả về truy vấn mới, không ảnh hưởng truy vấn cũ.
@@starter
class TruyVan<T, R> {
  constructor(private hang: T[]) {}

  chay(): R[] {
    return []
  }
}

function bang<T>(hang: T[]): TruyVan<T, T> {
  return new TruyVan(hang)
}
@@solution
interface KeHoach<T> {
  loc: ((x: T) => boolean)[]
  cot?: (keyof T)[]
  xep?: (a: T, b: T) => number
}

class TruyVan<T, R> {
  constructor(private hang: T[], private kh: KeHoach<T> = { loc: [] }) {}

  loc(dk: (x: T) => boolean): TruyVan<T, R> {
    return new TruyVan(this.hang, { ...this.kh, loc: [...this.kh.loc, dk] })
  }

  chon<K extends keyof T>(...cot: K[]): TruyVan<T, Pick<T, K>> {
    return new TruyVan(this.hang, { ...this.kh, cot })
  }

  xep(cot: keyof T, chieu: 'tang' | 'giam' = 'tang'): TruyVan<T, R> {
    const dau = chieu === 'tang' ? 1 : -1
    return new TruyVan(this.hang, {
      ...this.kh,
      xep: (a, b) => (a[cot] === b[cot] ? 0 : a[cot] < b[cot] ? -dau : dau),
    })
  }

  chay(): R[] {
    const { loc, cot, xep } = this.kh
    const ra = this.hang.filter((x) => loc.every((dk) => dk(x)))
    if (xep) ra.sort(xep)
    if (!cot) return ra as unknown as R[]
    return ra.map((x) => Object.fromEntries(cot.map((c) => [c, x[c]])) as R)
  }
}

function bang<T>(hang: T[]): TruyVan<T, T> {
  return new TruyVan(hang)
}
@@tests
const HANG = [{ id: 1, ten: 'Lan', tuoi: 30 }, { id: 2, ten: 'An', tuoi: 20 }, { id: 3, ten: 'Bình', tuoi: 25 }]
test('Lấy tất cả', () => { expect(bang(HANG).chay()).toEqual(HANG) })
test('Lọc nhiều điều kiện', () => { expect(bang(HANG).loc((x) => x.tuoi > 20).loc((x) => x.id > 1).chay()).toEqual([HANG[2]]) })
test('Chọn cột, vẫn lọc theo cột không chọn', () => { expect(bang(HANG).chon('ten').loc((x) => x.tuoi >= 25).chay()).toEqual([{ ten: 'Lan' }, { ten: 'Bình' }]) })
test('Sắp xếp hai chiều', () => { expect(bang(HANG).xep('tuoi').chon('id').chay()).toEqual([{ id: 2 }, { id: 3 }, { id: 1 }]); expect(bang(HANG).xep('tuoi', 'giam').chon('id').chay()).toEqual([{ id: 1 }, { id: 3 }, { id: 2 }]) })
test('Truy vấn nền dùng lại được', () => { const nen = bang(HANG).loc((x) => x.tuoi > 20); nen.loc((x) => x.id === 1); nen.chon('id'); expect(nen.chay().length, 'số hàng của truy vấn nền').toBe(2) })
test('Không sửa mảng gốc', () => { bang(HANG).xep('tuoi').chay(); expect(HANG.map((x) => x.id)).toEqual([1, 2, 3]) })
@@types
const _t = bang([{ id: 1, ten: 'a', tuoi: 3 }])
// Kiểu kết quả thu hẹp theo cột đã chọn
const _r = _t.chon('id', 'ten').chay()
type _bu1 = Expect<Equal<typeof _r, Pick<{ id: number; ten: string; tuoi: number }, 'id' | 'ten'>[]>>
// loc và xep giữ nguyên kiểu kết quả
const _r2 = _t.chon('id').loc((x) => x.tuoi > 1).xep('ten').chay()
type _bu2 = Expect<Equal<typeof _r2, Pick<{ id: number; ten: string; tuoi: number }, 'id'>[]>>
// Từ chối cột không tồn tại
// @ts-expect-error
_t.chon('luong')
@@hints
- Gom mọi thiết lập vào một object kế hoạch { loc: [], cot, xep }, mỗi phương thức tạo TruyVan mới với bản sao đã sửa.
- chon trả về TruyVan<T, Pick<T, K>>: T giữ nguyên nên loc phía sau vẫn thấy mọi cột.
- Thứ tự trong chay: lọc, sắp xếp, rồi mới bỏ bớt cột.

@@lesson ts-schema | Tự viết Zod thu nhỏ | hard | 25
@@theory
Zod làm được một điều hay: bạn viết **một** lược đồ và có cả hai thứ, hàm kiểm tra lúc chạy và kiểu dữ liệu lúc viết code.

Toàn bộ ý tưởng nằm ở một interface:

```ts
interface LuocDo<T> {
  doc(x: unknown): T   // đúng thì trả về T, sai thì ném lỗi
}
```

Mỗi lược đồ nhỏ như `chuoi()` là một `LuocDo<string>`. Lược đồ lớn được **ghép** từ các lược đồ nhỏ. `T` đi theo, và `infer` lấy nó ra:

```ts
type Kieu<S> = S extends LuocDo<infer T> ? T : never
```

Với `doiTuong({ ten: chuoi() })`, kiểu của kết quả là mapped type: mỗi khóa `K` có kiểu `Kieu<S[K]>`.

Thông báo lỗi cần **đường dẫn** để người dùng biết sai ở đâu: `diaChi.so: cần số`. Mỗi lớp bắt lỗi của lớp trong, thêm tên khóa của mình vào trước, rồi ném tiếp.
@@task
Viết các hàm tạo lược đồ, đều có phương thức `doc`:

1. `chuoi()`, `so()`, `dungSai()` cho string, number, boolean. Sai kiểu thì ném `Error` với thông báo `cần chuỗi`, `cần số`, `cần đúng hoặc sai`. `NaN` không phải số hợp lệ
2. `mang(phanTu)`: mảng các phần tử. Không phải mảng: `cần mảng`
3. `doiTuong(hinh)`: object, chỉ giữ các khóa có trong `hinh`. Không phải object: `cần đối tượng`
4. Type `Kieu<S>` lấy ra kiểu của lược đồ

Lỗi bên trong mảng và object kèm đường dẫn: `ban.0.tuoi: cần số`.
@@starter
interface LuocDo<T> {
  doc(x: unknown): T
}

type Kieu<S> = any

const chuoi = (): LuocDo<string> => ({
  doc(x) {
    return x as string
  },
})

const Nguoi = chuoi()
@@solution
interface LuocDo<T> {
  doc(x: unknown): T
}

type Kieu<S> = S extends LuocDo<infer T> ? T : never

class LoiDoc extends Error {
  constructor(readonly duong: string[], readonly lyDo: string) {
    super(duong.length ? `${duong.join('.')}: ${lyDo}` : lyDo)
  }
}

const coBan = <T>(hopLe: (x: unknown) => x is T, lyDo: string) => (): LuocDo<T> => ({
  doc(x) {
    if (!hopLe(x)) throw new LoiDoc([], lyDo)
    return x
  },
})

const chuoi = coBan((x): x is string => typeof x === 'string', 'cần chuỗi')
const so = coBan((x): x is number => typeof x === 'number' && !Number.isNaN(x), 'cần số')
const dungSai = coBan((x): x is boolean => typeof x === 'boolean', 'cần đúng hoặc sai')

function ben<T>(khoa: string, viec: () => T): T {
  try {
    return viec()
  } catch (e) {
    if (e instanceof LoiDoc) throw new LoiDoc([khoa, ...e.duong], e.lyDo)
    throw e
  }
}

const mang = <T>(phanTu: LuocDo<T>): LuocDo<T[]> => ({
  doc(x) {
    if (!Array.isArray(x)) throw new LoiDoc([], 'cần mảng')
    return x.map((v, i) => ben(String(i), () => phanTu.doc(v)))
  },
})

const doiTuong = <H extends Record<string, LuocDo<any>>>(hinh: H): LuocDo<{ [K in keyof H]: Kieu<H[K]> }> => ({
  doc(x) {
    if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new LoiDoc([], 'cần đối tượng')
    const ra = Object.entries(hinh).map(([k, s]) => [k, ben(k, () => s.doc((x as Record<string, unknown>)[k]))])
    return Object.fromEntries(ra)
  },
})

const Nguoi = doiTuong({ ten: chuoi(), tuoi: so(), the: mang(chuoi()) })
console.log(Nguoi.doc({ ten: 'Lan', tuoi: 20, the: ['vip'], thua: 1 }))
@@tests
const N = () => doiTuong({ ten: chuoi(), ban: mang(doiTuong({ tuoi: so(), than: dungSai() })) })
test('Kiểu cơ bản', () => { expect(chuoi().doc('a')).toBe('a'); expect(so().doc(5)).toBe(5); expect(dungSai().doc(false)).toBe(false); expect(() => chuoi().doc(5)).toThrow('cần chuỗi'); expect(() => so().doc('5')).toThrow('cần số'); expect(() => so().doc(NaN)).toThrow('cần số'); expect(() => dungSai().doc(0)).toThrow('cần đúng hoặc sai') })
test('Mảng', () => { expect(mang(so()).doc([1, 2])).toEqual([1, 2]); expect(() => mang(so()).doc({})).toThrow('cần mảng') })
test('Object bỏ khóa thừa', () => { expect(doiTuong({ a: so() }).doc({ a: 1, b: 2 })).toEqual({ a: 1 }) })
test('Không phải object', () => { for (const x of [null, [], 'a']) expect(() => doiTuong({}).doc(x), `doc(${JSON.stringify(x)})`).toThrow('cần đối tượng') })
test('Lồng nhau', () => { const d = { ten: 'Lan', ban: [{ tuoi: 20, than: true }] }; expect(N().doc(d)).toEqual(d) })
test('Lỗi kèm đường dẫn', () => { expect(() => N().doc({ ten: 'Lan', ban: [{ tuoi: '20', than: true }] })).toThrow('ban.0.tuoi: cần số'); expect(() => N().doc({ ban: [] })).toThrow('ten: cần chuỗi') })
@@types
const _nguoi = doiTuong({ ten: chuoi(), ban: mang(doiTuong({ tuoi: so(), than: dungSai() })) })
// Kieu lấy đúng kiểu từ lược đồ lồng nhau
type _sc1 = Expect<Equal<Kieu<typeof _nguoi>['ten'], string>>
type _sc2 = Expect<Equal<Kieu<typeof _nguoi>['ban'][number]['tuoi'], number>>
type _sc3 = Expect<Equal<Kieu<typeof _nguoi>['ban'][number]['than'], boolean>>
// doc trả về đúng kiểu
const _doc = mang(so()).doc([])
type _sc4 = Expect<Equal<typeof _doc, number[]>>
@@hints
- Bắt đầu với chuoi, so, dungSai riêng lẻ. Chạy đúng rồi mới gom phần chung.
- Kiểu trả về của doiTuong: LuocDo<{ [K in keyof H]: Kieu<H[K]> }> với H extends Record<string, LuocDo<any>>
- Tạo một class lỗi có mảng duong. Lớp ngoài bắt lỗi, ném lỗi mới với [khoa, ...e.duong].

@@quiz ts-5-quiz | Ôn tập: TypeScript nâng cao
? Vì sao hai type UserId và OrderId cùng là number lại gán được cho nhau?
- Vì type chỉ là chú thích, không được kiểm tra
+ Vì TypeScript so sánh cấu trúc chứ không so sánh tên
- Vì number là kiểu đặc biệt
- Đó là lỗi của TypeScript
> Hai tên khác nhau cho cùng một cấu trúc thì vẫn là một kiểu. Muốn tách chúng ra phải làm cấu trúc khác nhau, ví dụ thêm nhãn.
? Partial áp dụng cho object lồng nhau thì sao?
- Mọi trường ở mọi lớp thành tùy chọn
+ Chỉ các trường ở lớp ngoài cùng thành tùy chọn
- Báo lỗi vì không hỗ trợ
- Các object con bị xóa
> Partial là mapped type một lớp. Muốn đi sâu phải tự viết kiểu đệ quy.
? Trong builder, vì sao chon trả về TruyVan với kiểu mới thay vì this?
- Để code chạy nhanh hơn
- Vì class không được trả về this
+ Để kiểu của kết quả thu hẹp theo các cột đã chọn
- Để tiết kiệm bộ nhớ
> Kiểu của this không đổi được giữa chừng. Trả về một kiểu mới giúp TypeScript nhớ những gì đã xảy ra ở từng bước.
? Dòng // @ts-expect-error dùng để làm gì?
- Tắt mọi kiểm tra trong file
+ Khẳng định dòng kế tiếp phải có lỗi, không có thì báo lỗi ngược lại
- Đổi lỗi thành cảnh báo
- Giấu lỗi khi chạy
> Nó rất hợp để kiểm tra kiểu của thư viện: chắc chắn rằng cách dùng sai thật sự bị từ chối.
