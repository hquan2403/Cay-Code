@@unit pv-2 | phong-van | Vòng kỹ thuật | JavaScript | js
@@summary
Phần cốt lõi vẫn là closure, event loop, this, prototype. Khác trước ở chỗ người hỏi đi quá định nghĩa: vì sao, khi nào hỏng, và viết lại bằng tay.
@@goals
- Giải thích các khái niệm lõi bằng ví dụ của mình
- Đoán đúng thứ tự in ra của code bất đồng bộ
- Tự viết Promise.all, throttle, curry, deep clone
@@guide
- Làm bộ thẻ trước, bài code sau. Thẻ nào chưa vững thì quay lại chặng JavaScript học lại chương đó.
- Với câu hỏi định nghĩa, trả lời theo ba nhịp: nó là gì, ví dụ, bạn đã dùng hay bị nó hại ở đâu.
- Bài tự viết hàm có sẵn rất hay ra. Nhớ hỏi về trường hợp biên trước khi gõ.
@@project
Mỗi ngày giải thích một khái niệm cho bạn bè hoặc trước gương, không nhìn tài liệu, trong hai phút.
@@docs
- GreatFrontEnd: JavaScript questions | https://www.greatfrontend.com/questions/javascript-interview-questions
- MDN: Event loop | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model

@@cards pv-js-loi | JavaScript cốt lõi
? Closure là gì? Kể một chỗ em đã dùng thật.
= Closure là một hàm **nhớ được các biến ở nơi nó được tạo ra**, kể cả khi hàm bên ngoài đã chạy xong.

```js
function taoDem() {
  let n = 0
  return () => ++n
}
const dem = taoDem()
dem() // 1
dem() // 2, biến n vẫn còn đó
```

Dùng thật: biến riêng tư, `debounce` (nhớ id của timer), middleware có cấu hình, và mọi handler trong React.

Điểm cộng: nhắc tới mặt trái. Closure giữ biến sống, nên một handler không được gỡ có thể giữ cả một object lớn trong bộ nhớ.
> Closure liên quan gì tới lỗi "state cũ" trong useEffect?
> Đoạn for với var và setTimeout in ra gì, vì sao let sửa được?
? Giải thích event loop. Microtask và macrotask khác nhau ra sao?
= JavaScript chạy một luồng. Việc chờ (timer, mạng) được giao ra ngoài, xong thì callback xếp hàng.

Vòng lặp: chạy hết code đồng bộ, rồi **dọn sạch microtask**, rồi lấy **một** macrotask, rồi lại dọn sạch microtask...

- **Microtask**: `.then`, phần sau `await`, `queueMicrotask`
- **Macrotask**: `setTimeout`, sự kiện, I/O

```js
setTimeout(() => console.log('A'))
Promise.resolve().then(() => console.log('B'))
console.log('C')
// C B A
```

Hệ quả thực tế: một vòng lặp nặng làm **đứng** cả giao diện, và microtask tự sinh microtask mãi thì timer không bao giờ tới lượt.
> Làm sao để tính toán nặng mà giao diện không đứng?
> Trong Node, process.nextTick và setImmediate đứng ở đâu?
? this được xác định thế nào?
= Với hàm thường, `this` phụ thuộc **cách gọi**, không phụ thuộc nơi viết:

1. `new Ham()`: object mới
2. `ham.call(o)`, `apply`, `bind`: là `o`
3. `o.ham()`: là `o`
4. `ham()`: `undefined` trong strict mode

**Arrow function** không có `this` riêng, nó lấy của nơi nó được **viết**.

Lỗi hay gặp là truyền phương thức làm callback: `setTimeout(o.chao, 100)` thì `this` bị mất. Sửa bằng `() => o.chao()` hoặc `bind`.
> Vì sao không nên dùng arrow function làm phương thức của object?
? Prototype là gì? class có phải cái mới không?
= Mỗi object có một liên kết tới object khác, gọi là prototype. Đọc thuộc tính không thấy thì JavaScript đi tìm tiếp trên chuỗi đó.

```js
const meo = []
meo.map            // tìm thấy ở Array.prototype
```

`class` là cách viết gọn hơn của prototype. Phương thức của class nằm trên `prototype` nên mọi thể hiện **dùng chung một hàm**, còn hàm gán trong constructor thì mỗi thể hiện một bản.

`class` vẫn có thứ riêng: trường private `#ten`, và không gọi được nếu thiếu `new`.
> Object.create(null) khác {} chỗ nào, khi nào cần?
> Prototype pollution là gì?
? var, let, const khác nhau thế nào? Hoisting là gì?
= - `var`: phạm vi **hàm**, khai báo được đưa lên đầu với giá trị `undefined`
- `let`, `const`: phạm vi **khối**. Cũng được đưa lên nhưng đọc trước dòng khai báo thì báo lỗi, khoảng đó gọi là *temporal dead zone*
- `const`: không gán lại được, nhưng object bên trong **vẫn sửa được**

Mặc định dùng `const`, cần gán lại thì `let`, không dùng `var`.
> Muốn object thật sự không sửa được thì làm sao?
? == và === khác nhau thế nào? Có khi nào em dùng ==?
= `===` so cả kiểu. `==` đổi kiểu trước rồi mới so, với bộ quy tắc khó nhớ: `'' == 0` là `true`, `null == 0` là `false`.

Luôn dùng `===`. Ngoại lệ duy nhất đáng dùng: `x == null` đúng với **cả** `null` và `undefined`.

Điểm cộng: `NaN === NaN` là `false`, nên dùng `Number.isNaN`. `Object.is` so sánh đúng cả `NaN` và `-0`, và React dùng nó để so state.
> [] == ![] ra gì?
? Shallow copy và deep copy khác nhau thế nào?
= Shallow (`{ ...a }`, `Object.assign`, `[...a]`) chỉ chép lớp ngoài. Object bên trong vẫn **dùng chung**.

Deep copy:

- `structuredClone(a)`: có sẵn, chép được `Date`, `Map`, `Set` và tham chiếu vòng. Không chép được hàm, và object của class mất prototype
- `JSON.parse(JSON.stringify(a))`: mất `undefined`, hàm, và `Date` thành chuỗi

Thường thì bạn không cần deep copy. Cập nhật bất biến chỉ cần chép những lớp nằm trên **đường đi** tới chỗ thay đổi.
> Tự viết deepClone xử lý được tham chiếu vòng?
? Debounce và throttle khác nhau thế nào?
= - **Debounce**: chờ người ta **ngừng** một lúc rồi mới chạy. Ô tìm kiếm, tự lưu nháp
- **Throttle**: chạy đều, tối đa một lần mỗi khoảng. Cuộn trang, kéo thả

Nhớ bằng thang máy: debounce là cửa cứ có người vào thì chờ thêm, throttle là cứ 10 giây chạy một chuyến.

Trong React phải giữ cùng một hàm qua các lần render (bằng `useMemo` hoặc `useRef`), và dọn timer khi component biến mất.
> Dùng debounce rồi thì có còn bị kết quả cũ đè kết quả mới không?

@@cards pv-js-moi | JavaScript hiện đại
? Promise.all, allSettled, race, any khác nhau thế nào?
= - `all`: tất cả thành công mới xong, **một cái hỏng là hỏng hết** ngay
- `allSettled`: chờ hết, trả về từng kết quả kèm trạng thái, không bao giờ reject
- `race`: cái nào **xong trước** thì lấy, kể cả lỗi. Hay dùng để đặt giới hạn thời gian
- `any`: cái **thành công** đầu tiên. Hỏng hết mới reject với `AggregateError`

Lưu ý: `all` reject không có nghĩa là các việc còn lại **dừng**. Chúng vẫn chạy tiếp, muốn dừng phải tự hủy bằng `AbortController`.
> Chạy 1000 request mà chỉ cho 5 cái cùng lúc thì làm sao?
? Làm sao hủy một request fetch? Khi nào cần?
= Dùng `AbortController`:

```js
const dk = new AbortController()
fetch(url, { signal: dk.signal })
dk.abort()
```

Cần khi: người dùng gõ tiếp trong ô tìm kiếm, rời trang, bấm Dừng khi AI đang trả lời.

Biết thêm: `AbortSignal.timeout(5000)` tạo sẵn tín hiệu hết giờ, và `AbortSignal.any([a, b])` gộp nhiều tín hiệu. `signal` còn dùng được cho `addEventListener` để gỡ nhiều handler một lúc.
> Hủy ở trình duyệt thì server có ngừng làm việc không?
? ESM và CommonJS khác nhau thế nào?
= - CommonJS: `require`, nạp **đồng bộ**, lúc chạy mới biết phụ thuộc gì
- ESM: `import`, cấu trúc **tĩnh** nên công cụ build bỏ được code thừa (*tree shaking*), có `await` ở cấp cao nhất

`import` là liên kết **sống** tới biến gốc, còn `require` nhận giá trị tại lúc đó.

Dự án mới nên dùng ESM. Node bản mới còn cho `require()` một module ESM, miễn là nó không có `await` ở cấp cao nhất.
> Vì sao import * as _ from một thư viện có thể làm bundle phình ra?
? Rò rỉ bộ nhớ trong JavaScript xảy ra thế nào? Em tìm nó ra sao?
= Bộ dọn rác chỉ dọn những gì **không còn ai trỏ tới**. Rò rỉ là khi ta vô tình còn giữ:

- Event listener, `setInterval`, subscription không được gỡ
- Cache dạng `Map` chỉ thêm không bớt
- Closure giữ object lớn, phần tử DOM đã gỡ khỏi trang

Cách tìm: DevTools, thẻ Memory, chụp heap snapshot, thao tác vài lần, chụp lại rồi so. Với Node thì chạy `--inspect`.

`WeakMap` và `WeakRef` giúp gắn dữ liệu vào object mà không giữ nó sống.
> Cache trong process Node nên giới hạn thế nào?
? Generator dùng để làm gì trong thực tế?
= Hàm có thể **dừng giữa chừng** và chạy tiếp khi được hỏi, nên tạo được dãy vô hạn hoặc xử lý từng phần mà không giữ hết trong bộ nhớ.

Dùng thật: đọc API phân trang bằng `async function*` và `for await`, đọc luồng câu trả lời AI, duyệt file lớn từng dòng.

*Iterator helpers* nay cho phép nối thẳng `.filter().map().take(5)` trên iterator mà không tạo mảng trung gian.
> Khác gì so với trả về một mảng rồi slice?
? Vì sao Date của JavaScript bị chê? Có gì thay thế?
= `Date` sửa được tại chỗ, tháng đếm từ 0, chỉ biết giờ địa phương và UTC, và phân tích chuỗi không thống nhất.

**Temporal** là API mới của ngôn ngữ, đã được TC39 hoàn tất năm 2026: kiểu bất biến, tách rõ *ngày* (`PlainDate`), *thời điểm* (`Instant`) và *giờ có múi* (`ZonedDateTime`). Chưa phải trình duyệt nào cũng có, nên kiểm tra trước khi dùng hoặc thêm polyfill.

Dù dùng gì: lưu và gửi thời điểm bằng **UTC**, chỉ đổi sang giờ địa phương khi hiển thị.
> Sinh nhật của người dùng nên lưu kiểu gì?
? XSS là gì? React có tự chống được không?
= Kẻ tấn công chèn được JavaScript vào trang người khác xem, rồi hành động thay họ.

React **thoát ký tự** khi in `{bien}`, nên chặn được phần lớn. Vẫn hở khi:

- `dangerouslySetInnerHTML` với dữ liệu chưa lọc
- `href={link}` với `javascript:...`
- Gán thẳng `innerHTML` qua ref

Phòng nhiều lớp: lọc HTML bằng DOMPurify, đặt **Content-Security-Policy**, để token trong cookie `HttpOnly`.
> CSRF khác XSS chỗ nào?

@@lesson pv-promise-all | Tự viết Promise.all | medium | 15
@@theory
Câu kinh điển, vì nó kiểm tra cùng lúc closure, thứ tự và xử lý lỗi. Những điểm người hỏi chờ xem:

- Kết quả theo **thứ tự đầu vào**, không theo thứ tự xong
- Mảng rỗng phải xong **ngay**, không treo mãi
- Phần tử có thể **không phải** Promise
- Nhận mọi thứ **lặp được**, không chỉ mảng
- Một cái hỏng là reject ngay, những cái sau không gây lỗi thêm

Bẫy lớn nhất: `kq[i] = v; if (kq.length === n)`. Việc cuối xong trước thì `length` đã bằng `n` ngay. Phải **đếm** riêng.
@@task
Viết `tatCa(ds)` giống `Promise.all` và `tatCaXong(ds)` giống `Promise.allSettled`.

Không được dùng `Promise.all`, `allSettled`, `any`, `race`.
@@starter
function tatCa(ds) {
  return new Promise((ok, hong) => {
    const kq = []
    ds.forEach((p) => p.then((v) => {
      kq.push(v)
      if (kq.length === ds.length) ok(kq)
    }))
  })
}

function tatCaXong(ds) {
}
@@solution
function tatCa(ds) {
  return new Promise((ok, hong) => {
    const muc = [...ds]
    const kq = new Array(muc.length)
    let con = muc.length
    if (!con) ok(kq)
    muc.forEach((p, i) => {
      Promise.resolve(p).then((v) => {
        kq[i] = v
        if (--con === 0) ok(kq)
      }, hong)
    })
  })
}

function tatCaXong(ds) {
  return tatCa([...ds].map((p) =>
    Promise.resolve(p).then(
      (value) => ({ status: 'fulfilled', value }),
      (reason) => ({ status: 'rejected', reason }),
    ),
  ))
}
@@tests
const sau = (ms, v) => delay(ms).then(() => v)
const hong = (ms, m) => delay(ms).then(() => { throw new Error(m) })
test('Giữ thứ tự đầu vào', async () => { expect(await tatCa([sau(20, 'a'), sau(1, 'b'), sau(10, 'c')])).toEqual(['a', 'b', 'c']) })
test('Việc cuối xong trước không làm kết thúc sớm', async () => { const r = await tatCa([sau(15, 1), sau(1, 2)]); expect(r[0]).toBe(1) })
test('Mảng rỗng và giá trị thường', async () => { expect(await tatCa([])).toEqual([]); expect(await tatCa([1, sau(1, 2), undefined])).toEqual([1, 2, undefined]) })
test('Nhận Set và generator', async () => { expect(await tatCa(new Set([1, 2]))).toEqual([1, 2]) })
test('Hỏng là reject ngay', async () => { const t = Date.now(); await expect(tatCa([sau(200, 1), hong(5, 'x')])).rejects.toThrow('x'); expect(Date.now() - t).toBeLessThan(150) })
test('tatCaXong', async () => { const r = await tatCaXong([sau(5, 1), hong(1, 'x'), 3]); expect(r.map((x) => x.status)).toEqual(['fulfilled', 'rejected', 'fulfilled']); expect([r[0].value, r[1].reason.message, r[2].value]).toEqual([1, 'x', 3]); expect(await tatCaXong([])).toEqual([]) })
test('Không dùng hàm có sẵn', () => { expect(/Promise\s*\.\s*(all|allSettled|any|race)\b/.test(source)).toBe(false) })
@@hints
- Gán kết quả theo chỉ số: kq[i] = v, và dùng một biến đếm riêng cho số việc còn lại.
- Promise.resolve(p) biến giá trị thường thành Promise, còn Promise thì giữ nguyên.
- Truyền thẳng hong làm tham số thứ hai của then.
- tatCaXong có thể dùng lại tatCa: đổi mỗi Promise thành một Promise không bao giờ hỏng.

@@lesson pv-throttle | throttle có lần gọi cuối | medium | 14
@@theory
`throttle` đơn giản thì ai cũng viết được. Người hỏi thường thêm: "lần gọi **cuối cùng** bị bỏ mất thì sao?". Người dùng cuộn tới cuối trang rồi dừng, và vị trí cuối không bao giờ được xử lý.

Bản đầy đủ:

- Lần đầu chạy **ngay** (*leading*)
- Trong khoảng chờ thì **nhớ** tham số mới nhất
- Hết khoảng chờ, nếu có tham số đang nhớ thì chạy với nó (*trailing*), rồi bắt đầu khoảng chờ mới
- Giữ nguyên `this`

Có thêm `huy()` để dọn khi component biến mất.
@@task
Viết `throttle(ham, ms)` theo mô tả trên. Hàm trả về có thêm `huy()`: bỏ lời gọi đang nhớ và cho phép lần gọi sau chạy ngay.
@@starter
function throttle(ham, ms) {
  let cho = false
  return function (...a) {
    if (cho) return
    cho = true
    setTimeout(() => (cho = false), ms)
    ham(...a)
  }
}
@@solution
function throttle(ham, ms) {
  let hen = null
  let nho = null

  const mo = () => {
    if (!nho) {
      hen = null
      return
    }
    const [self, a] = nho
    nho = null
    hen = setTimeout(mo, ms)
    ham.apply(self, a)
  }

  function chan(...a) {
    if (hen !== null) {
      nho = [this, a]
      return
    }
    hen = setTimeout(mo, ms)
    ham.apply(this, a)
  }
  chan.huy = () => {
    clearTimeout(hen)
    hen = null
    nho = null
  }
  return chan
}
@@tests
test('Lần đầu chạy ngay', () => { const f = fn(); throttle(f, 50)(1); expect(f.calls).toEqual([[1]]) })
test('Lần cuối không bị mất', async () => { const f = fn(); const t = throttle(f, 40); t(1); t(2); t(3); expect(f.calls).toEqual([[1]]); await delay(60); expect(f.calls).toEqual([[1], [3]]) })
test('Không gọi thêm thì không chạy thừa', async () => { const f = fn(); throttle(f, 20)(1); await delay(60); expect(f).toHaveBeenCalledTimes(1) })
test('Sau lần chạy cuối vẫn phải chờ đủ', async () => { const f = fn(); const t = throttle(f, 60); t(1); t(2); await delay(80); t(3); expect(f.calls, 'mới chạy lần 2 xong').toEqual([[1], [2]]); await delay(80); expect(f.calls).toEqual([[1], [2], [3]]) })
test('Giữ this', () => { const o = { ten: 'An', chao: throttle(function () { this.da = this.ten }, 10) }; o.chao(); expect(o.da).toBe('An') })
test('huy', async () => { const f = fn(); const t = throttle(f, 30); t(1); t(2); t.huy(); await delay(50); expect(f.calls).toEqual([[1]]); t(4); expect(f.calls).toEqual([[1], [4]]) })
@@hints
- Hai biến: hen (đang trong khoảng chờ hay không) và nho (tham số mới nhất chưa chạy).
- Khi hết giờ: có nho thì chạy nó và mở khoảng chờ mới, không có thì thôi.
- Dùng function thường, không dùng arrow, để có this. Gọi bằng ham.apply(this, a).

@@lesson pv-curry | curry | medium | 11
@@theory
`curry` biến `f(a, b, c)` thành `f(a)(b)(c)`, và cho phép đưa vài tham số một lúc: `f(a, b)(c)`.

```js
const phi = curry((vat, ship, gia) => gia * (1 + vat) + ship)
const phiVN = phi(0.1)(20000)   // nhớ sẵn hai tham số đầu
phiVN(100000)
```

Mấu chốt là `ham.length`: số tham số hàm khai báo. Đủ thì gọi, chưa đủ thì trả về hàm chờ tiếp.

Bẫy: mỗi nhánh phải **độc lập**. Nếu đẩy tham số vào một mảng dùng chung thì `phiVN` gọi lần hai sẽ sai.

Câu hỏi thêm hay gặp là **chỗ trống**: `f(_, 2)(1)` điền tham số thứ hai trước.
@@task
Viết `curry(ham)` hỗ trợ:

- Đưa một hoặc nhiều tham số mỗi lần
- Chỗ trống `curry._`: lần gọi sau điền vào chỗ trống trước, từ trái sang phải, rồi mới nối tiếp
- Các nhánh không ảnh hưởng nhau
@@starter
function curry(ham) {
  const nhan = []
  return function tiep(...a) {
    nhan.push(...a)
    return nhan.length >= ham.length ? ham(...nhan) : tiep
  }
}
curry._ = Symbol('trống')
@@solution
function curry(ham) {
  const tiep = (cu) => (...moi) => {
    const them = [...moi]
    const nhan = cu.map((x) => (x === curry._ && them.length ? them.shift() : x)).concat(them)
    const du = nhan.length >= ham.length && !nhan.slice(0, ham.length).includes(curry._)
    return du ? ham(...nhan) : tiep(nhan)
  }
  return tiep([])
}
curry._ = Symbol('trống')
@@tests
const noi = curry((a, b, c) => `${a}-${b}-${c}`)
const _ = curry._
test('Mọi cách chia', () => { expect([noi(1)(2)(3), noi(1, 2)(3), noi(1)(2, 3), noi(1, 2, 3)]).toEqual(['1-2-3', '1-2-3', '1-2-3', '1-2-3']) })
test('Các nhánh độc lập', () => { const m = noi(1); expect([m(2)(3), m(8)(9), m(2, 5)]).toEqual(['1-2-3', '1-8-9', '1-2-5']) })
test('Chỗ trống', () => { expect(noi(_, 2)(1)(3)).toBe('1-2-3'); expect(noi(_, _, 3)(1)(2)).toBe('1-2-3'); expect(noi(_, 2, 3)(1)).toBe('1-2-3') })
test('Chỗ trống điền bằng chỗ trống', () => { expect(noi(_, _, 3)(_, 2)(1)).toBe('1-2-3') })
test('undefined vẫn là một tham số', () => { expect(noi(undefined)(2)(3)).toBe('undefined-2-3') })
@@hints
- Viết hàm tiep(cu) nhận những tham số đã có và trả về hàm chờ tiếp. Không dùng mảng chung.
- Điền chỗ trống: map qua cu, gặp curry._ thì lấy phần tử đầu của phần mới.
- Đủ khi có ít nhất ham.length tham số và trong đó không còn chỗ trống.

@@lesson pv-clone | deepClone có tham chiếu vòng | hard | 16
@@theory
Bản đệ quy đơn giản thì năm dòng. Người hỏi sẽ ném vào từng trường hợp một:

- `null` có `typeof` là `'object'`
- `Date`, `Map`, `Set`, `RegExp`
- **Tham chiếu vòng**: `a.toi = a`. Không xử lý thì tràn ngăn xếp
- Hai chỗ cùng trỏ tới **một** object thì bản sao cũng phải cùng trỏ tới một
- Object của class phải giữ prototype

Hai điểm giữa giải bằng cùng một thứ: `Map` nhớ "bản gốc này đã có bản sao kia". Phải ghi vào Map **trước khi** đi sâu vào bên trong.
@@task
Viết `deepClone(x)` không dùng `structuredClone` hay `JSON`:

- Hỗ trợ giá trị đơn, mảng, object, `Date`, `RegExp`, `Map`, `Set` (chép sâu cả bên trong)
- Giữ prototype, chép cả khóa là `Symbol`
- Hàm thì giữ nguyên tham chiếu
- Tham chiếu vòng và tham chiếu dùng chung giữ đúng cấu trúc
@@starter
function deepClone(x) {
  if (typeof x !== 'object') return x
  const kq = {}
  for (const k in x) kq[k] = deepClone(x[k])
  return kq
}
@@solution
function deepClone(x, da = new Map()) {
  if (typeof x !== 'object' || x === null) return x
  if (da.has(x)) return da.get(x)
  if (x instanceof Date) return new Date(x)
  if (x instanceof RegExp) return new RegExp(x.source, x.flags)

  if (x instanceof Map) {
    const kq = new Map()
    da.set(x, kq)
    for (const [k, v] of x) kq.set(deepClone(k, da), deepClone(v, da))
    return kq
  }
  if (x instanceof Set) {
    const kq = new Set()
    da.set(x, kq)
    for (const v of x) kq.add(deepClone(v, da))
    return kq
  }

  const kq = Array.isArray(x) ? [] : Object.create(Object.getPrototypeOf(x))
  da.set(x, kq)
  for (const k of Reflect.ownKeys(x)) kq[k] = deepClone(x[k], da)
  return kq
}
@@tests
test('Lồng nhau và độc lập', () => { const a = { x: [1, { y: 2 }], n: null }; const b = deepClone(a); expect(b).toEqual(a); b.x[1].y = 9; expect(a.x[1].y).toBe(2); expect(Array.isArray(b.x)).toBe(true) })
test('Date, RegExp, Map, Set', () => { const a = { d: new Date(0), r: /a/gi, m: new Map([['k', { v: 1 }]]), s: new Set([1]) }; const b = deepClone(a); expect(b).toEqual(a); expect(b.d === a.d || b.m === a.m).toBe(false); b.m.get('k').v = 2; expect(a.m.get('k').v).toBe(1) })
test('Tham chiếu vòng', () => { const a = { ten: 'a' }; a.toi = a; a.ds = [a]; const b = deepClone(a); expect(b.toi === b && b.ds[0] === b && b !== a).toBe(true) })
test('Dùng chung vẫn dùng chung', () => { const c = { v: 1 }; const b = deepClone({ p: c, q: c }); expect(b.p === b.q && b.p !== c).toBe(true) })
test('Giữ class và Symbol', () => { class Meo { constructor() { this.ten = 'Mun' } keu() { return this.ten } } const k = Symbol('k'); const m = new Meo(); m[k] = { a: 1 }; const b = deepClone(m); expect(b.keu()).toBe('Mun'); expect(b[k]).toEqual({ a: 1 }); expect(b[k] === m[k]).toBe(false) })
test('Hàm giữ nguyên', () => { const f = () => 1; expect(deepClone({ f }).f === f).toBe(true) })
test('Không dùng đường tắt', () => { expect(/structuredClone|JSON\s*\./.test(source)).toBe(false) })
@@hints
- Tham số thứ hai da = new Map() nhớ những object đã chép.
- Tạo bản sao rỗng, ghi vào da, rồi mới chép các trường bên trong.
- Object.create(Object.getPrototypeOf(x)) tạo object rỗng cùng prototype.
- Reflect.ownKeys(x) lấy cả khóa chuỗi lẫn Symbol. Với mảng nó có cả 'length', gán lại cũng không sao.

@@quiz pv-2-quiz | Đoán kết quả
? Đoạn này in ra theo thứ tự nào?
```js
console.log(1)
setTimeout(() => console.log(2))
queueMicrotask(() => console.log(3))
;(async () => {
  console.log(4)
  await null
  console.log(5)
})()
console.log(6)
```
- 1 4 6 5 3 2
+ 1 4 6 3 5 2
- 1 6 4 3 5 2
- 1 4 5 6 3 2
> Phần trước await chạy đồng bộ. 3 vào hàng microtask trước 5, và timer chạy sau cùng.
? In ra gì?
```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))
```
- 0 1 2
+ 3 3 3
- 2 2 2
- undefined ba lần
> var chỉ có một biến i cho cả vòng lặp, và lúc timer chạy thì nó đã là 3. Đổi sang let thì mỗi vòng có biến riêng.
? In ra gì?
```js
const o = { ten: 'An', chao() { return this?.ten } }
const { chao } = o
console.log(chao())
```
- 'An'
+ undefined
- Báo lỗi
> Gọi chao() trống không thì this là undefined trong module, và ?. giữ cho nó không báo lỗi.
? `[10, 9, 1].sort()` trả về gì?
- [1, 9, 10]
+ [1, 10, 9]
- [10, 9, 1]
> Không có hàm so sánh thì sort so theo chữ, và '10' đứng trước '9'.
? In ra gì?
```js
async function f() { throw new Error('x') }
try { f() } catch { console.log('bắt được') }
console.log('xong')
```
- bắt được, xong
- Chỉ bắt được
+ xong, rồi có lỗi unhandled rejection
> Thiếu await nên try/catch không thấy lỗi. Promise bị reject mà không ai bắt.
? `const a = {}; const b = {}; a[b] = 1; a[{ x: 2 }]` cho ra gì?
- undefined
+ 1
- Báo lỗi
> Khóa của object bị đổi thành chuỗi '[object Object]', nên hai khóa là một. Muốn khóa là object thì dùng Map.
? `Promise.resolve(1).then(2).then(console.log)` in ra gì?
+ 1
- 2
- undefined
> then nhận thứ không phải hàm thì bỏ qua và chuyển giá trị cũ đi tiếp.
