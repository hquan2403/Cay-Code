@@unit ds-5 | dsa | Cấu trúc dữ liệu | Cây | js
@@summary
Thư mục trong máy, DOM của trang web, menu nhiều cấp, bình luận trả lời nhau: tất cả đều là cây. Hầu hết bài về cây giải được bằng một câu hỏi: nếu hai cây con đã trả lời xong, mình ghép thế nào?
@@goals
- Đi hết cây theo chiều sâu và theo từng tầng
- Viết đệ quy mà mỗi lần gọi trả về đúng thứ cần
- Hiểu cây tìm kiếm và khi nào nó bị chậm
@@guide
- Mỗi nút có dạng { gia, trai, phai }, không có con thì là null.
- Với đệ quy, đừng cố lần theo từng bước. Tin rằng hàm đã đúng cho cây con, rồi chỉ viết phần ghép.
- Trường hợp đáy luôn là cây rỗng, không phải nút lá.
@@project
Viết hàm in cây thư mục giống lệnh tree của Linux cho một object lồng nhau.
@@docs
- VisuAlgo: Binary Search Tree | https://visualgo.net/en/bst
- MDN: Recursion | https://developer.mozilla.org/en-US/docs/Glossary/Recursion
- USACO Guide: Introduction to Trees | https://usaco.guide/silver/intro-tree

@@lesson ds-tung-tang | Đi theo từng tầng | easy | 11
@@theory
Cây được tạo từ các nút:

```js
//        8
//      /   \
//     3     10
//    / \      \
//   1   6      14
const cay = {
  gia: 8,
  trai: { gia: 3, trai: { gia: 1, trai: null, phai: null }, phai: { gia: 6, trai: null, phai: null } },
  phai: { gia: 10, trai: null, phai: { gia: 14, trai: null, phai: null } },
}
```

Có hai kiểu đi:

- **Theo chiều sâu (DFS)**: đi hết nhánh trái rồi mới sang phải. Viết bằng đệ quy, dùng ngăn xếp gọi hàm.
- **Theo chiều rộng (BFS)**: đi hết tầng này mới xuống tầng sau. Dùng hàng đợi.

Muốn biết ranh giới giữa các tầng, xử lý **cả tầng một lúc**: giữ mảng các nút của tầng hiện tại, rồi tạo mảng nút của tầng kế tiếp. Không cần `shift`.
@@task
Viết `tungTang(cay)` trả về mảng các tầng, mỗi tầng là mảng giá trị từ trái sang phải. Cây rỗng trả `[]`.

Cây ở trên cho `[[8], [3, 10], [1, 6, 14]]`.
@@starter
const la = (gia) => ({ gia, trai: null, phai: null })
const cay = { gia: 8, trai: { gia: 3, trai: la(1), phai: la(6) }, phai: { gia: 10, trai: null, phai: la(14) } }

function tungTang(cay) {
  const kq = []
  let tang = cay ? [cay] : []
  // Còn nút thì còn đi
  return kq
}

console.log(tungTang(cay))
@@solution
const la = (gia) => ({ gia, trai: null, phai: null })
const cay = { gia: 8, trai: { gia: 3, trai: la(1), phai: la(6) }, phai: { gia: 10, trai: null, phai: la(14) } }

function tungTang(cay) {
  const kq = []
  let tang = cay ? [cay] : []
  while (tang.length) {
    kq.push(tang.map((n) => n.gia))
    tang = tang.flatMap((n) => [n.trai, n.phai]).filter(Boolean)
  }
  return kq
}

console.log(tungTang(cay))
@@tests
const n = (gia, trai = null, phai = null) => ({ gia, trai, phai })
test('Ví dụ trong đề', () => {
  expect(tungTang(n(8, n(3, n(1), n(6)), n(10, null, n(14))))).toEqual([[8], [3, 10], [1, 6, 14]])
})
test('Cây rỗng và một nút', () => {
  expect(tungTang(null)).toEqual([])
  expect(tungTang(n(5))).toEqual([[5]])
})
test('Giá trị 0 không bị bỏ qua', () => {
  expect(tungTang(n(0, n(0)))).toEqual([[0], [0]])
})
test('Cây lệch sâu 20.000 tầng không tràn ngăn xếp', () => {
  let c = null
  for (let i = 0; i < 20000; i++) c = n(i, c)
  expect(tungTang(c)).toHaveLength(20000)
})
@@hints
- Vòng while chạy khi tang còn nút.
- Trong mỗi vòng: ghi giá trị của cả tầng, rồi thay tang bằng mảng con của mọi nút.
- flatMap lấy con trái và phải, filter(Boolean) bỏ các null.

@@lesson ds-can-bang | Cây có cân bằng không? | medium | 13
@@theory
**Chiều cao** của cây là số tầng. Viết bằng đệ quy chỉ một dòng:

```js
const cao = (n) => (n ? 1 + Math.max(cao(n.trai), cao(n.phai)) : 0)
```

Đọc là: cây rỗng cao 0, còn lại thì cao hơn cây con cao nhất một tầng.

Cây **cân bằng** khi tại **mọi** nút, hai cây con lệch nhau nhiều nhất một tầng.

Viết theo định nghĩa: tại mỗi nút gọi `cao` hai lần rồi đi xuống. Mỗi lần gọi `cao` lại đi hết cây con, nên cây lệch thì thành O(n²).

Cách tốt hơn: để **một lần đi** trả về cả hai thông tin. Hàm trả về chiều cao nếu cân bằng, và trả `-1` nếu đã phát hiện lệch. Nút cha thấy `-1` thì trả `-1` ngay.

Mẹo "một lần đi, trả về nhiều hơn thứ được hỏi" dùng được cho rất nhiều bài về cây.
@@task
Viết `canBang(cay)` trả `true` hoặc `false`. Cây rỗng là cân bằng. Mỗi nút chỉ được thăm một lần.
@@starter
const cao = (n) => (n ? 1 + Math.max(cao(n.trai), cao(n.phai)) : 0)

function canBang(cay) {
  return Math.abs(cao(cay.trai) - cao(cay.phai)) <= 1
}
@@solution
function canBang(cay) {
  // Chiều cao, hoặc -1 nếu có chỗ lệch
  const do_ = (n) => {
    if (!n) return 0
    const t = do_(n.trai)
    if (t < 0) return -1
    const p = do_(n.phai)
    if (p < 0 || Math.abs(t - p) > 1) return -1
    return 1 + Math.max(t, p)
  }
  return do_(cay) >= 0
}
@@tests
const n = (gia, trai = null, phai = null) => ({ gia, trai, phai })
test('Cây cân bằng', () => {
  expect(canBang(null)).toBe(true)
  expect(canBang(n(1, n(2), n(3, n(4))))).toBe(true)
})
test('Lệch ngay ở gốc', () => {
  expect(canBang(n(1, n(2, n(3))))).toBe(false)
})
test('Gốc cân nhưng bên trong lệch', () => {
  const lech = n(2, n(3, n(4)))
  expect(canBang(n(1, lech, n(5, null, n(6, null, n(7)))))).toBe(false)
})
test('Mỗi nút chỉ thăm một lần', () => {
  let doc = 0
  const theoDoi = (x) => x && ({ gia: x.gia, get trai() { doc++; return x.trai }, get phai() { return x.phai } })
  const xay = (s) => (s ? theoDoi({ gia: s, trai: xay(s - 1), phai: xay(s - 1) }) : null)
  expect(canBang(xay(10))).toBe(true)
  expect(doc, 'số lần đọc nút').toBeLessThan(2500)
})
@@hints
- Kiểm tra ở gốc là chưa đủ, phải đúng ở mọi nút.
- Viết hàm con trả về chiều cao, dùng -1 làm tín hiệu "có chỗ lệch".
- Thấy cây con trả -1 thì trả -1 luôn, không cần tính tiếp.

@@lesson ds-cay-tim | Cây tìm kiếm | medium | 17
@@theory
**Cây tìm kiếm nhị phân** thêm một luật: mọi giá trị ở cây con trái nhỏ hơn nút, mọi giá trị ở cây con phải lớn hơn.

Tìm một giá trị: nhỏ hơn thì rẽ trái, lớn hơn thì rẽ phải. Mỗi bước bỏ được cả một nhánh. Đi theo thứ tự trái, nút, phải thì ra dãy tăng dần.

Lỗi kinh điển khi **kiểm tra** cây có đúng luật không là chỉ so với con trực tiếp:

```
      5
     / \
    1   7
       / \
      3   9      ← 3 nhỏ hơn 7, nhưng lại nằm bên phải số 5
```

Cách đúng: mang theo **khoảng cho phép** khi đi xuống. Rẽ trái thì cận trên co lại, rẽ phải thì cận dưới tăng lên.

Thêm lần lượt 1, 2, 3, 4... thì cây thành một đường thẳng và tìm kiếm chậm như danh sách. Thư viện thật dùng cây **tự cân bằng**, như cây đỏ đen, hoặc B-tree trong index của database.
@@task
Viết ba hàm. Nút có dạng `{ gia, trai, phai }`.

- `them(cay, x)`: trả về cây sau khi thêm `x`. Có rồi thì giữ nguyên. Cây rỗng là `null`
- `dungLuat(cay)`: cây có đúng luật cây tìm kiếm không. Hai giá trị bằng nhau là sai luật
- `nhoThu(cay, k)`: giá trị nhỏ thứ `k` (đếm từ 1), không có thì trả `undefined`
@@starter
function them(cay, x) {
  if (!cay) return { gia: x, trai: null, phai: null }
}

function dungLuat(cay) {
  if (!cay) return true
  if (cay.trai && cay.trai.gia >= cay.gia) return false
  if (cay.phai && cay.phai.gia <= cay.gia) return false
  return dungLuat(cay.trai) && dungLuat(cay.phai)
}

function nhoThu(cay, k) {}
@@solution
function them(cay, x) {
  if (!cay) return { gia: x, trai: null, phai: null }
  if (x < cay.gia) cay.trai = them(cay.trai, x)
  else if (x > cay.gia) cay.phai = them(cay.phai, x)
  return cay
}

function dungLuat(cay, duoi = -Infinity, tren = Infinity) {
  if (!cay) return true
  if (cay.gia <= duoi || cay.gia >= tren) return false
  return dungLuat(cay.trai, duoi, cay.gia) && dungLuat(cay.phai, cay.gia, tren)
}

function nhoThu(cay, k) {
  const cho = []
  let n = cay
  while (n || cho.length) {
    while (n) {
      cho.push(n)
      n = n.trai
    }
    n = cho.pop()
    if (--k === 0) return n.gia
    n = n.phai
  }
}
@@tests
const n = (gia, trai = null, phai = null) => ({ gia, trai, phai })
const trong = (c) => (c ? [...trong(c.trai), c.gia, ...trong(c.phai)] : [])
const xay = (a) => a.reduce((c, x) => them(c, x), null)
test('Thêm giữ đúng luật', () => {
  const c = xay([5, 2, 8, 1, 9, 3])
  expect(trong(c)).toEqual([1, 2, 3, 5, 8, 9])
  expect([c.gia, c.trai.gia, c.phai.phai.gia]).toEqual([5, 2, 9])
})
test('Thêm giá trị đã có thì không đổi gì', () => {
  expect(trong(xay([2, 1, 2, 1]))).toEqual([1, 2])
})
test('Phát hiện nút sai ở tầng sâu', () => {
  expect(dungLuat(n(5, n(1), n(7, n(3), n(9))))).toBe(false)
  expect(dungLuat(n(5, n(1), n(7, n(6), n(9))))).toBe(true)
  expect(dungLuat(n(2, n(2)))).toBe(false)
  expect(dungLuat(null)).toBe(true)
})
test('Nhỏ thứ k', () => {
  const c = xay([5, 2, 8, 1, 9, 3])
  expect([1, 2, 3, 4, 5, 6, 7].map((k) => nhoThu(c, k))).toEqual([1, 2, 3, 5, 8, 9, undefined])
})
test('nhoThu dừng sớm, không đi hết cây', () => {
  let doc = 0
  const boc = (x) => x && { get gia() { doc++; return x.gia }, trai: boc(x.trai), phai: boc(x.phai) }
  const deu = (a, b) => { if (a > b) return null; const g = (a + b) >> 1; return n(g, deu(a, g - 1), deu(g + 1, b)) }
  expect(nhoThu(boc(deu(1, 1000)), 3)).toBe(3)
  expect(doc, 'số lần đọc giá trị').toBeLessThan(50)
})
@@hints
- them gọi chính nó cho nhánh cần rẽ, rồi gán kết quả lại vào nhánh đó.
- dungLuat nhận thêm hai tham số: cận dưới và cận trên, ban đầu là âm và dương vô cùng.
- nhoThu: đi hết về bên trái, lấy ra một nút là đếm một, rồi sang phải. Dùng ngăn xếp nên dừng được giữa chừng.

@@quiz ds-q5 | Kiểm tra nhanh: cây
? Đi cây tìm kiếm theo thứ tự nào thì ra dãy tăng dần?
- Nút, trái, phải
+ Trái, nút, phải
- Trái, phải, nút
- Từng tầng
> Mọi thứ bên trái nhỏ hơn nút, mọi thứ bên phải lớn hơn.
? Tìm trong cây tìm kiếm cân bằng có n nút mất bao nhiêu?
- O(1)
+ O(log n)
- O(n)
- O(n log n)
> Chiều cao của cây cân bằng khoảng log₂ n.
? Thêm lần lượt 1, 2, 3, ..., n vào cây tìm kiếm thường thì sao?
- Cây tự cân bằng
- Báo lỗi
+ Thành một đường thẳng, tìm kiếm là O(n)
- Cây có hai tầng
> Vì vậy các thư viện dùng cây tự cân bằng.
? Đi theo từng tầng cần cấu trúc gì?
+ Hàng đợi, hoặc mảng của cả tầng
- Ngăn xếp
- Heap
- Bảng băm
> Nút gặp trước được xử lý trước.
