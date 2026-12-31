@@unit pv-3 | phong-van | Vòng kỹ thuật | TypeScript | ts
@@summary
Hầu hết tin tuyển React và Node hiện nay đều ghi TypeScript. Vòng này hỏi cách bạn mô hình hóa dữ liệu bằng kiểu, và đôi khi có một bài biến đổi kiểu.
@@goals
- Phân biệt any, unknown, never và biết khi nào dùng gì
- Tự viết lại các utility type có sẵn
- Nói được những thay đổi của TypeScript 7 và việc Node chạy thẳng file .ts
@@guide
- Bài kiểu nên làm bằng cách viết ví dụ đầu vào, đầu ra trước, rồi mới viết kiểu.
- Rê chuột lên tên kiểu trong trình soạn thảo để xem TypeScript đang hiểu nó là gì.
- Vị trí junior hiếm khi hỏi conditional type. Nếu gấp thì ưu tiên bộ thẻ.
@@project
Bật strict và noUncheckedIndexedAccess cho một dự án cũ. Sửa từng lỗi mà không dùng any hay dấu chấm than.
@@docs
- Announcing TypeScript 7.0 | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- Node.js: Modules TypeScript | https://nodejs.org/api/typescript.html
- Type Challenges | https://github.com/type-challenges/type-challenges

@@cards pv-ts-the | Câu hỏi TypeScript
? interface và type khác nhau thế nào? Em chọn cái nào?
= Với object thì gần như thay nhau được. Khác biệt đáng nói:

- `type` làm được union, tuple, mapped type, đặt tên cho mọi kiểu
- `interface` khai báo trùng tên thì **tự gộp**, hữu ích khi mở rộng kiểu của thư viện, và `extends` báo lỗi xung đột rõ hơn

Câu trả lời tốt là có **quy ước**: "Nhóm em dùng interface cho hình dạng object và props, type cho union. Quan trọng là thống nhất."
> Declaration merging dùng khi nào? Thêm req.user vào Express làm sao?
? any, unknown và never khác nhau thế nào?
= - `any`: **tắt** kiểm tra kiểu. Nó còn lan sang những biến nhận giá trị từ nó
- `unknown`: chưa biết là gì, **phải kiểm tra** trước khi dùng. Hợp cho dữ liệu từ ngoài vào
- `never`: không thể có giá trị nào. Dùng để bắt lỗi quên trường hợp

```ts
default: {
  const sot: never = hinh   // thêm loại hình mới mà quên xử lý là báo lỗi ở đây
}
```

Dữ liệu từ API nên là `unknown` rồi kiểm tra bằng Zod, thay vì `as User`.
> Vì sao catch (e) thì e nên là unknown?
? Generic là gì? Cho ví dụ em tự viết.
= Là kiểu có **tham số**, giữ được mối liên hệ giữa đầu vào và đầu ra.

```ts
function nhom<T, K extends PropertyKey>(ds: T[], lay: (x: T) => K): Record<K, T[]>
```

Gọi `nhom(users, u => u.vaiTro)` thì kết quả biết chính xác khóa là gì.

Dấu hiệu lạm dụng: tham số kiểu chỉ xuất hiện **một lần** trong chữ ký thì thường không cần generic.
> K extends keyof T nghĩa là gì?
? Làm sao mô tả trạng thái tải dữ liệu để không thể biểu diễn trạng thái sai?
= Dùng **discriminated union** thay vì nhiều cờ:

```ts
type Tai<T> =
  | { tt: 'dang-tai' }
  | { tt: 'loi'; loi: Error }
  | { tt: 'xong'; data: T }
```

Không thể có `data` khi đang lỗi. Sau `if (s.tt === 'xong')` TypeScript biết chắc có `data`.

Đây là câu cho thấy bạn dùng kiểu để **thiết kế**, không chỉ để chú thích.
> Áp dụng cho props của component: nút là link thì cần href, là button thì cần onClick?
? TypeScript kiểm tra kiểu theo cấu trúc nghĩa là gì?
= Hai kiểu có **cùng hình dạng** thì thay nhau được, không cần cùng tên. `{ x: number; y: number; z: number }` gán được cho nơi cần `{ x: number; y: number }`.

Ngoại lệ: object viết **trực tiếp** mà thừa trường thì báo lỗi, để bắt lỗi gõ nhầm.

Hệ quả: `type UserId = string` và `type OrderId = string` lẫn vào nhau được. Muốn tách thì dùng **branded type**.
> Class trong TypeScript có theo cấu trúc không?
? as và satisfies khác nhau thế nào?
= - `as`: "tin tôi đi". TypeScript ngừng kiểm tra, sai thì lúc chạy mới biết
- `satisfies`: **kiểm tra** là đúng kiểu, nhưng **giữ lại** kiểu cụ thể hơn

```ts
const mau = { do: '#f00', xanh: [0, 0, 255] } satisfies Record<string, string | number[]>
mau.do.toUpperCase()   // vẫn biết đây là string
```

`as const` thì khác nữa: nó biến giá trị thành chỉ đọc và giữ kiểu literal.
> Khi nào em chấp nhận dùng as?
? TypeScript 7 có gì khác? Có phải sửa code không?
= Bản 7.0 (tháng 7/2026) viết lại trình biên dịch bằng **Go**. Theo Microsoft, build đầy đủ thường nhanh hơn **8 đến 12 lần**, trình soạn thảo cũng phản hồi nhanh hơn nhiều.

Hành vi kiểm tra kiểu được giữ như bản 6.0. Bản 6.0 là bước đệm: nó bỏ các tùy chọn cũ và đổi vài mặc định, nên cách nâng cấp an toàn là lên 6 trước, sửa cảnh báo, rồi lên 7.

Công cụ gọi vào API nội bộ của trình biên dịch cũ thì cần kiểm tra kỹ.
> Nhanh hơn thì thay đổi gì trong CI của em?
? Node chạy thẳng file .ts được không? Có gì không hỗ trợ?
= Được. Node xóa phần kiểu rồi chạy phần còn lại, gọi là **type stripping**, đã ổn định từ v24.12 và v25.2.

Điều cần nhớ:

- Node **không kiểm tra kiểu**. Vẫn phải chạy `tsc --noEmit` trong CI
- Không hỗ trợ cú pháp sinh ra code: `enum`, `namespace` có code, tham số kiểu `constructor(private x)`. Bật `erasableSyntaxOnly` để TypeScript nhắc
- Phải ghi đuôi file khi import: `./a.ts`
- Gói trong `node_modules` không được xóa kiểu, nên phát hành vẫn cần build ra JavaScript
> Vì sao nhiều nhóm bỏ enum? Thay bằng gì?

@@lesson pv-ts-tu-viet | Viết lại Pick, Omit, ReturnType | medium | 14
@@theory
Câu mở đầu quen thuộc của vòng TypeScript. Ba công cụ cần nhớ:

**Mapped type** đi qua từng khóa:

```ts
type ChiDoc<T> = { readonly [K in keyof T]: T[K] }
```

**Đổi tên hoặc bỏ khóa** bằng `as`. Trả về `never` là bỏ:

```ts
type BoHam<T> = { [K in keyof T as T[K] extends Function ? never : K]: T[K] }
```

**`infer`** rút một phần của kiểu ra:

```ts
type PhanTu<T> = T extends (infer U)[] ? U : never
```

Lưu ý khi so với bản có sẵn: `Omit` của TypeScript nhận khóa **bất kỳ**, nên `Omit<User, 'nmae'>` gõ sai mà không báo. Bản của bạn sẽ chặt hơn.
@@task
Tự viết, không dùng bản có sẵn:

- `Lay<T, K>`: như `Pick`
- `Bo<T, K>`: như `Omit`, nhưng `K` phải là khóa có thật
- `KetQua<F>`: như `ReturnType`
- `TuyChon<T, K>`: chỉ các khóa trong `K` thành không bắt buộc
- `KhoaTheoKieu<T, V>`: union các khóa có giá trị thuộc kiểu `V`

Rồi viết hàm `lay(o, khoa)` nhận object và mảng khóa, trả về object chỉ có những khóa đó, đúng kiểu `Lay`.
@@starter
type Lay<T, K> = any
type Bo<T, K> = any
type KetQua<F> = any
type TuyChon<T, K> = any
type KhoaTheoKieu<T, V> = any

function lay(o: any, khoa: any): any {
  return o
}
@@solution
type Lay<T, K extends keyof T> = { [P in K]: T[P] }
type Bo<T, K extends keyof T> = { [P in keyof T as P extends K ? never : P]: T[P] }
type KetQua<F> = F extends (...a: never[]) => infer R ? R : never
type Gon<T> = { [P in keyof T]: T[P] }
type TuyChon<T, K extends keyof T> = Gon<Bo<T, K> & { [P in K]?: T[P] }>
type KhoaTheoKieu<T, V> = { [P in keyof T]-?: T[P] extends V ? P : never }[keyof T]

function lay<T extends object, K extends keyof T>(o: T, khoa: readonly K[]): Lay<T, K> {
  const kq = {} as Lay<T, K>
  for (const k of khoa) kq[k] = o[k]
  return kq
}
@@tests
test('lay chỉ giữ khóa cần', () => { expect(lay({ a: 1, b: 2, c: 3 }, ['a', 'c'])).toEqual({ a: 1, c: 3 }) })
test('Không sửa object gốc', () => { const o = { a: 1, b: 2 }; lay(o, ['a']); expect(o).toEqual({ a: 1, b: 2 }) })
test('Không dùng bản có sẵn', () => { expect(/\b(Pick|Omit|ReturnType|Partial)</.test(source)).toBe(false) })
@@types
interface NguoiDung { id: number; ten: string; email?: string; tuoi: number }
// Lay
type L = Expect<Equal<Lay<NguoiDung, 'id' | 'email'>, { id: number; email?: string }>>
// Bo
type B1 = Expect<Equal<Bo<NguoiDung, 'email' | 'tuoi'>, { id: number; ten: string }>>
// @ts-expect-error
type B2 = Bo<NguoiDung, 'nmae'>
// KetQua
type K1 = Expect<Equal<KetQua<(a: string, b: number) => Promise<boolean>>, Promise<boolean>>>
type K2 = Expect<Equal<KetQua<string>, never>>
// TuyChon
type T1 = Expect<Equal<TuyChon<{ a: number; b: string }, 'b'>, { a: number; b?: string }>>
// KhoaTheoKieu
type K3 = Expect<Equal<KhoaTheoKieu<{ a: number; b: string; c: number }, number>, 'a' | 'c'>>
// Hàm lay
const kq = lay({ a: 1, b: 'x', c: true }, ['a', 'b'])
type H = Expect<Equal<typeof kq, Lay<{ a: number; b: string; c: boolean }, 'a' | 'b'>>>
@@hints
- Lay: K extends keyof T, rồi { [P in K]: T[P] }. Cách này giữ được cả dấu ? của khóa gốc.
- Bo: dùng as với P extends K ? never : P.
- TuyChon: ghép phần giữ nguyên với phần có dấu ?, rồi bọc qua một mapped type để gộp thành một object.
- KhoaTheoKieu: tạo object mà giá trị là chính tên khóa hoặc never, rồi đọc bằng [keyof T].

@@lesson pv-ts-props | Props không thể dùng sai | medium | 12
@@theory
Câu hỏi thiết kế hay gặp ở vòng React: component `Nut` có thể là `<button>` hoặc `<a>`. Viết kiểu sao cho:

```tsx
<Nut href="/x">OK</Nut>
<Nut onClick={luu}>OK</Nut>
<Nut href="/x" onClick={luu}>sai</Nut>
```

Cách lười là để cả hai cùng tùy chọn: `{ href?: string; onClick?: () => void }`. Khi đó không có gì cả cũng hợp lệ, có cả hai cũng hợp lệ.

Cách đúng là **union**, và **cấm** trường của nhánh kia bằng `never`:

```ts
type A = { href: string; onClick?: never }
type B = { onClick: () => void; href?: never }
```

Ở đây bạn viết hàm thuần trả về mô tả thẻ, để tập trung vào phần kiểu.
@@task
Viết kiểu `NutProps` và hàm `veNut(p)`:

- Luôn có `chu: string`
- Hoặc là link: có `href`, có thể có `tabMoi?: boolean`. Hoặc là nút: có `onClick`, có thể có `khoa?: boolean`. Không trộn hai bên
- `veNut` trả về `{ the: 'a', href, target }`, với `target` là `'_blank'` khi `tabMoi`, không thì `'_self'`. Hoặc `{ the: 'button', disabled }`

Thêm `KichThuoc`: union các chuỗi `'sm-primary'`, `'sm-ghost'`, `'lg-primary'`, `'lg-ghost'`, tạo từ hai union nhỏ bằng template literal type.
@@starter
type NutProps = {
  chu: string
  href?: string
  onClick?: () => void
  tabMoi?: boolean
  khoa?: boolean
}

type KichThuoc = string

function veNut(p: NutProps) {
  return { the: 'button' as const, disabled: false }
}
@@solution
type LinkProps = { chu: string; href: string; tabMoi?: boolean; onClick?: never; khoa?: never }
type BamProps = { chu: string; onClick: () => void; khoa?: boolean; href?: never; tabMoi?: never }
type NutProps = LinkProps | BamProps

type Co = 'sm' | 'lg'
type Kieu = 'primary' | 'ghost'
type KichThuoc = `${Co}-${Kieu}`

function veNut(p: NutProps) {
  if (p.href !== undefined) {
    return { the: 'a' as const, href: p.href, target: p.tabMoi ? ('_blank' as const) : ('_self' as const) }
  }
  return { the: 'button' as const, disabled: p.khoa ?? false }
}
@@tests
test('Link', () => { expect(veNut({ chu: 'x', href: '/a' })).toEqual({ the: 'a', href: '/a', target: '_self' }); expect(veNut({ chu: 'x', href: '/a', tabMoi: true }).target).toBe('_blank') })
test('Nút', () => { expect(veNut({ chu: 'x', onClick() {} })).toEqual({ the: 'button', disabled: false }); expect(veNut({ chu: 'x', onClick() {}, khoa: true }).disabled).toBe(true) })
test('href rỗng vẫn là link', () => { expect(veNut({ chu: 'x', href: '' }).the).toBe('a') })
@@types
// Cách dùng đúng thì được
veNut({ chu: 'a', href: '/x', tabMoi: true })
veNut({ chu: 'a', onClick: () => {}, khoa: true })
// Trộn hai bên thì báo lỗi
// @ts-expect-error
veNut({ chu: 'a', href: '/x', onClick: () => {} })
// @ts-expect-error
veNut({ chu: 'a', onClick: () => {}, tabMoi: true })
// Không có gì thì báo lỗi
// @ts-expect-error
veNut({ chu: 'a' })
// KichThuoc tạo từ hai union
type K = Expect<Equal<KichThuoc, 'sm-primary' | 'sm-ghost' | 'lg-primary' | 'lg-ghost'>>
@@hints
- Hai kiểu riêng, nối bằng |. Ở mỗi kiểu, trường của bên kia viết là ten?: never.
- Phân biệt trong hàm bằng p.href !== undefined. Đừng dùng if (p.href) vì chuỗi rỗng là falsy.
- `${Co}-${Kieu}` với hai union cho ra mọi tổ hợp.

@@quiz pv-3-quiz | Ôn tập
? `const u = (await res.json()) as User` có vấn đề gì?
+ Không ai kiểm tra dữ liệu thật có đúng là User không
- as làm chương trình chậm
- res.json() không dùng được với await
> as chỉ thuyết phục trình biên dịch. Dữ liệu từ ngoài nên qua Zod hoặc type guard.
? Kiểu của `ds[0]` khi `ds: string[]` là gì, với `noUncheckedIndexedAccess` bật?
- string
+ string | undefined
- unknown
> Mảng có thể rỗng. Tùy chọn này buộc bạn nghĩ tới điều đó.
? Biểu thức nào cho union các giá trị của `const VAI = ['admin', 'user'] as const`?
- keyof typeof VAI
+ (typeof VAI)[number]
- VAI[string]
> Đọc kiểu tại một chỉ số số bất kỳ sẽ ra 'admin' | 'user'.
? Vì sao nhiều nhóm thay `enum` bằng object `as const` cộng union?
- Vì enum đã bị xóa khỏi TypeScript
+ Vì enum sinh ra code lúc chạy, nên không dùng được khi Node chỉ xóa kiểu
- Vì enum không so sánh được
> Bật erasableSyntaxOnly thì TypeScript báo lỗi với enum và các cú pháp tương tự.
? Node chạy được `node app.ts` có lỗi kiểu không?
+ Được, Node chỉ xóa kiểu chứ không kiểm tra
- Không, nó dừng ở lỗi kiểu đầu tiên
- Chỉ khi có tsconfig.json
> Vì vậy tsc --noEmit vẫn phải nằm trong CI.
