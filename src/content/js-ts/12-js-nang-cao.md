@@unit js-11 | js | JavaScript hiện đại | Kỹ thuật nâng cao | js
@@summary
Tự tay viết những công cụ mà bạn hay cài từ thư viện: debounce, memoize, bộ phát sự kiện. Đây cũng là nhóm câu hỏi phỏng vấn frontend quen thuộc.
@@goals
- Dùng closure để tạo hàm có trí nhớ
- Kiểm soát tần suất gọi hàm bằng debounce
- Viết generator
- Sao chép và so sánh dữ liệu lồng nhau bằng đệ quy
@@guide
- Bài nào cũng dựa trên closure. Nếu thấy khó, ôn lại bài Closure ở chương Hàm.
- Viết bản đơn giản nhất chạy được trước, rồi mới xử lý các trường hợp đặc biệt.
@@project
Gom các hàm trong chương thành thư viện nhỏ utils.js của riêng bạn, kèm ví dụ sử dụng cho từng hàm.
@@docs
- javascript.info: Decorator và call/apply | https://javascript.info/call-apply-decorators
- MDN: Generator | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator

@@lesson js-memo | memoize: nhớ kết quả cũ | medium | 7
@@theory
Nếu hàm luôn cho cùng kết quả với cùng đầu vào, ta có thể nhớ kết quả để lần sau khỏi tính lại. Kỹ thuật này gọi là **memoization**.

```js run
const nho = new Map()
function binhPhuong(n) {
  if (nho.has(n)) return `${nho.get(n)} (lấy từ bộ nhớ)`
  nho.set(n, n * n)
  return nho.get(n)
}
console.log(binhPhuong(9))
console.log(binhPhuong(9))
```

Bài này viết bản tổng quát: nhận một hàm, trả về phiên bản có trí nhớ của nó. Với nhiều tham số, `JSON.stringify(thamSo)` tạo ra một khóa chuỗi đủ dùng.

Dùng `has` thay vì kiểm tra giá trị, vì kết quả hợp lệ có thể là `undefined` hoặc `0`.
@@task
Viết `memoize(ham)` trả về hàm mới:

- Cùng bộ tham số thì chỉ gọi `ham` **một lần**, các lần sau trả kết quả đã nhớ
- Hoạt động với nhiều tham số
- Kết quả `undefined` cũng được nhớ
@@starter
function memoize(ham) {
  return ham
}

const cham = memoize((a, b) => {
  console.log('đang tính...')
  return a + b
})
console.log(cham(1, 2))
console.log(cham(1, 2))
@@solution
function memoize(ham) {
  const nho = new Map()
  return (...thamSo) => {
    const khoa = JSON.stringify(thamSo)
    if (!nho.has(khoa)) nho.set(khoa, ham(...thamSo))
    return nho.get(khoa)
  }
}

const cham = memoize((a, b) => {
  console.log('đang tính...')
  return a + b
})
console.log(cham(1, 2))
console.log(cham(1, 2))
@@tests
test('Kết quả đúng', () => { const f = memoize((a, b) => a * b); expect(f(3, 4)).toBe(12); expect(f(3, 4)).toBe(12) })
test('Chỉ tính một lần', () => { const g = fn((x) => x + 1); const f = memoize(g); f(1); f(1); f(1); expect(g, 'hàm gốc').toHaveBeenCalledTimes(1) })
test('Tham số khác thì tính lại', () => { const g = fn((a, b) => a + b); const f = memoize(g); f(1, 2); f(2, 1); expect(g, 'hàm gốc').toHaveBeenCalledTimes(2) })
test('Nhớ cả undefined', () => { const g = fn(() => undefined); const f = memoize(g); f(1); f(1); expect(g, 'hàm gốc').toHaveBeenCalledTimes(1) })
test('Mỗi hàm một bộ nhớ riêng', () => { const a = memoize((x) => x + 1), b = memoize((x) => x + 2); a(1); expect(b(1)).toBe(3) })
@@hints
- Tạo Map bên trong memoize nhưng bên ngoài hàm trả về.
- Khóa là JSON.stringify(thamSo) với ...thamSo.

@@lesson js-debounce | debounce: chờ người dùng gõ xong | medium | 8
@@theory
Ô tìm kiếm gọi API sau mỗi phím bấm sẽ gửi hàng chục request vô ích. **Debounce** chỉ chạy hàm khi người dùng đã **ngừng** một khoảng thời gian.

```js run
let hen
function tim(chu) {
  clearTimeout(hen)
  hen = setTimeout(() => console.log('Tìm:', chu), 300)
}
tim('j')
tim('ja')
tim('java')
```

Mỗi lần gọi hủy lịch hẹn cũ và đặt lịch mới, nên chỉ lần cuối cùng được chạy.

Người anh em của nó là **throttle**: chạy đều đặn tối đa một lần mỗi khoảng thời gian, hợp với sự kiện cuộn trang.
@@task
Viết `debounce(ham, cho)` trả về hàm mới:

- Chỉ gọi `ham` sau khi đã ngừng được gọi `cho` ms
- `ham` nhận tham số của lần gọi **cuối cùng**
- Hàm trả về có thêm phương thức `.huy()` để hủy lần gọi đang chờ
@@starter
function debounce(ham, cho) {
  return ham
}

const tim = debounce((chu) => console.log('Tìm:', chu), 100)
tim('r')
tim('re')
tim('react')
@@solution
function debounce(ham, cho) {
  let hen
  const moi = (...thamSo) => {
    clearTimeout(hen)
    hen = setTimeout(() => ham(...thamSo), cho)
  }
  moi.huy = () => clearTimeout(hen)
  return moi
}

const tim = debounce((chu) => console.log('Tìm:', chu), 100)
tim('r')
tim('re')
tim('react')
@@tests
test('Không gọi ngay', () => { const f = fn(); debounce(f, 30)('a'); expect(f, 'ham').not.toHaveBeenCalled() })
test('Chỉ gọi một lần với tham số cuối', async () => { const f = fn(); const d = debounce(f, 30); d('a'); d('b'); d('c', 1); await delay(70); expect(f, 'ham').toHaveBeenCalledTimes(1); expect(f, 'ham').toHaveBeenCalledWith('c', 1) })
test('Gọi lại sẽ tính giờ lại từ đầu', async () => { const f = fn(); const d = debounce(f, 80); d(); await delay(45); d(); await delay(45); expect(f, 'ham').not.toHaveBeenCalled(); await delay(90); expect(f, 'ham').toHaveBeenCalledTimes(1) })
test('Hủy được', async () => { const f = fn(); const d = debounce(f, 20); d(); d.huy(); await delay(50); expect(f, 'ham').not.toHaveBeenCalled() })
@@hints
- Biến hen phải nằm ngoài hàm trả về để các lần gọi dùng chung.
- Hàm cũng là object, nên gán thêm được thuộc tính: moi.huy = () => ...

@@lesson js-compose | Ống dẫn hàm | medium | 6
@@theory
Thay vì lồng `c(b(a(x)))` đọc từ trong ra ngoài, ta nối các hàm thành một **ống dẫn**, dữ liệu chảy qua từng bước theo thứ tự đọc.

```js run
const cong1 = (x) => x + 1
const gapDoi = (x) => x * 2
console.log([cong1, gapDoi].reduce((giaTri, ham) => ham(giaTri), 5))
```

**Currying** là kỹ thuật đi kèm: tách hàm nhiều tham số thành chuỗi hàm một tham số, để tạo ra các bước dùng lại được.

```js
const nhan = (a) => (b) => a * b
const gap3 = nhan(3)
```
@@task
1. Viết `pipe(...cacHam)` trả về hàm nhận `x`, cho `x` chạy qua các hàm từ trái sang phải. Không có hàm nào thì trả về chính `x`.
2. Dùng `pipe` tạo `taoSlug`, biến `'  Học JavaScript  '` thành `'học-javascript'`: bỏ khoảng trắng hai đầu, chuyển chữ thường, thay dấu cách bằng `-`.
@@starter
const pipe = (...cacHam) => (x) => x

const taoSlug = pipe()

console.log(taoSlug('  Học JavaScript  '))
@@solution
const pipe = (...cacHam) => (x) => cacHam.reduce((giaTri, ham) => ham(giaTri), x)

const taoSlug = pipe(
  (s) => s.trim(),
  (s) => s.toLowerCase(),
  (s) => s.replaceAll(' ', '-'),
)

console.log(taoSlug('  Học JavaScript  '))
@@tests
test('Chạy từ trái sang phải', () => { expect(pipe((x) => x + 1, (x) => x * 2)(5)).toBe(12) })
test('Không có hàm nào', () => { expect(pipe()('a')).toBe('a') })
test('taoSlug', () => { expect(taoSlug('  Học JavaScript  ')).toBe('học-javascript'); expect(taoSlug('Một Hai Ba')).toBe('một-hai-ba') })
@@hints
- reduce trên mảng hàm, giá trị khởi đầu là x.
- Các hàm như trim là phương thức của chuỗi, bọc lại: (s) => s.trim()

@@lesson js-generator | Generator | medium | 7
@@theory
Hàm generator (`function*`) có thể **tạm dừng** ở `yield` và chạy tiếp khi được yêu cầu:

```js run
function* demNguoc(n) {
  while (n > 0) yield n--
  return 'hết'
}
for (const x of demNguoc(3)) console.log(x)

const g = demNguoc(1)
console.log(g.next(), g.next())
```

Giá trị được tạo **khi cần**, nên bạn có thể mô tả cả dãy vô hạn mà không tốn bộ nhớ. Người dùng tự quyết định lấy bao nhiêu.
@@task
1. Viết generator `fibonacci()` sinh dãy vô hạn: 0, 1, 1, 2, 3, 5, 8...
2. Viết hàm `lay(n, nguon)` trả về mảng `n` giá trị đầu tiên của `nguon`. Nếu nguồn hết sớm thì trả về những gì có.
@@starter
function* fibonacci() {

}

function lay(n, nguon) {

}

console.log(lay(8, fibonacci()))
@@solution
function* fibonacci() {
  let [a, b] = [0, 1]
  while (true) {
    yield a
    ;[a, b] = [b, a + b]
  }
}

function lay(n, nguon) {
  const kq = []
  if (n <= 0) return kq
  for (const x of nguon) {
    kq.push(x)
    if (kq.length >= n) break
  }
  return kq
}

console.log(lay(8, fibonacci()))
@@tests
test('8 số Fibonacci đầu', () => { expect(lay(8, fibonacci())).toEqual([0, 1, 1, 2, 3, 5, 8, 13]) })
test('Nguồn hết sớm', () => { expect(lay(5, [1, 2])).toEqual([1, 2]) })
test('Lấy 0 phần tử', () => { expect(lay(0, fibonacci())).toEqual([]) })
test('Dùng yield', () => { expect(source.includes('yield'), 'code có dùng yield').toBe(true) })
@@hints
- while (true) trong generator không làm treo máy, vì nó dừng ở yield.
- Đổi hai biến cùng lúc: [a, b] = [b, a + b]
- Trong lay, dùng for...of và break khi đủ số lượng.

@@lesson js-deep | So sánh sâu bằng đệ quy | hard | 10
@@theory
**Đệ quy** là hàm tự gọi chính nó trên phần nhỏ hơn. Rất hợp với dữ liệu lồng nhau không biết trước bao nhiêu tầng.

```js run
function doSau(x) {
  if (!Array.isArray(x)) return 0
  return 1 + Math.max(0, ...x.map(doSau))
}
console.log(doSau([1, [2, [3]]]))
```

Mọi hàm đệ quy cần **điều kiện dừng**, ở đây là khi `x` không còn là mảng.

Để so sánh hai object theo nội dung: nếu `===` thì bằng nhau; nếu một trong hai không phải object thì khác nhau; còn lại so số lượng khóa rồi so từng khóa bằng chính hàm đó.
@@task
Viết hàm `bangNhau(a, b)` so sánh theo nội dung:

- Giá trị đơn giản so bằng `===`
- Object và mảng so từng phần tử, lồng bao nhiêu tầng cũng được
- Mảng không bằng object: `bangNhau([], {})` là `false`
- Cẩn thận `null`: `typeof null` cũng là `'object'`
@@starter
function bangNhau(a, b) {
  return a === b
}

console.log(bangNhau({ x: [1, 2] }, { x: [1, 2] }))
@@solution
function bangNhau(a, b) {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object') return false
  if (a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const khoaA = Object.keys(a)
  if (khoaA.length !== Object.keys(b).length) return false
  return khoaA.every((k) => k in b && bangNhau(a[k], b[k]))
}

console.log(bangNhau({ x: [1, 2] }, { x: [1, 2] }))
@@tests
test('Giá trị đơn giản', () => { expect(bangNhau(1, 1)).toBe(true); expect(bangNhau('a', 'b')).toBe(false); expect(bangNhau(1, '1')).toBe(false) })
test('Lồng nhiều tầng', () => { expect(bangNhau({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true); expect(bangNhau({ a: [1, { b: 2 }] }, { a: [1, { b: 3 }] })).toBe(false) })
test('Khác số khóa', () => { expect(bangNhau({ a: 1 }, { a: 1, b: 2 })).toBe(false) })
test('Khác tên khóa', () => { expect(bangNhau({ a: undefined }, { b: undefined })).toBe(false) })
test('null và mảng', () => { expect(bangNhau(null, {})).toBe(false); expect(bangNhau(null, null)).toBe(true); expect(bangNhau([], {})).toBe(false) })
@@hints
- Xử lý lần lượt: giống hệt, không phải object, null, mảng với object, số khóa.
- Bước cuối dùng every và gọi lại bangNhau cho từng khóa.
- { a: undefined } và { b: undefined } có cùng số khóa. Kiểm tra thêm k in b.

@@lesson js-emitter | Bộ phát sự kiện | hard | 10
@@theory
**Event emitter** cho các phần của chương trình nói chuyện mà không cần biết nhau: một bên phát tín hiệu, ai quan tâm thì đăng ký nghe. Node.js, DOM và nhiều thư viện quản lý trạng thái đều dùng mẫu này.

```js
kenh.on('tinNhan', (t) => console.log('Nhận:', t))
kenh.emit('tinNhan', 'xin chào')
```

Bên trong chỉ là một `Map` từ tên sự kiện sang danh sách hàm.

Mẹo hay: để `on` trả về một hàm **hủy đăng ký**. React cũng dùng đúng ý tưởng này trong `useEffect`.
@@task
Viết class `Emitter`:

- `on(ten, ham)`: đăng ký, trả về hàm hủy đăng ký
- `once(ten, ham)`: đăng ký, tự hủy sau lần chạy đầu
- `emit(ten, ...duLieu)`: gọi mọi hàm đã đăng ký theo thứ tự, trả về số hàm được gọi
@@starter
class Emitter {
  on(ten, ham) {}
  once(ten, ham) {}
  emit(ten, ...duLieu) {}
}

const kenh = new Emitter()
kenh.on('tin', (t) => console.log('Nhận:', t))
kenh.emit('tin', 'xin chào')
@@solution
class Emitter {
  #ds = new Map()

  on(ten, ham) {
    this.#ds.set(ten, [...(this.#ds.get(ten) ?? []), ham])
    return () => {
      this.#ds.set(ten, this.#ds.get(ten).filter((h) => h !== ham))
    }
  }

  once(ten, ham) {
    const huy = this.on(ten, (...duLieu) => {
      huy()
      ham(...duLieu)
    })
    return huy
  }

  emit(ten, ...duLieu) {
    const cacHam = this.#ds.get(ten) ?? []
    cacHam.forEach((h) => h(...duLieu))
    return cacHam.length
  }
}

const kenh = new Emitter()
kenh.on('tin', (t) => console.log('Nhận:', t))
kenh.emit('tin', 'xin chào')
@@tests
test('Đăng ký và phát', () => { const e = new Emitter(), f = fn(); e.on('a', f); expect(e.emit('a', 1, 2)).toBe(1); expect(f, 'hàm nghe').toHaveBeenCalledWith(1, 2) })
test('Không ai nghe', () => { expect(new Emitter().emit('x')).toBe(0) })
test('Hủy đăng ký', () => { const e = new Emitter(), f = fn(), g = fn(); const huy = e.on('a', f); e.on('a', g); huy(); e.emit('a'); expect(f, 'hàm đã hủy').not.toHaveBeenCalled(); expect(g, 'hàm còn lại').toHaveBeenCalledTimes(1) })
test('once chỉ chạy một lần', () => { const e = new Emitter(), f = fn(); e.once('a', f); e.emit('a'); e.emit('a'); expect(f, 'hàm once').toHaveBeenCalledTimes(1) })
test('once không làm sót hàm đứng sau', () => { const e = new Emitter(), f = fn(); e.once('a', () => {}); e.on('a', f); e.emit('a'); expect(f, 'hàm đứng sau').toHaveBeenCalledTimes(1) })
@@hints
- Lưu trong Map: tên sự kiện sang mảng hàm.
- once dùng lại on: đăng ký một hàm bọc, bên trong gọi huy() rồi mới gọi ham.
- Nếu hủy bằng splice ngay trong lúc emit đang duyệt, phần tử kế tiếp bị bỏ sót. Hãy tạo mảng mới bằng filter.

@@quiz js-11-quiz | Ôn tập: Nâng cao
? Ô tìm kiếm gọi API khi người dùng ngừng gõ 300ms. Đó là kỹ thuật gì?
+ Debounce
- Throttle
- Memoize
- Currying
> Debounce chờ tới khi ngừng. Throttle chạy đều đặn trong lúc đang diễn ra.
? Hàm nào KHÔNG nên memoize?
- Tính số Fibonacci
- Định dạng tiền tệ
+ Lấy giờ hiện tại
- Sắp xếp một danh sách cố định
> Memoize chỉ đúng khi cùng đầu vào luôn cho cùng kết quả. Giờ hiện tại thay đổi liên tục.
? Vì sao while (true) trong generator không treo máy?
- JavaScript tự ngắt sau 1000 vòng
+ Hàm tạm dừng ở mỗi yield
- Generator chạy ở luồng khác
- while (true) chỉ chạy một lần
> Generator chỉ chạy tiếp khi có người gọi next() hoặc for...of lấy giá trị kế.
