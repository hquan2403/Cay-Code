@@unit ts-4 | ts | TypeScript chuyên sâu | Lập trình với kiểu | ts
@@summary
Tạo kiểu mới từ kiểu có sẵn, để chỉ cần khai báo một lần và mọi thứ còn lại tự cập nhật theo.
@@goals
- Dùng thành thạo Partial, Pick, Omit, Record
- Tạo kiểu từ dữ liệu với as const và typeof
- Viết mapped type, conditional type, template literal type
@@guide
- Từ bài mapped type trở đi là phần khó. Viết ứng dụng hằng ngày, bạn chủ yếu đọc chứ ít khi tự viết chúng.
- Chia nhỏ: tạo type trung gian rồi rê chuột xem nó ra gì.
@@project
Thử 5 bài mức Easy trong kho Type Challenges trên GitHub: Pick, Readonly, First of Array, Exclude, Awaited.
@@docs
- Utility Types | https://www.typescriptlang.org/docs/handbook/utility-types.html
- Type Challenges | https://github.com/type-challenges/type-challenges

@@lesson ts-utility | Utility types | medium | 7
@@theory
TypeScript có sẵn các công cụ biến đổi kiểu:

| Kiểu | Tác dụng |
|---|---|
| `Partial<T>` | mọi trường thành không bắt buộc |
| `Required<T>` | mọi trường thành bắt buộc |
| `Pick<T, 'a' \| 'b'>` | chỉ lấy vài trường |
| `Omit<T, 'a'>` | bỏ vài trường |
| `Record<K, V>` | object có khóa K, giá trị V |
| `ReturnType<F>` | kiểu trả về của hàm |

```ts run
interface User { id: number; ten: string; email: string }
type UserMoi = Omit<User, 'id'>
const u: UserMoi = { ten: 'An', email: 'an@example.com' }
console.log(u)
```

Thêm trường mới vào `User`, thì `UserMoi` tự có theo. Không phải sửa hai nơi.
@@task
Từ interface `BaiViet` cho sẵn, tạo:

1. `BaiVietMoi`: bỏ `id` và `ngayTao`
2. `BaiVietSua`: như `BaiVietMoi` nhưng mọi trường không bắt buộc
3. `XemTruoc`: chỉ gồm `id` và `tieuDe`
4. Hàm `capNhat(bai: BaiViet, thayDoi: BaiVietSua): BaiViet` trả về bài viết mới đã gộp thay đổi
@@starter
interface BaiViet {
  id: number
  tieuDe: string
  noiDung: string
  ngayTao: string
}

type BaiVietMoi = {}
type BaiVietSua = {}
type XemTruoc = {}

function capNhat(bai: BaiViet, thayDoi: BaiVietSua): BaiViet {
  return bai
}
@@solution
interface BaiViet {
  id: number
  tieuDe: string
  noiDung: string
  ngayTao: string
}

type BaiVietMoi = Omit<BaiViet, 'id' | 'ngayTao'>
type BaiVietSua = Partial<BaiVietMoi>
type XemTruoc = Pick<BaiViet, 'id' | 'tieuDe'>

function capNhat(bai: BaiViet, thayDoi: BaiVietSua): BaiViet {
  return { ...bai, ...thayDoi }
}
@@tests
const b = { id: 1, tieuDe: 'A', noiDung: 'x', ngayTao: '2026' }
test('Gộp thay đổi', () => { expect(capNhat(b, { tieuDe: 'B' })).toEqual({ id: 1, tieuDe: 'B', noiDung: 'x', ngayTao: '2026' }) })
test('Không sửa bản gốc', () => { capNhat(b, { tieuDe: 'C' }); expect(b.tieuDe).toBe('A') })
@@types
// BaiVietMoi
type _1 = Expect<Equal<BaiVietMoi, Omit<BaiViet, 'id' | 'ngayTao'>>>
// BaiVietSua
type _2 = Expect<Equal<BaiVietSua, { tieuDe?: string; noiDung?: string }>>
// XemTruoc
type _3 = Expect<Equal<XemTruoc, { id: number; tieuDe: string }>>
@@hints
- Bỏ nhiều trường: Omit<BaiViet, 'id' | 'ngayTao'>
- Kết hợp được: Partial<BaiVietMoi>

@@lesson ts-as-const | as const và Record | medium | 7
@@theory
Khai báo danh sách một lần, dùng cho cả giá trị lẫn kiểu:

```ts run
const MAU = ['do', 'xanh', 'vang'] as const
type Mau = (typeof MAU)[number]

const ma: Record<Mau, string> = { do: '#f00', xanh: '#0f0', vang: '#ff0' }
console.log(MAU.length, ma.do)
```

- `as const` biến mảng thành chỉ đọc và giữ từng giá trị cụ thể, thay vì `string[]`
- `typeof MAU` lấy kiểu từ một giá trị
- `[number]` lấy kiểu của mọi phần tử, ra `'do' | 'xanh' | 'vang'`
- `Record<Mau, string>` bắt buộc có **đủ** ba khóa. Thêm màu mới mà quên mã màu là báo lỗi.
@@task
1. Thêm `as const` cho `VAI_TRO` và tạo type `VaiTro` từ nó, không gõ lại các chuỗi
2. Tạo hằng `QUYEN` kiểu `Record<VaiTro, string[]>`: `admin` có `['doc', 'ghi', 'xoa']`, `bienTap` có `['doc', 'ghi']`, `khach` có `['doc']`
3. Viết hàm `duocPhep(vaiTro: VaiTro, hanhDong: string): boolean`
@@starter
const VAI_TRO = ['admin', 'bienTap', 'khach']
type VaiTro = string

const QUYEN = {}

function duocPhep(vaiTro: VaiTro, hanhDong: string): boolean {
  return false
}

console.log(duocPhep('bienTap', 'ghi'))
@@solution
const VAI_TRO = ['admin', 'bienTap', 'khach'] as const
type VaiTro = (typeof VAI_TRO)[number]

const QUYEN: Record<VaiTro, string[]> = {
  admin: ['doc', 'ghi', 'xoa'],
  bienTap: ['doc', 'ghi'],
  khach: ['doc'],
}

function duocPhep(vaiTro: VaiTro, hanhDong: string): boolean {
  return QUYEN[vaiTro].includes(hanhDong)
}

console.log(duocPhep('bienTap', 'ghi'))
@@tests
test('Admin xóa được', () => { expect(duocPhep('admin', 'xoa')).toBe(true) })
test('Biên tập không xóa được', () => { expect(duocPhep('bienTap', 'xoa')).toBe(false); expect(duocPhep('bienTap', 'ghi')).toBe(true) })
test('Khách chỉ đọc', () => { expect(duocPhep('khach', 'doc')).toBe(true); expect(duocPhep('khach', 'ghi')).toBe(false) })
test('Kiểu được suy ra từ VAI_TRO', () => { expect(/typeof\s+VAI_TRO/.test(source), 'có dùng typeof VAI_TRO').toBe(true) })
@@types
// VaiTro là union ba giá trị
type _1 = Expect<Equal<VaiTro, 'admin' | 'bienTap' | 'khach'>>
// QUYEN có đủ khóa
type _2 = Expect<Equal<typeof QUYEN, Record<VaiTro, string[]>>>
@@hints
- type VaiTro = (typeof VAI_TRO)[number], nhớ cặp ngoặc tròn.
- Ghi kiểu cho QUYEN: const QUYEN: Record<VaiTro, string[]> = { ... }

@@lesson ts-mapped | Mapped type | hard | 8
@@theory
**Mapped type** là vòng lặp trên các khóa của một kiểu:

```ts
type ChiDoc<T> = { readonly [K in keyof T]: T[K] }
type TuyChon<T> = { [K in keyof T]?: T[K] }
```

Đọc là: "với mỗi khóa K trong T, tạo một trường K có kiểu `T[K]`". `Partial` và `Readonly` được viết đúng như vậy.

Bạn đổi được cả kiểu giá trị. Ví dụ, lỗi của form có cùng các khóa với form nhưng giá trị là chuỗi:

```ts
type LoiForm<T> = { [K in keyof T]?: string }
```

Tiền tố `-` gỡ bỏ: `-?` biến thành bắt buộc, `-readonly` cho phép sửa.
@@task
1. Viết `CoTheNull<T>`: mọi trường giữ kiểu cũ hoặc là `null`
2. Viết `KiemTra<T>`: mỗi trường là một hàm nhận giá trị của trường đó, trả về `string | null` (thông báo lỗi hoặc không)
3. Viết hàm `kiemTraForm<T extends object>(form: T, luat: KiemTra<T>): string[]` trả về mọi thông báo lỗi
@@starter
type CoTheNull<T> = T
type KiemTra<T> = any

function kiemTraForm<T extends object>(form: T, luat: KiemTra<T>): string[] {
  return []
}

console.log(kiemTraForm(
  { ten: '', tuoi: 15 },
  {
    ten: (v: string) => (v ? null : 'Thiếu tên'),
    tuoi: (v: number) => (v >= 18 ? null : 'Chưa đủ tuổi'),
  },
))
@@solution
type CoTheNull<T> = { [K in keyof T]: T[K] | null }
type KiemTra<T> = { [K in keyof T]: (v: T[K]) => string | null }

function kiemTraForm<T extends object>(form: T, luat: KiemTra<T>): string[] {
  const loi: string[] = []
  for (const k in luat) {
    const thongBao = luat[k](form[k])
    if (thongBao) loi.push(thongBao)
  }
  return loi
}

console.log(kiemTraForm(
  { ten: '', tuoi: 15 },
  {
    ten: (v: string) => (v ? null : 'Thiếu tên'),
    tuoi: (v: number) => (v >= 18 ? null : 'Chưa đủ tuổi'),
  },
))
@@tests
const luat = { ten: (v: string) => (v ? null : 'Thiếu tên'), tuoi: (v: number) => (v >= 18 ? null : 'Chưa đủ tuổi') }
test('Hai lỗi', () => { expect(kiemTraForm({ ten: '', tuoi: 15 }, luat)).toEqual(['Thiếu tên', 'Chưa đủ tuổi']) })
test('Không có lỗi', () => { expect(kiemTraForm({ ten: 'An', tuoi: 20 }, luat)).toEqual([]) })
@@types
// CoTheNull
type _1 = Expect<Equal<CoTheNull<{ a: number; b: string }>, { a: number | null; b: string | null }>>
// KiemTra
type _2 = Expect<Equal<KiemTra<{ a: number }>, { a: (v: number) => string | null }>>
@@hints
- Khung chung: { [K in keyof T]: ... }, chỉ thay phần kiểu giá trị.
- Trong hàm, for (const k in luat) cho k đúng kiểu khóa để dùng cho cả form lẫn luat.

@@lesson ts-infer | Conditional type và infer | hard | 9
@@theory
Kiểu cũng có điều kiện, cú pháp giống toán tử ba ngôi:

```ts
type LaChuoi<T> = T extends string ? true : false
```

`infer` **rút** một phần kiểu ra và đặt tên cho nó:

```ts
type PhanTu<T> = T extends (infer U)[] ? U : never
type A = PhanTu<number[]>   // number
```

Đọc là: "nếu T là mảng của một kiểu U nào đó, trả về U".

Conditional type cũng gọi lại chính nó được, nhờ vậy bóc được nhiều lớp.
@@task
Tự viết các utility type, không dùng bản có sẵn:

1. `KieuTra<F>`: kiểu trả về của hàm (như `ReturnType`). Không phải hàm thì là `never`
2. `MoPromise<T>`: bóc `Promise` ra, lồng bao nhiêu lớp cũng bóc hết. Không phải Promise thì giữ nguyên
3. `ThamSoDau<F>`: kiểu tham số đầu tiên của hàm, không có thì là `never`
@@starter
type KieuTra<F> = any
type MoPromise<T> = any
type ThamSoDau<F> = any
@@solution
type KieuTra<F> = F extends (...a: any[]) => infer R ? R : never
type MoPromise<T> = T extends Promise<infer U> ? MoPromise<U> : T
type ThamSoDau<F> = F extends (a: infer A, ...conLai: any[]) => any
  ? unknown extends A ? never : A
  : never
@@tests
test('Tự viết, không dùng bản có sẵn', () => { expect(/ReturnType|Awaited|Parameters/.test(source), 'code có dùng ReturnType, Awaited hoặc Parameters').toBe(false) })
@@types
// KieuTra
type _1 = Expect<Equal<KieuTra<() => string>, string>>
type _2 = Expect<Equal<KieuTra<(a: number, b: string) => boolean[]>, boolean[]>>
type _3 = Expect<Equal<KieuTra<number>, never>>
// MoPromise bóc hết các lớp
type _4 = Expect<Equal<MoPromise<Promise<number>>, number>>
type _5 = Expect<Equal<MoPromise<Promise<Promise<string>>>, string>>
type _6 = Expect<Equal<MoPromise<boolean>, boolean>>
// ThamSoDau
type _7 = Expect<Equal<ThamSoDau<(ten: string, tuoi: number) => void>, string>>
type _8 = Expect<Equal<ThamSoDau<() => void>, never>>
@@hints
- KieuTra: F extends (...a: any[]) => infer R ? R : never
- MoPromise gọi lại chính nó trong nhánh đúng: MoPromise<U>
- Với hàm không có tham số, infer A cho ra unknown. Cách gọn khác: F extends (...a: infer P) => any, rồi P extends [infer A, ...any[]].

@@lesson ts-template | Template literal type | hard | 8
@@theory
Kiểu chuỗi cũng ghép được như template literal:

```ts
type Huong = 'trai' | 'phai'
type SuKien = `cuon-${Huong}`   // 'cuon-trai' | 'cuon-phai'
type Hoa = Capitalize<'ten'>    // 'Ten'
```

Kết hợp với mapped type, bạn **đổi tên khóa** bằng `as`:

```ts
type Getter<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K]
}
```

`string & K` cần thiết vì khóa của object có thể là số hoặc symbol.

Với `infer`, bạn còn **tách** được chuỗi: `` T extends `${infer Dau}-${infer Sau}` ``. Các router hiện đại dùng cách này để biết `/users/:id` có tham số `id`.
@@task
1. Viết `SuKienCua<T>`: với mỗi trường `ten` của `T`, tạo trường `onTenChange` là hàm nhận giá trị mới, không trả về gì
2. Viết `ThamSo<P>`: rút tên các tham số từ đường dẫn. `ThamSo<'/users/:id/posts/:postId'>` là `'id' | 'postId'`. Không có tham số thì là `never`
@@starter
type SuKienCua<T> = {}
type ThamSo<P extends string> = string
@@solution
type SuKienCua<T> = {
  [K in keyof T as `on${Capitalize<string & K>}Change`]: (v: T[K]) => void
}
type ThamSo<P extends string> = P extends `${string}:${infer Ten}/${infer ConLai}`
  ? Ten | ThamSo<ConLai>
  : P extends `${string}:${infer Ten}`
    ? Ten
    : never
@@tests
test('Đã viết hai type', () => { expect(/SuKienCua/.test(source) && /ThamSo/.test(source), 'có SuKienCua và ThamSo').toBe(true) })
@@types
// SuKienCua đổi tên khóa
type _1 = Expect<Equal<SuKienCua<{ ten: string; tuoi: number }>, { onTenChange: (v: string) => void; onTuoiChange: (v: number) => void }>>
// ThamSo một tham số
type _2 = Expect<Equal<ThamSo<'/users/:id'>, 'id'>>
// ThamSo nhiều tham số
type _3 = Expect<Equal<ThamSo<'/users/:id/posts/:postId'>, 'id' | 'postId'>>
// ThamSo không có tham số
type _4 = Expect<Equal<ThamSo<'/about'>, never>>
@@hints
- SuKienCua giống Getter ở phần lý thuyết, chỉ đổi tên khóa và kiểu hàm.
- ThamSo xét hai trường hợp: tham số còn / phía sau, và tham số nằm cuối đường dẫn.
- Trường hợp đầu trả về Ten | ThamSo<ConLai> để tiếp tục tìm trong phần còn lại.

@@quiz ts-4-quiz | Ôn tập: Lập trình với kiểu
? Form chỉnh sửa cho phép gửi vài trường. Kiểu nào hợp?
- Required<User>
+ Partial<User>
- Record<User, string>
- Readonly<User>
> Partial biến mọi trường thành không bắt buộc.
? const A = ['x', 'y'] có kiểu gì?
- readonly ['x', 'y']
+ string[]
- ('x' | 'y')[]
- [string, string]
> TypeScript nới rộng kiểu vì mảng có thể thay đổi. Thêm as const để giữ giá trị cụ thể.
? T extends (infer U)[] ? U : never với T = string[] cho ra gì?
- string[]
+ string
- never
- unknown
> string[] khớp với mẫu "mảng của U", nên U là string.
