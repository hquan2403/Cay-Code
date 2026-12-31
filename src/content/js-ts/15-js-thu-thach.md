@@unit js-13 | js | Để dành | JavaScript nâng cao: tám bài khó | js
@@summary
Những bài hay gặp ở vòng phỏng vấn từ middle trở lên. Mỗi bài là phiên bản thu nhỏ của một thứ có thật: bộ nhớ đệm, trình quản lý gói, hệ phản ứng của Vue.
@@later
Khi đã xong chặng React. Những bài này ở mức phỏng vấn middle, làm sớm dễ nản mà chưa cần tới.
@@goals
- Chọn cấu trúc dữ liệu phù hợp thay vì cố viết vòng lặp nhanh hơn
- Điều phối nhiều việc bất đồng bộ với giới hạn cho trước
- Tự viết một bộ đọc biểu thức và một hệ thống phản ứng nhỏ
@@guide
- Vẽ ra giấy trước. Bài nào ở đây cũng dễ hơn nhiều khi đã có hình.
- Bí quá 30 phút thì mở một gợi ý, đừng xem ngay lời giải.
@@project
Chọn một bài, viết thành thư viện nhỏ có README và bài kiểm tra, rồi đưa lên npm.
@@docs
- NeetCode Roadmap | https://neetcode.io/roadmap
- MDN: Proxy | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy

@@lesson js-khoang | Gộp lịch họp | medium | 12
@@theory
Có danh sách cuộc họp `[bắt đầu, kết thúc]`, cần biết những khoảng thời gian nào đang bận. Các cuộc họp chồng lên nhau phải gộp lại.

So sánh từng cặp sẽ rất rối, vì gộp hai khoảng xong lại có thể chạm khoảng thứ ba. Mẹo: **sắp xếp theo giờ bắt đầu**. Sau đó, khoảng kế tiếp chỉ có thể chạm vào **khoảng cuối cùng** vừa ghi ra, không thể chạm khoảng nào trước đó.

```text
[1, 4] [2, 5] [7, 9]
 2 <= 4 nên gộp thành [1, 5]
 7 >  5 nên mở khoảng mới
```

"Sắp xếp trước rồi quét một lượt" là mẫu tư duy dùng được cho rất nhiều bài về khoảng, lịch, và tọa độ.
@@task
Viết hàm `gopLich(lich)` nhận mảng các cặp `[batDau, ketThuc]`, trả về các khoảng đã gộp, xếp theo giờ bắt đầu.

- Hai khoảng chạm nhau ở đầu mút, như `[1, 3]` và `[3, 5]`, cũng được gộp
- Không sửa mảng đầu vào và các cặp bên trong
@@starter
function gopLich(lich) {

}

console.log(gopLich([[7, 9], [1, 4], [2, 5]]))
@@solution
function gopLich(lich) {
  const ra = []
  for (const [dau, cuoi] of [...lich].sort((a, b) => a[0] - b[0])) {
    const truoc = ra.at(-1)
    if (truoc && dau <= truoc[1]) truoc[1] = Math.max(truoc[1], cuoi)
    else ra.push([dau, cuoi])
  }
  return ra
}

console.log(gopLich([[7, 9], [1, 4], [2, 5]]))
@@tests
test('Gộp khoảng chồng nhau', () => { expect(gopLich([[7, 9], [1, 4], [2, 5]])).toEqual([[1, 5], [7, 9]]) })
test('Khoảng nằm gọn bên trong', () => { expect(gopLich([[1, 10], [2, 3], [4, 5]])).toEqual([[1, 10]]) })
test('Chạm nhau ở đầu mút', () => { expect(gopLich([[1, 3], [3, 5]])).toEqual([[1, 5]]) })
test('Sắp xếp theo số, không theo chữ', () => { expect(gopLich([[10, 11], [9, 9.5], [2, 3]])).toEqual([[2, 3], [9, 9.5], [10, 11]]) })
test('Không sửa đầu vào', () => { const l = [[2, 5], [1, 4]]; gopLich(l); expect(l).toEqual([[2, 5], [1, 4]]) })
test('Mảng rỗng', () => { expect(gopLich([])).toEqual([]) })
@@hints
- Sắp xếp bản sao: [...lich].sort((a, b) => a[0] - b[0])
- Khi gộp, giờ kết thúc là Math.max của hai bên, vì khoảng sau có thể nằm gọn trong khoảng trước.
- Đẩy cặp mới [dau, cuoi] vào kết quả thay vì đẩy cặp gốc, để không sửa nhầm đầu vào.

@@lesson js-dao | Đếm hòn đảo | medium | 15
@@theory
Bản đồ là một lưới, `1` là đất và `0` là nước. Các ô đất kề nhau theo bốn hướng tạo thành một đảo.

Ý tưởng: đi qua từng ô, gặp ô đất chưa thăm thì **đếm thêm một đảo**, rồi loang ra đánh dấu mọi ô thuộc đảo đó để không đếm lại.

Loang bằng ngăn xếp:

```js
const cho = [[i, j]]
while (cho.length) {
  const [a, b] = cho.pop()
  // ô nằm ngoài, là nước, hoặc đã thăm: bỏ qua
  // còn lại: đánh dấu, rồi thêm bốn ô kề vào cho
}
```

Đây là **DFS**, tìm theo chiều sâu. Công cụ đổ màu trong Paint, dò mìn, và tìm đường trong game đều dùng nó. Viết bằng đệ quy ngắn hơn, nhưng bản đồ lớn có thể làm tràn ngăn xếp.
@@task
Viết hàm `demDao(luoi)` nhận mảng các chuỗi, ví dụ `['110', '000', '011']`, trả về số đảo.
@@starter
function demDao(luoi) {

}

console.log(demDao(['110', '000', '011']))
@@solution
function demDao(luoi) {
  const daTham = new Set()
  let dem = 0
  for (let i = 0; i < luoi.length; i++) {
    for (let j = 0; j < luoi[i].length; j++) {
      if (luoi[i][j] !== '1' || daTham.has(`${i},${j}`)) continue
      dem++
      const cho = [[i, j]]
      while (cho.length) {
        const [a, b] = cho.pop()
        const khoa = `${a},${b}`
        if (luoi[a]?.[b] !== '1' || daTham.has(khoa)) continue
        daTham.add(khoa)
        cho.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1])
      }
    }
  }
  return dem
}

console.log(demDao(['110', '000', '011']))
@@tests
test('Hai đảo', () => { expect(demDao(['110', '000', '011'])).toBe(2) })
test('Chéo nhau không tính là kề', () => { expect(demDao(['101', '010', '101'])).toBe(5) })
test('Đảo hình chữ U', () => { expect(demDao(['101', '101', '111'])).toBe(1) })
test('Toàn nước', () => { expect(demDao(['00', '00'])).toBe(0) })
test('Bản đồ rỗng', () => { expect(demDao([])).toBe(0) })
test('Đảo rất lớn không tràn ngăn xếp', () => { const n = 300; expect(demDao(Array(n).fill('1'.repeat(n))), 'số đảo của lưới 300x300').toBe(1) })
@@hints
- Dùng Set chứa khóa dạng '2,3' để nhớ ô đã thăm.
- luoi[a]?.[b] trả về undefined khi ra ngoài lưới, nên một phép so sánh với '1' xử lý được cả ô nước lẫn ô ngoài lưới.

@@lesson js-lru | Bộ nhớ đệm LRU | hard | 18
@@theory
Bộ nhớ đệm giúp khỏi tính lại, nhưng không thể giữ mọi thứ mãi mãi. Khi đầy, nên bỏ ai? **LRU** (Least Recently Used) bỏ thứ **lâu nhất chưa được dùng tới**. Trình duyệt, cơ sở dữ liệu và CDN đều dùng ý tưởng này.

Yêu cầu khó là cả `get` lẫn `set` phải nhanh, không được duyệt hết bộ nhớ để tìm phần tử cũ nhất.

`Map` trong JavaScript nhớ **thứ tự thêm vào**. Xóa một khóa rồi thêm lại sẽ đưa nó về cuối:

```js
const m = new Map([['a', 1], ['b', 2]])
m.delete('a')
m.set('a', 1)
m.keys().next().value // 'b', khóa đứng đầu
```

Vậy đầu Map là phần tử lâu chưa dùng nhất, cuối Map là phần tử vừa dùng xong.
@@task
Viết class `LRU`:

- `new LRU(sucChua)`
- `get(khoa)`: trả về giá trị, không có thì `undefined`. Đọc cũng tính là **vừa dùng**
- `set(khoa, giaTri)`: thêm hoặc cập nhật, cũng tính là vừa dùng. Vượt sức chứa thì bỏ phần tử lâu chưa dùng nhất
- `size`: số phần tử hiện có
@@starter
class LRU {
  constructor(sucChua) {

  }
}

const c = new LRU(2)
@@solution
class LRU {
  #m = new Map()

  constructor(sucChua) {
    this.sucChua = sucChua
  }

  get size() {
    return this.#m.size
  }

  get(khoa) {
    if (!this.#m.has(khoa)) return undefined
    const giaTri = this.#m.get(khoa)
    this.#m.delete(khoa)
    this.#m.set(khoa, giaTri)
    return giaTri
  }

  set(khoa, giaTri) {
    this.#m.delete(khoa)
    this.#m.set(khoa, giaTri)
    if (this.#m.size > this.sucChua) this.#m.delete(this.#m.keys().next().value)
  }
}

const c = new LRU(2)
@@tests
const day = (...k) => { const c = new LRU(2); k.forEach((x) => c.set(x, x.toUpperCase())); return c }
test('Lưu và đọc', () => { const c = day('a', 'b'); expect(c.get('a')).toBe('A'); expect(c.get('z')).toBeUndefined(); expect(c.size).toBe(2) })
test('Đầy thì bỏ cái cũ nhất', () => { const c = day('a', 'b', 'c'); expect(c.get('a')).toBeUndefined(); expect(c.get('b')).toBe('B'); expect(c.size).toBe(2) })
test('Đọc làm mới thứ tự', () => { const c = day('a', 'b'); c.get('a'); c.set('c', 'C'); expect(c.get('a')).toBe('A'); expect(c.get('b')).toBeUndefined() })
test('Cập nhật cũng làm mới, không tăng size', () => { const c = day('a', 'b'); c.set('a', 1); expect(c.size).toBe(2); c.set('c', 'C'); expect(c.get('a')).toBe(1); expect(c.get('b')).toBeUndefined() })
test('Giá trị undefined và 0 vẫn được lưu', () => { const c = new LRU(2); c.set('a', 0); c.set('b', undefined); expect(c.get('a')).toBe(0); c.get('b'); c.set('c', 1); expect(c.get('a')).toBeUndefined() })
test('Nhanh với 100.000 thao tác', () => { const c = new LRU(5000); const t = performance.now(); for (let i = 0; i < 1e5; i++) { c.set(i, i); c.get(i - 2500) } expect(performance.now() - t, 'thời gian (ms)').toBeLessThan(1000) })
@@hints
- "Làm mới" một khóa nghĩa là delete rồi set lại, để nó về cuối Map.
- Khóa cũ nhất: map.keys().next().value
- Dùng has để kiểm tra tồn tại. Kiểm tra bằng if (giaTri) sẽ sai với 0 và undefined.

@@lesson js-pool | Chạy song song có giới hạn | hard | 18
@@theory
Bạn cần tải 100 ảnh. Tải lần lượt thì quá chậm. `Promise.all` cả trăm thì server chặn bạn vì gửi dồn dập. Cần cách ở giữa: **tối đa 5 việc cùng lúc**, xong việc nào thì lấy việc kế tiếp.

Hình dung như quán có 5 đầu bếp và một chồng phiếu. Mỗi đầu bếp lặp lại: lấy phiếu trên cùng, nấu, xong lấy phiếu kế, đến khi hết phiếu.

```js
async function dauBep() {
  while (conPhieu) {
    const phieu = layPhieu()
    await nau(phieu)
  }
}
await Promise.all([dauBep(), dauBep(), dauBep()])
```

JavaScript chỉ chạy một luồng nên hai đầu bếp không bao giờ giật cùng một phiếu.

Đừng chia sẵn 100 việc thành 20 đợt. Mỗi đợt phải chờ việc chậm nhất, các đầu bếp khác ngồi chơi.
@@task
Viết hàm `chayGioiHan(viec, gioiHan)`:

- `viec` là mảng các **hàm** trả về Promise. Việc chỉ bắt đầu khi hàm được gọi
- Không bao giờ có quá `gioiHan` việc chạy cùng lúc, và luôn chạy nhiều nhất có thể
- Trả về Promise của mảng kết quả, **đúng thứ tự của `viec`** dù việc nào xong trước
- Một việc thất bại thì Promise trả về cũng reject với lỗi đó
@@starter
async function chayGioiHan(viec, gioiHan) {

}

const cham = (ms, x) => () => new Promise((r) => setTimeout(() => r(x), ms))
chayGioiHan([cham(30, 'a'), cham(10, 'b'), cham(20, 'c')], 2).then((kq) => console.log(kq))
@@solution
async function chayGioiHan(viec, gioiHan) {
  const kq = Array(viec.length)
  let ke = 0
  async function tho() {
    while (ke < viec.length) {
      const i = ke++
      kq[i] = await viec[i]()
    }
  }
  await Promise.all(Array.from({ length: gioiHan }, tho))
  return kq
}

const cham = (ms, x) => () => new Promise((r) => setTimeout(() => r(x), ms))
chayGioiHan([cham(30, 'a'), cham(10, 'b'), cham(20, 'c')], 2).then((kq) => console.log(kq))
@@tests
const theo = (ds) => { const s = { dang: 0, max: 0, batDau: [] }; s.viec = ds.map((ms, i) => async () => { s.batDau.push(i); s.max = Math.max(s.max, ++s.dang); await delay(ms); s.dang--; return i }); return s }
test('Kết quả đúng thứ tự', async () => { expect(await chayGioiHan(theo([40, 10, 20]).viec, 2), 'kết quả').toEqual([0, 1, 2]) })
test('Không vượt giới hạn, nhưng dùng hết giới hạn', async () => { const s = theo([20, 20, 20, 20, 20, 20]); await chayGioiHan(s.viec, 3); expect(s.max, 'số việc chạy cùng lúc nhiều nhất').toBe(3) })
test('Xong việc nào lấy ngay việc kế, không chờ cả đợt', async () => { const s = theo([90, 10, 10, 10]); const p = chayGioiHan(s.viec, 2); await delay(65); expect(s.batDau, 'các việc đã bắt đầu sau 65ms').toEqual([0, 1, 2, 3]); await p })
test('Giới hạn lớn hơn số việc', async () => { expect(await chayGioiHan(theo([5, 5]).viec, 10)).toEqual([0, 1]) })
test('Không có việc nào', async () => { expect(await chayGioiHan([], 3)).toEqual([]) })
test('Một việc lỗi', async () => { const loi = async () => { throw new Error('hỏng') }; await expect(chayGioiHan([loi, async () => 1], 2)).rejects.toThrow('hỏng') })
@@hints
- Một biến đếm ke dùng chung cho mọi thợ: const i = ke++ vừa lấy số thứ tự vừa nhường số kế cho người khác.
- Ghi kết quả vào kq[i] chứ không push, nhờ vậy thứ tự luôn đúng.
- Tạo gioiHan thợ bằng Array.from({ length: gioiHan }, tho) rồi Promise.all.

@@lesson js-trie | Gợi ý từ khóa bằng Trie | hard | 20
@@theory
Gõ `ca` vào ô tìm kiếm, danh sách `cà phê`, `cá kho`, `cam` hiện ra tức thì. Lọc `startsWith` trên cả triệu từ ở mỗi phím bấm thì quá chậm.

**Trie** (cây tiền tố) lưu các từ theo từng chữ cái, các từ chung phần đầu thì đi chung đường:

```text
c - a - m      (cam)
      - n      (can)
          - h  (canh)
```

Tìm mọi từ bắt đầu bằng `ca`: đi hai bước tới nút `ca`, rồi gom mọi từ nằm bên dưới. Số bước tìm nút chỉ phụ thuộc độ dài phần đã gõ, **không** phụ thuộc kho có bao nhiêu từ.

Mỗi nút có thể là một `Map` từ chữ cái tới nút con, kèm một dấu cho biết có từ nào kết thúc tại đây không. `can` vừa là một từ, vừa nằm trên đường tới `canh`.
@@task
Viết class `GoiY`:

- `them(tu, diem)`: thêm một từ với điểm phổ biến. Thêm lại từ đã có thì cập nhật điểm
- `tim(dau, toiDa = 5)`: trả về mảng các từ bắt đầu bằng `dau`, điểm cao trước, cùng điểm thì theo thứ tự bảng chữ cái bằng `localeCompare`. Nhiều nhất `toiDa` từ

Không có từ nào khớp thì trả về mảng rỗng.
@@starter
class GoiY {
  them(tu, diem) {

  }

  tim(dau, toiDa = 5) {

  }
}

const g = new GoiY()
@@solution
class GoiY {
  #goc = { con: new Map() }

  them(tu, diem) {
    let nut = this.#goc
    for (const c of tu) {
      if (!nut.con.has(c)) nut.con.set(c, { con: new Map() })
      nut = nut.con.get(c)
    }
    nut.tu = tu
    nut.diem = diem
  }

  tim(dau, toiDa = 5) {
    let nut = this.#goc
    for (const c of dau) {
      nut = nut.con.get(c)
      if (!nut) return []
    }
    const thay = []
    const cho = [nut]
    while (cho.length) {
      const n = cho.pop()
      if (n.tu !== undefined) thay.push(n)
      cho.push(...n.con.values())
    }
    return thay
      .sort((a, b) => b.diem - a.diem || a.tu.localeCompare(b.tu))
      .slice(0, toiDa)
      .map((n) => n.tu)
  }
}

const g = new GoiY()
@@tests
const kho = () => { const g = new GoiY(); for (const [t, d] of [['cam', 5], ['can', 3], ['canh', 9], ['chanh', 7], ['bún', 8]]) g.them(t, d); return g }
test('Tìm theo phần đầu, điểm cao trước', () => { expect(kho().tim('ca')).toEqual(['canh', 'cam', 'can']) })
test('Từ nằm trên đường tới từ khác', () => { expect(kho().tim('can')).toEqual(['canh', 'can']) })
test('Không khớp', () => { expect(kho().tim('x')).toEqual([]); expect(kho().tim('camm')).toEqual([]) })
test('Giới hạn số kết quả', () => { expect(kho().tim('', 2)).toEqual(['canh', 'bún']) })
test('Cùng điểm thì theo bảng chữ cái', () => { const g = new GoiY(); g.them('mb', 1); g.them('ma', 1); g.them('mc', 1); expect(g.tim('m')).toEqual(['ma', 'mb', 'mc']) })
test('Thêm lại thì cập nhật điểm', () => { const g = kho(); g.them('can', 100); expect(g.tim('ca')).toEqual(['can', 'canh', 'cam']) })
test('Phải nhanh với kho lớn', () => { const g = new GoiY(); for (let i = 0; i < 40000; i++) g.them('tu' + i, i); const t = performance.now(); for (let i = 0; i < 3000; i++) g.tim('tu3999'); expect(performance.now() - t, 'thời gian 3000 lần tìm (ms)').toBeLessThan(400) })
@@hints
- Nút có dạng { con: new Map(), tu, diem }. Trường tu chỉ có khi một từ kết thúc ở nút đó.
- them: đi từng chữ cái, chưa có nút con thì tạo.
- tim: đi tới nút của phần đầu, rồi gom mọi nút có tu bằng ngăn xếp như bài đếm đảo.

@@lesson js-topo | Thứ tự cài đặt gói | hard | 18
@@theory
Khi bạn gõ `npm install`, một gói chỉ dùng được sau khi các gói nó cần đã sẵn sàng. Bài toán xếp thứ tự sao cho **ai cần thì đứng sau** gọi là sắp xếp tô-pô.

```js
{ app: ['react', 'router'], router: ['react'], react: [] }
// react, router, app
```

Đệ quy rất tự nhiên ở đây: muốn cài `x`, hãy cài hết các gói `x` cần, rồi mới thêm `x` vào danh sách.

Nguy hiểm nằm ở **vòng lặp phụ thuộc**: `a` cần `b`, `b` lại cần `a`. Đệ quy sẽ chạy mãi. Để phát hiện, mỗi gói có ba trạng thái: chưa đụng tới, **đang xử lý**, đã xong. Gặp lại một gói *đang xử lý* nghĩa là ta vừa đi thành vòng tròn.
@@task
Viết hàm `thuTuCai(goi)` nhận object từ tên gói tới mảng các gói nó cần, trả về mảng tên theo thứ tự cài hợp lệ.

- Duyệt gói theo thứ tự khai báo, và phụ thuộc theo thứ tự trong mảng
- Gói được nhắc tới mà không có trong object thì coi như không cần gì
- Có vòng lặp thì ném `Error` với thông báo ghi rõ đường đi, dạng `Vòng lặp: a -> b -> a`
@@starter
function thuTuCai(goi) {

}

console.log(thuTuCai({ app: ['react', 'router'], router: ['react'], react: [] }))
@@solution
function thuTuCai(goi) {
  const xong = new Set()
  const duong = []

  function cai(ten) {
    if (xong.has(ten)) return
    if (duong.includes(ten)) {
      throw new Error('Vòng lặp: ' + [...duong.slice(duong.indexOf(ten)), ten].join(' -> '))
    }
    duong.push(ten)
    for (const can of goi[ten] ?? []) cai(can)
    duong.pop()
    xong.add(ten)
  }

  Object.keys(goi).forEach(cai)
  return [...xong]
}

console.log(thuTuCai({ app: ['react', 'router'], router: ['react'], react: [] }))
@@tests
test('Phụ thuộc đứng trước', () => { expect(thuTuCai({ app: ['react', 'router'], router: ['react'], react: [] })).toEqual(['react', 'router', 'app']) })
test('Gói dùng chung chỉ cài một lần', () => { expect(thuTuCai({ a: ['c'], b: ['c'], c: [] })).toEqual(['c', 'a', 'b']) })
test('Gói không được khai báo', () => { expect(thuTuCai({ a: ['la'] })).toEqual(['la', 'a']) })
test('Hình thoi không phải vòng lặp', () => { expect(thuTuCai({ a: ['b', 'c'], b: ['d'], c: ['d'], d: [] })).toEqual(['d', 'b', 'c', 'a']) })
test('Phát hiện vòng lặp', () => { expect(() => thuTuCai({ a: ['b'], b: ['a'] })).toThrow('Vòng lặp: a -> b -> a') })
test('Đường đi chỉ gồm phần vòng tròn', () => { expect(() => thuTuCai({ x: ['a'], a: ['b'], b: ['c'], c: ['a'] })).toThrow(/^Vòng lặp: a -> b -> c -> a$/) })
test('Tự cần chính mình', () => { expect(() => thuTuCai({ a: ['a'] })).toThrow('Vòng lặp: a -> a') })
@@hints
- Set nhớ thứ tự thêm vào, nên xong vừa là dấu "đã cài" vừa là kết quả.
- Mảng duong chứa các gói đang xử lý. Vào hàm thì push, ra khỏi hàm thì pop.
- Khi gặp vòng: cắt từ lần xuất hiện đầu của gói đó trong duong, rồi thêm chính nó vào cuối.

@@lesson js-bieu-thuc | Máy tính hiểu ngoặc | hard | 25
@@theory
Làm sao máy hiểu `2 + 3 * (4 - 1)`? Trình duyệt đọc code JavaScript của bạn theo đúng hai bước này:

**1. Tách từ (tokenize).** Chuỗi thành mảng: `['2', '+', '3', '*', '(', ...]`.

**2. Đọc theo ngữ pháp (parse).** Viết mỗi mức ưu tiên thành một hàm, mức thấp gọi mức cao:

```text
tong   = tich  (+ hoặc -  tich)*
tich   = soHang (* hoặc /  soHang)*
soHang = số | -soHang | ( tong )
```

`tong` nhờ `tich` đọc từng số hạng, nên nhân chia tự được tính trước. `soHang` gặp ngoặc thì gọi ngược lại `tong`, nên ngoặc lồng bao nhiêu lớp cũng được. Kỹ thuật này tên là **recursive descent**.

Phép trừ và chia phải tính từ trái sang: `8 - 3 - 2` là `3`. Dùng vòng `while` trong mỗi hàm là đúng ngay.
@@task
Viết hàm `tinh(bieuThuc)` trả về một số. Hỗ trợ `+ - * /`, ngoặc, số thập phân, số âm như `-3` hoặc `2 * -3`, khoảng trắng tùy ý.

Biểu thức sai (ký tự lạ, thiếu ngoặc, thừa toán tử, rỗng) thì ném `Error`.

Không dùng `eval` hay `Function`.
@@starter
function tinh(bieuThuc) {

}

console.log(tinh('2 + 3 * (4 - 1)'))
@@solution
function tinh(bieuThuc) {
  const tu = bieuThuc.match(/\d+(\.\d+)?|[-+*/()]|\S/g) ?? []
  let i = 0

  function tong() {
    let kq = tich()
    while (tu[i] === '+' || tu[i] === '-') kq = tu[i++] === '+' ? kq + tich() : kq - tich()
    return kq
  }

  function tich() {
    let kq = soHang()
    while (tu[i] === '*' || tu[i] === '/') kq = tu[i++] === '*' ? kq * soHang() : kq / soHang()
    return kq
  }

  function soHang() {
    const t = tu[i++]
    if (t === '-') return -soHang()
    if (t === '(') {
      const kq = tong()
      if (tu[i++] !== ')') throw new Error('Thiếu dấu đóng ngoặc')
      return kq
    }
    if (!/^\d/.test(t ?? '')) throw new Error(`Không hiểu "${t ?? 'cuối biểu thức'}"`)
    return Number(t)
  }

  const kq = tong()
  if (i < tu.length) throw new Error(`Thừa "${tu[i]}"`)
  return kq
}

console.log(tinh('2 + 3 * (4 - 1)'))
@@tests
test('Nhân chia trước, cộng trừ sau', () => { expect(tinh('2 + 3 * 4')).toBe(14); expect(tinh('10 - 6 / 2')).toBe(7) })
test('Tính từ trái sang phải', () => { expect(tinh('8 - 3 - 2')).toBe(3); expect(tinh('16 / 4 / 2')).toBe(2) })
test('Ngoặc lồng nhau', () => { expect(tinh('2 * (3 + (4 - 1) * 2)')).toBe(18) })
test('Số thập phân và khoảng trắng', () => { expect(tinh(' 1.5*2 ')).toBe(3) })
test('Số âm', () => { expect(tinh('-3 + 5')).toBe(2); expect(tinh('2 * -3')).toBe(-6); expect(tinh('-(2 + 3)')).toBe(-5) })
test('Biểu thức sai thì báo lỗi', () => { for (const s of ['2 +', '(1 + 2', '1 + 2)', '2 a 3', '', '1 2', '* 3']) expect(() => tinh(s), `tinh('${s}')`).toThrow() })
test('Không dùng eval', () => { expect(/\beval\b|\bFunction\b/.test(source), 'code có dùng eval hoặc Function').toBe(false) })
@@hints
- Tách từ bằng một regex: /\d+(\.\d+)?|[-+*/()]|\S/g. Phần \S ở cuối bắt mọi ký tự lạ để bước sau báo lỗi.
- Dùng biến i chỉ vị trí đang đọc, ba hàm cùng nhìn vào nó.
- Trong soHang: gặp dấu trừ thì trả về -soHang(), gặp mở ngoặc thì gọi tong() rồi kiểm tra đóng ngoặc.
- Đọc xong mà vẫn còn từ thì biểu thức sai, ví dụ '1 2'.

@@lesson js-proxy | Tự viết hệ phản ứng như Vue | hard | 25
@@theory
Trong Vue, bạn viết `gio.soLuong++` và mọi thứ dùng `soLuong` tự cập nhật. Không có `setState`. Phép màu nằm ở `Proxy`, thứ cho phép chen vào mỗi lần đọc, ghi object:

```js
const p = new Proxy(obj, {
  get(o, k) { /* ai đó đọc k */ return o[k] },
  set(o, k, v) { /* ai đó ghi k */ o[k] = v; return true },
})
```

Cả hệ thống chỉ có ba ý:

1. Khi chạy một hàm theo dõi, ghi nó vào biến `dangChay`
2. **Đọc** một thuộc tính trong lúc đó: ghi nhận "`dangChay` phụ thuộc thuộc tính này"
3. **Ghi** một thuộc tính: chạy lại mọi hàm phụ thuộc nó

Người dùng không phải khai báo phụ thuộc. Chỉ cần dùng tới là được ghi nhận.
@@task
1. `phanUng(obj)`: trả về proxy của `obj`
2. `theoDoi(ham)`: chạy `ham` ngay, rồi tự chạy lại mỗi khi một thuộc tính mà nó **đã đọc** thay đổi. Trả về một hàm để dừng theo dõi
3. `tinhToan(ham)`: trả về object có `value` luôn bằng kết quả mới nhất của `ham`

Gán đúng giá trị cũ thì không chạy lại (so bằng `Object.is`). Chỉ cần xử lý object một lớp.
@@starter
let dangChay = null

function phanUng(obj) {
  return obj
}

function theoDoi(ham) {
  ham()
}

function tinhToan(ham) {

}

const gio = phanUng({ gia: 10, soLuong: 2 })
theoDoi(() => console.log('Tổng:', gio.gia * gio.soLuong))
gio.soLuong = 5
@@solution
let dangChay = null

function phanUng(obj) {
  const phuThuoc = new Map()
  return new Proxy(obj, {
    get(o, k) {
      if (dangChay) {
        if (!phuThuoc.has(k)) phuThuoc.set(k, new Set())
        phuThuoc.get(k).add(dangChay)
        dangChay.nguon.add(phuThuoc.get(k))
      }
      return o[k]
    },
    set(o, k, v) {
      if (Object.is(o[k], v)) return true
      o[k] = v
      for (const chay of [...(phuThuoc.get(k) ?? [])]) chay()
      return true
    },
  })
}

function theoDoi(ham) {
  const dung = () => {
    chay.nguon.forEach((tap) => tap.delete(chay))
    chay.nguon.clear()
  }
  const chay = () => {
    dung()
    const truoc = dangChay
    dangChay = chay
    try {
      ham()
    } finally {
      dangChay = truoc
    }
  }
  chay.nguon = new Set()
  chay()
  return dung
}

function tinhToan(ham) {
  const kq = phanUng({ value: undefined })
  theoDoi(() => {
    kq.value = ham()
  })
  return kq
}

const gio = phanUng({ gia: 10, soLuong: 2 })
theoDoi(() => console.log('Tổng:', gio.gia * gio.soLuong))
gio.soLuong = 5
@@tests
test('Chạy ngay và chạy lại khi đổi', () => { const s = phanUng({ n: 1 }); const thay = []; theoDoi(() => thay.push(s.n)); s.n = 2; s.n++; expect(thay, 'các giá trị đã thấy').toEqual([1, 2, 3]) })
test('Chỉ phụ thuộc thứ đã đọc', () => { const s = phanUng({ a: 1, b: 1 }); let lan = 0; theoDoi(() => { s.a; lan++ }); s.b = 5; expect(lan, 'số lần chạy').toBe(1) })
test('Gán giá trị cũ thì không chạy lại', () => { const s = phanUng({ n: NaN }); let lan = 0; theoDoi(() => { s.n; lan++ }); s.n = NaN; expect(lan, 'số lần chạy').toBe(1) })
test('Dừng theo dõi', () => { const s = phanUng({ n: 1 }); let lan = 0; const dung = theoDoi(() => { s.n; lan++ }); dung(); s.n = 2; expect(lan, 'số lần chạy').toBe(1); expect(s.n, 'giá trị của s.n').toBe(2) })
test('Giá trị tính toán', () => { const s = phanUng({ gia: 10, so: 2 }); const tong = tinhToan(() => s.gia * s.so); expect(tong.value).toBe(20); s.so = 3; expect(tong.value).toBe(30) })
test('Theo dõi một giá trị tính toán', () => { const s = phanUng({ n: 1 }); const doi = tinhToan(() => s.n * 2); const thay = []; theoDoi(() => thay.push(doi.value)); s.n = 5; expect(thay, 'các giá trị đã thấy').toEqual([2, 10]) })
test('Hai hàm theo dõi cùng một thứ', () => { const s = phanUng({ n: 0 }); let a = 0, b = 0; theoDoi(() => { a = s.n }); theoDoi(() => { b = s.n * 10 }); s.n = 3; expect([a, b], '[a, b]').toEqual([3, 30]) })
@@hints
- Mỗi proxy giữ một Map: thuộc tính tới Set các hàm phụ thuộc nó.
- Trong set, lặp trên bản sao [...tap], vì hàm chạy lại sẽ tự ghi danh và làm Set thay đổi ngay lúc đang lặp.
- dangChay phải được trả về giá trị trước đó sau khi chạy xong, để tinhToan nằm trong theoDoi vẫn đúng.
- tinhToan ghép từ hai hàm kia: một phanUng({ value }) và một theoDoi cập nhật nó.

@@quiz js-13-quiz | Ôn tập: Nâng cao
? Vì sao gộp khoảng thời gian cần sắp xếp trước?
- Để kết quả nhìn đẹp hơn
+ Để mỗi khoảng chỉ cần so với khoảng cuối cùng vừa ghi
- Vì Math.max chỉ chạy trên mảng đã sắp xếp
- Để dùng được tìm kiếm nhị phân
> Khi đã xếp theo giờ bắt đầu, khoảng mới không thể chạm vào khoảng nào trước khoảng cuối cùng.
? Trong bộ nhớ LRU dùng Map, vì sao get phải xóa rồi thêm lại khóa?
- Để giải phóng bộ nhớ
- Vì Map không cho đọc hai lần
+ Để khóa về cuối, đánh dấu là vừa được dùng
- Để giá trị được sao chép
> Map nhớ thứ tự thêm vào. Khóa đứng đầu là khóa lâu nhất chưa được đụng tới.
? Promise.all với 1000 request có vấn đề gì?
- Nó chạy lần lượt nên rất chậm
- Kết quả sai thứ tự
+ Cả 1000 request được gửi cùng lúc, dễ bị server từ chối
- Nó chỉ nhận tối đa 100 Promise
> Promise.all không giới hạn số việc. Muốn giới hạn phải tự điều phối như bài chạy song song có giới hạn.
? Khi sắp xếp thứ tự cài gói, dấu hiệu nào cho biết có vòng lặp?
- Gặp lại một gói đã cài xong
+ Gặp lại một gói đang được xử lý
- Một gói có hơn hai phụ thuộc
- Một gói không có phụ thuộc nào
> Gặp gói đã xong là chuyện bình thường, nhiều gói dùng chung một thư viện. Gặp gói đang xử lý nghĩa là đường đi quay về chính nó.
