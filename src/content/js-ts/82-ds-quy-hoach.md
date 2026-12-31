@@unit ds-8 | dsa | Đồ thị và tối ưu | Quy hoạch động | js
@@summary
Cái tên nghe đáng sợ, ý tưởng thì đơn giản: đừng tính lại thứ đã tính rồi. Chỗ khó duy nhất là đặt được câu "dp[i] nghĩa là gì", và cả chương này luyện đúng câu đó.
@@goals
- Đi từ đệ quy, tới đệ quy có nhớ, tới vòng lặp
- Đặt được nghĩa của trạng thái bằng một câu
- Lần ngược để lấy ra đáp án chứ không chỉ con số
@@guide
- Mỗi bài làm ba bước: viết câu định nghĩa, viết công thức nối bài lớn với bài nhỏ, viết trường hợp đáy.
- Điền bảng bằng tay với ví dụ nhỏ trước khi gõ code.
- Chưa nghĩ ra công thức thì hỏi: lựa chọn cuối cùng là gì?
@@project
Viết công cụ so sánh hai phiên bản của một file văn bản, tô màu dòng thêm và dòng xóa. Bài Hai bản nháp là phần lõi của nó.
@@docs
- MIT OpenCourseWare: Dynamic Programming | https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/
- cp-algorithms: Introduction to DP | https://cp-algorithms.com/dynamic_programming/intro-to-dp.html
- USACO Guide: Introduction to DP | https://usaco.guide/gold/intro-dp

@@lesson ds-cau-thang | Leo cầu thang trả phí | easy | 11
@@theory
Mỗi bậc thang có một mức phí. Trả phí ở bậc đang đứng rồi được bước lên 1 hoặc 2 bậc. Bắt đầu từ bậc 0 hoặc bậc 1. Tốn ít nhất bao nhiêu để lên tới đỉnh (ngay sau bậc cuối)?

Viết đệ quy trước. Gọi `re(i)` là **số tiền ít nhất để đứng được ở bậc i**. Trước đó bạn phải ở bậc `i - 1` hoặc `i - 2`:

```
re(i) = min( re(i-1) + phi[i-1],  re(i-2) + phi[i-2] )
re(0) = re(1) = 0
```

Chạy thẳng công thức này thì `re(40)` gọi `re(38)` hai lần, `re(37)` ba lần... tổng cộng hàng trăm triệu lần. Nhưng chỉ có **41 câu hỏi khác nhau**. Tính từ dưới lên, mỗi câu một lần:

```
phi = [10, 15, 20]
re  = [ 0,  0, 10, 15]
```

Để tính ô tiếp theo chỉ cần **hai ô ngay trước**, nên bỏ luôn được cả mảng, chỉ giữ hai biến.
@@task
Viết `leoThang(phi)` trả về số tiền ít nhất để lên tới đỉnh. Ít hơn 2 bậc thì không tốn gì.

- `leoThang([10, 15, 20])` là `15`: bắt đầu ở bậc 1, trả 15, bước 2 bậc
- `leoThang([1, 100, 1, 1, 1, 100, 1, 1, 100, 1])` là `6`
@@starter
function leoThang(phi) {
  const re = (i) => (i < 2 ? 0 : Math.min(re(i - 1) + phi[i - 1], re(i - 2) + phi[i - 2]))
  return re(phi.length)
}

console.log(leoThang([10, 15, 20]))
@@solution
function leoThang(phi) {
  let truoc = 0 // re(i - 2)
  let sat = 0 // re(i - 1)
  for (let i = 2; i <= phi.length; i++) {
    const nay = Math.min(sat + phi[i - 1], truoc + phi[i - 2])
    truoc = sat
    sat = nay
  }
  return sat
}

console.log(leoThang([10, 15, 20]))
@@tests
test('Ví dụ trong đề', () => {
  expect(leoThang([10, 15, 20])).toBe(15)
  expect(leoThang([1, 100, 1, 1, 1, 100, 1, 1, 100, 1])).toBe(6)
})
test('Ít bậc', () => {
  expect([leoThang([]), leoThang([7]), leoThang([7, 3])]).toEqual([0, 0, 3])
})
test('Mỗi bậc chỉ xét vài lần', () => {
  let doc = 0
  const phi = new Proxy(Array.from({ length: 24 }, (_, i) => (i * 7) % 10), { get: (t, k) => { if (/^\d+$/.test(String(k))) doc++; return t[k] } })
  leoThang(phi)
  expect(doc, 'số lần đọc mảng phí').toBeLessThan(200)
})
test('50.000 bậc', () => {
  expect(leoThang(new Array(50000).fill(1))).toBe(25000)
})
@@hints
- Tính lần lượt re(2), re(3)... tới re(phi.length).
- Chỉ cần nhớ hai kết quả gần nhất.
- Đỉnh nằm ngay sau bậc cuối, nên đáp án là re(phi.length), không phải re(phi.length - 1).

@@lesson ds-ba-lo | Ba lô đi phượt | medium | 16
@@theory
Ba lô chở được tối đa `suc` kg. Mỗi món có cân nặng và độ hữu ích. Lấy những món nào để tổng hữu ích lớn nhất? Mỗi món chỉ có một cái.

Lấy món "hời" nhất theo tỉ lệ trước có đúng không? Không. Ba lô 10 kg, các món (6 kg, 7), (5 kg, 5), (5 kg, 5): món đầu hời nhất nhưng lấy nó thì chỉ được 7, trong khi hai món sau được 10.

**Lựa chọn cuối cùng** là gì? Món thứ `i`: lấy hoặc không lấy. Gọi `tot[i][w]` là **độ hữu ích lớn nhất khi chỉ xét i món đầu và sức chở w**:

```
tot[i][w] = max( tot[i-1][w],                      không lấy món i
                 tot[i-1][w - nang] + ich )        lấy, nếu còn chở nổi
```

Muốn biết **đã lấy những món nào** thì lần ngược từ ô cuối: nếu `tot[i][w]` khác `tot[i-1][w]` thì món `i` đã được lấy, trừ cân nặng của nó khỏi `w` rồi đi tiếp.

Bảng có `n × suc` ô, mỗi ô O(1).
@@task
Viết `baLo(mon, suc)`, với `mon` là mảng `{ ten, nang, ich }` (cân nặng là số nguyên dương). Trả về `{ ich, lay }`:

- `ich`: tổng hữu ích lớn nhất
- `lay`: mảng tên các món được lấy, theo thứ tự ban đầu

Có nhiều cách tốt như nhau thì trả cách nào cũng được.
@@starter
const mon = [
  { ten: 'lều', nang: 6, ich: 7 },
  { ten: 'bếp', nang: 5, ich: 5 },
  { ten: 'võng', nang: 5, ich: 5 },
]

function baLo(mon, suc) {
  // Lấy món hời nhất trước. Nghe hợp lý, nhưng sai.
  const lay = []
  let ich = 0
  for (const m of mon.toSorted((a, b) => b.ich / b.nang - a.ich / a.nang)) {
    if (m.nang > suc) continue
    suc -= m.nang
    ich += m.ich
    lay.push(m.ten)
  }
  return { ich, lay }
}

console.log(baLo(mon, 10))
@@solution
const mon = [
  { ten: 'lều', nang: 6, ich: 7 },
  { ten: 'bếp', nang: 5, ich: 5 },
  { ten: 'võng', nang: 5, ich: 5 },
]

function baLo(mon, suc) {
  const tot = [new Array(suc + 1).fill(0)]
  mon.forEach((m, i) => {
    tot.push(tot[i].map((khong, w) => (w >= m.nang ? Math.max(khong, tot[i][w - m.nang] + m.ich) : khong)))
  })

  const lay = []
  let w = suc
  for (let i = mon.length; i > 0; i--) {
    if (tot[i][w] !== tot[i - 1][w]) {
      lay.push(mon[i - 1].ten)
      w -= mon[i - 1].nang
    }
  }
  return { ich: tot[mon.length][suc], lay: lay.reverse() }
}

console.log(baLo(mon, 10))
@@tests
const kiem = (mon, suc, kq) => {
  const chon = mon.filter((m) => kq.lay.includes(m.ten))
  expect(chon).toHaveLength(kq.lay.length)
  expect(chon.reduce((s, m) => s + m.nang, 0)).toBeLessThanOrEqual(suc)
  expect(chon.reduce((s, m) => s + m.ich, 0)).toBe(kq.ich)
}
test('Món hời nhất không phải lúc nào cũng nên lấy', () => {
  const m = [{ ten: 'lều', nang: 6, ich: 7 }, { ten: 'bếp', nang: 5, ich: 5 }, { ten: 'võng', nang: 5, ich: 5 }]
  expect(baLo(m, 10)).toEqual({ ich: 10, lay: ['bếp', 'võng'] })
})
test('Không chở nổi gì', () => {
  expect(baLo([{ ten: 'tủ', nang: 50, ich: 9 }], 10)).toEqual({ ich: 0, lay: [] })
  expect(baLo([], 10)).toEqual({ ich: 0, lay: [] })
})
test('Mỗi món chỉ lấy một lần', () => {
  expect(baLo([{ ten: 'nước', nang: 2, ich: 3 }], 10).ich).toBe(3)
})
test('Khớp với cách thử mọi tổ hợp', () => {
  let s = 13
  const rd = () => (s = (s * 16807) % 2147483647)
  for (let lan = 0; lan < 40; lan++) {
    const m = Array.from({ length: 1 + (rd() % 8) }, (_, i) => ({ ten: 'm' + i, nang: 1 + (rd() % 8), ich: 1 + (rd() % 12) }))
    const suc = rd() % 20
    let dung = 0
    for (let b = 0; b < 1 << m.length; b++) {
      const c = m.filter((_, i) => b & (1 << i))
      if (c.reduce((t, x) => t + x.nang, 0) <= suc) dung = Math.max(dung, c.reduce((t, x) => t + x.ich, 0))
    }
    const kq = baLo(m, suc)
    expect(kq.ich, `${JSON.stringify(m)}, sức ${suc}`).toBe(dung)
    kiem(m, suc, kq)
  }
})
@@hints
- Hàng đầu tiên (chưa xét món nào) toàn số 0.
- Mỗi hàng tính từ hàng ngay trên. Cột w chỉ được lấy món khi w >= nang.
- Lần ngược từ hàng cuối, cột suc: khác hàng trên nghĩa là đã lấy món đó.

@@lesson ds-hai-ban | Hai bản nháp khác nhau chỗ nào | hard | 19
@@theory
`git diff` tìm xem dòng nào giữ nguyên, dòng nào thêm, dòng nào xóa. Muốn ít thay đổi nhất thì phải giữ lại **nhiều dòng chung nhất**, đúng thứ tự. Đó là bài **dãy con chung dài nhất** (LCS).

Gọi `chung[i][j]` là **số dòng chung nhiều nhất giữa i dòng đầu của bản cũ và j dòng đầu của bản mới**.

- Dòng cuối của hai bên giống nhau: giữ nó, `chung[i-1][j-1] + 1`
- Khác nhau: bỏ một trong hai, lấy cái tốt hơn trong `chung[i-1][j]` và `chung[i][j-1]`

```
        ""  chó  mèo  cá
""       0   0    0   0
mèo      0   0    1   1
cá       0   0    1   2
```

Có bảng rồi thì **lần ngược** từ góc dưới phải:

- Hai dòng giống nhau: ghi "giữ", đi chéo lên
- Không giống: đi về ô lớn hơn. Đi sang trái là dòng **mới thêm**, đi lên là dòng **bị xóa**

Git thật dùng thuật toán Myers, nhanh hơn khi hai bản gần giống nhau, nhưng cho ra cùng một ý nghĩa.
@@task
Viết `soSanh(cu, moi)` nhận hai mảng chuỗi, trả về mảng các thay đổi theo thứ tự từ trên xuống. Mỗi phần tử là `[dấu, dòng]`, dấu là `' '` (giữ), `'-'` (xóa) hoặc `'+'` (thêm).

- Số dòng giữ lại phải nhiều nhất có thể
- Khi thay một dòng bằng dòng khác: ghi các dòng `-` **trước** các dòng `+`, giống Git
@@starter
function soSanh(cu, moi) {
  return [...cu.map((d) => ['-', d]), ...moi.map((d) => ['+', d])]
}

console.log(soSanh(['chào', 'tạm biệt'], ['chào', 'xin lỗi', 'tạm biệt']))
@@solution
function soSanh(cu, moi) {
  const chung = Array.from({ length: cu.length + 1 }, () => new Array(moi.length + 1).fill(0))
  for (let i = 1; i <= cu.length; i++)
    for (let j = 1; j <= moi.length; j++)
      chung[i][j] = cu[i - 1] === moi[j - 1] ? chung[i - 1][j - 1] + 1 : Math.max(chung[i - 1][j], chung[i][j - 1])

  const kq = []
  let i = cu.length
  let j = moi.length
  while (i || j) {
    if (i && j && cu[i - 1] === moi[j - 1]) {
      kq.push([' ', cu[--i]])
      j--
    } else if (j && (!i || chung[i][j - 1] >= chung[i - 1][j])) kq.push(['+', moi[--j]])
    else kq.push(['-', cu[--i]])
  }
  return kq.reverse()
}

console.log(soSanh(['chào', 'tạm biệt'], ['chào', 'xin lỗi', 'tạm biệt']))
@@tests
const giu = (kq) => kq.filter((x) => x[0] === ' ').length
const dungLai = (kq, bo) => kq.filter((x) => x[0] !== bo).map((x) => x[1])
test('Thêm một dòng ở giữa', () => {
  expect(soSanh(['chào', 'tạm biệt'], ['chào', 'xin lỗi', 'tạm biệt'])).toEqual([[' ', 'chào'], ['+', 'xin lỗi'], [' ', 'tạm biệt']])
})
test('Xóa và thay', () => {
  expect(soSanh(['a', 'b', 'c'], ['a', 'c'])).toEqual([[' ', 'a'], ['-', 'b'], [' ', 'c']])
  expect(soSanh(['a', 'b', 'c'], ['a', 'x', 'c'])).toEqual([[' ', 'a'], ['-', 'b'], ['+', 'x'], [' ', 'c']])
})
test('Một bên rỗng, hai bên giống hệt', () => {
  expect(soSanh([], ['a'])).toEqual([['+', 'a']])
  expect(soSanh(['a'], [])).toEqual([['-', 'a']])
  expect(soSanh(['a', 'a'], ['a', 'a'])).toEqual([[' ', 'a'], [' ', 'a']])
})
test('Giữ được nhiều dòng nhất và dựng lại được cả hai bản', () => {
  let s = 17
  const rd = () => (s = (s * 16807) % 2147483647)
  const lcs = (a, b) => (!a.length || !b.length ? 0 : a[0] === b[0] ? 1 + lcs(a.slice(1), b.slice(1)) : Math.max(lcs(a.slice(1), b), lcs(a, b.slice(1))))
  for (let lan = 0; lan < 60; lan++) {
    const tao = () => Array.from({ length: rd() % 7 }, () => 'abc'[rd() % 3])
    const [a, b] = [tao(), tao()]
    const kq = soSanh(a, b)
    expect(dungLai(kq, '+')).toEqual(a)
    expect(dungLai(kq, '-')).toEqual(b)
    expect(giu(kq), `${a} và ${b}`).toBe(lcs(a, b))
  }
})
test('Hai bản 1.000 dòng', () => {
  const a = Array.from({ length: 1000 }, (_, i) => 'dòng ' + (i % 97))
  const b = a.filter((_, i) => i % 10)
  const t = performance.now()
  expect(giu(soSanh(a, b))).toBe(900)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(800)
})
@@hints
- Bảng có thêm một hàng và một cột số 0 cho trường hợp rỗng.
- Lần ngược thì kết quả ra từ dưới lên, cuối cùng phải reverse.
- Muốn dấu trừ đứng trước dấu cộng sau khi reverse thì lúc lần ngược phải ghi dấu cộng trước: khi hai ô bằng nhau, đi sang trái.

@@lesson ds-lis | Chuỗi ngày tiến bộ dài nhất | medium | 14
@@theory
Điểm các lần luyện tập: `[3, 10, 4, 5, 20, 6, 7]`. Chọn ra nhiều lần nhất, giữ thứ tự thời gian, sao cho điểm **tăng dần**. Đáp án: `3, 4, 5, 6, 7`, dài 5. Đây là **dãy con tăng dài nhất** (LIS).

Cách O(n²): gọi `dai[i]` là **độ dài dãy tăng dài nhất kết thúc đúng tại i**. Với mỗi `i`, nhìn lại mọi `j` phía trước có `a[j] < a[i]`.

Cách O(n log n): giữ mảng `cuoi`, trong đó `cuoi[k]` là **số cuối nhỏ nhất của mọi dãy tăng dài k + 1**. Số cuối càng nhỏ thì càng dễ nối tiếp. Với mỗi `x`:

- `x` lớn hơn mọi số trong `cuoi`: nối vào cuối, dãy dài thêm một
- Không thì thay số **đầu tiên ≥ x** bằng `x`

```
3        [3]
10       [3, 10]
4        [3, 4]
5        [3, 4, 5]
20       [3, 4, 5, 20]
6        [3, 4, 5, 6]
7        [3, 4, 5, 6, 7]
```

`cuoi` luôn tăng dần nên tìm chỗ thay bằng tìm nhị phân. Để ý `cuoi` **không** nhất thiết là một dãy con thật, chỉ có độ dài là đúng.
@@task
Viết `tienBo(a)` trả về độ dài dãy con tăng **thực sự** (không tính bằng nhau) dài nhất. Phải nhanh với 60.000 phần tử.
@@starter
function tienBo(a) {
  const dai = []
  a.forEach((x, i) => {
    dai[i] = 1
    for (let j = 0; j < i; j++) if (a[j] < x) dai[i] = Math.max(dai[i], dai[j] + 1)
  })
  return Math.max(0, ...dai)
}

console.log(tienBo([3, 10, 4, 5, 20, 6, 7]))
@@solution
function tienBo(a) {
  const cuoi = []
  for (const x of a) {
    let trai = 0
    let phai = cuoi.length
    while (trai < phai) {
      const giua = (trai + phai) >> 1
      if (cuoi[giua] < x) trai = giua + 1
      else phai = giua
    }
    cuoi[trai] = x
  }
  return cuoi.length
}

console.log(tienBo([3, 10, 4, 5, 20, 6, 7]))
@@tests
test('Ví dụ trong đề', () => {
  expect(tienBo([3, 10, 4, 5, 20, 6, 7])).toBe(5)
})
test('Biên', () => {
  expect([tienBo([]), tienBo([5]), tienBo([3, 2, 1]), tienBo([2, 2, 2])]).toEqual([0, 1, 1, 1])
})
test('Khớp với cách O(n²)', () => {
  let s = 19
  const rd = () => (s = (s * 16807) % 2147483647)
  for (let lan = 0; lan < 60; lan++) {
    const a = Array.from({ length: rd() % 14 }, () => rd() % 10)
    const d = a.map(() => 1)
    a.forEach((x, i) => { for (let j = 0; j < i; j++) if (a[j] < x) d[i] = Math.max(d[i], d[j] + 1) })
    expect(tienBo(a), JSON.stringify(a)).toBe(Math.max(0, ...d))
  }
})
test('Nhanh với 60.000 phần tử', () => {
  const a = Array.from({ length: 60000 }, (_, i) => (i * 7919) % 60013)
  const t = performance.now()
  expect(tienBo(a)).toBeGreaterThan(100)
  expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(300)
})
@@hints
- Dùng lại hàm tìm vị trí đầu tiên không nhỏ hơn x ở bài Vị trí đầu, vị trí cuối.
- Gán cuoi[trai] = x đúng cho cả hai trường hợp: thay thế và nối thêm.
- Đáp án là độ dài của cuoi.

@@quiz ds-q8 | Kiểm tra nhanh: quy hoạch động
? Dấu hiệu chính để nghĩ tới quy hoạch động là gì?
- Mảng đã sắp xếp
+ Các bài nhỏ lặp lại, và bài lớn ghép được từ bài nhỏ
- Dữ liệu là đồ thị
- Đề yêu cầu liệt kê mọi cách
> Liệt kê mọi cách thì phải quay lui. Đếm số cách hoặc tìm cách tốt nhất mới là quy hoạch động.
? Bước quan trọng nhất là gì?
- Chọn mảng một chiều hay hai chiều
+ Nói rõ mỗi ô của bảng nghĩa là gì
- Viết vòng lặp
- Tối ưu bộ nhớ
> Có định nghĩa rõ thì công thức và trường hợp đáy tự lộ ra.
? Vì sao lấy món có tỉ lệ hời nhất trước lại sai với bài ba lô?
- Vì tính tỉ lệ chậm
+ Vì món đó có thể chiếm chỗ của hai món cộng lại tốt hơn
- Vì cân nặng là số nguyên
- Thật ra nó luôn đúng
> Nếu được cắt nhỏ món đồ thì cách tham lam đúng. Ở đây phải lấy trọn món.
? Hàm đệ quy có nhớ và vòng lặp điền bảng khác nhau chỗ nào?
- Kết quả khác nhau
- Độ phức tạp khác nhau
+ Cùng số bài nhỏ, khác thứ tự tính. Vòng lặp không lo tràn ngăn xếp gọi hàm
- Đệ quy có nhớ là O(2ⁿ)
> Đệ quy đi từ trên xuống và chỉ tính ô cần tới, vòng lặp đi từ dưới lên.
