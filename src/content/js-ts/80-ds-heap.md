@@unit ds-6 | dsa | Cấu trúc dữ liệu | Heap và bảng băm | js
@@summary
Hai cấu trúc đứng sau rất nhiều thứ bạn dùng hằng ngày. JavaScript có sẵn bảng băm là Map, nhưng không có heap, nên người phỏng vấn hay bảo bạn tự viết. Chương này viết cả hai.
@@goals
- Tự viết heap trong khoảng 25 dòng
- Dùng hai heap để theo dõi số trung vị
- Hiểu vì sao Map tra cứu được trong O(1)
@@guide
- Heap là cây nhưng lưu trong mảng. Con của vị trí i nằm ở 2i + 1 và 2i + 2.
- Đoạn code heap ở bài đầu đáng để học thuộc. Bạn sẽ dùng lại nó trong bài Dijkstra.
@@project
Viết bộ hẹn giờ: thêm việc kèm thời điểm chạy, luôn lấy ra việc sớm nhất. Heap là lựa chọn tự nhiên.
@@docs
- VisuAlgo: Binary Heap | https://visualgo.net/en/heap
- VisuAlgo: Hash Table | https://visualgo.net/en/hashtable
- MDN: Map | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map

@@lesson ds-heap | Tự viết heap | medium | 18
@@theory
Phòng cấp cứu không khám theo thứ tự đến, mà theo mức độ nặng. Cần một cấu trúc **luôn lấy ra được phần tử nhỏ nhất**, và thêm phần tử mới cũng nhanh.

**Heap** là cây có một luật duy nhất: cha không lớn hơn con. Không cần trái nhỏ hơn phải. Nhờ luật lỏng như vậy nên nó dễ giữ hơn cây tìm kiếm, và phần tử nhỏ nhất luôn nằm ở gốc.

Cây luôn đầy từ trên xuống, từ trái sang, nên lưu gọn trong mảng:

```
       1
     /   \
    3     2        [1, 3, 2, 7, 5]
   / \              0  1  2  3  4
  7   5
```

Cha của `i` là `(i - 1) >> 1`. Con của `i` là `2i + 1` và `2i + 2`.

- **Thêm**: đặt vào cuối mảng, rồi **nổi lên** khi còn nhỏ hơn cha
- **Lấy ra**: giữ lại gốc, đưa phần tử **cuối** lên làm gốc, rồi **chìm xuống**, đổi chỗ với con **nhỏ hơn**

Cả hai đi dọc theo chiều cao cây, O(log n).
@@task
Viết lớp `Heap`:

- `new Heap(so)`: `so(x, y) < 0` nghĩa là `x` ra trước. Mặc định là số nhỏ ra trước
- `them(x)`, `lay()` (lấy ra phần tử đứng đầu, rỗng thì `undefined`), `dinh` (xem mà không lấy ra), `dai`
@@starter
class Heap {
  a = []
  constructor(so = (x, y) => x - y) {
    this.so = so
  }
  get dai() {
    return this.a.length
  }
  get dinh() {
    return this.a[0]
  }
  them(x) {
    this.a.push(x)
    // Nổi lên
  }
  lay() {
    const dau = this.a[0]
    const cuoi = this.a.pop()
    // Đưa cuoi lên gốc rồi chìm xuống
    return dau
  }
}
@@solution
class Heap {
  a = []
  constructor(so = (x, y) => x - y) {
    this.so = so
  }
  get dai() {
    return this.a.length
  }
  get dinh() {
    return this.a[0]
  }
  them(x) {
    const { a, so } = this
    let i = a.push(x) - 1
    while (i > 0) {
      const cha = (i - 1) >> 1
      if (so(a[i], a[cha]) >= 0) break
      ;[a[i], a[cha]] = [a[cha], a[i]]
      i = cha
    }
  }
  lay() {
    const { a, so } = this
    const dau = a[0]
    const cuoi = a.pop()
    if (a.length) {
      a[0] = cuoi
      let i = 0
      while (true) {
        const t = 2 * i + 1
        const p = t + 1
        let nho = i
        if (t < a.length && so(a[t], a[nho]) < 0) nho = t
        if (p < a.length && so(a[p], a[nho]) < 0) nho = p
        if (nho === i) break
        ;[a[i], a[nho]] = [a[nho], a[i]]
        i = nho
      }
    }
    return dau
  }
}
@@tests
const het = (h) => { const r = []; while (h.dai) r.push(h.lay()); return r }
const bo = (a, so) => { const h = new Heap(so); a.forEach((x) => h.them(x)); return h }
test('Lấy ra theo thứ tự tăng dần', () => {
  expect(het(bo([5, 3, 8, 1, 9, 2]))).toEqual([1, 2, 3, 5, 8, 9])
})
test('Có số trùng', () => {
  expect(het(bo([2, 1, 2, 1, 1]))).toEqual([1, 1, 1, 2, 2])
})
test('Rỗng', () => {
  const h = new Heap()
  expect([h.dinh, h.lay(), h.dai]).toEqual([undefined, undefined, 0])
  h.them(4)
  expect([h.dinh, h.lay(), h.lay(), h.dai]).toEqual([4, 4, undefined, 0])
})
test('Dùng hàm so sánh riêng', () => {
  const h = bo([{ ten: 'cảm', nang: 1 }, { ten: 'gãy tay', nang: 6 }, { ten: 'đau tim', nang: 10 }], (x, y) => y.nang - x.nang)
  expect(het(h).map((x) => x.ten)).toEqual(['đau tim', 'gãy tay', 'cảm'])
})
test('Thêm và lấy xen kẽ', () => {
  const h = new Heap()
  const mau = []
  let s = 3
  for (let i = 0; i < 3000; i++) {
    s = (s * 16807) % 2147483647
    if (s % 5 < 3) { h.them(s % 500); mau.push(s % 500); mau.sort((a, b) => a - b) }
    else expect(h.lay()).toBe(mau.shift())
  }
})
test('Mỗi việc chỉ tốn khoảng log n lần so sánh', () => {
  let lan = 0
  const h = new Heap((x, y) => (lan++, x - y))
  for (let i = 0; i < 20000; i++) h.them((i * 7919) % 20011)
  het(h)
  expect(lan, 'số lần so sánh').toBeLessThan(900000)
})
@@hints
- Khi nổi lên: so với cha, nhỏ hơn thì đổi chỗ, không thì dừng.
- Khi chìm xuống: trong ba vị trí i, con trái, con phải, tìm vị trí nhỏ nhất. Nếu chính là i thì dừng.
- Sau khi pop mà mảng rỗng thì phần tử vừa lấy chính là gốc, đừng đặt nó trở lại.

@@lesson ds-trung-vi | Trung vị của dòng số chảy mãi | hard | 17
@@theory
Số liệu đổ về liên tục, bất cứ lúc nào cũng phải trả lời: **trung vị** là bao nhiêu? Trung vị là số đứng giữa khi sắp xếp. Nó ít bị vài giá trị quá lớn kéo lệch như trung bình.

Mỗi lần có số mới mà sắp lại cả mảng thì chậm. Nhưng để ý: ta chỉ cần biết **hai số đứng giữa**.

Chia dữ liệu làm hai nửa, mỗi nửa một heap:

```
nửa nhỏ (lấy ra số LỚN nhất)   |   nửa lớn (lấy ra số NHỎ nhất)
        ... 3  5  7            |            8  12  20 ...
                 ↑                          ↑
```

Trung vị nằm ngay ở hai đỉnh. Quy tắc giữ cân bằng:

1. Thêm số mới vào nửa nhỏ
2. Chuyển số lớn nhất của nửa nhỏ sang nửa lớn (đảm bảo mọi số bên trái ≤ bên phải)
3. Nếu nửa lớn đông hơn thì chuyển ngược một số về

Mỗi lần thêm là vài thao tác heap, O(log n). Hỏi trung vị là O(1).
@@task
Lớp `Heap` của bài trước đã có sẵn trong file. Viết lớp `TrungVi`:

- `them(x)`: nhận thêm một số
- `giaTri()`: trung vị hiện tại. Số lượng chẵn thì lấy trung bình hai số giữa. Chưa có số nào thì trả `null`
@@starter
class Heap {
  a = []
  constructor(so = (x, y) => x - y) {
    this.so = so
  }
  get dai() {
    return this.a.length
  }
  get dinh() {
    return this.a[0]
  }
  them(x) {
    const { a, so } = this
    let i = a.push(x) - 1
    while (i > 0) {
      const cha = (i - 1) >> 1
      if (so(a[i], a[cha]) >= 0) break
      ;[a[i], a[cha]] = [a[cha], a[i]]
      i = cha
    }
  }
  lay() {
    const { a, so } = this
    const dau = a[0]
    const cuoi = a.pop()
    if (a.length) {
      a[0] = cuoi
      let i = 0
      while (true) {
        const t = 2 * i + 1
        const p = t + 1
        let nho = i
        if (t < a.length && so(a[t], a[nho]) < 0) nho = t
        if (p < a.length && so(a[p], a[nho]) < 0) nho = p
        if (nho === i) break
        ;[a[i], a[nho]] = [a[nho], a[i]]
        i = nho
      }
    }
    return dau
  }
}

class TrungVi {
  nho = new Heap((x, y) => y - x) // số lớn ra trước
  lon = new Heap() // số nhỏ ra trước

  them(x) {}
  giaTri() {}
}
@@solution
class Heap {
  a = []
  constructor(so = (x, y) => x - y) {
    this.so = so
  }
  get dai() {
    return this.a.length
  }
  get dinh() {
    return this.a[0]
  }
  them(x) {
    const { a, so } = this
    let i = a.push(x) - 1
    while (i > 0) {
      const cha = (i - 1) >> 1
      if (so(a[i], a[cha]) >= 0) break
      ;[a[i], a[cha]] = [a[cha], a[i]]
      i = cha
    }
  }
  lay() {
    const { a, so } = this
    const dau = a[0]
    const cuoi = a.pop()
    if (a.length) {
      a[0] = cuoi
      let i = 0
      while (true) {
        const t = 2 * i + 1
        const p = t + 1
        let nho = i
        if (t < a.length && so(a[t], a[nho]) < 0) nho = t
        if (p < a.length && so(a[p], a[nho]) < 0) nho = p
        if (nho === i) break
        ;[a[i], a[nho]] = [a[nho], a[i]]
        i = nho
      }
    }
    return dau
  }
}

class TrungVi {
  nho = new Heap((x, y) => y - x) // số lớn ra trước
  lon = new Heap() // số nhỏ ra trước

  them(x) {
    this.nho.them(x)
    this.lon.them(this.nho.lay())
    if (this.lon.dai > this.nho.dai) this.nho.them(this.lon.lay())
  }
  giaTri() {
    if (!this.nho.dai) return null
    return this.nho.dai > this.lon.dai ? this.nho.dinh : (this.nho.dinh + this.lon.dinh) / 2
  }
}
@@tests
test('Lẻ và chẵn', () => {
  const t = new TrungVi()
  expect(t.giaTri()).toBe(null)
  const kq = [5, 15, 1, 3].map((x) => (t.them(x), t.giaTri()))
  expect(kq).toEqual([5, 10, 5, 4])
})
test('Một số quá lớn không kéo lệch', () => {
  const t = new TrungVi()
  ;[10, 11, 12, 13, 1000000].forEach((x) => t.them(x))
  expect(t.giaTri()).toBe(12)
})
test('Khớp với cách sắp xếp lại', () => {
  const t = new TrungVi()
  const a = []
  let s = 9
  for (let i = 0; i < 600; i++) {
    s = (s * 16807) % 2147483647
    const x = (s % 200) - 100
    t.them(x)
    a.push(x)
    a.sort((p, q) => p - q)
    const g = a.length >> 1
    expect(t.giaTri()).toBe(a.length % 2 ? a[g] : (a[g - 1] + a[g]) / 2)
  }
})
test('Nhanh với 100.000 số', () => {
  const t = new TrungVi()
  const bat = performance.now()
  for (let i = 0; i < 100000; i++) { t.them((i * 7919) % 100003); t.giaTri() }
  expect(performance.now() - bat, 'thời gian (ms)').toBeLessThan(1500)
})
@@hints
- Luôn cho số mới đi qua nửa nhỏ trước rồi chuyển đỉnh sang nửa lớn. Khỏi phải so sánh gì.
- Quy ước: nửa nhỏ bằng hoặc hơn nửa lớn đúng một phần tử.
- Số lượng lẻ thì trung vị là đỉnh của nửa nhỏ.

@@lesson ds-bang-bam | Bên trong Map có gì | medium | 15
@@theory
`map.get('an')` tìm được ngay trong một triệu khóa. Bằng cách nào?

Ý tưởng: biến khóa thành **một con số**, dùng số đó làm chỉ số trong mảng. Hàm biến đổi gọi là **hàm băm**:

```js
let h = 0
for (const c of khoa) h = (h * 31 + c.codePointAt(0)) >>> 0
const o = h % soO
```

Hai khóa khác nhau có thể rơi vào cùng một ô, gọi là **va chạm**. Cách xử lý dễ nhất: mỗi ô là một danh sách nhỏ các cặp `[khóa, giá trị]`, tìm trong đó.

Muốn giữ O(1) thì các danh sách phải ngắn. Khi số phần tử vượt khoảng 3/4 số ô, ta **gấp đôi** số ô và băm lại tất cả.

Đây cũng là lý do object làm khóa cần cẩn thận: `Map` so khóa bằng **chính object đó**, không phải bằng nội dung.
@@task
Viết lớp `BangBam` cho khóa là chuỗi, không dùng `Map`, `Set` hay object thường làm bảng:

- `dat(khoa, gia)`: có rồi thì ghi đè
- `lay(khoa)`: không có thì `undefined`
- `xoa(khoa)`: trả `true` nếu có và đã xóa
- `dai`: số khóa
- `o`: mảng các ô, bắt đầu với 8 ô, tự gấp đôi khi `dai` vượt 3/4 số ô
@@starter
class BangBam {
  o = Array.from({ length: 8 }, () => [])
  dai = 0

  viTri(khoa) {
    let h = 0
    for (const c of khoa) h = (h * 31 + c.codePointAt(0)) >>> 0
    return h % this.o.length
  }
  dat(khoa, gia) {}
  lay(khoa) {}
  xoa(khoa) {}
}
@@solution
class BangBam {
  o = Array.from({ length: 8 }, () => [])
  dai = 0

  viTri(khoa) {
    let h = 0
    for (const c of khoa) h = (h * 31 + c.codePointAt(0)) >>> 0
    return h % this.o.length
  }
  dat(khoa, gia) {
    const cap = this.o[this.viTri(khoa)].find((c) => c[0] === khoa)
    if (cap) {
      cap[1] = gia
      return
    }
    this.o[this.viTri(khoa)].push([khoa, gia])
    this.dai++
    if (this.dai > this.o.length * 0.75) this.noi()
  }
  lay(khoa) {
    return this.o[this.viTri(khoa)].find((c) => c[0] === khoa)?.[1]
  }
  xoa(khoa) {
    const o = this.o[this.viTri(khoa)]
    const i = o.findIndex((c) => c[0] === khoa)
    if (i < 0) return false
    o.splice(i, 1)
    this.dai--
    return true
  }
  noi() {
    const cu = this.o.flat()
    this.o = Array.from({ length: this.o.length * 2 }, () => [])
    for (const c of cu) this.o[this.viTri(c[0])].push(c)
  }
}
@@tests
test('Đặt, lấy, ghi đè', () => {
  const b = new BangBam()
  b.dat('an', 1)
  b.dat('bình', 2)
  b.dat('an', 3)
  expect([b.lay('an'), b.lay('bình'), b.lay('chi'), b.dai]).toEqual([3, 2, undefined, 2])
})
test('Xóa', () => {
  const b = new BangBam()
  b.dat('an', 1)
  expect([b.xoa('an'), b.xoa('an'), b.lay('an'), b.dai]).toEqual([true, false, undefined, 0])
})
test('Khóa va chạm vẫn phân biệt được', () => {
  // 'Aa' và 'BB' có cùng giá trị băm
  const b = new BangBam()
  b.dat('Aa', 1)
  b.dat('BB', 2)
  expect([b.lay('Aa'), b.lay('BB')]).toEqual([1, 2])
  b.xoa('Aa')
  expect(b.lay('BB')).toBe(2)
})
test('Giá trị 0, null và khóa đặc biệt', () => {
  const b = new BangBam()
  b.dat('khong', 0)
  b.dat('constructor', 'x')
  b.dat('', null)
  expect([b.lay('khong'), b.lay('constructor'), b.lay(''), b.lay('toString')]).toEqual([0, 'x', null, undefined])
})
test('Gấp đôi số ô khi đầy 3/4', () => {
  const b = new BangBam()
  for (let i = 0; i < 6; i++) b.dat('k' + i, i)
  expect(b.o).toHaveLength(8)
  b.dat('k6', 6)
  expect(b.o).toHaveLength(16)
  expect(b.lay('k3')).toBe(3)
})
test('Các ô luôn ngắn dù có 20.000 khóa', () => {
  const b = new BangBam()
  for (let i = 0; i < 20000; i++) b.dat('nguoi' + i, i)
  expect(b.lay('nguoi19999')).toBe(19999)
  expect(Math.max(...b.o.map((x) => x.length)), 'ô dài nhất').toBeLessThan(15)
})
@@hints
- Mỗi ô là mảng các cặp [khóa, giá trị]. Luôn so khóa thật, đừng tin mỗi giá trị băm.
- Khi nới rộng, số ô đổi nên vị trí của mọi khóa cũng đổi, phải băm lại hết.
- lay dùng find rồi ?.[1] để trả undefined khi không có.

@@quiz ds-q6 | Kiểm tra nhanh: heap và bảng băm
? Heap nhỏ nhất đảm bảo điều gì?
- Mảng luôn được sắp xếp
+ Cha không lớn hơn con
- Con trái nhỏ hơn con phải
- Mọi tầng đều đầy
> Chỉ gốc là chắc chắn nhỏ nhất. Các phần tử còn lại không theo thứ tự hoàn toàn.
? Muốn giữ 10 số lớn nhất của một dòng dữ liệu vô hạn thì dùng gì?
- Sắp xếp toàn bộ mỗi lần
+ Heap nhỏ nhất có 10 phần tử
- Heap lớn nhất chứa mọi số
- Ngăn xếp
> Số mới lớn hơn đỉnh thì thay đỉnh. Đỉnh luôn là số bé nhất trong 10 số đang giữ.
? Vì sao bảng băm phải nới rộng?
- Để tiết kiệm bộ nhớ
+ Để mỗi ô ngắn, tra cứu vẫn gần O(1)
- Để giữ thứ tự khóa
- Vì mảng JavaScript có giới hạn
> Không nới thì mỗi ô dài dần và tra cứu thành O(n).
? new Map().set({ a: 1 }, 'x').get({ a: 1 }) trả về gì?
- 'x'
- null
+ undefined
- Báo lỗi
> Hai object khác nhau dù nội dung giống nhau. Map so bằng chính object đó.
