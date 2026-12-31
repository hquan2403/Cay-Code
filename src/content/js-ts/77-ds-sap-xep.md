@@unit ds-4 | dsa | Nền tảng | Sắp xếp và tìm nhị phân | js
@@summary
Sắp xếp không chỉ để cho đẹp. Có thứ tự rồi thì mỗi câu hỏi loại được một nửa dữ liệu. Phần hay nhất là tìm nhị phân trên đáp án, thứ nhiều người học mãi không để ý.
@@goals
- Tự viết sắp xếp trộn và giải thích vì sao nó O(n log n)
- Viết tìm nhị phân không bao giờ lệch một
- Nhận ra bài tìm nhị phân trên đáp án
@@guide
- Với tìm nhị phân, hãy nói rõ điều luôn đúng: đáp án nằm trong đoạn từ trai tới phai. Mỗi bước phải giữ điều đó.
- Thử bằng tay với mảng 1 và 2 phần tử. Lỗi lệch một luôn lộ ra ở đó.
@@project
Dùng git bisect để tìm commit gây lỗi trong một dự án. Đó chính là tìm nhị phân trên lịch sử code.
@@docs
- MDN: Array.prototype.sort | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort
- VisuAlgo: Sorting | https://visualgo.net/en/sorting
- cp-algorithms: Binary search | https://cp-algorithms.com/num_methods/binary_search.html

@@lesson ds-tron | Sắp xếp trộn | medium | 14
@@theory
**Chia để trị**: bài lớn khó thì chia đôi, giải từng nửa rồi ghép lại.

Sắp xếp trộn:

1. Mảng có 0 hoặc 1 phần tử thì đã xếp xong
2. Chia đôi, sắp xếp từng nửa bằng chính hàm này
3. Trộn hai nửa đã sắp xếp, như bài Gộp hai dãy

Chia đôi được khoảng log₂ n lần, mỗi tầng trộn tổng cộng n phần tử, nên là **O(n log n)**, kể cả trường hợp xấu nhất.

Một tính chất quan trọng là **ổn định**: hai phần tử bằng nhau giữ nguyên thứ tự ban đầu. Nhờ vậy bạn sắp theo tên trước, rồi sắp theo lớp, thì trong mỗi lớp tên vẫn theo thứ tự. `sort()` của JavaScript cũng ổn định.

Muốn ổn định, khi trộn mà hai bên bằng nhau thì lấy bên **trái** trước.
@@task
Viết `sapXep(a, so)`:

- `so(x, y)` trả số âm nếu `x` đứng trước, dương nếu đứng sau, `0` nếu bằng nhau, giống `sort`
- Trả về mảng **mới**, mảng gốc còn nguyên
- Ổn định, và là O(n log n)
- Không dùng `sort` hay `toSorted`
@@starter
function sapXep(a, so) {
  if (a.length < 2) return [...a]
  const giua = a.length >> 1
  // Sắp hai nửa rồi trộn
}

console.log(sapXep([5, 2, 9, 1], (x, y) => x - y))
@@solution
function sapXep(a, so) {
  if (a.length < 2) return [...a]
  const giua = a.length >> 1
  const trai = sapXep(a.slice(0, giua), so)
  const phai = sapXep(a.slice(giua), so)
  const kq = []
  let i = 0
  let j = 0
  while (i < trai.length && j < phai.length) kq.push(so(trai[i], phai[j]) <= 0 ? trai[i++] : phai[j++])
  while (i < trai.length) kq.push(trai[i++])
  while (j < phai.length) kq.push(phai[j++])
  return kq
}

console.log(sapXep([5, 2, 9, 1], (x, y) => x - y))
@@tests
const tang = (x, y) => x - y
test('Sắp xếp số', () => {
  expect(sapXep([5, 2, 9, 1, 5], tang)).toEqual([1, 2, 5, 5, 9])
  expect(sapXep([10, 9, 1], tang)).toEqual([1, 9, 10])
})
test('Mảng rỗng và một phần tử', () => {
  expect(sapXep([], tang)).toEqual([])
  expect(sapXep([7], tang)).toEqual([7])
})
test('Theo đúng hàm so sánh', () => {
  expect(sapXep(['ổi', 'cam', 'bưởi'], (a, b) => b.length - a.length)).toEqual(['bưởi', 'cam', 'ổi'])
})
test('Ổn định', () => {
  const a = [['An', 2], ['Bình', 1], ['Chi', 2], ['Dũng', 1], ['Em', 2]]
  expect(sapXep(a, (x, y) => x[1] - y[1]).map((x) => x[0])).toEqual(['Bình', 'Dũng', 'An', 'Chi', 'Em'])
})
test('Mảng gốc còn nguyên, không dùng sort', () => {
  const a = [3, 1, 2]
  sapXep(a, tang)
  expect(a).toEqual([3, 1, 2])
  expect(source).not.toMatch(/\.(sort|toSorted)\(/)
})
test('Nhanh với 100.000 số đã sắp ngược', () => {
  const a = Array.from({ length: 100000 }, (_, i) => 100000 - i)
  let lan = 0
  const kq = sapXep(a, (x, y) => (lan++, x - y))
  expect(kq[0]).toBe(1)
  expect(lan, 'số lần so sánh').toBeLessThan(1800000)
})
@@hints
- Gọi lại chính sapXep cho a.slice(0, giua) và a.slice(giua), nhớ truyền cả so.
- Khi trộn: so(trai[i], phai[j]) <= 0 thì lấy bên trái. Dấu bằng ở đây tạo ra tính ổn định.
- Một bên hết trước thì chép nốt bên còn lại.

@@lesson ds-bien | Vị trí đầu, vị trí cuối | medium | 13
@@theory
Tìm nhị phân cơ bản trả lời "có hay không". Dạng dùng được nhiều hơn trả lời: **vị trí đầu tiên mà phần tử lớn hơn hoặc bằng x** ở đâu? Tên quen thuộc là `lower_bound`.

```js
let trai = 0
let phai = a.length        // có thể không tìm thấy
while (trai < phai) {
  const giua = (trai + phai) >> 1
  if (a[giua] < x) trai = giua + 1
  else phai = giua
}
return trai
```

Điều luôn đúng sau mỗi bước: mọi phần tử **trước** `trai` đều nhỏ hơn `x`, mọi phần tử **từ** `phai` trở đi đều không nhỏ hơn. Khi hai đầu gặp nhau, đó là đáp án.

Có một hàm này là làm được:

- Có `x` không? Xem `a[viTri] === x`
- `x` xuất hiện mấy lần? Vị trí của `x + 1` trừ vị trí của `x` (với số nguyên)
- Chèn `x` vào đâu để mảng vẫn sắp xếp?

Database tìm trong index B-tree cũng dựa trên ý này.
@@task
Mảng số nguyên `a` đã sắp tăng dần, có thể có số trùng. Viết:

- `viTri(a, x)`: vị trí đầu tiên có giá trị **≥ x**. Không có thì trả `a.length`
- `demTrong(a, tu, den)`: có bao nhiêu số trong khoảng từ `tu` tới `den`, tính cả hai đầu

Cả hai đều phải O(log n).
@@starter
function viTri(a, x) {
  const i = a.findIndex((y) => y >= x)
  return i < 0 ? a.length : i
}

function demTrong(a, tu, den) {
  return a.filter((x) => x >= tu && x <= den).length
}
@@solution
function viTri(a, x) {
  let trai = 0
  let phai = a.length
  while (trai < phai) {
    const giua = (trai + phai) >> 1
    if (a[giua] < x) trai = giua + 1
    else phai = giua
  }
  return trai
}

function demTrong(a, tu, den) {
  return Math.max(0, viTri(a, den + 1) - viTri(a, tu))
}
@@tests
test('Vị trí đầu tiên không nhỏ hơn x', () => {
  const a = [1, 3, 3, 3, 8]
  expect([viTri(a, 3), viTri(a, 2), viTri(a, 0), viTri(a, 9), viTri(a, 8)]).toEqual([1, 1, 0, 5, 4])
  expect(viTri([], 5)).toBe(0)
})
test('Đếm trong khoảng', () => {
  const a = [1, 3, 3, 3, 8]
  expect([demTrong(a, 3, 3), demTrong(a, 2, 8), demTrong(a, 4, 7), demTrong(a, 9, 2)]).toEqual([3, 4, 0, 0])
})
test('Khớp với cách đi từng số', () => {
  for (let n = 0; n < 9; n++) {
    const a = Array.from({ length: n }, (_, i) => (i * 5) >> 2)
    for (let x = -1; x < 12; x++) expect(viTri(a, x), `[${a}], x = ${x}`).toBe(a.filter((y) => y < x).length)
  }
})
test('Chỉ nhìn vào vài chục phần tử trong một triệu', () => {
  let doc = 0
  const a = new Proxy({ length: 1000000 }, { get: (t, k) => (k === 'length' ? t.length : typeof k === 'string' && /^\d+$/.test(k) ? (doc++, Number(k) * 2) : t[k]) })
  expect(viTri(a, 777777)).toBe(388889)
  expect(doc, 'số lần đọc mảng').toBeLessThan(30)
})
@@hints
- phai bắt đầu từ a.length chứ không phải a.length - 1, vì đáp án có thể nằm sau phần tử cuối.
- a[giua] < x thì đáp án chắc chắn nằm bên phải giua, nên trai = giua + 1.
- demTrong gọi viTri hai lần: cho den + 1 và cho tu.

@@lesson ds-dap-an | Tìm nhị phân trên đáp án | hard | 17
@@theory
Một xe tải chở các kiện hàng **theo đúng thứ tự**, trong nhiều nhất `ngay` ngày. Mỗi ngày chở một đoạn liên tiếp, không vượt sức chở. Hỏi sức chở **nhỏ nhất** là bao nhiêu?

Không có mảng đã sắp xếp nào ở đây. Nhưng để ý: nếu sức chở 15 kịp thì 16 cũng kịp, 100 càng kịp. Câu trả lời cho "có kịp không?" trông thế này:

```
sức chở   10  11  12  13  14  15  16  17
kịp không  ✗   ✗   ✗   ✗   ✗   ✓   ✓   ✓
```

Đó chính là một dãy đã sắp xếp. Tìm dấu ✓ đầu tiên bằng tìm nhị phân.

Công thức chung:

1. Đề có chữ **nhỏ nhất để...** hoặc **lớn nhất sao cho...**
2. Viết hàm `duoc(x)` kiểm tra một đáp án cụ thể, thường rất dễ
3. Xác định khoảng: ở đây nhỏ nhất là kiện nặng nhất, lớn nhất là tổng tất cả
4. Tìm nhị phân trên khoảng đó

Độ phức tạp là O(n × log của khoảng).
@@task
Viết `sucCho(kien, ngay)` trả về sức chở nhỏ nhất để chở hết trong nhiều nhất `ngay` ngày, giữ đúng thứ tự kiện hàng.

`sucCho([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5)` trả `15`.
@@starter
function sucCho(kien, ngay) {
  // Với một sức chở, cần bao nhiêu ngày?
  const canNgay = (suc) => {}

}

console.log(sucCho([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))
@@solution
function sucCho(kien, ngay) {
  const canNgay = (suc) => {
    let dem = 1
    let tren = 0
    for (const k of kien) {
      if (tren + k > suc) {
        dem++
        tren = 0
      }
      tren += k
    }
    return dem
  }

  let trai = 0
  let phai = 0
  for (const k of kien) {
    trai = Math.max(trai, k)
    phai += k
  }
  while (trai < phai) {
    const giua = Math.floor((trai + phai) / 2)
    if (canNgay(giua) <= ngay) phai = giua
    else trai = giua + 1
  }
  return trai
}

console.log(sucCho([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))
@@tests
test('Ví dụ trong đề', () => {
  expect(sucCho([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5)).toBe(15)
  expect(sucCho([3, 2, 2, 4, 1, 4], 3)).toBe(6)
})
test('Một ngày thì phải chở hết', () => {
  expect(sucCho([4, 5, 6], 1)).toBe(15)
})
test('Dư ngày thì bằng kiện nặng nhất', () => {
  expect(sucCho([4, 9, 2], 30)).toBe(9)
})
test('Khớp với cách thử từng sức chở', () => {
  const kip = (a, d, s) => { let n = 1, t = 0; for (const x of a) { if (x > s) return false; if (t + x > s) { n++; t = 0 } t += x } return n <= d }
  let s = 5
  const rd = () => (s = (s * 16807) % 2147483647)
  for (let lan = 0; lan < 40; lan++) {
    const a = Array.from({ length: 1 + (rd() % 9) }, () => 1 + (rd() % 20))
    const d = 1 + (rd() % 5)
    let dung = 1
    while (!kip(a, d, dung)) dung++
    expect(sucCho(a, d), `${JSON.stringify(a)}, ${d} ngày`).toBe(dung)
  }
})
test('Nhanh với 50.000 kiện nặng tới một triệu', () => {
  const a = Array.from({ length: 50000 }, (_, i) => 1 + ((i * 7919) % 1000003))
  const t = performance.now()
  expect(sucCho(a, 100)).toBeGreaterThan(1000000)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(800)
})
@@hints
- canNgay đi qua từng kiện: thêm vào mà quá tải thì sang ngày mới.
- Sức chở nhỏ nhất có thể là kiện nặng nhất. Nhỏ hơn nữa thì kiện đó không bao giờ lên xe được.
- Kịp thì thử nhỏ hơn (phai = giua), không kịp thì phải lớn hơn (trai = giua + 1).

@@quiz ds-q4 | Kiểm tra nhanh: sắp xếp và tìm kiếm
? Tìm nhị phân trong một triệu phần tử cần khoảng bao nhiêu bước?
- 1.000
+ 20
- 500.000
- 6
> 2 mũ 20 là khoảng một triệu. Mỗi bước bỏ đi một nửa.
? Thế nào là sắp xếp ổn định?
- Không bao giờ lỗi
- Luôn chạy cùng một thời gian
+ Các phần tử bằng nhau giữ nguyên thứ tự ban đầu
- Không tốn thêm bộ nhớ
> Nhờ vậy có thể sắp theo nhiều tiêu chí, mỗi lần một tiêu chí.
? Đề nào hợp với tìm nhị phân trên đáp án?
- Liệt kê mọi cách xếp chỗ ngồi
+ Tốc độ nhỏ nhất để hoàn thành trong h giờ
- Đếm số từ trong văn bản
- Kiểm tra dấu ngoặc
> Tốc độ v kịp thì mọi tốc độ lớn hơn cũng kịp. Đó là điều kiện cần có.
? Vì sao sắp xếp trộn là O(n log n)?
+ Có log n tầng chia đôi, mỗi tầng trộn n phần tử
- Có n tầng, mỗi tầng log n phần tử
- Vì dùng đệ quy
- Vì so sánh hai lần
> Chia đôi n phần tử tới khi còn một thì mất log₂ n lần.
