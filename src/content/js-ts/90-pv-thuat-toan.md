@@unit pv-7 | phong-van | Vòng thuật toán | Những dạng thuật toán hay gặp | js
@@summary
Vòng thuật toán vẫn còn, nhất là ở công ty lớn. Bạn không cần giải 500 bài. Khoảng mười dạng lặp đi lặp lại, và nhận ra dạng là phần khó nhất.
@@goals
- Nhìn đề là đoán được dạng
- Nói độ phức tạp thời gian và bộ nhớ trước khi viết
- Tự nghĩ ra trường hợp biên và chạy thử bằng tay
@@guide
- Quy trình cho mỗi bài: nhắc lại đề, hỏi trường hợp biên, nói cách thô và độ phức tạp, tối ưu, viết, chạy tay một ví dụ.
- Kẹt quá 15 phút thì mở gợi ý. Hôm sau làm lại từ trang trắng.
- Các dạng này đều có ở chặng DSA. Nếu còn lúng túng, ôn lại trước: hai con trỏ, tìm nhị phân, đồ thị, quy hoạch động.
@@project
Mỗi ngày một bài trong 30 phút, nói thành tiếng khi làm. Sau hai tuần làm lại những bài đã sai.
@@docs
- NeetCode Roadmap | https://neetcode.io/roadmap
- Tech Interview Handbook: Algorithms | https://www.techinterviewhandbook.org/algorithms/study-cheatsheet/

@@cards pv-dang-bai | Nhận dạng bài
? Đề có mảng đã sắp xếp, hoặc hỏi "giá trị nhỏ nhất để...". Em nghĩ tới gì?
= **Tìm kiếm nhị phân**, O(log n).

Dạng thứ hai hay bị bỏ sót: tìm nhị phân **trên đáp án**. "Tốc độ ăn nhỏ nhất để hết chuối trong h giờ": với một tốc độ, kiểm tra được hay không rất dễ, và nếu tốc độ k được thì k + 1 cũng được. Vậy tìm nhị phân trên k.
> Làm sao tránh vòng lặp vô hạn khi viết tìm nhị phân?
? Đề hỏi đoạn con liên tiếp dài nhất, ngắn nhất thỏa điều kiện?
= **Cửa sổ trượt**: kéo mép phải, khi vi phạm thì thu mép trái. Mỗi phần tử vào ra một lần nên O(n).

Chỉ đúng khi thêm phần tử làm điều kiện đi theo **một hướng**. Tổng đoạn con với số âm thì không dùng được, khi đó dùng **tổng dồn** cùng `Map`.
> Đếm số đoạn con có tổng bằng k khi mảng có số âm?
? Đề hỏi đường ngắn nhất trong mê cung, số bước ít nhất?
= **BFS** với hàng đợi, khi mỗi bước có giá như nhau. Lần đầu chạm đích là ngắn nhất.

DFS tìm được đường nhưng **không** đảm bảo ngắn nhất. Bước có giá khác nhau thì dùng Dijkstra.

Lỗi hay gặp: đánh dấu đã thăm lúc **lấy ra** thay vì lúc **cho vào**, làm một ô vào hàng đợi nhiều lần.
> Trong JavaScript, dùng shift() làm hàng đợi có vấn đề gì?
? Đề yêu cầu liệt kê mọi tổ hợp, hoán vị, cách xếp?
= **Quay lui**: chọn, đi tiếp, bỏ chọn. Độ phức tạp thường là lũy thừa, nên điểm mấu chốt là **cắt nhánh** sớm.

Quên chép mảng khi lưu kết quả (`kq.push([...dang])`) là lỗi số một.

Đề chỉ hỏi **có bao nhiêu cách** hoặc **tốt nhất là bao nhiêu** thì nghĩ tới quy hoạch động thay vì liệt kê.
> Tập có phần tử trùng thì tránh kết quả trùng thế nào?
? Khi nào nghĩ tới quy hoạch động?
= Khi bài toán chia được thành bài nhỏ **lặp lại nhau**, và kết quả lớn ghép được từ kết quả nhỏ.

Cách làm chắc tay: viết đệ quy trước, thêm bộ nhớ, rồi mới đổi sang vòng lặp nếu cần.

Luôn trả lời được câu: "`dp[i]` **nghĩa là gì**?". Nói được bằng một câu thì phần còn lại tự ra.
> Leo cầu thang mỗi lần 1 hoặc 2 bậc: có cần cả mảng không?
? Đề hỏi k phần tử lớn nhất, hoặc trộn k danh sách đã sắp xếp?
= **Heap**. Giữ một heap nhỏ kích thước k: O(n log k) thay vì sắp xếp hết O(n log n).

JavaScript **không có sẵn** heap. Hỏi người phỏng vấn xem có được giả định là có không. Nếu phải tự viết thì khoảng 25 dòng.

Đếm tần suất rồi lấy top k thì còn cách O(n): **xếp thùng** theo số lần xuất hiện.
> n là một luồng vô hạn thì sao?

@@lesson pv-kadane | Đoạn con có tổng lớn nhất | medium | 10
@@theory
Cách thô thử mọi đoạn: O(n²). Thuật toán **Kadane** đi một lượt.

Tại mỗi vị trí, đoạn tốt nhất **kết thúc ở đây** chỉ có hai khả năng: nối tiếp đoạn trước, hoặc bắt đầu lại từ chính nó.

```
ketThuc[i] = max(a[i], ketThuc[i-1] + a[i])
```

Đây là quy hoạch động mà chỉ cần nhớ một số. Bẫy: mảng toàn số âm thì đáp án là số lớn nhất, không phải 0. Vậy đừng khởi tạo bằng 0.
@@task
`doanLon(a)` trả về `{ tong, tu, den }` với `tu`, `den` là chỉ số đầu và cuối (tính cả hai đầu).

- Mảng rỗng trả về `null`
- Nhiều đoạn cùng tổng: lấy đoạn **kết thúc sớm nhất**, và trong đó lấy đoạn **ngắn nhất**
@@starter
function doanLon(a) {
  let tong = 0
  let hienTai = 0
  for (const x of a) {
    hienTai = Math.max(0, hienTai + x)
    tong = Math.max(tong, hienTai)
  }
  return { tong }
}
@@solution
function doanLon(a) {
  if (!a.length) return null
  let hienTai = -Infinity
  let dau = 0
  let kq = { tong: -Infinity, tu: 0, den: 0 }
  a.forEach((x, i) => {
    if (hienTai > 0) hienTai += x
    else {
      hienTai = x
      dau = i
    }
    if (hienTai > kq.tong) kq = { tong: hienTai, tu: dau, den: i }
  })
  return kq
}
@@tests
test('Ví dụ kinh điển', () => { expect(doanLon([-2, 1, -3, 4, -1, 2, 1, -5, 4])).toEqual({ tong: 6, tu: 3, den: 6 }) })
test('Toàn số âm', () => { expect(doanLon([-3, -1, -2])).toEqual({ tong: -1, tu: 1, den: 1 }) })
test('Rỗng và một phần tử', () => { expect(doanLon([])).toBe(null); expect(doanLon([5])).toEqual({ tong: 5, tu: 0, den: 0 }) })
test('Cùng tổng thì lấy đoạn sớm nhất, ngắn nhất', () => { expect(doanLon([3, -3, 3])).toEqual({ tong: 3, tu: 0, den: 0 }); expect(doanLon([0, 2, 0])).toEqual({ tong: 2, tu: 1, den: 1 }); expect(doanLon([0, 0])).toEqual({ tong: 0, tu: 0, den: 0 }) })
test('200.000 phần tử', () => { const a = Array.from({ length: 200000 }, (_, i) => (i % 3 ? 1 : -1)); expect(doanLon(a).tong).toBeGreaterThan(60000) })
@@hints
- Nối tiếp chỉ có lợi khi tổng trước đó lớn hơn 0. Bằng 0 thì bắt đầu lại để đoạn ngắn hơn.
- Khi bắt đầu lại, ghi nhớ vị trí bắt đầu.
- Dùng dấu > khi so với kỷ lục để giữ đoạn kết thúc sớm nhất.

@@lesson pv-top-k | K từ xuất hiện nhiều nhất | medium | 12
@@theory
Đề này xuất hiện dưới nhiều vỏ: từ khóa hot, sản phẩm bán chạy, IP truy cập nhiều nhất.

Ba cách, nên nói cả ba rồi mới chọn:

| Cách | Thời gian |
|---|---|
| Đếm rồi sắp xếp | O(n + m log m) |
| Đếm rồi dùng heap cỡ k | O(n + m log k) |
| Đếm rồi **xếp thùng** | O(n) cộng việc sắp trong thùng |

với m là số từ khác nhau. Xếp thùng: thùng thứ `i` chứa các từ xuất hiện đúng `i` lần. Số lần không thể vượt quá n, nên đi từ thùng cao nhất xuống.

Luật phân định khi **bằng nhau** là câu bạn phải hỏi.
@@task
`topK(tu, k)` trả về `k` từ xuất hiện nhiều nhất, dạng `[từ, số lần]`.

- Bằng số lần thì xếp theo thứ tự `<` của chuỗi
- `k` lớn hơn số từ thì trả về hết
- Từ có thể là `'constructor'` hay `'__proto__'`
@@starter
function topK(tu, k) {
  const dem = {}
  for (const t of tu) dem[t] = (dem[t] || 0) + 1
  return Object.entries(dem).sort((a, b) => b[1] - a[1]).slice(0, k)
}
@@solution
function topK(tu, k) {
  const dem = new Map()
  for (const t of tu) dem.set(t, (dem.get(t) ?? 0) + 1)

  const thung = []
  for (const [t, n] of dem) (thung[n] ??= []).push(t)

  const kq = []
  for (let n = thung.length - 1; n > 0 && kq.length < k; n--) {
    for (const t of (thung[n] ?? []).sort()) {
      if (kq.length === k) break
      kq.push([t, n])
    }
  }
  return kq
}
@@tests
test('Cơ bản', () => { expect(topK(['a', 'b', 'a', 'c', 'b', 'a'], 2)).toEqual([['a', 3], ['b', 2]]) })
test('Bằng nhau thì theo chữ', () => { expect(topK(['c', 'b', 'a', 'd', 'd'], 3)).toEqual([['d', 2], ['a', 1], ['b', 1]]) })
test('k lớn, k = 0, mảng rỗng', () => { expect(topK(['a'], 5)).toEqual([['a', 1]]); expect(topK(['a'], 0)).toEqual([]); expect(topK([], 3)).toEqual([]) })
test('Từ trùng tên thuộc tính của object', () => { expect(topK(['constructor', '__proto__', 'constructor', '__proto__', 'x'], 2)).toEqual([['__proto__', 2], ['constructor', 2]]) })
test('Không sửa mảng gốc', () => { const a = ['b', 'a']; topK(a, 1); expect(a).toEqual(['b', 'a']) })
@@hints
- Dùng Map để đếm. Với object thường, dem['constructor'] đã có sẵn một hàm.
- thung[n] là mảng các từ xuất hiện đúng n lần. Đi từ n lớn xuống.
- Hàm sort() không tham số so chuỗi đúng theo thứ tự <.

@@lesson pv-me-cung | Mê cung có chìa khóa | hard | 22
@@theory
Đề mê cung nhiều phần là kiểu hay gặp ở vòng có AI: phần một là BFS thường, phần sau thêm cửa và chìa khóa.

BFS thường đánh dấu "đã qua ô này". Khi có chìa khóa thì điều đó **sai**: quay lại ô cũ với một chiếc chìa mới là tình huống khác hẳn.

Ý tưởng then chốt: **trạng thái** không phải là `(hàng, cột)` mà là `(hàng, cột, bộ chìa đang có)`. Thuật toán giữ nguyên, chỉ khóa của tập đã thăm đổi.

Bộ chìa ghi gọn bằng **bit**: có chìa `a` thì bật bit 0, chìa `b` bật bit 1.

```js
chia | (1 << i)      // nhặt chìa i
chia & (1 << i)      // có chìa i không
```
@@task
`duongRa(ban)` nhận mảng chuỗi, trả về **số bước ít nhất** từ `S` tới `E`, hoặc `-1`.

- `#` là tường, `.` là đường
- `a` tới `d` là chìa khóa, đi qua là nhặt
- `A` tới `D` là cửa, chỉ qua được khi có chìa cùng chữ
- Đi bốn hướng
@@starter
function duongRa(ban) {
  let hang = []
  ban.forEach((d, r) => { if (d.includes('S')) hang.push([r, d.indexOf('S'), 0]) })
  const da = new Set()
  while (hang.length) {
    const [r, c, buoc] = hang.shift()
    const o = ban[r]?.[c]
    if (!o || o === '#' || da.has(`${r},${c}`)) continue
    if (o === 'E') return buoc
    da.add(`${r},${c}`)
    hang.push([r + 1, c, buoc + 1], [r - 1, c, buoc + 1], [r, c + 1, buoc + 1], [r, c - 1, buoc + 1])
  }
  return -1
}
@@solution
function duongRa(ban) {
  const r0 = ban.findIndex((d) => d.includes('S'))
  if (r0 < 0) return -1
  const HUONG = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  const khoa = (r, c, chia) => `${r},${c},${chia}`

  let lop = [[r0, ban[r0].indexOf('S'), 0]]
  const da = new Set([khoa(...lop[0])])

  for (let buoc = 0; lop.length; buoc++) {
    const sau = []
    for (const [r, c, chia] of lop) {
      if (ban[r][c] === 'E') return buoc
      for (const [dr, dc] of HUONG) {
        const [r2, c2] = [r + dr, c + dc]
        const o = ban[r2]?.[c2]
        if (!o || o === '#') continue
        let moi = chia
        if (o >= 'a' && o <= 'd') moi |= 1 << (o.charCodeAt(0) - 97)
        if (o >= 'A' && o <= 'D' && !(chia & (1 << (o.charCodeAt(0) - 65)))) continue
        const k = khoa(r2, c2, moi)
        if (da.has(k)) continue
        da.add(k)
        sau.push([r2, c2, moi])
      }
    }
    lop = sau
  }
  return -1
}
@@tests
test('Không có cửa', () => { expect(duongRa(['S.#', '..#', '#.E'])).toBe(4); expect(duongRa(['SE'])).toBe(1) })
test('Bị chặn', () => { expect(duongRa(['S#E'])).toBe(-1); expect(duongRa(['...'])).toBe(-1) })
test('Cửa không có chìa', () => { expect(duongRa(['SAE'])).toBe(-1); expect(duongRa(['SAE', '#b#'])).toBe(-1) })
test('Phải quay lại lấy chìa', () => { expect(duongRa(['a.S.AE'])).toBe(7) })
test('Hai chìa, hai cửa', () => { expect(duongRa(['b.S.a', '##A##', '##B##', '##E##'])).toBe(11) })
test('Đi vòng ngắn hơn lấy chìa', () => { expect(duongRa(['a....SAE', '#####...'])).toBe(4) })
test('Bàn lớn', () => { const n = 120; const b = Array.from({ length: n }, () => '.'.repeat(n)); b[0] = 'S' + b[0].slice(1); b[n - 1] = b[n - 1].slice(1) + 'E'; expect(duongRa(b)).toBe(2 * (n - 1)) })
@@hints
- Tập đã thăm phải gồm cả bộ chìa: `${r},${c},${chia}`.
- Đi theo từng lớp: mảng lop hiện tại sinh ra mảng sau, mỗi lớp là một bước. Khỏi cần shift().
- Chìa thứ i ứng với chữ: o.charCodeAt(0) - 97 cho chữ thường, trừ 65 cho chữ hoa.
- Đánh dấu lúc cho vào hàng, không phải lúc lấy ra.

@@lesson pv-dao-list | Đảo danh sách liên kết theo nhóm | medium | 14
@@theory
Danh sách liên kết ít gặp khi làm web, nhưng vẫn hay được hỏi vì nó kiểm tra khả năng **theo dõi con trỏ** mà không rối.

Đảo cả danh sách, ba biến:

```js
let truoc = null
while (nut) {
  const sau = nut.tiep   // giữ lại trước khi cắt
  nut.tiep = truoc
  truoc = nut
  nut = sau
}
```

Phần nâng cao: đảo **từng nhóm k** nút. Nhóm cuối không đủ thì giữ nguyên.

Mẹo giúp hết các trường hợp đặc biệt ở đầu danh sách: tạo một **nút giả** đứng trước nút đầu.
@@task
Nút có dạng `{ gt, tiep }`. Viết `daoNhom(dau, k)`: đảo từng nhóm `k` nút, nhóm cuối thiếu thì giữ nguyên, trả về nút đầu mới.

Đổi liên kết giữa các nút có sẵn, không tạo nút mới (trừ nút giả), không đổi `gt`.
@@starter
function daoNhom(dau, k) {
  let truoc = null
  while (dau) {
    const sau = dau.tiep
    dau.tiep = truoc
    truoc = dau
    dau = sau
  }
  return truoc
}
@@solution
function daoNhom(dau, k) {
  const gia = { tiep: dau }
  let cuoiTruoc = gia

  while (true) {
    let thu = cuoiTruoc
    for (let i = 0; i < k && thu; i++) thu = thu.tiep
    if (!thu) return gia.tiep

    const dauNhom = cuoiTruoc.tiep
    let truoc = thu.tiep
    let nut = dauNhom
    for (let i = 0; i < k; i++) {
      const sau = nut.tiep
      nut.tiep = truoc
      truoc = nut
      nut = sau
    }
    cuoiTruoc.tiep = truoc
    cuoiTruoc = dauNhom
  }
}
@@tests
const tao = (a) => a.reduceRight((tiep, gt) => ({ gt, tiep }), null)
const ra = (n) => { const kq = []; while (n && kq.length < 50) { kq.push(n.gt); n = n.tiep } return kq }
test('Nhóm hai', () => { expect(ra(daoNhom(tao([1, 2, 3, 4, 5]), 2))).toEqual([2, 1, 4, 3, 5]) })
test('Nhóm ba', () => { expect(ra(daoNhom(tao([1, 2, 3, 4, 5]), 3))).toEqual([3, 2, 1, 4, 5]) })
test('Vừa khít cả danh sách', () => { expect(ra(daoNhom(tao([1, 2, 3, 4]), 4))).toEqual([4, 3, 2, 1]) })
test('k = 1, k quá lớn, rỗng', () => { expect(ra(daoNhom(tao([1, 2]), 1))).toEqual([1, 2]); expect(ra(daoNhom(tao([1, 2]), 5))).toEqual([1, 2]); expect(daoNhom(null, 2)).toBe(null) })
test('Dùng lại đúng các nút cũ', () => { const d = tao([1, 2, 3]); const nut = [d, d.tiep, d.tiep.tiep]; const m = daoNhom(d, 2); expect(m === nut[1] && m.tiep === nut[0] && m.tiep.tiep === nut[2]).toBe(true) })
@@hints
- Trước khi đảo một nhóm, đi thử k bước. Không đủ thì dừng và trả về.
- Bắt đầu đảo với truoc là nút đứng ngay sau nhóm, để cuối nhóm tự nối đúng.
- Sau khi đảo, nút đầu nhóm cũ trở thành cuối nhóm, và là điểm nối cho nhóm sau.

@@lesson pv-lca | Tổ tiên chung gần nhất | medium | 12
@@theory
Vỏ thực tế của đề này: hai phần tử DOM nằm trong phần tử chung nào, hai nhân viên có quản lý chung nào, hai thư mục cùng nằm đâu.

Đệ quy từ dưới lên. Mỗi nút hỏi các con: "phía bạn có `a` hoặc `b` không?":

- Hai nhánh khác nhau cùng trả lời có: **mình** là đáp án
- Chỉ một nhánh có: chuyển câu trả lời đó lên trên
- Bản thân là `a` hoặc `b`: trả về mình

Lối tắt trên bỏ sót một chuyện: **`b` không có trong cây** thì nó vẫn trả về `a`. Người hỏi kỹ tính sẽ hỏi đúng chỗ đó. Muốn chắc thì đếm số nút đã tìm thấy.
@@task
Nút có dạng `{ ten, con?: [] }`, số con tùy ý, `ten` không trùng. Viết `chung(goc, a, b)` trả về **tên** tổ tiên chung gần nhất.

- Một nút là tổ tiên của chính nó
- Thiếu `a` hoặc `b` trong cây: `null`
- Chỉ đi qua cây một lần
@@starter
function chung(goc, a, b) {
  if (!goc) return null
  if (goc.ten === a || goc.ten === b) return goc.ten
  for (const c of goc.con ?? []) {
    const r = chung(c, a, b)
    if (r) return r
  }
  return null
}
@@solution
function chung(goc, a, b) {
  let kq = null
  const can = new Set([a, b]).size

  function dem(nut) {
    let n = nut.ten === a || nut.ten === b ? 1 : 0
    for (const c of nut.con ?? []) n += dem(c)
    if (n === can && kq === null) kq = nut.ten
    return n
  }
  if (goc) dem(goc)
  return kq
}
@@tests
const T = { ten: 'html', con: [{ ten: 'head', con: [{ ten: 'title' }] }, { ten: 'body', con: [{ ten: 'nav' }, { ten: 'main', con: [{ ten: 'h1' }, { ten: 'ul', con: [{ ten: 'li1' }, { ten: 'li2' }, { ten: 'li3' }] }] }] }] }
test('Cùng cha', () => { expect(chung(T, 'li1', 'li3')).toBe('ul') })
test('Khác nhánh', () => { expect(chung(T, 'h1', 'li2')).toBe('main'); expect(chung(T, 'title', 'li1')).toBe('html'); expect(chung(T, 'nav', 'h1')).toBe('body') })
test('Một nút là tổ tiên của nút kia', () => { expect(chung(T, 'main', 'li2')).toBe('main'); expect(chung(T, 'li2', 'main')).toBe('main') })
test('Cùng một nút', () => { expect(chung(T, 'ul', 'ul')).toBe('ul') })
test('Không có trong cây', () => { expect(chung(T, 'li1', 'footer')).toBe(null); expect(chung(T, 'x', 'y')).toBe(null); expect(chung(null, 'a', 'b')).toBe(null) })
@@hints
- Hàm con đếm trong cây dưới nút này có mấy nút thuộc { a, b }.
- Nút đầu tiên (tính từ dưới lên) đếm đủ hai chính là đáp án.
- a và b trùng nhau thì chỉ cần đếm đủ một.

@@quiz pv-7-quiz | Độ phức tạp
? `for (const x of a) if (b.includes(x)) ...` với hai mảng dài n là bao nhiêu?
- O(n)
- O(n log n)
+ O(n²)
> includes quét cả mảng b mỗi lần. Đổi b thành Set thì còn O(n).
? `kq = [...kq, x]` bên trong vòng lặp n lần tốn bao nhiêu?
- O(n)
+ O(n²)
- O(1)
> Mỗi vòng chép lại toàn bộ mảng. Trong vòng lặp thì dùng push. Tương tự với { ...o } trong reduce.
? Hàng đợi bằng `mang.shift()` với 1 triệu phần tử có vấn đề gì?
+ shift có thể phải dời cả mảng, nên mỗi lần lấy ra tốn O(n)
- shift không lấy được phần tử đầu
- Không có vấn đề gì
> Dùng một chỉ số đầu chạy tới, hoặc xử lý theo từng lớp như bài mê cung.
? Người phỏng vấn im lặng nhìn bạn viết xong. Nên làm gì tiếp?
- Nói "em xong rồi" và chờ
+ Tự chạy tay một ví dụ, một trường hợp biên, rồi nói độ phức tạp
- Viết lại cho đẹp hơn
> Tự kiểm tra trước khi bị hỏi là một tiêu chí chấm riêng ở nhiều công ty.
