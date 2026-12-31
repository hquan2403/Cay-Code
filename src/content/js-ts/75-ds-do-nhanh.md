@@unit ds-1 | dsa | Nền tảng | Đo xem code nhanh hay chậm | js
@@summary
Hai đoạn code cho cùng kết quả, một đoạn chạy 5 mili giây, đoạn kia chạy 5 phút. Chương này dạy bạn nhìn code là biết nó thuộc loại nào, và hai mẹo đầu tiên để đổi loại.
@@goals
- Đọc được O(1), O(log n), O(n), O(n log n), O(n²)
- Đổi bộ nhớ lấy tốc độ bằng Set và Map
- Dùng tổng dồn để trả lời câu hỏi về đoạn con
@@guide
- Nhìn giới hạn của đề trước khi viết. n tới 100.000 thì O(n²) là 10 tỷ bước, chắc chắn quá giờ.
- Viết cách chậm trước cũng được, miễn đúng. Sau đó tìm xem việc gì đang bị làm đi làm lại.
- Mỗi bài có một phép thử với dữ liệu lớn. Chỉ trượt phép thử đó nghĩa là đúng rồi nhưng còn chậm.
@@project
Tìm trong dự án của bạn một chỗ có includes hoặc find nằm bên trong map hay filter. Đó là O(n²) trá hình. Đổi nó sang Set hoặc Map.
@@docs
- Big-O Cheat Sheet | https://www.bigocheatsheet.com/
- MDN: Set | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set
- VisuAlgo | https://visualgo.net/en

@@lesson ds-big-o | Cùng kết quả, khác nghìn lần | easy | 10
@@theory
**Big-O** trả lời câu hỏi: dữ liệu tăng gấp đôi thì số bước tăng thế nào?

| Loại | n = 1.000 | n = 100.000 | Ví dụ |
| --- | --- | --- | --- |
| O(1) | 1 | 1 | đọc `a[5]`, `map.get(k)` |
| O(log n) | 10 | 17 | tìm trong mảng đã sắp xếp |
| O(n) | 1.000 | 100.000 | một vòng lặp |
| O(n log n) | 10.000 | 1,7 triệu | `sort()` |
| O(n²) | 1 triệu | **10 tỷ** | vòng lặp lồng vòng lặp |

Máy tính làm khoảng vài trăm triệu bước đơn giản mỗi giây. Vậy 10 tỷ là gần một phút.

Bẫy trong JavaScript: vòng lặp thứ hai hay **trốn** trong một hàm có sẵn.

```js run
const a = [3, 1, 4, 1, 5]
// includes tự chạy một vòng lặp bên trong: cả câu này là O(n²)
console.log(a.filter((x, i) => a.slice(0, i).includes(x)))
```

`includes`, `indexOf`, `find`, `slice`, `shift` trên mảng đều là O(n). Còn `Set` và `Map` tra cứu trong O(1).
@@task
Viết `trungDau(a)`: trả về **giá trị đầu tiên bị lặp lại** khi đi từ trái sang phải, tức giá trị mà lần xuất hiện thứ hai của nó đến sớm nhất. Không có thì trả `null`.

- `[2, 5, 1, 5, 2]` trả `5`, vì số 5 lặp lại trước số 2
- Phải nhanh với 30.000 phần tử
@@starter
function trungDau(a) {
  for (const x of a) {
    if (a.filter((y) => y === x).length > 1) return x
  }
  return null
}

console.log(trungDau([2, 5, 1, 5, 2]))
@@solution
function trungDau(a) {
  const daGap = new Set()
  for (const x of a) {
    if (daGap.has(x)) return x
    daGap.add(x)
  }
  return null
}

console.log(trungDau([2, 5, 1, 5, 2]))
@@tests
test('Lần lặp lại đến sớm nhất', () => {
  expect(trungDau([2, 5, 1, 5, 2])).toBe(5)
  expect(trungDau([1, 1, 2, 2])).toBe(1)
})
test('Không có gì trùng', () => {
  expect(trungDau([3, 1, 2])).toBe(null)
  expect(trungDau([])).toBe(null)
})
test('Số 0 và chuỗi rỗng cũng là giá trị', () => {
  expect(trungDau([0, 1, 0])).toBe(0)
  expect(trungDau(['', 'a', ''])).toBe('')
})
test('Nhanh với 30.000 phần tử', () => {
  const a = Array.from({ length: 30000 }, (_, i) => i)
  const t = performance.now()
  expect(trungDau(a)).toBe(null)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(150)
})
@@hints
- Đi từ trái sang phải, ghi nhớ những gì đã gặp.
- Set có has và add, cả hai đều O(1).
- Với mỗi x: đã có trong Set thì trả về ngay, chưa có thì thêm vào.

@@lesson ds-tong-don | Tổng dồn | easy | 11
@@theory
Có doanh thu 365 ngày. Sếp hỏi: tổng từ ngày 10 tới ngày 50? Từ ngày 100 tới 300? Rồi hỏi thêm 10.000 câu nữa. Mỗi câu cộng lại từ đầu thì quá chậm.

**Tổng dồn**: tính trước tổng từ đầu tới từng vị trí.

```
a   =    [3, 1, 4, 1, 5]
don = [0, 3, 4, 8, 9, 14]
```

Tổng từ `i` tới `j` (tính cả hai đầu) là `don[j + 1] - don[i]`. Ví dụ từ 1 tới 3: `9 - 3 = 6`, đúng bằng `1 + 4 + 1`.

Số 0 ở đầu là để khỏi phải viết riêng trường hợp `i = 0`.

Chuẩn bị O(n) một lần, sau đó mỗi câu O(1). Ý tưởng này gặp ở khắp nơi: tính trước một lần để trả lời nhiều lần.
@@task
Viết lớp `DoanhThu`:

- `new DoanhThu(a)`: nhận mảng doanh thu từng ngày
- `tong(tu, den)`: tổng từ ngày `tu` tới ngày `den`, tính cả hai đầu, đánh số từ 0
- `trungBinh(tu, den)`: trung bình của đoạn đó

Mỗi câu hỏi phải là O(1). Không được làm hỏng mảng gốc.
@@starter
class DoanhThu {
  constructor(a) {
    this.a = a
  }
  tong(tu, den) {
    return this.a.slice(tu, den).reduce((s, x) => s + x, 0)
  }
  trungBinh(tu, den) {}
}

console.log(new DoanhThu([3, 1, 4, 1, 5]).tong(1, 3))
@@solution
class DoanhThu {
  constructor(a) {
    this.don = [0]
    for (const x of a) this.don.push(this.don.at(-1) + x)
  }
  tong(tu, den) {
    return this.don[den + 1] - this.don[tu]
  }
  trungBinh(tu, den) {
    return this.tong(tu, den) / (den - tu + 1)
  }
}

console.log(new DoanhThu([3, 1, 4, 1, 5]).tong(1, 3))
@@tests
test('Tổng một đoạn, tính cả hai đầu', () => {
  const d = new DoanhThu([3, 1, 4, 1, 5])
  expect([d.tong(1, 3), d.tong(0, 4), d.tong(2, 2)]).toEqual([6, 14, 4])
})
test('Có số âm', () => {
  expect(new DoanhThu([5, -10, 3]).tong(0, 1)).toBe(-5)
})
test('Trung bình', () => {
  expect(new DoanhThu([2, 4, 9]).trungBinh(0, 1)).toBe(3)
})
test('Mảng gốc còn nguyên', () => {
  const a = [1, 2, 3]
  new DoanhThu(a).tong(0, 2)
  expect(a).toEqual([1, 2, 3])
})
test('20.000 câu hỏi trên 20.000 ngày', () => {
  const d = new DoanhThu(new Array(20000).fill(1))
  const t = performance.now()
  let s = 0
  for (let i = 0; i < 20000; i++) s += d.tong(0, 19999 - (i % 10))
  expect(s).toBe(399910000)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(150)
})
@@hints
- Tạo mảng don dài hơn a một phần tử, bắt đầu bằng 0.
- don[i + 1] = don[i] + a[i]
- Số ngày trong đoạn là den - tu + 1.

@@lesson ds-dem-doan | Đếm đoạn có tổng bằng k | hard | 16
@@theory
Có bao nhiêu đoạn liên tiếp có tổng đúng bằng `k`? Mảng có cả số âm nên cửa sổ trượt không dùng được.

Ghép hai ý vừa học. Tổng đoạn từ `i` tới `j` là `don[j+1] - don[i]`. Ta cần nó bằng `k`, tức là:

```
don[i] = don[j + 1] - k
```

Vậy khi đi tới vị trí `j`, chỉ cần hỏi: **trước đây có bao nhiêu lần tổng dồn bằng `hiện tại - k`?** Một `Map` đếm số lần từng tổng dồn đã xuất hiện là đủ trả lời.

Đi thử với `[1, 2, -2, 2]`, `k = 2`:

| Tới số | Tổng dồn | Cần tìm | Có mấy lần |
| --- | --- | --- | --- |
| (đầu) | 0 | | |
| 1 | 1 | -1 | 0 |
| 2 | 3 | 1 | 1 |
| -2 | 1 | -1 | 0 |
| 2 | 3 | 1 | 2 |

Tổng cộng 3 đoạn: `[2]`, `[2, -2, 2]`, và `[2]` ở cuối.
@@task
Viết `demDoan(a, k)` trả về số đoạn con liên tiếp, không rỗng, có tổng bằng `k`. Mảng có thể có số âm và số 0.
@@starter
function demDoan(a, k) {
  let dem = 0
  for (let i = 0; i < a.length; i++) {
    let tong = 0
    for (let j = i; j < a.length; j++) {
      tong += a[j]
      if (tong === k) dem++
    }
  }
  return dem
}

console.log(demDoan([1, 2, -2, 2], 2))
@@solution
function demDoan(a, k) {
  const soLan = new Map([[0, 1]])
  let tong = 0
  let dem = 0
  for (const x of a) {
    tong += x
    dem += soLan.get(tong - k) ?? 0
    soLan.set(tong, (soLan.get(tong) ?? 0) + 1)
  }
  return dem
}

console.log(demDoan([1, 2, -2, 2], 2))
@@tests
test('Ví dụ trong đề', () => {
  expect(demDoan([1, 2, -2, 2], 2)).toBe(3)
  expect(demDoan([1, 1, 1], 2)).toBe(2)
})
test('k bằng 0 không đếm đoạn rỗng', () => {
  expect(demDoan([1, 2], 0)).toBe(0)
  expect(demDoan([0, 0, 0], 0)).toBe(6)
})
test('Khớp với cách thử mọi đoạn', () => {
  let s = 7
  const rd = () => (s = (s * 16807) % 2147483647)
  for (let lan = 0; lan < 60; lan++) {
    const a = Array.from({ length: rd() % 12 }, () => (rd() % 7) - 3)
    const k = (rd() % 7) - 3
    let dung = 0
    for (let i = 0; i < a.length; i++) for (let j = i, t = 0; j < a.length; j++) if ((t += a[j]) === k) dung++
    expect(demDoan(a, k), JSON.stringify(a) + ', k = ' + k).toBe(dung)
  }
})
test('Nhanh với 50.000 phần tử', () => {
  const a = Array.from({ length: 50000 }, (_, i) => (i % 2 ? 1 : -1))
  const t = performance.now()
  expect(demDoan(a, 5)).toBe(0)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(250)
})
@@hints
- Map bắt đầu với tổng 0 đã xuất hiện một lần, để đếm được đoạn bắt đầu từ đầu mảng.
- Hỏi Map trước, ghi tổng hiện tại vào sau. Làm ngược lại thì k bằng 0 sẽ đếm cả đoạn rỗng.
- dem += soLan.get(tong - k) ?? 0

@@quiz ds-q1 | Kiểm tra nhanh: độ phức tạp
? a.filter((x) => b.includes(x)) với hai mảng n phần tử có độ phức tạp gì?
- O(n)
- O(n log n)
+ O(n²)
- O(1)
> filter chạy n lần, mỗi lần includes lại đi dọc mảng b.
? Đổi b thành Set rồi dùng has thì còn bao nhiêu?
+ O(n)
- O(n log n)
- O(n²)
- O(log n)
> Tạo Set mất O(n), sau đó mỗi lần has là O(1).
? Đề cho n tới 100.000. Cách nào chắc chắn quá chậm?
- O(n)
- O(n log n)
+ O(n²)
- O(log n)
> Một trăm nghìn bình phương là mười tỷ bước.
? Tổng dồn đáng dùng khi nào?
- Khi mảng thay đổi liên tục
+ Khi hỏi tổng nhiều đoạn trên một mảng không đổi
- Khi chỉ hỏi một lần
- Khi mảng đã sắp xếp
> Mảng đổi một phần tử là phải tính lại phần đuôi của tổng dồn. Khi đó cần cấu trúc khác như cây Fenwick.
? Hai vòng lặp đặt nối tiếp nhau, mỗi vòng n bước, là bao nhiêu?
- O(n²)
+ O(n)
- O(2ⁿ)
- O(log n)
> n + n = 2n, bỏ hằng số còn O(n). Chỉ khi lồng vào nhau mới nhân lên.
