@@unit ds-9 | dsa | Đồ thị và tối ưu | Quay lui và tham lam | js
@@summary
Hai thái cực. Quay lui thử hết mọi khả năng nhưng biết bỏ cuộc sớm. Tham lam không thử lại bao giờ, chọn cái tốt nhất trước mắt và tin là đúng. Chương này giúp bạn biết khi nào tin được.
@@goals
- Viết khung quay lui: chọn, đi tiếp, bỏ chọn
- Cắt nhánh để chương trình chạy trong một giây thay vì một giờ
- Tìm phản ví dụ cho một cách tham lam sai
@@guide
- Vẽ cây lựa chọn ra giấy. Mỗi tầng là một quyết định, mỗi nhánh là một lựa chọn.
- Nghĩ ra cách tham lam thì dành hai phút tìm một ví dụ làm nó sai. Không tìm được thì hẵng tin.
@@project
Viết trình giải Sudoku. Khung của nó giống hệt bài Tám quân hậu, chỉ khác phần kiểm tra.
@@docs
- cp-algorithms: Generating all combinations | https://cp-algorithms.com/combinatorics/generating_combinations.html
- USACO Guide: Greedy Algorithms with Sorting | https://usaco.guide/silver/greedy-sorting
- USACO Guide: Complete Search with Recursion | https://usaco.guide/bronze/complete-rec

@@lesson ds-chon-mon | Mua vừa hết phiếu quà tặng | medium | 14
@@theory
Phiếu quà tặng 8 nghìn, phải tiêu **vừa hết**. Giá các món: `[2, 3, 5, 3]`. Có những cách chọn nào?

Khung **quay lui**:

```js
const chon = []
const thu = (tu, conLai) => {
  if (conLai === 0) return kq.push([...chon])   // xong một cách, nhớ chép ra
  for (let i = tu; i < gia.length; i++) {
    chon.push(gia[i])                           // chọn
    thu(i + 1, conLai - gia[i])                 // đi tiếp
    chon.pop()                                  // bỏ chọn
  }
}
```

`chon` là **một** mảng dùng chung, nên khi lưu kết quả phải chép bằng `[...chon]`. Quên bước này thì cuối cùng mọi kết quả đều là mảng rỗng.

Hai cải tiến, đều nhờ **sắp xếp trước**:

- **Cắt nhánh**: giá món này đã lớn hơn số còn lại thì các món sau càng lớn, dừng vòng lặp
- **Tránh trùng**: hai món cùng giá 3 cho ra hai cách giống hệt nhau. Ở **cùng một tầng**, bỏ qua món có giá bằng món ngay trước

```js
if (i > tu && gia[i] === gia[i - 1]) continue
```

Điều kiện là `i > tu`, không phải `i > 0`: dùng cả hai món giá 3 trong một cách vẫn hợp lệ.
@@task
Viết `vuaHet(gia, tien)` trả về mọi cách chọn món có tổng đúng bằng `tien`.

- Mỗi món dùng nhiều nhất một lần, giá là số nguyên dương
- Mỗi cách là mảng giá tăng dần, không có hai cách giống nhau
- Không làm đổi mảng đầu vào

`vuaHet([2, 3, 5, 3], 8)` cho `[[2, 3, 3], [3, 5]]`.
@@starter
function vuaHet(gia, tien) {
  const kq = []
  const chon = []
  const thu = (tu, conLai) => {
    if (conLai === 0) {
      kq.push(chon)
      return
    }
    for (let i = tu; i < gia.length; i++) {
      chon.push(gia[i])
      thu(i + 1, conLai - gia[i])
      chon.pop()
    }
  }
  thu(0, tien)
  return kq
}

console.log(vuaHet([2, 3, 5, 3], 8))
@@solution
function vuaHet(gia, tien) {
  gia = gia.toSorted((a, b) => a - b)
  const kq = []
  const chon = []
  const thu = (tu, conLai) => {
    if (conLai === 0) {
      kq.push([...chon])
      return
    }
    for (let i = tu; i < gia.length && gia[i] <= conLai; i++) {
      if (i > tu && gia[i] === gia[i - 1]) continue
      chon.push(gia[i])
      thu(i + 1, conLai - gia[i])
      chon.pop()
    }
  }
  thu(0, tien)
  return kq
}

console.log(vuaHet([2, 3, 5, 3], 8))
@@tests
const chuan = (x) => x.map((c) => c.join('+')).sort()
test('Ví dụ trong đề', () => {
  expect(chuan(vuaHet([2, 3, 5, 3], 8))).toEqual(['2+3+3', '3+5'])
})
test('Không có cách nào', () => {
  expect(vuaHet([5, 6], 4)).toEqual([])
  expect(vuaHet([], 4)).toEqual([])
})
test('Nhiều món cùng giá', () => {
  expect(chuan(vuaHet([1, 1, 1, 1], 2))).toEqual(['1+1'])
  expect(chuan(vuaHet([10, 1, 2, 7, 6, 1, 5], 8))).toEqual(['1+1+6', '1+2+5', '1+7', '2+6'])
})
test('Mảng gốc còn nguyên', () => {
  const g = [3, 1, 2]
  vuaHet(g, 3)
  expect(g).toEqual([3, 1, 2])
})
test('Cắt nhánh đủ sớm với 24 món', () => {
  const g = Array.from({ length: 24 }, (_, i) => 50 + i)
  const t = performance.now()
  expect(vuaHet(g, 101)).toEqual([[50, 51]])
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(100)
})
@@hints
- Sắp xếp bản sao của mảng trước.
- Điều kiện dừng vòng lặp: gia[i] <= conLai.
- Chép mảng khi lưu: kq.push([...chon]).

@@lesson ds-quan-hau | Tám quân hậu | hard | 18
@@theory
Đặt `n` quân hậu lên bàn cờ `n × n` sao cho không quân nào ăn được quân nào. Quân hậu đi ngang, dọc và chéo.

Mỗi hàng chắc chắn có đúng một quân. Vậy đi **từng hàng**, mỗi hàng thử từng cột, rồi sang hàng sau. Đi vào ngõ cụt thì quay lại hàng trước đổi cột khác.

Kiểm tra nhanh bằng ba `Set`. Hai ô nằm chung một đường chéo khi:

```
chéo xuống phải:  hàng - cột  bằng nhau
chéo xuống trái:  hàng + cột  bằng nhau
```

Vậy đặt quân ở `(h, c)` được khi `c`, `h - c`, `h + c` đều chưa có trong ba tập. Đặt thì thêm vào, quay lui thì xóa ra.

Bàn 8 × 8 có 4,4 tỷ cách đặt 8 quân tùy ý. Nhờ bỏ cuộc sớm, chương trình chỉ xét khoảng hai nghìn trạng thái.
@@task
Viết hai hàm:

- `quanHau(n)`: trả về mọi cách đặt. Mỗi cách là mảng `n` số, phần tử thứ `h` là cột của quân ở hàng `h`
- `ve(cach)`: chuyển một cách thành mảng các chuỗi, `Q` là quân hậu, `.` là ô trống

`quanHau(4)` có 2 cách: `[1, 3, 0, 2]` và `[2, 0, 3, 1]`. `ve([1, 3, 0, 2])` là `['.Q..', '...Q', 'Q...', '..Q.']`.
@@starter
function quanHau(n) {
  const kq = []
  const cot = new Set()
  const cheo1 = new Set()
  const cheo2 = new Set()
  const dat = []

  const thu = (h) => {}

  thu(0)
  return kq
}

function ve(cach) {}

console.log(quanHau(4))
@@solution
function quanHau(n) {
  const kq = []
  const cot = new Set()
  const cheo1 = new Set()
  const cheo2 = new Set()
  const dat = []

  const thu = (h) => {
    if (h === n) {
      kq.push([...dat])
      return
    }
    for (let c = 0; c < n; c++) {
      if (cot.has(c) || cheo1.has(h - c) || cheo2.has(h + c)) continue
      cot.add(c)
      cheo1.add(h - c)
      cheo2.add(h + c)
      dat.push(c)
      thu(h + 1)
      dat.pop()
      cot.delete(c)
      cheo1.delete(h - c)
      cheo2.delete(h + c)
    }
  }

  thu(0)
  return kq
}

function ve(cach) {
  return cach.map((c) => '.'.repeat(c) + 'Q' + '.'.repeat(cach.length - c - 1))
}

console.log(quanHau(4))
@@tests
test('Bàn 4 x 4', () => {
  expect(quanHau(4).map(String).sort()).toEqual(['1,3,0,2', '2,0,3,1'])
})
test('Bàn 1, 2, 3', () => {
  expect([quanHau(1), quanHau(2), quanHau(3)]).toEqual([[[0]], [], []])
})
test('Đủ số cách', () => {
  expect([5, 6, 7, 8].map((n) => quanHau(n).length)).toEqual([10, 4, 40, 92])
})
test('Không quân nào ăn được nhau', () => {
  for (const k of quanHau(6)) k.forEach((c, h) => k.forEach((c2, h2) => { if (h2 > h) expect(c !== c2 && Math.abs(c - c2) !== h2 - h).toBe(true) }))
})
test('Vẽ bàn cờ', () => {
  expect(ve([1, 3, 0, 2])).toEqual(['.Q..', '...Q', 'Q...', '..Q.'])
})
@@hints
- thu(h) thử mọi cột cho hàng h. h bằng n là đã đặt đủ.
- Thêm vào bao nhiêu chỗ thì khi quay lui phải xóa đúng bấy nhiêu chỗ.
- repeat tạo chuỗi lặp: '.'.repeat(3) là '...'.

@@lesson ds-phong-hop | Nhận nhiều buổi họp nhất | medium | 13
@@theory
Một phòng họp, nhiều người đăng ký, mỗi buổi có giờ bắt đầu và kết thúc. Nhận được **nhiều buổi nhất** là bao nhiêu, không buổi nào chồng lên nhau?

Vài cách tham lam nghe đều hợp lý:

- Nhận buổi bắt đầu **sớm nhất** trước. Sai: `[0, 10]` chặn hết `[1, 2]`, `[3, 4]`, `[5, 6]`
- Nhận buổi **ngắn nhất** trước. Sai: `[4, 6]` chặn cả `[1, 5]` lẫn `[5, 9]`
- Nhận buổi **kết thúc sớm nhất** trước. **Đúng**

Vì sao đúng? Lấy một lời giải tốt nhất bất kỳ. Thay buổi đầu tiên của nó bằng buổi kết thúc sớm nhất: buổi mới xong sớm hơn hoặc bằng, nên không đụng những buổi còn lại, và số buổi không giảm. Vậy chọn buổi kết thúc sớm nhất không bao giờ thiệt. Lặp lại lập luận cho phần còn lại.

Đây là kiểu chứng minh **đổi chỗ**, dùng được cho hầu hết bài tham lam.
@@task
Viết `xepPhong(buoi)`, với `buoi` là mảng `{ ten, tu, den }`. Trả về mảng tên các buổi được nhận, theo thứ tự thời gian, nhiều buổi nhất có thể.

- Buổi này kết thúc đúng lúc buổi kia bắt đầu thì **không** tính là chồng
- Không làm đổi mảng đầu vào
@@starter
function xepPhong(buoi) {
  const kq = []
  let ranh = -Infinity
  for (const b of buoi.toSorted((x, y) => x.tu - y.tu)) {
    if (b.tu >= ranh) {
      kq.push(b.ten)
      ranh = b.den
    }
  }
  return kq
}

console.log(xepPhong([
  { ten: 'cả ngày', tu: 0, den: 10 },
  { ten: 'sáng', tu: 1, den: 3 },
  { ten: 'trưa', tu: 3, den: 5 },
]))
@@solution
function xepPhong(buoi) {
  const kq = []
  let ranh = -Infinity
  for (const b of buoi.toSorted((x, y) => x.den - y.den)) {
    if (b.tu >= ranh) {
      kq.push(b.ten)
      ranh = b.den
    }
  }
  return kq
}

console.log(xepPhong([
  { ten: 'cả ngày', tu: 0, den: 10 },
  { ten: 'sáng', tu: 1, den: 3 },
  { ten: 'trưa', tu: 3, den: 5 },
]))
@@tests
const b = (ten, tu, den) => ({ ten, tu, den })
test('Buổi dài không chặn các buổi ngắn', () => {
  expect(xepPhong([b('cả ngày', 0, 10), b('sáng', 1, 3), b('trưa', 3, 5)])).toEqual(['sáng', 'trưa'])
})
test('Buổi ngắn chen giữa không chặn hai buổi', () => {
  expect(xepPhong([b('a', 1, 5), b('xen', 4, 6), b('b', 5, 9)])).toEqual(['a', 'b'])
})
test('Rỗng và một buổi', () => {
  expect(xepPhong([])).toEqual([])
  expect(xepPhong([b('một', 2, 3)])).toEqual(['một'])
})
test('Khớp với cách thử mọi tổ hợp', () => {
  let s = 23
  const rd = () => (s = (s * 16807) % 2147483647)
  for (let lan = 0; lan < 40; lan++) {
    const ds = Array.from({ length: rd() % 9 }, (_, i) => { const tu = rd() % 15; return b('b' + i, tu, tu + 1 + (rd() % 6)) })
    let dung = 0
    for (let m = 0; m < 1 << ds.length; m++) {
      const c = ds.filter((_, i) => m & (1 << i)).sort((x, y) => x.tu - y.tu)
      if (c.every((x, i) => !i || c[i - 1].den <= x.tu)) dung = Math.max(dung, c.length)
    }
    const kq = xepPhong(ds)
    expect(kq.length, JSON.stringify(ds)).toBe(dung)
    const chon = kq.map((t) => ds.find((x) => x.ten === t))
    expect(chon.every((x, i) => !i || chon[i - 1].den <= x.tu)).toBe(true)
  }
})
test('Mảng gốc còn nguyên', () => {
  const ds = [b('x', 5, 6), b('y', 1, 2)]
  xepPhong(ds)
  expect(ds.map((x) => x.ten)).toEqual(['x', 'y'])
})
@@hints
- Chỉ cần đổi tiêu chí sắp xếp.
- Giữ một biến ghi giờ phòng trống trở lại.
- Buổi tiếp theo nhận được khi giờ bắt đầu lớn hơn hoặc bằng giờ đó.

@@quiz ds-q9 | Kiểm tra nhanh: quay lui và tham lam
? Lưu kết quả trong quay lui bằng kq.push(chon) thì sao?
- Chạy đúng
+ Mọi kết quả cùng trỏ tới một mảng, cuối cùng đều rỗng
- Báo lỗi cú pháp
- Chỉ chậm hơn
> chon là một mảng duy nhất được sửa liên tục. Phải chép ra bằng [...chon].
? Cắt nhánh nghĩa là gì?
- Xóa bớt dữ liệu đầu vào
+ Dừng ngay khi biết nhánh này không thể ra kết quả
- Chia bài làm đôi
- Chạy nhiều luồng
> Bỏ sớm một nhánh ở tầng trên là bỏ được cả cây con bên dưới.
? Xếp được nhiều buổi họp nhất thì chọn buổi nào trước?
- Bắt đầu sớm nhất
- Ngắn nhất
+ Kết thúc sớm nhất
- Ít người tham gia nhất
> Kết thúc sớm nhất để lại nhiều thời gian trống nhất cho những buổi sau.
? Cách tốt nhất để bác bỏ một ý tham lam là gì?
- Đo thời gian chạy
+ Tìm một ví dụ nhỏ mà nó cho kết quả kém hơn
- Viết lại bằng TypeScript
- Hỏi người khác
> So với cách thử mọi tổ hợp trên dữ liệu nhỏ ngẫu nhiên cũng rất hiệu quả.
