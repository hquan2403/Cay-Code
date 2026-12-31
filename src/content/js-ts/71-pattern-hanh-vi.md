@@unit dp-4 | pattern | Pattern kinh điển | Nhóm hành vi | ts
@@summary
Behavioral pattern sắp xếp cách các phần nói chuyện với nhau: đổi thuật toán lúc chạy, đi qua từng trạng thái, hoàn tác, chuyền việc qua một dây chuyền.
@@goals
- Thay thuật toán lúc chạy bằng strategy
- Mô tả quy trình bằng máy trạng thái thay vì cả đống cờ true/false
- Làm được hoàn tác bằng command và viết lại lõi middleware của Koa
@@guide
- Observer bạn đã viết ở bài "Bộ phát sự kiện". Hãy xem lại nếu quên, vì đây là pattern được hỏi nhiều nhất của nhóm này.
- Với máy trạng thái, vẽ hình tròn và mũi tên ra giấy trước khi viết code.
- Bài chain of responsibility ngắn nhưng khó. Lần theo từng lời gọi next() bằng tay.
@@project
Vẽ máy trạng thái cho nút "Tải xuống" của một ứng dụng: chờ, đang tải, tạm dừng, lỗi, xong. Viết ra mọi mũi tên hợp lệ, rồi code nó.
@@docs
- Refactoring Guru: Behavioral Patterns | https://refactoring.guru/design-patterns/behavioral-patterns
- XState: State machines | https://stately.ai/docs/state-machines-and-statecharts

@@lesson dp-strategy | Strategy: đổi thuật toán lúc chạy | easy | 8
@@theory
Người mua chọn "rẻ nhất", người khác chọn "nhanh nhất". Cùng một bài toán, nhiều cách giải, chọn **lúc chạy**. **Strategy** biến mỗi cách thành một hàm có cùng chữ ký.

```ts
[3, 1, 2].sort((a, b) => a - b) // hàm so sánh chính là strategy
```

Trong JavaScript, hàm là giá trị nên strategy hiếm khi cần class. Passport (đăng nhập bằng Google, GitHub...) và multer cũng dùng pattern này.

Strategy khác factory ở chỗ: factory chọn **object nào** được tạo, strategy chọn **cách làm nào** được dùng.
@@task
Khách có thể có nhiều mã giảm giá, hệ thống tự chọn mã lợi nhất. Mỗi mã là một strategy: nhận tổng tiền, trả về **số tiền được giảm**.

- `phanTram(p, toiDa)`: giảm `p` phần trăm, không quá `toiDa`
- `tienMat(so, donToiThieu)`: giảm `so` nếu đơn từ `donToiThieu` trở lên, không thì `0`
- `chonTotNhat(tong, dsMa)`: trả về `{ ma, giam }` của mã giảm nhiều nhất. Bằng nhau thì lấy mã đứng trước. Không mã nào giảm được thì trả `null`

`dsMa` là object dạng `{ TET10: phanTram(10, 50000), ... }`.
@@starter
type Giam = (tong: number) => number

const phanTram = (p: number, toiDa: number): Giam => (tong) => 0
const tienMat = (so: number, donToiThieu: number): Giam => (tong) => 0

function chonTotNhat(tong: number, dsMa: Record<string, Giam>): { ma: string; giam: number } | null {
  return null
}
@@solution
type Giam = (tong: number) => number

const phanTram = (p: number, toiDa: number): Giam => (tong) => Math.min((tong * p) / 100, toiDa)
const tienMat = (so: number, donToiThieu: number): Giam => (tong) => (tong >= donToiThieu ? so : 0)

function chonTotNhat(tong: number, dsMa: Record<string, Giam>): { ma: string; giam: number } | null {
  let nhat: { ma: string; giam: number } | null = null
  for (const [ma, tinh] of Object.entries(dsMa)) {
    const giam = tinh(tong)
    if (giam > (nhat?.giam ?? 0)) nhat = { ma, giam }
  }
  return nhat
}
@@tests
test('phanTram có trần', () => { expect(phanTram(10, 50000)(200000)).toBe(20000); expect(phanTram(10, 50000)(900000)).toBe(50000) })
test('tienMat cần đơn tối thiểu', () => { expect(tienMat(30000, 150000)(150000)).toBe(30000); expect(tienMat(30000, 150000)(149999)).toBe(0) })
const ds = { TET10: phanTram(10, 50000), GIAM30K: tienMat(30000, 150000) }
test('Chọn mã lợi nhất theo từng đơn', () => { expect(chonTotNhat(200000, ds)).toEqual({ ma: 'GIAM30K', giam: 30000 }); expect(chonTotNhat(400000, ds)).toEqual({ ma: 'TET10', giam: 40000 }) })
test('Bằng nhau lấy mã đứng trước', () => { expect(chonTotNhat(300000, ds).ma).toBe('TET10') })
test('Không giảm được gì', () => { expect(chonTotNhat(100000, { A: tienMat(1000, 200000) })).toBeNull(); expect(chonTotNhat(100000, {})).toBeNull() })
test('Nhận strategy tự viết', () => { expect(chonTotNhat(100, { X: () => 99 })).toEqual({ ma: 'X', giam: 99 }) })
@@hints
- phanTram: Math.min(số tiền theo phần trăm, toiDa).
- Duyệt Object.entries(dsMa), giữ lại mã có giam lớn hơn hẳn mã đang giữ. Dùng dấu > để ưu tiên mã đứng trước.

@@lesson dp-state | State: máy trạng thái đơn hàng | medium | 13
@@theory
Bắt đầu với `dangTai`, rồi thêm `coLoi`, rồi `daXong`... Ba cờ boolean cho 8 tổ hợp, trong đó đa số là vô nghĩa: vừa đang tải vừa có lỗi là gì?

**Máy trạng thái** nói rõ: tại một thời điểm chỉ có **một** trạng thái, và từ đó chỉ đi được theo những mũi tên đã vẽ.

```ts
const BANG = {
  moi: { thanhToan: 'daTra', huy: 'daHuy' },
  daTra: { giao: 'dangGiao', huy: 'daHuy' },
  dangGiao: { nhan: 'xong' },
  xong: {},
  daHuy: {},
}
```

Đọc bảng này là hiểu quy trình, không cần lần theo `if`. Yêu cầu "đang giao thì không được hủy" thể hiện bằng việc **không có** mũi tên.

`as const` giúp TypeScript biết chính xác tên trạng thái và sự kiện, gõ sai là báo lỗi ngay.
@@task
Viết `taoMay(bang, batDau)`:

- `trangThai`: trạng thái hiện tại (getter)
- `co(suKien)`: `true` nếu sự kiện đi được từ trạng thái hiện tại
- `gui(suKien)`: chuyển trạng thái rồi trả về trạng thái mới. Không đi được thì ném lỗi `Không thể <suKien> khi đang <trangThai>`
- `lichSu`: mảng mọi trạng thái đã qua, gồm cả lúc bắt đầu
@@starter
type Bang = Record<string, Record<string, string>>

function taoMay(bang: Bang, batDau: string) {
  let hienTai = batDau
  return {
    get trangThai() {
      return hienTai
    },
    co(suKien: string): boolean {
      return true
    },
    gui(suKien: string): string {
      return hienTai
    },
    lichSu: [batDau],
  }
}
@@solution
type Bang = Record<string, Record<string, string>>

function taoMay(bang: Bang, batDau: string) {
  let hienTai = batDau
  const lichSu = [batDau]
  const dich = (suKien: string): string | undefined =>
    Object.hasOwn(bang[hienTai], suKien) ? bang[hienTai][suKien] : undefined
  return {
    get trangThai() {
      return hienTai
    },
    co: (suKien: string): boolean => dich(suKien) !== undefined,
    gui(suKien: string): string {
      const toi = dich(suKien)
      if (toi === undefined) throw new Error(`Không thể ${suKien} khi đang ${hienTai}`)
      hienTai = toi
      lichSu.push(toi)
      return toi
    },
    lichSu,
  }
}
@@tests
const DON = { moi: { thanhToan: 'daTra', huy: 'daHuy' }, daTra: { giao: 'dangGiao', huy: 'daHuy' }, dangGiao: { nhan: 'xong' }, xong: {}, daHuy: {} }
test('Đi hết quy trình', () => { const m = taoMay(DON, 'moi'); expect(m.gui('thanhToan')).toBe('daTra'); m.gui('giao'); m.gui('nhan'); expect(m.trangThai).toBe('xong') })
test('Đang giao thì không hủy được', () => { const m = taoMay(DON, 'dangGiao'); expect(() => m.gui('huy')).toThrow('Không thể huy khi đang dangGiao'); expect(m.trangThai).toBe('dangGiao') })
test('co cho giao diện biết nút nào bật', () => { const m = taoMay(DON, 'moi'); expect(['thanhToan', 'giao', 'huy'].map((s) => m.co(s))).toEqual([true, false, true]) })
test('Lịch sử', () => { const m = taoMay(DON, 'moi'); m.gui('thanhToan'); m.gui('huy'); expect(m.lichSu).toEqual(['moi', 'daTra', 'daHuy']) })
test('Hai máy không ảnh hưởng nhau', () => { const a = taoMay(DON, 'moi'); const b = taoMay(DON, 'moi'); a.gui('huy'); expect(b.trangThai).toBe('moi') })
test('Tên có sẵn của object không phải sự kiện', () => { expect(taoMay(DON, 'moi').co('toString')).toBe(false) })
@@hints
- Trạng thái kế tiếp là bang[hienTai][suKien]. Không có thì là undefined.
- bang[hienTai]['toString'] lại có giá trị vì mọi object đều thừa hưởng nó. Object.hasOwn(o, khoa) chỉ xét khóa của chính object.
- Chỉ đổi hienTai và ghi lichSu sau khi chắc chắn đi được.

@@lesson dp-command | Command: hoàn tác và làm lại | hard | 15
@@theory
Lưu **toàn bộ** trạng thái sau mỗi thao tác thì dễ, bạn đã làm ở bài hook hoàn tác. Nhưng với file ảnh 50 MB thì không thể.

**Command** đóng gói thao tác thành object biết tự làm và tự hủy:

```ts
interface Lenh { lam(): void; huy(): void }
```

Có object rồi thì làm được nhiều thứ: xếp hàng, ghi nhật ký, gửi qua mạng, hoàn tác. Figma, Photoshop và database migration (`up` / `down`) đều dựa trên ý này.

Hai ngăn xếp `daLam` và `daHuy`:

- Làm: chạy `lam`, đẩy vào `daLam`, **xóa sạch** `daHuy`
- Hoàn tác: lấy từ `daLam`, chạy `huy`, đẩy sang `daHuy`
- Làm lại: ngược lại

Gộp nhiều lệnh thành một (*macro*) thì khi hủy phải đi **ngược thứ tự**.
@@task
Viết:

- `taoLichSu()` có `chay(lenh)`, `hoanTac()`, `lamLai()`. Hai hàm sau trả `false` khi không còn gì để làm
- `gop(...lenh)`: một lệnh gồm nhiều lệnh. Nếu lệnh giữa chừng ném lỗi khi `lam`, phải hủy các lệnh đã làm rồi ném tiếp lỗi
- `chay` một lệnh bị lỗi thì lệnh đó không được vào lịch sử
@@starter
interface Lenh {
  lam(): void
  huy(): void
}

function taoLichSu() {
  const daLam: Lenh[] = []
  return {
    chay(lenh: Lenh): void {
      lenh.lam()
      daLam.push(lenh)
    },
    hoanTac(): boolean {
      return false
    },
    lamLai(): boolean {
      return false
    },
  }
}

function gop(...ds: Lenh[]): Lenh {
  return {
    lam: () => ds.forEach((l) => l.lam()),
    huy: () => ds.forEach((l) => l.huy()),
  }
}
@@solution
interface Lenh {
  lam(): void
  huy(): void
}

function taoLichSu() {
  const daLam: Lenh[] = []
  const daHuy: Lenh[] = []
  return {
    chay(lenh: Lenh): void {
      lenh.lam()
      daLam.push(lenh)
      daHuy.length = 0
    },
    hoanTac(): boolean {
      const lenh = daLam.pop()
      if (!lenh) return false
      lenh.huy()
      daHuy.push(lenh)
      return true
    },
    lamLai(): boolean {
      const lenh = daHuy.pop()
      if (!lenh) return false
      lenh.lam()
      daLam.push(lenh)
      return true
    },
  }
}

function gop(...ds: Lenh[]): Lenh {
  const huyNguoc = (cac: Lenh[]) => cac.toReversed().forEach((l) => l.huy())
  return {
    lam() {
      const xong: Lenh[] = []
      try {
        for (const l of ds) {
          l.lam()
          xong.push(l)
        }
      } catch (loi) {
        huyNguoc(xong)
        throw loi
      }
    },
    huy: () => huyNguoc(ds),
  }
}
@@tests
const giay = () => { const g = { chu: '' }; const viet = (s) => ({ lam: () => { g.chu += s }, huy: () => { g.chu = g.chu.slice(0, -s.length) } }); return { g, viet } }
const hong = { lam() { throw new Error('hỏng') }, huy() {} }
test('Hoàn tác rồi làm lại', () => { const { g, viet } = giay(); const h = taoLichSu(); h.chay(viet('ab')); h.chay(viet('cd')); h.hoanTac(); expect(g.chu).toBe('ab'); h.lamLai(); expect(g.chu).toBe('abcd') })
test('Hết việc thì trả false', () => { const h = taoLichSu(); expect([h.hoanTac(), h.lamLai()]).toEqual([false, false]) })
test('Thao tác mới xóa nhánh làm lại', () => { const { g, viet } = giay(); const h = taoLichSu(); h.chay(viet('a')); h.hoanTac(); h.chay(viet('b')); expect(h.lamLai()).toBe(false); expect(g.chu).toBe('b') })
test('gop hủy theo thứ tự ngược', () => {
  const vet = []; const l = (x) => ({ lam: () => vet.push('+' + x), huy: () => vet.push('-' + x) })
  const h = taoLichSu(); h.chay(gop(l(1), l(2), l(3))); h.hoanTac()
  expect(vet).toEqual(['+1', '+2', '+3', '-3', '-2', '-1'])
})
test('gop lỗi giữa chừng thì trả lại như cũ', () => { const { g, viet } = giay(); expect(() => gop(viet('a'), viet('bc'), hong).lam()).toThrow('hỏng'); expect(g.chu).toBe('') })
test('Lệnh lỗi không vào lịch sử', () => { const h = taoLichSu(); expect(() => h.chay(hong)).toThrow('hỏng'); expect(h.hoanTac()).toBe(false) })
@@hints
- hoanTac: pop từ daLam, gọi huy, push sang daHuy. lamLai làm ngược lại.
- Trong chay, đặt daHuy.length = 0 để bỏ nhánh cũ.
- gop.lam: nhớ những lệnh đã làm xong trong một mảng, để trong catch còn hủy chúng.
- Mảng.toReversed() trả về bản đảo ngược mà không sửa mảng gốc.

@@lesson dp-chain | Chain of Responsibility: lõi của Koa | hard | 15
@@theory
Một yêu cầu đi qua dây chuyền: ghi log, kiểm tra đăng nhập, kiểm tra quyền, xử lý. Mỗi mắt xích tự quyết định **xử lý luôn** hay **chuyển tiếp**. Đó là **Chain of Responsibility**, và cũng chính là middleware.

Koa và Hono dùng kiểu "củ hành": `await next()` đi vào lớp trong, xong thì **quay lại** dòng ngay sau đó.

```ts
async (ctx, next) => {
  const t = Date.now()
  await next()               // mọi lớp bên trong chạy xong
  ctx.ms = Date.now() - t    // giờ mới đo được
}
```

Lõi của nó là một hàm đệ quy: chạy lớp thứ `i`, đưa cho nó hàm `next` để chạy lớp `i + 1`.

Gọi `next()` hai lần trong một lớp là lỗi: phần bên trong sẽ chạy hai lần. Koa phát hiện và báo lỗi, bạn cũng vậy.
@@task
Viết `ghep(cacLop)` trả về hàm `(ctx) => Promise<void>`:

- Chạy các lớp theo thứ tự, mỗi lớp nhận `(ctx, next)`
- Lớp không gọi `next` thì các lớp sau không chạy
- Lớp cuối gọi `next()` thì không có gì xảy ra
- Gọi `next()` hai lần trong cùng một lớp thì reject với lỗi `next() bị gọi hai lần`
- Lỗi ở lớp trong, lớp ngoài bắt được bằng `try/catch` quanh `await next()`
@@starter
type Lop<C> = (ctx: C, next: () => Promise<void>) => Promise<void> | void

function ghep<C>(cacLop: Lop<C>[]): (ctx: C) => Promise<void> {
  return async (ctx) => {
    for (const lop of cacLop) await lop(ctx, async () => {})
  }
}
@@solution
type Lop<C> = (ctx: C, next: () => Promise<void>) => Promise<void> | void

function ghep<C>(cacLop: Lop<C>[]): (ctx: C) => Promise<void> {
  return (ctx) => {
    let daToi = -1
    const chay = async (i: number): Promise<void> => {
      if (i <= daToi) throw new Error('next() bị gọi hai lần')
      daToi = i
      await cacLop[i]?.(ctx, () => chay(i + 1))
    }
    return chay(0)
  }
}
@@tests
const vet = (ten) => async (c, next) => { c.v.push(ten + '>'); await next(); c.v.push('<' + ten) }
test('Đi vào rồi đi ra như củ hành', async () => { const c = { v: [] }; await ghep([vet('a'), vet('b'), (x) => { x.v.push('lõi') }])(c); expect(c.v).toEqual(['a>', 'b>', 'lõi', '<b', '<a']) })
test('Không gọi next thì dừng', async () => { const c = { v: [] }; await ghep([vet('a'), () => {}, vet('b')])(c); expect(c.v).toEqual(['a>', '<a']) })
test('Mảng rỗng và lớp cuối gọi next', async () => { await ghep([])({}); await ghep([(c, n) => n()])({}) })
test('Gọi next hai lần', async () => { await expect(ghep([async (c, n) => { await n(); await n() }])({})).rejects.toThrow('next() bị gọi hai lần') })
test('Lớp ngoài bắt lỗi lớp trong', async () => { const c = {}; await ghep([async (x, n) => { try { await n() } catch (e) { x.loi = e.message } }, () => { throw new Error('nổ') }])(c); expect(c.loi).toBe('nổ') })
test('Dùng lại nhiều lần được', async () => { const f = ghep([(c, n) => { c.n++; return n() }]); const c = { n: 0 }; await f(c); await f(c); expect(c.n).toBe(2) })
@@hints
- Viết hàm chay(i): gọi cacLop[i](ctx, () => chay(i + 1)). Bắt đầu bằng chay(0).
- Đánh dấu chay là async để lỗi ném đồng bộ cũng thành reject.
- Giữ biến daToi là chỉ số xa nhất đã chạy. Nếu i <= daToi thì next đã bị gọi rồi.
- daToi phải nằm trong hàm trả về, để mỗi lần gọi có biến riêng.

@@quiz dp-4-quiz | Ôn tập
? Hàm so sánh truyền vào `arr.sort()` là ví dụ của pattern nào?
+ Strategy
- Command
- Observer
- State
> Thuật toán sắp xếp giữ nguyên, cách so sánh thay được từ ngoài.
? Ba cờ `dangTai`, `coLoi`, `daXong` gây vấn đề gì mà máy trạng thái giải quyết?
- Tốn bộ nhớ
+ Cho phép những tổ hợp vô nghĩa như vừa đang tải vừa đã xong
- Không dùng được với TypeScript
> Một biến trạng thái duy nhất làm cho tổ hợp sai không thể tồn tại.
? Trong command, vì sao thao tác mới phải xóa danh sách "làm lại"?
- Để tiết kiệm bộ nhớ
+ Vì các lệnh đó được làm trên một trạng thái không còn tồn tại
- Vì ngăn xếp chỉ chứa được một danh sách
> Làm lại một lệnh cũ trên trạng thái mới có thể cho kết quả sai.
? `addEventListener` và store của Zustand cùng dựa trên pattern nào?
- Mediator
- Strategy
+ Observer
> Bên phát không biết ai đang nghe, bên nghe tự đăng ký và hủy đăng ký.
? Trong middleware kiểu Koa, code viết sau `await next()` chạy khi nào?
- Ngay lập tức
+ Sau khi mọi lớp bên trong đã chạy xong
- Không bao giờ chạy
> Vì vậy đo thời gian và ghi log kết quả thường đặt sau await next().
? Phòng chat: mỗi người chỉ gửi tin cho phòng, phòng chuyển cho người khác. Đó là pattern nào?
+ Mediator
- Iterator
- Command
> Mediator giữ các bên không phải biết nhau, mọi trao đổi đi qua một điểm giữa.
