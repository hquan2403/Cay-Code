@@unit js-12 | dsa | Khởi động | Năm bài kinh điển | js
@@summary
Năm bài kinh điển, năm mẫu tư duy: bảng tra, ngăn xếp, chia đôi, cửa sổ trượt, quy hoạch động.
@@goals
- Ước lượng độ phức tạp bằng ký hiệu Big O
- Nhận ra mẫu giải quen thuộc trong đề bài mới
- Tối ưu từ lời giải chậm sang lời giải nhanh
@@guide
- Tự nghĩ ít nhất 15 phút trước khi mở gợi ý. Lúc bí chính là lúc học được nhiều nhất.
- Viết lời giải chậm trước. Chạy đúng rồi mới tối ưu.
- Làm lại bài sau vài ngày mà không nhìn code cũ.
@@project
Chọn 5 bài mức Easy trên LeetCode và tự viết lời giải bằng JavaScript, mỗi bài ghi một câu về mẫu tư duy đã dùng.
@@docs
- LeetCode: Bộ bài tập | https://leetcode.com/problemset/
- Bảng Big O | https://www.bigocheatsheet.com

@@lesson js-two-sum | Hai số có tổng cho trước | easy | 8
@@theory
**Big O** mô tả thời gian chạy tăng thế nào khi dữ liệu lớn lên.

- `O(n)`: dữ liệu gấp 10 thì chậm gấp 10. Một vòng lặp.
- `O(n²)`: gấp 10 thì chậm gấp 100. Hai vòng lồng nhau.
- `O(log n)`: gấp 10 chỉ thêm vài bước.
- `O(1)`: không đổi, như tra Map.

Cách ngây thơ cho bài này là thử mọi cặp, tốn `O(n²)`. Mẹo: khi đứng ở số `x`, ta biết chính xác số cần tìm là `mucTieu - x`. Câu hỏi còn lại là "đã gặp số đó chưa?", và **Map** trả lời ngay lập tức.

Đổi bộ nhớ lấy tốc độ là một mẫu tư duy bạn sẽ dùng rất nhiều.
@@task
Viết hàm `haiSo(mang, mucTieu)` trả về **chỉ số** của hai phần tử có tổng bằng `mucTieu`, chỉ số nhỏ đứng trước. Không có thì trả về `null`.

Lời giải phải chạy trong `O(n)`.
@@starter
function haiSo(mang, mucTieu) {

}

console.log(haiSo([2, 7, 11, 15], 9))
@@solution
function haiSo(mang, mucTieu) {
  const daGap = new Map()
  for (let i = 0; i < mang.length; i++) {
    const can = mucTieu - mang[i]
    if (daGap.has(can)) return [daGap.get(can), i]
    daGap.set(mang[i], i)
  }
  return null
}

console.log(haiSo([2, 7, 11, 15], 9))
@@tests
test('Ví dụ cơ bản', () => { expect(haiSo([2, 7, 11, 15], 9)).toEqual([0, 1]) })
test('Không dùng một phần tử hai lần', () => { expect(haiSo([3, 2, 4], 6)).toEqual([1, 2]) })
test('Hai số giống nhau', () => { expect(haiSo([3, 3], 6)).toEqual([0, 1]) })
test('Không có kết quả', () => { expect(haiSo([1, 2], 100)).toBeNull() })
test('100.000 phần tử vẫn nhanh', () => { const m = Array.from({ length: 100000 }, (_, i) => i); const t = Date.now(); expect(haiSo(m, 199997), 'haiSo(mảng lớn)').toEqual([99998, 99999]); expect(Date.now() - t, 'thời gian (ms)').toBeLessThan(500) })
@@hints
- Map lưu: giá trị đã gặp sang chỉ số của nó.
- Tra Map trước, rồi mới thêm số hiện tại vào. Làm ngược lại sẽ dùng một phần tử hai lần.

@@lesson js-ngoac | Dấu ngoặc hợp lệ | easy | 8
@@theory
**Ngăn xếp** (stack) hoạt động như chồng đĩa: cái đặt vào sau cùng được lấy ra trước tiên. Mảng với `push` và `pop` chính là một ngăn xếp.

```js run
const chong = []
chong.push('A')
chong.push('B')
console.log(chong.pop(), chong.pop(), chong.pop())
```

Dấu ngoặc cũng vậy: ngoặc mở **sau cùng** phải được đóng **trước tiên**. Gặp ngoặc mở thì cất vào chồng, gặp ngoặc đóng thì lấy ra và kiểm tra có khớp cặp không.

Các trình soạn thảo dùng đúng cách này để báo bạn thiếu ngoặc.
@@task
Viết hàm `ngoacHopLe(s)`: chuỗi `s` chỉ gồm `()[]{}`. Trả về `true` nếu mọi ngoặc được đóng đúng loại và đúng thứ tự.
@@starter
function ngoacHopLe(s) {

}

console.log(ngoacHopLe('{[()]}'))
@@solution
function ngoacHopLe(s) {
  const cap = { ')': '(', ']': '[', '}': '{' }
  const chong = []
  for (const c of s) {
    if (c in cap) {
      if (chong.pop() !== cap[c]) return false
    } else {
      chong.push(c)
    }
  }
  return chong.length === 0
}

console.log(ngoacHopLe('{[()]}'))
@@tests
test('Lồng nhau đúng', () => { expect(ngoacHopLe('{[()]}')).toBe(true); expect(ngoacHopLe('()[]{}')).toBe(true) })
test('Sai loại', () => { expect(ngoacHopLe('(]')).toBe(false) })
test('Sai thứ tự', () => { expect(ngoacHopLe('([)]')).toBe(false) })
test('Thiếu ngoặc đóng hoặc mở', () => { expect(ngoacHopLe('((')).toBe(false); expect(ngoacHopLe('))')).toBe(false) })
test('Chuỗi rỗng là hợp lệ', () => { expect(ngoacHopLe('')).toBe(true) })
@@hints
- Tạo bảng tra từ ngoặc đóng sang ngoặc mở tương ứng.
- Duyệt xong mà chồng vẫn còn phần tử nghĩa là thiếu ngoặc đóng.

@@lesson js-nhi-phan | Tìm kiếm nhị phân | medium | 8
@@theory
Tra từ điển, bạn không đọc từ trang đầu. Bạn mở giữa quyển, xem từ cần tìm nằm ở nửa nào, rồi lặp lại. Đó là **tìm kiếm nhị phân**, điều kiện là dữ liệu **đã sắp xếp**.

Mỗi bước loại bỏ một nửa. Một triệu phần tử chỉ cần khoảng 20 bước: `O(log n)`.

```js run
let n = 1_000_000, buoc = 0
while (n > 1) { n /= 2; buoc++ }
console.log(buoc, 'bước')
```

Giữ hai mốc `trai` và `phai` bao quanh vùng còn có thể chứa đáp án. Mỗi vòng xem phần tử `giua`, rồi dời một trong hai mốc **qua khỏi** `giua`.
@@task
Viết hàm `timNhiPhan(mang, x)`: `mang` đã sắp xếp tăng dần. Trả về chỉ số của `x`, hoặc `-1` nếu không có. Không dùng `indexOf` hay `find`.
@@starter
function timNhiPhan(mang, x) {
  let trai = 0
  let phai = mang.length - 1

  return -1
}

console.log(timNhiPhan([1, 3, 5, 7, 9], 7))
@@solution
function timNhiPhan(mang, x) {
  let trai = 0
  let phai = mang.length - 1
  while (trai <= phai) {
    const giua = Math.floor((trai + phai) / 2)
    if (mang[giua] === x) return giua
    if (mang[giua] < x) trai = giua + 1
    else phai = giua - 1
  }
  return -1
}

console.log(timNhiPhan([1, 3, 5, 7, 9], 7))
@@tests
test('Tìm thấy', () => { expect(timNhiPhan([1, 3, 5, 7, 9], 7)).toBe(3) })
test('Ở hai đầu', () => { expect(timNhiPhan([1, 3, 5], 1)).toBe(0); expect(timNhiPhan([1, 3, 5], 5)).toBe(2) })
test('Không có', () => { expect(timNhiPhan([1, 3, 5], 4)).toBe(-1); expect(timNhiPhan([], 1)).toBe(-1) })
test('Số bước là O(log n)', () => { let doc = 0; const m = new Proxy(Array.from({ length: 65536 }, (_, i) => i * 2), { get: (t, k) => { if (k !== 'length') doc++; return t[k] } }); expect(timNhiPhan(m, 50000), 'timNhiPhan(mảng lớn)').toBe(25000); expect(doc, 'số lần đọc mảng').toBeLessThan(60) })
@@hints
- Vòng lặp chạy khi trai <= phai. Dấu bằng giúp xét cả lúc vùng tìm chỉ còn một phần tử.
- Nếu phần tử giữa nhỏ hơn x, đáp án ở bên phải: trai = giua + 1

@@lesson js-cua-so | Chuỗi con dài nhất không lặp | medium | 10
@@theory
**Cửa sổ trượt** dùng cho các bài tìm đoạn liên tiếp tốt nhất. Thay vì xét mọi đoạn, ta giữ một cửa sổ `[trai, phai]`:

1. Đẩy `phai` sang phải, nhận thêm ký tự
2. Nếu cửa sổ vi phạm điều kiện, đẩy `trai` cho tới khi hợp lệ
3. Ghi lại kết quả tốt nhất

Mỗi ký tự vào cửa sổ một lần, ra một lần, nên chỉ tốn `O(n)`.

Với chuỗi `abcab`: cửa sổ mở rộng thành `abc`, gặp `a` thứ hai thì bỏ `a` đầu, còn `bca`, rồi cứ thế tiếp tục.
@@task
Viết hàm `daiNhat(s)` trả về độ dài của chuỗi con **liên tiếp** dài nhất không có ký tự nào lặp lại.

Ví dụ: `daiNhat('abcabcbb')` là `3` (`'abc'`).
@@starter
function daiNhat(s) {

}

console.log(daiNhat('abcabcbb'))
@@solution
function daiNhat(s) {
  const trongCuaSo = new Set()
  let trai = 0
  let tot = 0
  for (let phai = 0; phai < s.length; phai++) {
    while (trongCuaSo.has(s[phai])) {
      trongCuaSo.delete(s[trai])
      trai++
    }
    trongCuaSo.add(s[phai])
    tot = Math.max(tot, phai - trai + 1)
  }
  return tot
}

console.log(daiNhat('abcabcbb'))
@@tests
test('abcabcbb', () => { expect(daiNhat('abcabcbb')).toBe(3) })
test('Toàn ký tự giống nhau', () => { expect(daiNhat('bbbb')).toBe(1) })
test('pwwkew', () => { expect(daiNhat('pwwkew')).toBe(3) })
test('abba', () => { expect(daiNhat('abba')).toBe(2) })
test('Chuỗi rỗng', () => { expect(daiNhat('')).toBe(0) })
@@hints
- Dùng một Set chứa các ký tự đang nằm trong cửa sổ.
- Khi ký tự mới đã có trong Set, xóa dần s[trai] và tăng trai cho tới khi hết trùng.
- Độ dài cửa sổ là phai - trai + 1.

@@lesson js-doi-tien | Đổi tiền ít tờ nhất | hard | 12
@@theory
**Quy hoạch động**: chia bài toán thành các bài nhỏ hơn cùng dạng, giải từng bài một lần và ghi lại đáp án.

Muốn đổi 11 đồng bằng các tờ 1, 2, 5: tờ cuối cùng là 1, 2 hoặc 5. Vậy đáp án là 1 cộng với đáp án tốt nhất của 10, 9 hoặc 6.

`f(11) = 1 + min(f(10), f(9), f(6))`

Tính từ `f(0) = 0` đi lên, mỗi bước chỉ tra bảng.

Vì sao không luôn chọn tờ lớn nhất (cách **tham lam**)? Với các tờ 1, 3, 4 và số tiền 6: tham lam cho 4+1+1, ba tờ. Đáp án tốt nhất là 3+3, hai tờ.
@@task
Viết hàm `doiTien(cacTo, tien)` trả về **số tờ ít nhất** để được đúng `tien`, mỗi mệnh giá dùng bao nhiêu tờ cũng được. Không đổi được thì trả về `-1`.
@@starter
function doiTien(cacTo, tien) {

}

console.log(doiTien([1, 2, 5], 11))
@@solution
function doiTien(cacTo, tien) {
  const f = Array(tien + 1).fill(Infinity)
  f[0] = 0
  for (let t = 1; t <= tien; t++) {
    for (const to of cacTo) {
      if (to <= t) f[t] = Math.min(f[t], f[t - to] + 1)
    }
  }
  return f[tien] === Infinity ? -1 : f[tien]
}

console.log(doiTien([1, 2, 5], 11))
@@tests
test('11 bằng [1, 2, 5]', () => { expect(doiTien([1, 2, 5], 11)).toBe(3) })
test('Tham lam sẽ sai ở đây', () => { expect(doiTien([1, 3, 4], 6)).toBe(2) })
test('Không đổi được', () => { expect(doiTien([2], 3)).toBe(-1) })
test('Số tiền 0', () => { expect(doiTien([1], 0)).toBe(0) })
test('Số tiền lớn', () => { expect(doiTien([186, 419, 83, 408], 6249)).toBe(20) })
@@hints
- Tạo mảng f dài tien + 1, điền Infinity, f[0] = 0.
- Hai vòng lặp: số tiền t từ 1 đến tien, và từng mệnh giá to. Cập nhật f[t] = min(f[t], f[t - to] + 1).
- Cuối cùng, nếu f[tien] vẫn là Infinity thì trả về -1.

@@quiz js-12-quiz | Ôn tập: Thuật toán
? Hai vòng lặp lồng nhau, mỗi vòng chạy n lần. Độ phức tạp?
- O(n)
- O(2n)
+ O(n²)
- O(log n)
> Vòng trong chạy n lần cho mỗi lần của vòng ngoài: n × n.
? Điều kiện để dùng tìm kiếm nhị phân?
- Mảng chỉ có số
+ Dữ liệu đã được sắp xếp
- Mảng có số phần tử chẵn
- Không có phần tử trùng
> Chỉ khi đã sắp xếp, ta mới biết chắc nên bỏ nửa nào.
? Nút Undo hợp với cấu trúc nào nhất?
+ Ngăn xếp (stack)
- Hàng đợi (queue)
- Set
- Cây nhị phân
> Thao tác sau cùng được hoàn tác trước tiên, đúng kiểu vào sau ra trước.
? Bạn đổi lời giải O(n²) thành O(n) bằng cách thêm một Map. Cái giá phải trả là gì?
- Kết quả kém chính xác hơn
+ Tốn thêm bộ nhớ
- Chỉ chạy được trên Chrome
- Không có
> Đây là sự đánh đổi quen thuộc: dùng thêm bộ nhớ để chạy nhanh hơn.
