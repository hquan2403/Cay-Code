@@unit ds-2 | dsa | Nền tảng | Hai con trỏ | js
@@summary
Thay vì thử mọi cặp, đặt hai ngón tay lên mảng rồi cho chúng di chuyển có lý do. Rất nhiều bài O(n²) tụt xuống O(n) nhờ mẹo này.
@@goals
- Nhận ra khi nào dùng được hai con trỏ
- Giải thích vì sao bỏ qua một cặp mà không sợ sót
- Sửa mảng tại chỗ, không tạo mảng mới
@@guide
- Dấu hiệu: mảng đã sắp xếp, hoặc cần tìm một cặp, hoặc cần gộp hai dãy.
- Vẽ mảng ra giấy, đặt hai mũi tên, đi thử từng bước.
- Mỗi lần dịch con trỏ, tự hỏi: những cặp vừa bỏ qua có chắc chắn không phải đáp án không?
@@project
Viết hàm so sánh hai danh sách người dùng đã sắp theo id: ai mới thêm, ai bị xóa, ai còn nguyên. Chỉ đi mỗi danh sách một lần.
@@docs
- USACO Guide: Two Pointers | https://usaco.guide/silver/two-pointers
- MDN: Array.prototype.sort | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort

@@lesson ds-gop | Gộp hai dãy tại chỗ | easy | 10
@@theory
Hai dãy đã sắp xếp, gộp thành một dãy cũng sắp xếp. So hai phần tử đầu, lấy cái nhỏ hơn, dịch con trỏ của dãy đó. Đi hết hai dãy là xong, O(n + m).

Phiên bản hay được hỏi: dãy `a` có sẵn chỗ trống ở cuối, phải gộp `b` vào **ngay trong `a`**.

```
a = [1, 4, 7, _, _]     b = [2, 9]
```

Gộp từ đầu thì phải đẩy các phần tử của `a` sang phải liên tục. Mẹo: gộp **từ cuối về**. Chỗ trống đang ở cuối, số lớn nhất cũng phải nằm ở cuối, nên không bao giờ ghi đè lên số chưa dùng tới.
@@task
Viết `gop(a, n, b)`:

- `a` có `n` số đầu đã sắp xếp tăng dần, phần sau là chỗ trống vừa đủ cho `b`
- `b` đã sắp xếp tăng dần
- Sửa thẳng vào `a`, không trả về gì, không dùng `sort`
@@starter
function gop(a, n, b) {
  // Ba con trỏ: cuối phần có số của a, cuối b, cuối a
}

const a = [1, 4, 7, null, null]
gop(a, 3, [2, 9])
console.log(a)
@@solution
function gop(a, n, b) {
  let i = n - 1
  let j = b.length - 1
  let cho = n + b.length - 1
  while (j >= 0) {
    if (i >= 0 && a[i] > b[j]) a[cho--] = a[i--]
    else a[cho--] = b[j--]
  }
}

const a = [1, 4, 7, null, null]
gop(a, 3, [2, 9])
console.log(a)
@@tests
const thu = (x, y) => {
  const m = [...x, ...y.map(() => null)]
  gop(m, x.length, y)
  return m
}
test('Gộp xen kẽ', () => {
  expect(thu([1, 4, 7], [2, 9])).toEqual([1, 2, 4, 7, 9])
})
test('Mọi số của b đều nhỏ hơn', () => {
  expect(thu([5, 6], [1, 2, 3])).toEqual([1, 2, 3, 5, 6])
})
test('Một trong hai dãy rỗng', () => {
  expect(thu([], [1, 2])).toEqual([1, 2])
  expect(thu([1, 2], [])).toEqual([1, 2])
})
test('Có số trùng và số âm', () => {
  expect(thu([-3, 0, 0], [-3, 0])).toEqual([-3, -3, 0, 0, 0])
})
test('Không dùng sort', () => {
  expect(source).not.toMatch(/\.(sort|toSorted)\(/)
})
@@hints
- cho là vị trí sắp ghi, bắt đầu từ n + b.length - 1 và lùi dần.
- So a[i] với b[j], số nào lớn hơn thì ghi vào cho.
- Vòng lặp chỉ cần chạy khi b còn số. Nếu b hết thì phần còn lại của a đã nằm đúng chỗ.

@@lesson ds-be-nuoc | Bể chứa nhiều nước nhất | medium | 13
@@theory
Có một dãy vách cao thấp khác nhau. Chọn hai vách để giữ nước giữa chúng. Lượng nước là:

```
khoảng cách × chiều cao vách thấp hơn
```

Thử mọi cặp là O(n²). Với hai con trỏ: bắt đầu từ **hai vách ngoài cùng**, nơi khoảng cách lớn nhất, rồi thu vào.

Dịch bên nào? Dịch **vách thấp hơn**. Vì sao chắc chắn không sót? Mực nước do vách thấp quyết định. Giữ vách thấp lại mà thu bên kia vào thì khoảng cách giảm, còn mực nước không thể cao hơn vách thấp. Mọi cặp còn lại có vách thấp đó đều **không thể tốt hơn** cặp hiện tại, nên bỏ hết được.

Câu lập luận này chính là thứ người phỏng vấn muốn nghe, hơn cả đoạn code.
@@task
Viết `beNuoc(cao)` trả về lượng nước lớn nhất giữ được. Ít hơn hai vách thì trả `0`.

`[1, 8, 6, 2, 5, 4, 8, 3, 7]` trả `49`: vách cao 8 và vách cao 7, cách nhau 7.
@@starter
function beNuoc(cao) {
  let max = 0
  for (let i = 0; i < cao.length; i++)
    for (let j = i + 1; j < cao.length; j++)
      max = Math.max(max, (j - i) * Math.min(cao[i], cao[j]))
  return max
}

console.log(beNuoc([1, 8, 6, 2, 5, 4, 8, 3, 7]))
@@solution
function beNuoc(cao) {
  let trai = 0
  let phai = cao.length - 1
  let max = 0
  while (trai < phai) {
    max = Math.max(max, (phai - trai) * Math.min(cao[trai], cao[phai]))
    if (cao[trai] < cao[phai]) trai++
    else phai--
  }
  return max
}

console.log(beNuoc([1, 8, 6, 2, 5, 4, 8, 3, 7]))
@@tests
test('Ví dụ trong đề', () => {
  expect(beNuoc([1, 8, 6, 2, 5, 4, 8, 3, 7])).toBe(49)
})
test('Ít vách', () => {
  expect([beNuoc([]), beNuoc([5]), beNuoc([4, 3])]).toEqual([0, 0, 3])
})
test('Khớp với cách thử mọi cặp', () => {
  let s = 11
  const rd = () => (s = (s * 16807) % 2147483647)
  for (let lan = 0; lan < 60; lan++) {
    const a = Array.from({ length: 2 + (rd() % 10) }, () => rd() % 12)
    let dung = 0
    a.forEach((x, i) => a.forEach((y, j) => { if (j > i) dung = Math.max(dung, (j - i) * Math.min(x, y)) }))
    expect(beNuoc(a), JSON.stringify(a)).toBe(dung)
  }
})
test('Nhanh với 60.000 vách', () => {
  const a = Array.from({ length: 60000 }, (_, i) => (i * 7919) % 10007)
  const t = performance.now()
  expect(beNuoc(a)).toBeGreaterThan(0)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(250)
})
@@hints
- Hai con trỏ ở hai đầu mảng, đi vào giữa.
- Tính lượng nước trước, dịch con trỏ sau.
- Hai vách bằng nhau thì dịch bên nào cũng đúng.

@@lesson ds-ba-so | Ba số có tổng bằng 0 | medium | 16
@@theory
Tìm mọi bộ ba có tổng bằng 0, không lặp lại. Ba vòng lặp là O(n³), với 3.000 số là 27 tỷ bước.

Sắp xếp trước, O(n log n). Sau đó **cố định một số** `a[i]`, và tìm hai số còn lại có tổng `-a[i]` ở phần bên phải bằng hai con trỏ:

- Tổng nhỏ quá thì dịch con trỏ trái sang phải để số lớn lên
- Tổng lớn quá thì dịch con trỏ phải sang trái

Tổng cộng O(n²).

Phần khó là **không lặp lại**. Vì mảng đã sắp xếp, các số giống nhau đứng cạnh nhau, nên chỉ cần bỏ qua:

```js
if (i > 0 && a[i] === a[i - 1]) continue
```

Khi tìm thấy một bộ, cũng phải nhảy qua mọi số trái giống số vừa dùng.
@@task
Viết `baSo(a)` trả về mảng các bộ ba có tổng bằng 0.

- Mỗi bộ sắp tăng dần, không có hai bộ giống nhau
- Thứ tự giữa các bộ không quan trọng
- Không làm thay đổi mảng đầu vào

`[-1, 0, 1, 2, -1, -4]` cho `[[-1, -1, 2], [-1, 0, 1]]`.
@@starter
function baSo(a) {
  const kq = []
  return kq
}

console.log(baSo([-1, 0, 1, 2, -1, -4]))
@@solution
function baSo(a) {
  a = a.toSorted((x, y) => x - y)
  const kq = []
  for (let i = 0; i < a.length - 2 && a[i] <= 0; i++) {
    if (i > 0 && a[i] === a[i - 1]) continue
    let trai = i + 1
    let phai = a.length - 1
    while (trai < phai) {
      const tong = a[i] + a[trai] + a[phai]
      if (tong < 0) trai++
      else if (tong > 0) phai--
      else {
        kq.push([a[i], a[trai], a[phai]])
        trai++
        while (a[trai] === a[trai - 1]) trai++
        phai--
      }
    }
  }
  return kq
}

console.log(baSo([-1, 0, 1, 2, -1, -4]))
@@tests
const chuan = (x) => x.map((b) => b.join(',')).sort()
test('Ví dụ trong đề', () => {
  expect(chuan(baSo([-1, 0, 1, 2, -1, -4]))).toEqual(['-1,-1,2', '-1,0,1'])
})
test('Toàn số 0 chỉ cho một bộ', () => {
  expect(baSo([0, 0, 0, 0])).toEqual([[0, 0, 0]])
})
test('Không có bộ nào', () => {
  expect(baSo([1, 2, 3])).toEqual([])
  expect(baSo([0, 0])).toEqual([])
})
test('Nhiều số trùng', () => {
  expect(chuan(baSo([-2, 0, 0, 2, 2, -2, 1, 1]))).toEqual(['-2,0,2', '-2,1,1'])
})
test('Mảng gốc còn nguyên', () => {
  const a = [3, -1, -2]
  baSo(a)
  expect(a).toEqual([3, -1, -2])
})
test('Nhanh với 3.000 số', () => {
  const a = Array.from({ length: 3000 }, (_, i) => ((i * 7919) % 200003) - 100000)
  const t = performance.now()
  baSo(a)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(1200)
})
@@hints
- toSorted trả về mảng mới. Nhớ truyền hàm so sánh, nếu không JavaScript sắp theo chữ cái.
- Vòng ngoài chọn số nhỏ nhất của bộ. Số này lớn hơn 0 thì dừng được luôn.
- Tìm thấy một bộ rồi vẫn phải đi tiếp, có thể còn cặp khác cho cùng a[i].

@@quiz ds-q2 | Kiểm tra nhanh: hai con trỏ
? Dấu hiệu nào gợi ý dùng hai con trỏ?
- Đề hỏi mọi hoán vị
+ Mảng đã sắp xếp và cần tìm một cặp thỏa điều kiện
- Dữ liệu là một cây
- Cần tra theo tên
> Nhờ thứ tự mà ta biết chắc nên dịch con trỏ nào.
? [10, 9, 1].sort() trong JavaScript cho kết quả gì?
- [1, 9, 10]
+ [1, 10, 9]
- [10, 9, 1]
- Báo lỗi
> Không truyền hàm so sánh thì sort đổi mọi thứ sang chuỗi rồi so. "10" đứng trước "9".
? Vì sao gộp vào a phải đi từ cuối?
- Vì sort cũng đi từ cuối
- Để nhanh gấp đôi
+ Chỗ trống ở cuối nên không ghi đè lên số chưa dùng
- Vì b ngắn hơn a
> Đi từ đầu thì phải dời các phần tử của a trước mỗi lần chèn.
? Bài ba số dùng sắp xếp rồi hai con trỏ có độ phức tạp gì?
- O(n)
- O(n log n)
+ O(n²)
- O(n³)
> n cách chọn số đầu, mỗi cách đi hai con trỏ mất O(n). Phần sắp xếp nhỏ hơn nên không tính.
