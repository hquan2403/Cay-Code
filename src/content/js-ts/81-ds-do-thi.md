@@unit ds-7 | dsa | Đồ thị và tối ưu | Đồ thị | js
@@summary
Bạn bè trên mạng xã hội, đường phố, trang web trỏ tới nhau, gói npm phụ thuộc nhau. Cứ có "cái này nối với cái kia" là có đồ thị. Ba thuật toán trong chương này giải được phần lớn các bài bạn sẽ gặp.
@@goals
- Lưu đồ thị bằng danh sách kề
- Chọn BFS hay Dijkstra tùy theo mỗi bước có giá bằng nhau không
- Gộp nhóm nhanh bằng union-find
@@guide
- Bước khó nhất là nhìn ra đồ thị. Hãy hỏi: đỉnh là gì, khi nào hai đỉnh nối với nhau?
- Đánh dấu đã thăm ngay khi cho vào hàng đợi, không chờ tới lúc lấy ra.
- Xem đường đi chạy từng bước ở dự án Tìm đường trong mê cung cuối chặng.
@@project
Vẽ đồ thị phụ thuộc giữa các file trong dự án của bạn, rồi tìm xem có vòng import nào không.
@@docs
- VisuAlgo: Graph Traversal | https://visualgo.net/en/dfsbfs
- cp-algorithms: Dijkstra | https://cp-algorithms.com/graph/dijkstra.html
- cp-algorithms: Disjoint Set Union | https://cp-algorithms.com/data_structures/disjoint_set_union.html

@@lesson ds-quen-biet | Quen nhau qua mấy người? | medium | 13
@@theory
Mạng xã hội hiện "Bạn của bạn". Từ An tới Giang phải qua ít nhất mấy lần quen biết?

Đồ thị lưu bằng **danh sách kề**: mỗi người kèm danh sách người quen.

```js
const quen = {
  An: ['Bình', 'Chi'],
  Bình: ['An', 'Dũng'],
  Chi: ['An', 'Dũng'],
  Dũng: ['Bình', 'Chi', 'Giang'],
  Giang: ['Dũng'],
}
```

**BFS** loang ra như sóng nước: trước hết những người cách 1 bước, rồi 2 bước, rồi 3. Lần **đầu tiên** chạm tới đích chắc chắn là đường ngắn nhất.

Muốn biết cả đường đi chứ không chỉ số bước: với mỗi người, nhớ **mình được tới từ ai**. Tới đích rồi thì lần ngược về.

```
Giang ← Dũng ← Bình ← An
```

`Map` lưu "tới từ ai" kiêm luôn việc đánh dấu đã thăm.
@@task
Viết `duongQuen(quen, tu, den)` trả về mảng tên từ `tu` tới `den` theo đường ngắn nhất.

- Có nhiều đường cùng độ dài thì trả đường nào cũng được
- `tu` bằng `den` thì trả `[tu]`
- Không có đường, hoặc không có tên trong danh sách, thì trả `null`
@@starter
const quen = {
  An: ['Bình', 'Chi'],
  Bình: ['An', 'Dũng'],
  Chi: ['An', 'Dũng'],
  Dũng: ['Bình', 'Chi', 'Giang'],
  Giang: ['Dũng'],
}

function duongQuen(quen, tu, den) {
  // Đi sâu một mạch: tới được nhưng chưa chắc ngắn nhất
  const di = (nguoi, daQua) => {
    if (nguoi === den) return daQua
    for (const n of quen[nguoi] ?? []) if (!daQua.includes(n)) {
      const kq = di(n, [...daQua, n])
      if (kq) return kq
    }
    return null
  }
  return di(tu, [tu])
}

console.log(duongQuen(quen, 'An', 'Giang'))
@@solution
const quen = {
  An: ['Bình', 'Chi'],
  Bình: ['An', 'Dũng'],
  Chi: ['An', 'Dũng'],
  Dũng: ['Bình', 'Chi', 'Giang'],
  Giang: ['Dũng'],
}

function duongQuen(quen, tu, den) {
  if (!quen[tu] || !quen[den]) return null
  const toiTu = new Map([[tu, null]])
  const hang = [tu]
  for (let i = 0; i < hang.length; i++) {
    const nguoi = hang[i]
    if (nguoi === den) {
      const duong = []
      for (let n = den; n !== null; n = toiTu.get(n)) duong.push(n)
      return duong.reverse()
    }
    for (const n of quen[nguoi]) if (!toiTu.has(n)) {
      toiTu.set(n, nguoi)
      hang.push(n)
    }
  }
  return null
}

console.log(duongQuen(quen, 'An', 'Giang'))
@@tests
const q = { An: ['Bình', 'Chi'], Bình: ['An', 'Dũng'], Chi: ['An', 'Dũng'], Dũng: ['Bình', 'Chi', 'Giang'], Giang: ['Dũng'], Lan: ['Mai'], Mai: ['Lan'] }
test('Đường ngắn nhất', () => {
  const d = duongQuen(q, 'An', 'Giang')
  expect(d).toHaveLength(4)
  expect([d[0], d[2], d[3]]).toEqual(['An', 'Dũng', 'Giang'])
})
test('Không chọn đường vòng', () => {
  const v = { a: ['b', 'e'], b: ['a', 'c'], c: ['b', 'd'], d: ['c', 'e'], e: ['a', 'd'] }
  expect(duongQuen(v, 'a', 'd')).toEqual(['a', 'e', 'd'])
})
test('Chính mình, không có đường, không có tên', () => {
  expect(duongQuen(q, 'An', 'An')).toEqual(['An'])
  expect(duongQuen(q, 'An', 'Lan')).toBe(null)
  expect(duongQuen(q, 'An', 'Zorro')).toBe(null)
})
test('Mạng 40.000 người', () => {
  const n = 40000
  const g = {}
  for (let i = 0; i < n; i++) g[i] = [String((i + 1) % n), String((i + n - 1) % n), String((i * 7) % n)]
  const t = performance.now()
  expect(duongQuen(g, '0', '20000')[0]).toBe('0')
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(800)
})
@@hints
- Dùng một mảng làm hàng đợi và một con số chỉ vị trí đang xét, khỏi cần shift.
- Map tới từ ai: người đầu tiên có giá trị null.
- Lần ngược từ đích về đầu rồi reverse.

@@lesson ds-dijkstra | Đường nhanh nhất, không phải ít ngã rẽ nhất | hard | 20
@@theory
Đường qua hai đoạn 5 phút nhanh hơn một đoạn 30 phút. Khi mỗi bước có **giá khác nhau**, BFS không còn đúng.

**Dijkstra** luôn mở rộng từ nơi **gần nhất chưa chốt**:

1. Điểm xuất phát có khoảng cách 0, các nơi khác là vô cùng
2. Lấy ra nơi có khoảng cách nhỏ nhất, chốt nó
3. Với mỗi nơi kề: nếu đi qua đây mà ngắn hơn thì cập nhật
4. Lặp lại tới khi chốt được đích

Vì sao chốt được luôn? Mọi đường khác tới đó đều phải đi qua một nơi **xa hơn**, mà giá đường không âm, nên không thể ngắn hơn. Có đường giá âm thì lập luận này sụp, phải dùng thuật toán khác.

"Lấy ra nơi gần nhất" chính là việc của heap. Khi cập nhật, cứ thêm một bản ghi mới vào heap. Lúc lấy ra mà thấy bản ghi **cũ** (lớn hơn khoảng cách đang biết) thì bỏ qua.

Google Maps cũng dựa trên ý này, cộng thêm rất nhiều mẹo tính trước.
@@task
Lớp `Heap` đã có sẵn. Bản đồ có dạng `{ A: { B: 5, C: 2 }, ... }`, đường một chiều, giá không âm.

Viết `nhanhNhat(banDo, tu, den)` trả về `{ phut, duong }`, trong đó `duong` là mảng tên các nơi đi qua. Không tới được thì trả `null`.
@@starter
class Heap {
  a = []
  constructor(so = (x, y) => x - y) {
    this.so = so
  }
  get dai() {
    return this.a.length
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

const banDo = {
  Nhà: { Chợ: 5, Cầu: 2 },
  Cầu: { Chợ: 1, Trường: 9 },
  Chợ: { Trường: 4 },
  Trường: {},
}

function nhanhNhat(banDo, tu, den) {}

console.log(nhanhNhat(banDo, 'Nhà', 'Trường'))
@@solution
class Heap {
  a = []
  constructor(so = (x, y) => x - y) {
    this.so = so
  }
  get dai() {
    return this.a.length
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

const banDo = {
  Nhà: { Chợ: 5, Cầu: 2 },
  Cầu: { Chợ: 1, Trường: 9 },
  Chợ: { Trường: 4 },
  Trường: {},
}

function nhanhNhat(banDo, tu, den) {
  const xa = new Map([[tu, 0]])
  const toiTu = new Map()
  const heap = new Heap((x, y) => x[0] - y[0])
  heap.them([0, tu])
  while (heap.dai) {
    const [phut, noi] = heap.lay()
    if (phut > xa.get(noi)) continue // bản ghi cũ
    if (noi === den) {
      const duong = []
      for (let n = den; n !== undefined; n = toiTu.get(n)) duong.push(n)
      return { phut, duong: duong.reverse() }
    }
    for (const [ke, gia] of Object.entries(banDo[noi] ?? {})) {
      const moi = phut + gia
      if (moi < (xa.get(ke) ?? Infinity)) {
        xa.set(ke, moi)
        toiTu.set(ke, noi)
        heap.them([moi, ke])
      }
    }
  }
  return null
}

console.log(nhanhNhat(banDo, 'Nhà', 'Trường'))
@@tests
const bd = { A: { B: 5, C: 2 }, C: { B: 1, D: 9 }, B: { D: 4 }, D: {} }
test('Đi vòng mà nhanh hơn', () => {
  expect(nhanhNhat(bd, 'A', 'D')).toEqual({ phut: 7, duong: ['A', 'C', 'B', 'D'] })
})
test('Đường một chiều', () => {
  expect(nhanhNhat(bd, 'D', 'A')).toBe(null)
})
test('Đứng yên', () => {
  expect(nhanhNhat(bd, 'B', 'B')).toEqual({ phut: 0, duong: ['B'] })
})
test('Có đường giá 0 và có vòng', () => {
  expect(nhanhNhat({ A: { B: 0 }, B: { A: 0, C: 3 }, C: {} }, 'A', 'C')).toEqual({ phut: 3, duong: ['A', 'B', 'C'] })
})
test('Khớp với cách thử lặp đi lặp lại', () => {
  let s = 21
  const rd = () => (s = (s * 16807) % 2147483647)
  for (let lan = 0; lan < 40; lan++) {
    const n = 3 + (rd() % 5)
    const g = Object.fromEntries(Array.from({ length: n }, (_, i) => ['n' + i, {}]))
    for (let i = 0; i < n * 2; i++) g['n' + (rd() % n)]['n' + (rd() % n)] = rd() % 10
    const d = Object.fromEntries(Object.keys(g).map((k) => [k, k === 'n0' ? 0 : Infinity]))
    for (let i = 0; i < n; i++) for (const a in g) for (const b in g[a]) d[b] = Math.min(d[b], d[a] + g[a][b])
    const kq = nhanhNhat(g, 'n0', 'n1')
    expect(kq?.phut ?? Infinity, JSON.stringify(g)).toBe(d.n1)
    if (kq) expect(kq.duong.slice(1).reduce((t, x, i) => t + g[kq.duong[i]][x], 0)).toBe(kq.phut)
  }
})
test('Lưới 150 x 150', () => {
  const g = {}
  const N = 150
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (g[y * N + x] = {})
    if (x + 1 < N) o[y * N + x + 1] = 1 + ((x * y) % 7)
    if (y + 1 < N) o[(y + 1) * N + x] = 1 + ((x + y) % 5)
  }
  const t = performance.now()
  expect(nhanhNhat(g, '0', String(N * N - 1)).duong).toHaveLength(2 * N - 1)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(1200)
})
@@hints
- Heap giữ các cặp [số phút, nơi], so theo số phút.
- Chỉ trả kết quả khi LẤY đích ra khỏi heap, không phải khi vừa nhìn thấy nó.
- Bỏ qua bản ghi có số phút lớn hơn giá trị trong Map xa.

@@lesson ds-hop-nhat | Hai máy này có cùng mạng không? | medium | 15
@@theory
Nối dần từng cặp máy bằng dây mạng. Bất cứ lúc nào cũng có thể bị hỏi: máy A và máy B đã thông nhau chưa? Còn mấy cụm rời nhau?

Chạy BFS lại từ đầu sau mỗi câu hỏi thì phí. **Union-find** trả lời gần như ngay lập tức.

Mỗi cụm có một **trưởng nhóm**. Mỗi máy nhớ `cha` của mình, trưởng nhóm thì có cha là chính nó.

- `tim(x)`: đi theo cha tới khi gặp trưởng nhóm
- `noi(a, b)`: tìm hai trưởng nhóm. Khác nhau thì cho một người làm cha người kia

Hai mẹo để không bị thành đường thẳng dài:

1. **Nén đường**: khi tìm, cho các nút đi qua trỏ thẳng lên cao hơn
2. **Gộp theo cỡ**: nhóm nhỏ nhập vào nhóm lớn

Có cả hai thì mỗi việc gần như O(1). Nối hai máy **đã cùng nhóm** nghĩa là vừa tạo ra một vòng, và đó cũng là cách phát hiện vòng trong đồ thị.
@@task
Viết lớp `Mang` cho `n` máy đánh số từ `0` tới `n - 1`:

- `noi(a, b)`: nối hai máy. Trả `true` nếu chúng vừa được gộp, `false` nếu vốn đã thông nhau
- `thong(a, b)`: hai máy có thông nhau không
- `cum`: số cụm rời nhau hiện có
- `coCua(a)`: cụm của máy `a` có bao nhiêu máy
@@starter
class Mang {
  constructor(n) {
    this.cha = Array.from({ length: n }, (_, i) => i)
    this.co = new Array(n).fill(1)
    this.cum = n
  }
  tim(x) {}
  noi(a, b) {}
  thong(a, b) {}
  coCua(a) {}
}
@@solution
class Mang {
  constructor(n) {
    this.cha = Array.from({ length: n }, (_, i) => i)
    this.co = new Array(n).fill(1)
    this.cum = n
  }
  tim(x) {
    while (this.cha[x] !== x) {
      this.cha[x] = this.cha[this.cha[x]]
      x = this.cha[x]
    }
    return x
  }
  noi(a, b) {
    a = this.tim(a)
    b = this.tim(b)
    if (a === b) return false
    if (this.co[a] < this.co[b]) [a, b] = [b, a]
    this.cha[b] = a
    this.co[a] += this.co[b]
    this.cum--
    return true
  }
  thong(a, b) {
    return this.tim(a) === this.tim(b)
  }
  coCua(a) {
    return this.co[this.tim(a)]
  }
}
@@tests
test('Nối và hỏi', () => {
  const m = new Mang(5)
  expect(m.cum).toBe(5)
  expect([m.noi(0, 1), m.noi(3, 4), m.thong(0, 1), m.thong(1, 3)]).toEqual([true, true, true, false])
  expect(m.cum).toBe(3)
})
test('Thông nhau qua máy trung gian', () => {
  const m = new Mang(4)
  m.noi(0, 1)
  m.noi(2, 3)
  m.noi(1, 2)
  expect([m.thong(0, 3), m.coCua(3), m.cum]).toEqual([true, 4, 1])
})
test('Nối thừa là tạo vòng', () => {
  const m = new Mang(3)
  m.noi(0, 1)
  m.noi(1, 2)
  expect(m.noi(0, 2)).toBe(false)
  expect(m.cum).toBe(1)
})
test('Máy đứng một mình', () => {
  const m = new Mang(2)
  expect([m.coCua(0), m.thong(0, 0), m.thong(0, 1)]).toEqual([1, true, false])
})
test('200.000 máy nối thành một hàng', () => {
  const n = 200000
  const m = new Mang(n)
  const t = performance.now()
  for (let i = 1; i < n; i++) m.noi(i, i - 1)
  let dem = 0
  for (let i = 0; i < n; i++) if (m.thong(i, 0)) dem++
  expect(dem).toBe(n)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(800)
})
@@hints
- tim(x) lặp tới khi cha của x là chính nó.
- Nén đường bằng một dòng: this.cha[x] = this.cha[this.cha[x]]
- Luôn nối trưởng nhóm với trưởng nhóm, đừng nối thẳng a với b.

@@quiz ds-q7 | Kiểm tra nhanh: đồ thị
? Tìm số bước ít nhất trong mê cung, mỗi bước như nhau. Dùng gì?
+ BFS
- DFS
- Dijkstra với heap
- Union-find
> Dijkstra cũng ra kết quả đúng, nhưng BFS đơn giản và nhanh hơn khi mọi bước bằng giá.
? Dijkstra sai khi nào?
- Khi đồ thị có vòng
- Khi có đường một chiều
+ Khi có đường mang giá âm
- Khi có hơn 1.000 đỉnh
> Nơi đã chốt có thể còn ngắn hơn nữa nhờ đường giá âm.
? Vì sao nên đánh dấu đã thăm lúc cho vào hàng đợi?
- Để tiết kiệm một dòng code
+ Để một đỉnh không vào hàng đợi nhiều lần
- Vì hàng đợi không cho trùng
- Để đi theo thứ tự chữ cái
> Nếu chờ tới lúc lấy ra, một đỉnh có thể được nhiều hàng xóm thêm vào cùng lúc.
? Bài nào hợp với union-find?
- Tìm đường ngắn nhất
- Liệt kê mọi đường đi
+ Đếm số cụm khi các đường nối được thêm dần
- Sắp xếp thứ tự học các môn
> Union-find chỉ trả lời cùng nhóm hay không, không cho biết đường đi.
