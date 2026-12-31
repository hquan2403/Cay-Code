@@unit ds-3 | dsa | Cấu trúc dữ liệu | Ngăn xếp, hàng đợi, danh sách liên kết | js
@@summary
Ba cấu trúc đơn giản nhất, khác nhau ở chỗ lấy ra từ đâu. Nút Quay lại của trình duyệt là ngăn xếp, hàng chờ in là hàng đợi. Chọn đúng cấu trúc thì bài toán tự gọn lại.
@@goals
- Dùng ngăn xếp đơn điệu để tìm phần tử lớn hơn kế tiếp
- Hiểu vì sao shift chậm và tự viết hàng đợi nhanh
- Phát hiện vòng lặp trong danh sách liên kết mà không tốn bộ nhớ
@@guide
- Với ngăn xếp, hãy tự hỏi: phần tử nào đã chắc chắn không bao giờ cần nữa? Bỏ nó ra.
- Danh sách liên kết thì nhất định phải vẽ hình. Viết code mà không vẽ gần như chắc chắn sai một mũi tên.
@@project
Thêm nút Hoàn tác và Làm lại cho một ứng dụng của bạn bằng hai ngăn xếp.
@@docs
- MDN: Array.prototype.shift | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/shift
- VisuAlgo: Linked List, Stack, Queue | https://visualgo.net/en/list
- cp-algorithms: Tortoise and Hare | https://cp-algorithms.com/others/tortoise_and_hare.html

@@lesson ds-am-hon | Bao giờ trời ấm hơn? | medium | 14
@@theory
Có nhiệt độ mỗi ngày. Với từng ngày, phải chờ bao nhiêu ngày nữa mới có ngày **ấm hơn**?

```
nhiệt độ  [30, 28, 27, 29, 31]
phải chờ  [ 4,  2,  1,  1,  0]
```

Cách thô: từ mỗi ngày đi tới cho đến khi gặp ngày ấm hơn, O(n²).

Đổi góc nhìn: giữ một **ngăn xếp những ngày đang chờ**. Khi ngày mới ấm hơn ngày trên đỉnh, ngày trên đỉnh đã có câu trả lời, lấy nó ra. Lặp lại tới khi đỉnh không còn lạnh hơn nữa, rồi đẩy ngày mới vào.

Nhiệt độ trong ngăn xếp luôn giảm dần từ đáy lên đỉnh, nên gọi là **ngăn xếp đơn điệu**.

Có vòng `while` nằm trong vòng `for`, sao vẫn là O(n)? Vì mỗi ngày chỉ được đẩy vào **một lần** và lấy ra **nhiều nhất một lần**. Tổng số bước là 2n.
@@task
Viết `choAm(nhiet)` trả về mảng số ngày phải chờ. Không bao giờ ấm hơn thì ghi `0`. Bằng nhau không tính là ấm hơn.
@@starter
function choAm(nhiet) {
  return nhiet.map((x, i) => {
    const j = nhiet.findIndex((y, k) => k > i && y > x)
    return j < 0 ? 0 : j - i
  })
}

console.log(choAm([30, 28, 27, 29, 31]))
@@solution
function choAm(nhiet) {
  const kq = new Array(nhiet.length).fill(0)
  const dangCho = []
  for (let i = 0; i < nhiet.length; i++) {
    while (dangCho.length && nhiet[dangCho.at(-1)] < nhiet[i]) {
      const ngay = dangCho.pop()
      kq[ngay] = i - ngay
    }
    dangCho.push(i)
  }
  return kq
}

console.log(choAm([30, 28, 27, 29, 31]))
@@tests
test('Ví dụ trong đề', () => {
  expect(choAm([30, 28, 27, 29, 31])).toEqual([4, 2, 1, 1, 0])
})
test('Bằng nhau không tính', () => {
  expect(choAm([20, 20, 21])).toEqual([2, 1, 0])
})
test('Lạnh dần', () => {
  expect(choAm([5, 4, 3])).toEqual([0, 0, 0])
  expect(choAm([])).toEqual([])
})
test('Nhanh với 40.000 ngày lạnh dần', () => {
  const a = Array.from({ length: 40000 }, (_, i) => 40000 - i)
  const t = performance.now()
  expect(choAm(a)[0]).toBe(0)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(250)
})
@@hints
- Ngăn xếp giữ chỉ số của ngày, không giữ nhiệt độ. Có chỉ số thì tra được cả hai.
- Trong lúc đỉnh lạnh hơn ngày hiện tại: lấy ra và ghi kết quả cho nó.
- Những ngày còn sót lại trong ngăn xếp giữ nguyên số 0.

@@lesson ds-hang-doi | Hàng đợi không chậm dần | medium | 13
@@theory
Hàng đợi: vào ở cuối, ra ở đầu. Trong JavaScript người ta hay viết `push` và `shift`. Chạy được, nhưng về lý thuyết `shift` là O(n): lấy phần tử đầu ra thì mọi phần tử sau phải dời lên một chỗ. Máy hiện nay tối ưu tốt với mảng nhỏ, còn với mảng hàng trăm nghìn phần tử thì chậm rõ.

Cách sửa: **vòng tròn**. Giữ một mảng có kích thước cố định và hai con số: phần tử đầu ở đâu, đang có bao nhiêu.

```
[ D, E, _, B, C ]      dau = 3, dem = 4
        ↑ chỗ trống kế tiếp = (3 + 4) % 5 = 2
```

Lấy ra chỉ là tăng `dau` lên một. Tới cuối mảng thì quay về 0 nhờ phép chia lấy dư `%`.

Đầy thì tạo mảng gấp đôi và chép sang. Chép tốn O(n), nhưng cứ gấp đôi mới phải chép một lần nên **tính trung bình** mỗi lần vẫn là O(1).
@@task
Viết lớp `HangDoi` không dùng `shift`, `unshift` hay `splice`:

- `vao(x)`: thêm vào cuối
- `ra()`: lấy phần tử đầu, rỗng thì trả `undefined`
- `nhin()`: xem phần tử đầu mà không lấy ra
- `dai`: số phần tử (thuộc tính đọc được)

Mỗi việc là O(1). Phần tử đã lấy ra không được giữ lại trong bộ nhớ.
@@starter
class HangDoi {
  o = []
  vao(x) {
    this.o.push(x)
  }
  ra() {
    return this.o.shift()
  }
  nhin() {}
  get dai() {
    return this.o.length
  }
}
@@solution
class HangDoi {
  o = new Array(8)
  dau = 0
  dai = 0

  vao(x) {
    if (this.dai === this.o.length) this.noi()
    this.o[(this.dau + this.dai) % this.o.length] = x
    this.dai++
  }
  ra() {
    if (!this.dai) return undefined
    const x = this.o[this.dau]
    this.o[this.dau] = undefined
    this.dau = (this.dau + 1) % this.o.length
    this.dai--
    return x
  }
  nhin() {
    return this.dai ? this.o[this.dau] : undefined
  }
  noi() {
    const moi = new Array(this.o.length * 2)
    for (let i = 0; i < this.dai; i++) moi[i] = this.o[(this.dau + i) % this.o.length]
    this.o = moi
    this.dau = 0
  }
}
@@tests
test('Vào trước ra trước', () => {
  const h = new HangDoi()
  h.vao('a')
  h.vao('b')
  expect([h.ra(), h.ra(), h.ra()]).toEqual(['a', 'b', undefined])
})
test('nhin không lấy ra, dai đếm đúng', () => {
  const h = new HangDoi()
  expect([h.nhin(), h.dai]).toEqual([undefined, 0])
  h.vao(1)
  h.vao(2)
  expect([h.nhin(), h.nhin(), h.dai]).toEqual([1, 1, 2])
})
test('Vào ra xen kẽ nhiều vòng', () => {
  const h = new HangDoi()
  const mau = []
  let n = 0
  for (let i = 0; i < 5000; i++) {
    if (i % 3) { h.vao(n); mau.push(n++) } else expect(h.ra()).toBe(mau.shift())
  }
  expect(h.dai).toBe(mau.length)
  expect(h.nhin()).toBe(mau[0])
})
test('Phần tử lấy ra rồi thì không còn bị giữ', () => {
  const h = new HangDoi()
  const vat = { ten: 'dấu vết' }
  h.vao(vat)
  h.vao(1)
  h.ra()
  expect(JSON.stringify(h)).not.toContain('dấu vết')
})
test('Không dùng shift, unshift, splice', () => {
  expect(source).not.toMatch(/\.(shift|unshift|splice)\(/)
})
test('100.000 phần tử', () => {
  const h = new HangDoi()
  const t = performance.now()
  for (let i = 0; i < 100000; i++) h.vao(i)
  let s = 0
  while (h.dai) s += h.ra()
  expect(s).toBe(4999950000)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(500)
})
@@hints
- Vị trí ghi tiếp theo là (dau + dai) % this.o.length.
- Khi lấy ra, ghi undefined vào ô cũ để bộ dọn rác thu hồi được.
- Khi nới rộng, chép lần lượt từ phần tử đầu và đặt dau về 0. Chép thẳng cả mảng sẽ sai thứ tự.

@@lesson ds-vong | Rùa và thỏ | medium | 14
@@theory
**Danh sách liên kết**: mỗi nút giữ một giá trị và mũi tên tới nút sau.

```js
const nut = { gia: 1, sau: { gia: 2, sau: null } }
```

Nếu nút cuối lỡ trỏ ngược về một nút phía trước, vòng `while (nut)` sẽ chạy mãi. Làm sao biết có vòng?

Cách dễ: bỏ mọi nút đã qua vào `Set`. Tốn O(n) bộ nhớ.

Cách hay: cho **rùa** đi một bước, **thỏ** đi hai bước. Không có vòng thì thỏ tới đích. Có vòng thì thỏ chạy quanh và bắt kịp rùa, vì mỗi lượt khoảng cách giữa hai con rút ngắn đúng một bước.

Còn vòng **bắt đầu ở đâu**? Sau khi gặp nhau, đặt một con về đầu danh sách, rồi cả hai cùng đi từng bước một. Chỗ gặp lần hai chính là đầu vòng.

Vì sao? Gọi quãng từ đầu tới vòng là `x`, từ đầu vòng tới chỗ gặp là `y`, độ dài vòng là `v`. Thỏ đi gấp đôi rùa nên `2(x + y) = x + y + k·v`, suy ra `x = k·v - y`. Đi `x` bước từ chỗ gặp là vừa về đúng đầu vòng.
@@task
Viết `dauVong(dau)`: trả về **nút** bắt đầu vòng, hoặc `null` nếu không có vòng. Chỉ dùng O(1) bộ nhớ thêm: không `Set`, không `Map`, không mảng, không sửa nút.
@@starter
function dauVong(dau) {
  const daQua = new Set()
  for (let n = dau; n; n = n.sau) {
    if (daQua.has(n)) return n
    daQua.add(n)
  }
  return null
}
@@solution
function dauVong(dau) {
  let rua = dau
  let tho = dau
  while (tho?.sau) {
    rua = rua.sau
    tho = tho.sau.sau
    if (rua === tho) {
      let n = dau
      while (n !== rua) {
        n = n.sau
        rua = rua.sau
      }
      return n
    }
  }
  return null
}
@@tests
const tao = (dai, ve) => {
  const nut = Array.from({ length: dai }, (_, i) => ({ gia: i, sau: null }))
  nut.forEach((n, i) => { n.sau = nut[i + 1] ?? null })
  if (ve >= 0) nut.at(-1).sau = nut[ve]
  return nut
}
test('Không có vòng', () => {
  expect(dauVong(null)).toBe(null)
  expect(dauVong(tao(1, -1)[0])).toBe(null)
  expect(dauVong(tao(6, -1)[0])).toBe(null)
})
test('Tìm đúng đầu vòng ở mọi vị trí', () => {
  for (let dai = 1; dai <= 9; dai++)
    for (let ve = 0; ve < dai; ve++) {
      const n = tao(dai, ve)
      expect(dauVong(n[0])?.gia, `dài ${dai}, vòng về ${ve}`).toBe(ve)
    }
})
test('Không sửa nút nào', () => {
  const n = tao(4, 1)
  dauVong(n[0])
  expect(n.map((x) => Object.keys(x).length)).toEqual([2, 2, 2, 2])
})
test('Không dùng thêm bộ nhớ', () => {
  expect(source).not.toMatch(/new (Set|Map|WeakSet|WeakMap|Array)|\[\]|\.push\(/)
})
@@hints
- Điều kiện dừng: thỏ hoặc nút sau thỏ là null thì không có vòng.
- So hai nút bằng ===, không so giá trị bên trong.
- Dịch chuyển trước rồi mới so, vì lúc đầu cả hai đứng cùng một chỗ.

@@quiz ds-q3 | Kiểm tra nhanh: ba cấu trúc
? Nút Hoàn tác trong trình soạn thảo hợp với cấu trúc nào?
+ Ngăn xếp
- Hàng đợi
- Bảng băm
- Cây
> Việc làm sau cùng được hoàn tác trước tiên.
? Vì sao vòng while trong vòng for của ngăn xếp đơn điệu vẫn là O(n)?
- Vì while luôn chạy đúng một lần
+ Vì mỗi phần tử vào một lần và ra nhiều nhất một lần
- Vì mảng đã sắp xếp
- Thật ra nó là O(n²)
> Tổng số lần pop trong suốt chương trình không vượt quá n.
? Danh sách liên kết hơn mảng ở điểm nào?
- Đọc phần tử thứ i nhanh hơn
- Tốn ít bộ nhớ hơn
+ Chèn hoặc xóa ở chỗ đang đứng chỉ cần đổi mũi tên
- Sắp xếp nhanh hơn
> Đọc phần tử thứ i của danh sách liên kết là O(n), phải đi từ đầu.
? Gấp đôi mảng khi đầy thì mỗi lần thêm tốn trung bình bao nhiêu?
+ O(1)
- O(log n)
- O(n)
- O(n²)
> Tổng số lần chép là 1 + 2 + 4 + ... + n, nhỏ hơn 2n, chia đều cho n lần thêm.
