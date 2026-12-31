@@unit dp-2 | pattern | Pattern kinh điển | Nhóm khởi tạo | ts
@@summary
Creational pattern trả lời câu hỏi: ai tạo object, tạo lúc nào, và làm sao để nơi dùng không phải biết chi tiết đó.
@@goals
- Gom việc tạo object vào một factory
- Dùng một kết nối chung cho cả ứng dụng mà không tạo trùng
- Dựng object nhiều tùy chọn bằng builder
@@guide
- Trong JavaScript, factory thường chỉ là một hàm. Đừng cố viết class cho giống sách Java.
- Singleton là pattern bị hỏi nhiều và bị chê nhiều. Hãy học cả lý do vì sao nó gây khó cho test.
- Thử gọi hai lần cùng lúc, không chỉ gọi hai lần liên tiếp. Lỗi hay nằm ở đó.
@@project
Viết factory tạo logger: môi trường dev in màu ra console, production in JSON một dòng, còn test thì không in gì.
@@docs
- Refactoring Guru: Creational Patterns | https://refactoring.guru/design-patterns/creational-patterns
- Patterns.dev: Factory Pattern | https://www.patterns.dev/vanilla/factory-pattern/

@@lesson dp-factory | Factory | easy | 8
@@theory
Khi `new` rải khắp nơi, mỗi nơi phải biết class nào ứng với trường hợp nào. **Factory** gom quyết định đó về một chỗ:

```ts
// Nơi dùng chỉ biết: đưa đường dẫn, nhận về thứ đọc được file
const doc = taoTrinhDoc('khach-hang.csv')
doc.doc(noiDung)
```

Kiểu trả về là **interface chung**. Nơi gọi không quan tâm bên trong là CSV hay JSON, nên thêm định dạng mới thì chỉ factory phải sửa.

Bạn gặp factory mỗi ngày: `document.createElement('div')`, `express()`, `createStore()`.
@@task
Viết `taoTrinhDoc(tenFile)` trả về một `TrinhDoc`, chọn theo đuôi file (không phân biệt hoa thường):

- `.json`: `doc` trả về kết quả `JSON.parse`
- `.csv`: dòng đầu là tên cột, trả về mảng object, mọi giá trị là chuỗi. Bỏ qua dòng trống
- Đuôi khác: ném lỗi `Chưa hỗ trợ file .<đuôi>`
@@starter
interface TrinhDoc {
  doc(noiDung: string): unknown
}

function taoTrinhDoc(tenFile: string): TrinhDoc {
  return { doc: (noiDung) => JSON.parse(noiDung) }
}
@@solution
interface TrinhDoc {
  doc(noiDung: string): unknown
}

const docJson: TrinhDoc = { doc: (noiDung) => JSON.parse(noiDung) }

const docCsv: TrinhDoc = {
  doc(noiDung) {
    const [dau, ...dong] = noiDung.split('\n').map((d) => d.trim()).filter(Boolean)
    const cot = dau.split(',')
    return dong.map((d) => {
      const o = d.split(',')
      return Object.fromEntries(cot.map((c, i) => [c, o[i]]))
    })
  },
}

const LOAI: Record<string, TrinhDoc> = { json: docJson, csv: docCsv }

function taoTrinhDoc(tenFile: string): TrinhDoc {
  const duoi = tenFile.split('.').at(-1)!.toLowerCase()
  const trinh = LOAI[duoi]
  if (!trinh) throw new Error(`Chưa hỗ trợ file .${duoi}`)
  return trinh
}
@@tests
test('JSON', () => { expect(taoTrinhDoc('a.json').doc('{"x":1}')).toEqual({ x: 1 }) })
test('CSV ra mảng object', () => { expect(taoTrinhDoc('ds.csv').doc('ten,tuoi\nAn,20\nBình,31')).toEqual([{ ten: 'An', tuoi: '20' }, { ten: 'Bình', tuoi: '31' }]) })
test('CSV có dòng trống ở cuối', () => { expect(taoTrinhDoc('ds.csv').doc('ten\nAn\n\n')).toEqual([{ ten: 'An' }]) })
test('Đuôi viết hoa và tên có nhiều dấu chấm', () => { expect(taoTrinhDoc('bao.cao.2026.JSON').doc('[]')).toEqual([]) })
test('Đuôi lạ', () => { expect(() => taoTrinhDoc('anh.png')).toThrow('Chưa hỗ trợ file .png') })
@@hints
- Lấy đuôi file: tenFile.split('.').at(-1), rồi toLowerCase().
- Viết hai object docJson và docCsv riêng, cùng có hàm doc. Factory chỉ việc chọn.
- Object.fromEntries(cot.map((c, i) => [c, o[i]])) ghép tên cột với giá trị.

@@lesson dp-singleton | Singleton và bẫy gọi cùng lúc | medium | 12
@@theory
**Singleton** bảo đảm cả ứng dụng dùng chung một bản, ví dụ kết nối cơ sở dữ liệu.

Trong JavaScript, mỗi module chỉ chạy một lần, nên `export const db = taoKetNoi()` đã là singleton. Khó ở chỗ việc tạo là **bất đồng bộ** và chỉ nên làm khi cần:

```ts
let db: DB | null = null
async function layDb() {
  if (!db) db = await ketNoi() // hai request tới cùng lúc: db vẫn null, mở hai kết nối
  return db
}
```

Cách sửa là cất **Promise**, không cất kết quả. Promise có ngay lập tức nên người đến sau nhận cùng một lời hứa:

```ts
let hua: Promise<DB> | null = null
const layDb = () => (hua ??= ketNoi())
```

Còn một bẫy: nếu lần đầu lỗi, bạn đang giữ mãi một Promise hỏng. Phải xóa nó đi để lần sau thử lại.

**Vì sao singleton hay bị chê?** Nó là biến toàn cục trá hình: test này làm bẩn test kia, và đọc hàm không biết nó phụ thuộc vào gì. Chỉ dùng cho tài nguyên thật sự dùng chung, và vẫn nên truyền nó vào như tham số.
@@task
Viết hàm generic `motLan(tao)`:

- Trả về một hàm. Gọi bao nhiêu lần, kể cả cùng lúc, thì `tao` cũng chỉ chạy **một** lần và mọi nơi nhận cùng kết quả
- `tao` chưa chạy cho tới lần gọi đầu tiên
- Nếu `tao` thất bại thì người đang chờ nhận lỗi, còn lần gọi **sau đó** được thử lại
@@starter
function motLan<T>(tao: () => Promise<T>): () => Promise<T> {
  let giaTri: T | undefined
  return async () => {
    if (giaTri === undefined) giaTri = await tao()
    return giaTri
  }
}
@@solution
function motLan<T>(tao: () => Promise<T>): () => Promise<T> {
  let hua: Promise<T> | null = null
  return () => {
    hua ??= tao().catch((loi) => {
      hua = null
      throw loi
    })
    return hua
  }
}
@@tests
test('Chưa gọi thì chưa tạo', () => { const tao = fn(async () => 1); motLan(tao); expect(tao).toHaveBeenCalledTimes(0) })
test('Gọi cùng lúc chỉ tạo một lần', async () => {
  const tao = fn(async () => { await delay(10); return { id: 1 } })
  const lay = motLan(tao)
  const [a, b, c] = await Promise.all([lay(), lay(), lay()])
  expect(tao).toHaveBeenCalledTimes(1)
  expect(a === b && b === c).toBe(true)
})
test('Gọi lại về sau vẫn dùng bản cũ', async () => { const tao = fn(async () => ({})); const lay = motLan(tao); const a = await lay(); expect((await lay()) === a).toBe(true); expect(tao).toHaveBeenCalledTimes(1) })
test('Lỗi thì lần sau được thử lại', async () => {
  let n = 0
  const lay = motLan(async () => { if (++n === 1) throw new Error('mất mạng'); return 'ổn' })
  await expect(lay()).rejects.toThrow('mất mạng')
  expect(await lay()).toBe('ổn')
})
test('Kết quả undefined vẫn chỉ tạo một lần', async () => { const tao = fn(async () => undefined); const lay = motLan(tao); await lay(); await lay(); expect(tao).toHaveBeenCalledTimes(1) })
@@hints
- Biến cần cất là Promise, gán ngay khi gọi, không có await ở giữa.
- hua ??= tao() chỉ gọi tao khi hua còn null.
- Gắn .catch để đặt hua = null rồi ném lại lỗi cho người đang chờ.

@@lesson dp-builder | Builder: dựng câu truy vấn | medium | 14
@@theory
Khi một object có nhiều tùy chọn, lời gọi kiểu `timKiem('sach', null, null, 10, true)` rất khó đọc. **Builder** dựng từng bước, mỗi bước có tên:

```ts
const q = tu('sach').chon('ten', 'gia').loc('gia', '<', 100000).gioiHan(10)
```

Các thư viện như Knex, Drizzle và Zod đều theo kiểu này.

Nếu mỗi bước **sửa** chính object đó thì dùng chung sẽ hỏng:

```ts
const goc = tu('sach').loc('conHang', '=', true)
const re = goc.loc('gia', '<', 50000)
const moi = goc.sapXep('ngay') // nếu goc bị sửa thì "moi" dính luôn điều kiện giá
```

Vì vậy builder tốt là **bất biến**: mỗi bước trả về builder mới. 

Builder này xuất ra câu SQL kèm **danh sách tham số** thay vì ghép giá trị vào chuỗi. Đó là cách chống SQL injection.
@@task
Viết `tu(bang)` trả về builder bất biến có:

- `chon(...cot)`: chọn cột. Không gọi thì là `*`
- `loc(cot, phep, giaTri)`: gọi nhiều lần thì nối bằng `AND`
- `sapXep(cot, giam?)`: thêm `ORDER BY cot`, giảm dần thì thêm ` DESC`
- `gioiHan(n)`: thêm `LIMIT n`
- `xuat()`: trả về `{ sql, thamSo }`. Giá trị trong `loc` viết là `$1`, `$2`...

Ví dụ: `SELECT ten, gia FROM sach WHERE gia < $1 AND loai = $2 ORDER BY gia DESC LIMIT 10`
@@starter
type Phep = '=' | '<' | '>' | '<=' | '>=' | '<>'

interface TruyVan {
  chon(...cot: string[]): TruyVan
  loc(cot: string, phep: Phep, giaTri: unknown): TruyVan
  sapXep(cot: string, giam?: boolean): TruyVan
  gioiHan(n: number): TruyVan
  xuat(): { sql: string; thamSo: unknown[] }
}

function tu(bang: string): TruyVan {
  const q: TruyVan = {
    chon: () => q,
    loc: () => q,
    sapXep: () => q,
    gioiHan: () => q,
    xuat: () => ({ sql: `SELECT * FROM ${bang}`, thamSo: [] }),
  }
  return q
}
@@solution
type Phep = '=' | '<' | '>' | '<=' | '>=' | '<>'

interface TruyVan {
  chon(...cot: string[]): TruyVan
  loc(cot: string, phep: Phep, giaTri: unknown): TruyVan
  sapXep(cot: string, giam?: boolean): TruyVan
  gioiHan(n: number): TruyVan
  xuat(): { sql: string; thamSo: unknown[] }
}

interface TrangThai {
  bang: string
  cot: string[]
  loc: { cot: string; phep: Phep; giaTri: unknown }[]
  sap?: string
  toiDa?: number
}

const dung = (s: TrangThai): TruyVan => ({
  chon: (...cot) => dung({ ...s, cot }),
  loc: (cot, phep, giaTri) => dung({ ...s, loc: [...s.loc, { cot, phep, giaTri }] }),
  sapXep: (cot, giam = false) => dung({ ...s, sap: cot + (giam ? ' DESC' : '') }),
  gioiHan: (n) => dung({ ...s, toiDa: n }),
  xuat: () => ({
    sql: [
      `SELECT ${s.cot.join(', ') || '*'} FROM ${s.bang}`,
      s.loc.length && 'WHERE ' + s.loc.map((l, i) => `${l.cot} ${l.phep} $${i + 1}`).join(' AND '),
      s.sap && `ORDER BY ${s.sap}`,
      s.toiDa !== undefined && `LIMIT ${s.toiDa}`,
    ].filter(Boolean).join(' '),
    thamSo: s.loc.map((l) => l.giaTri),
  }),
})

const tu = (bang: string): TruyVan => dung({ bang, cot: [], loc: [] })
@@tests
test('Không tùy chọn', () => { expect(tu('sach').xuat()).toEqual({ sql: 'SELECT * FROM sach', thamSo: [] }) })
test('Đủ mọi phần', () => {
  const r = tu('sach').chon('ten', 'gia').loc('gia', '<', 100000).loc('loai', '=', 'truyen').sapXep('gia', true).gioiHan(10).xuat()
  expect(r.sql).toBe('SELECT ten, gia FROM sach WHERE gia < $1 AND loai = $2 ORDER BY gia DESC LIMIT 10')
  expect(r.thamSo).toEqual([100000, 'truyen'])
})
test('Gọi theo thứ tự nào SQL cũng đúng', () => { expect(tu('a').gioiHan(5).loc('x', '=', 1).xuat().sql).toBe('SELECT * FROM a WHERE x = $1 LIMIT 5') })
test('Rẽ nhánh từ một gốc không dính nhau', () => {
  const goc = tu('sach').loc('con', '=', true)
  const re = goc.loc('gia', '<', 50000)
  const moi = goc.sapXep('ngay')
  expect(re.xuat().thamSo).toEqual([true, 50000])
  expect(moi.xuat().sql).toBe('SELECT * FROM sach WHERE con = $1 ORDER BY ngay')
})
test('Giá trị nguy hiểm không lọt vào câu SQL', () => { expect(tu('u').loc('ten', '=', "' OR 1=1 --").xuat()).toEqual({ sql: 'SELECT * FROM u WHERE ten = $1', thamSo: ["' OR 1=1 --"] }) })
@@hints
- Gom mọi tùy chọn vào một object trạng thái, viết hàm dung(trangThai) trả về builder.
- Mỗi bước gọi lại dung({ ...s, phần thay đổi }). Không push vào mảng cũ.
- xuat: tạo mảng các đoạn SQL, bỏ đoạn rỗng bằng filter(Boolean), rồi join(' ').

@@quiz dp-2-quiz | Ôn tập
? Hai request đầu tiên cùng gọi `layDb()` khi chưa có kết nối. Cách nào chỉ mở một kết nối?
- if (!db) db = await ketNoi()
+ hua ??= ketNoi(); return hua
- db = db || (await ketNoi())
> Gán Promise xảy ra ngay, không có await chen giữa lúc kiểm tra và lúc gán.
? Nhược điểm lớn nhất của singleton khi viết test là gì?
- Test chạy chậm hơn
+ Trạng thái còn lại từ test trước ảnh hưởng test sau
- Không import được trong file test
> Nó là biến toàn cục. Truyền vào như tham số thì mỗi test có bản riêng.
? `document.createElement('button')` là ví dụ của pattern nào?
+ Factory
- Builder
- Singleton
- Prototype
> Bạn đưa tên thẻ, trình duyệt quyết định tạo HTMLButtonElement và trả về theo interface chung.
? Khi nào nên dùng builder thay vì truyền một object tùy chọn?
- Luôn luôn, vì builder nhanh hơn
- Khi object có đúng hai trường
+ Khi các bước có quy tắc riêng hoặc muốn tạo nhiều biến thể từ một gốc
> Với tùy chọn đơn giản, { a, b, c } trong JavaScript đã rõ ràng, không cần builder.
? `structuredClone(cauHinhMau)` rồi chỉnh vài trường là ý tưởng của pattern nào?
- Abstract Factory
+ Prototype
- Singleton
> Prototype tạo object mới bằng cách sao chép một mẫu có sẵn.
