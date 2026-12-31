@@unit js-10 | js | JavaScript hiện đại | Bất đồng bộ | js
@@summary
Gọi API, đọc file, chờ người dùng: những việc cần thời gian. JavaScript xử lý chúng mà không đứng hình.
@@goals
- Hiểu Promise có ba trạng thái
- Viết async/await và bắt lỗi bằng try/catch
- Chạy nhiều việc song song
- Biết vì sao code sau setTimeout lại chạy trước
@@guide
- Khi kết quả là Promise { … } thay vì dữ liệu, bạn đã quên await.
- Vẽ dòng thời gian ra giấy: việc nào chờ việc nào.
- Trong bài tập có sẵn hàm delay(ms), trả về Promise hoàn thành sau ms mili giây.
@@project
Viết hàm lấy thời tiết từ API công khai open-meteo.com cho 3 thành phố cùng lúc, thành phố nào lỗi thì ghi "không lấy được" thay vì làm hỏng tất cả.
@@docs
- MDN: Promise | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises
- javascript.info: async/await | https://javascript.info/async-await

@@lesson js-promise | Lời hứa đầu tiên | medium | 7
@@theory
**Promise** đại diện cho kết quả sẽ có trong tương lai. Nó ở một trong ba trạng thái: đang chờ, thành công (resolve), thất bại (reject).

```js run
const cho = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

console.log('Đặt đồ ăn')
cho(500).then(() => console.log('Đồ ăn tới'))
console.log('Xem phim trong lúc chờ')
```

Để ý thứ tự in ra. JavaScript không đứng chờ, nó chạy tiếp và quay lại khi Promise xong.

Tự tạo Promise bằng `new Promise((resolve, reject) => ...)`: gọi `resolve(giaTri)` khi thành công, `reject(new Error(...))` khi thất bại.

Dùng `.then()` để nhận kết quả, `.catch()` để bắt lỗi.
@@task
Viết hàm `phaCaPhe(loai, ms)` trả về Promise:

- Sau `ms` mili giây, resolve với chuỗi `'Cà phê <loai> đã xong'`
- Nếu `loai` là chuỗi rỗng hoặc không có, reject **ngay** với `new Error('Chưa chọn loại')`
@@starter
function phaCaPhe(loai, ms) {
  return new Promise((resolve, reject) => {

  })
}

phaCaPhe('sữa', 100).then((x) => console.log(x))
@@solution
function phaCaPhe(loai, ms) {
  return new Promise((resolve, reject) => {
    if (!loai) return reject(new Error('Chưa chọn loại'))
    setTimeout(() => resolve(`Cà phê ${loai} đã xong`), ms)
  })
}

phaCaPhe('sữa', 100).then((x) => console.log(x))
@@tests
test('Resolve đúng nội dung', async () => { expect(await phaCaPhe('đen', 10), "kết quả của phaCaPhe('đen')").toBe('Cà phê đen đã xong') })
test('Chờ đủ thời gian', async () => { const t = Date.now(); await phaCaPhe('đen', 80); expect(Date.now() - t, 'thời gian chờ (ms)').toBeGreaterThanOrEqual(75) })
test('Reject khi chưa chọn loại', async () => { await expect(phaCaPhe('', 10)).rejects.toThrow('Chưa chọn loại') })
@@hints
- setTimeout nhận một hàm. Viết () => resolve(...), đừng viết thẳng resolve(...).
- Kiểm tra loai trước, và return ngay sau khi reject.

@@lesson js-async | async/await và try/catch | medium | 7
@@theory
`async/await` giúp code bất đồng bộ đọc như code thường:

```js run
const layUser = async (id) => {
  await new Promise((r) => setTimeout(r, 200))
  if (id < 0) throw new Error('ID sai')
  return { id, ten: 'An' }
}

try {
  const u = await layUser(1)
  console.log(u.ten)
  await layUser(-1)
} catch (loi) {
  console.log('Có lỗi:', loi.message)
} finally {
  console.log('Xong')
}
```

- Hàm `async` luôn trả về Promise
- `await` chờ Promise xong và lấy giá trị ra. Nếu Promise bị reject, `await` ném lỗi
- `finally` chạy dù thành công hay thất bại
@@task
Viết hàm async `layTen(taiUser, id)`:

- Gọi `await taiUser(id)`, hàm này trả về Promise của `{ ten }`
- Thành công: trả về tên viết HOA
- Bị lỗi: trả về `'Lỗi: <thông báo lỗi>'`, không để lỗi văng ra ngoài
@@starter
async function layTen(taiUser, id) {

}

const gia = async (id) => ({ ten: 'user' + id })
console.log(await layTen(gia, 7))
@@solution
async function layTen(taiUser, id) {
  try {
    const user = await taiUser(id)
    return user.ten.toUpperCase()
  } catch (loi) {
    return `Lỗi: ${loi.message}`
  }
}

const gia = async (id) => ({ ten: 'user' + id })
console.log(await layTen(gia, 7))
@@tests
test('Thành công', async () => { expect(await layTen(async () => ({ ten: 'mai' }), 1), 'kết quả').toBe('MAI') })
test('Truyền đúng id', async () => { const f = fn(async () => ({ ten: 'x' })); await layTen(f, 42); expect(f, 'taiUser').toHaveBeenCalledWith(42) })
test('Lỗi được bắt lại', async () => { expect(await layTen(async () => { throw new Error('Mất mạng') }, 1), 'kết quả').toBe('Lỗi: Mất mạng') })
@@hints
- Quên await thì user là một Promise, và user.ten là undefined.
- Đặt cả await lẫn return trong khối try.

@@lesson js-promise-all | Chạy song song | medium | 7
@@theory
Chờ lần lượt ba việc, mỗi việc 1 giây, mất 3 giây. Nếu chúng không phụ thuộc nhau, hãy cho chạy cùng lúc:

```js run
const viec = (ten, ms) => new Promise((r) => setTimeout(() => r(ten), ms))
const t = Date.now()
const kq = await Promise.all([viec('A', 300), viec('B', 200), viec('C', 100)])
console.log(kq, `mất khoảng ${Math.round((Date.now() - t) / 100) * 100}ms`)
```

| Hàm | Khi nào xong |
|---|---|
| `Promise.all` | tất cả thành công; một cái lỗi là lỗi cả nhóm |
| `Promise.allSettled` | tất cả kết thúc, cho biết từng cái thành công hay lỗi |
| `Promise.race` | cái đầu tiên kết thúc |
| `Promise.any` | cái đầu tiên thành công |

`allSettled` trả về mảng `{ status: 'fulfilled', value }` hoặc `{ status: 'rejected', reason }`.
@@task
Viết hàm async `taiNhieu(ids, tai)`:

- Gọi `tai(id)` cho mọi id **song song**
- Trả về `{ thanhCong: [...giá trị], thatBai: số lượng lỗi }`
- Một id lỗi không được làm hỏng các id còn lại
@@starter
async function taiNhieu(ids, tai) {

}

const tai = async (id) => {
  await delay(50)
  if (id === 2) throw new Error('hỏng')
  return `dữ liệu ${id}`
}
console.log(await taiNhieu([1, 2, 3], tai))
@@solution
async function taiNhieu(ids, tai) {
  const ketQua = await Promise.allSettled(ids.map((id) => tai(id)))
  const thanhCong = ketQua.filter((k) => k.status === 'fulfilled').map((k) => k.value)
  return { thanhCong, thatBai: ketQua.length - thanhCong.length }
}

const tai = async (id) => {
  await delay(50)
  if (id === 2) throw new Error('hỏng')
  return `dữ liệu ${id}`
}
console.log(await taiNhieu([1, 2, 3], tai))
@@tests
const gia = async (id) => { await delay(60); if (id < 0) throw new Error('x'); return id * 2 }
test('Tất cả thành công', async () => { expect(await taiNhieu([1, 2], gia), 'kết quả').toEqual({ thanhCong: [2, 4], thatBai: 0 }) })
test('Có cái lỗi', async () => { expect(await taiNhieu([1, -1, 3, -2], gia), 'kết quả').toEqual({ thanhCong: [2, 6], thatBai: 2 }) })
test('Chạy song song', async () => { const t = Date.now(); await taiNhieu([1, 2, 3, 4, 5], gia); expect(Date.now() - t, 'thời gian cho 5 việc 60ms').toBeLessThan(200) })
@@hints
- ids.map((id) => tai(id)) tạo mảng Promise, tất cả bắt đầu chạy ngay.
- Dùng Promise.allSettled, sau đó filter theo status.

@@lesson js-retry | Thử lại khi thất bại | hard | 9
@@theory
Mạng chập chờn là chuyện thường. Ứng dụng tốt sẽ **thử lại** vài lần trước khi báo lỗi, và chờ lâu dần giữa các lần để không dồn dập server.

Bạn có đủ mọi mảnh ghép: vòng lặp, `await` trong vòng lặp, `try/catch`, và `delay`.

```js run
for (let i = 1; i <= 3; i++) {
  await delay(200)
  console.log('Lần', i)
}
```

Lưu ý: `await` hoạt động trong `for`, nhưng **không** chờ khi đặt trong `forEach`.

Kiểu chờ tăng gấp đôi sau mỗi lần (100, 200, 400...) gọi là *exponential backoff*.
@@task
Viết hàm async `thuLai(viec, soLan, cho)`:

- Gọi `await viec()`. Thành công thì trả về kết quả ngay
- Thất bại thì chờ `cho` ms rồi thử lại. Mỗi lần sau chờ **gấp đôi** lần trước
- Gọi tối đa `soLan` lần. Lần cuối vẫn lỗi thì ném ra lỗi cuối cùng, không chờ thêm
@@starter
async function thuLai(viec, soLan, cho) {

}

let lan = 0
const chapChon = async () => {
  if (++lan < 3) throw new Error('mạng yếu')
  return `được ở lần ${lan}`
}
console.log(await thuLai(chapChon, 5, 20))
@@solution
async function thuLai(viec, soLan, cho) {
  for (let i = 1; ; i++) {
    try {
      return await viec()
    } catch (loi) {
      if (i >= soLan) throw loi
      await delay(cho)
      cho *= 2
    }
  }
}

let lan = 0
const chapChon = async () => {
  if (++lan < 3) throw new Error('mạng yếu')
  return `được ở lần ${lan}`
}
console.log(await thuLai(chapChon, 5, 20))
@@tests
test('Thành công ngay thì gọi một lần', async () => { const f = fn(async () => 'ok'); expect(await thuLai(f, 3, 5), 'kết quả').toBe('ok'); expect(f, 'viec').toHaveBeenCalledTimes(1) })
test('Thành công ở lần 3', async () => { let n = 0; const f = async () => { if (++n < 3) throw new Error('x'); return n }; expect(await thuLai(f, 5, 5), 'kết quả').toBe(3) })
test('Hết lượt thì ném lỗi cuối', async () => { let n = 0; const f = async () => { throw new Error('lỗi ' + ++n) }; await expect(thuLai(f, 3, 5)).rejects.toThrow('lỗi 3'); expect(n, 'số lần gọi').toBe(3) })
test('Thời gian chờ tăng gấp đôi', async () => { const t = Date.now(); await thuLai(async () => { throw new Error('x') }, 3, 40).catch(() => {}); const d = Date.now() - t; expect(d, 'tổng thời gian (40 + 80ms)').toBeGreaterThanOrEqual(110); expect(d, 'tổng thời gian (40 + 80ms)').toBeLessThan(260) })
@@hints
- Vòng for từ 1 đến soLan, bên trong là try { return await viec() } catch
- Phải viết return await, nếu chỉ return viec() thì catch không bắt được lỗi.
- Trong catch: nếu là lần cuối thì throw, không thì chờ rồi nhân đôi thời gian chờ.

@@quiz js-10-quiz | Ôn tập: Event loop
? Thứ tự in ra là gì?
```js
console.log('A')
setTimeout(() => console.log('B'), 0)
Promise.resolve().then(() => console.log('C'))
console.log('D')
```
- A B C D
- A D B C
+ A D C B
- A C D B
> Code thường chạy hết trước (A, D). Sau đó tới hàng đợi của Promise (C), cuối cùng mới tới setTimeout (B).
? Hàm async return 5. Gọi nó, ta nhận được gì?
- 5
+ Một Promise sẽ resolve với 5
- undefined
- Báo lỗi vì thiếu await
> Hàm async luôn bọc kết quả trong Promise. Dùng await để lấy số 5 ra.
? Ba API độc lập, mỗi cái mất 1 giây. Cách nào nhanh nhất?
- await từng cái một
+ await Promise.all với cả ba
- Lồng ba setTimeout
- Dùng forEach với await
> Promise.all cho cả ba chạy cùng lúc, tổng cộng khoảng 1 giây.
? Muốn hiển thị phần nào tải được, dù có phần lỗi, dùng gì?
- Promise.all
- Promise.race
+ Promise.allSettled
- try/catch quanh Promise.all
> Promise.all bỏ cả nhóm khi có một lỗi. allSettled chờ hết và báo riêng từng cái.
