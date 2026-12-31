@@unit da-tim-duong | dsa | Dự án thực tế | Tìm đường trong mê cung | jsx
@@summary
Bạn đã viết BFS và Dijkstra bằng số. Giờ hãy nhìn chúng chạy: từng ô sáng lên theo đúng thứ tự thuật toán xét tới, rồi đường đi hiện ra. Cuối dự án có A*, thuật toán dẫn đường của phần lớn trò chơi.
@@brief
- Đọc bản đồ từ chữ, có tường và bùn
- BFS, Dijkstra và A* chạy trên cùng một bản đồ
- Xem thuật toán loang ra từng ô một
- Bấm để xây hoặc phá tường, rồi so sánh ba cách
@@goals
- Tách thuật toán khỏi phần vẽ, để một giao diện chạy được nhiều thuật toán
- Biến một kết quả tính tức thì thành hoạt ảnh từng bước
- Hiểu vì sao A* xét ít ô hơn mà vẫn đúng
@@guide
- Ba bước đầu chỉ có hàm thuần. Dùng console.log và bài chấm để kiểm tra.
- Từ bước 4, mở khung xem trước và bấm Tìm đường. Đổi BAN_DO thành mê cung của bạn cũng được.
- Mỗi ô được đánh số từ 0, đi hết hàng này tới hàng sau. Có số cột là đổi qua lại được.
@@project
Thêm nút tạo mê cung ngẫu nhiên bằng quay lui, và cho kéo chuột để vẽ tường liền một mạch.
@@docs
- Red Blob Games: Introduction to A* | https://www.redblobgames.com/pathfinding/a-star/introduction.html
- React: useEffect | https://react.dev/reference/react/useEffect

@@lesson da-tim-duong-1 | Bước 1: Từ chữ thành lưới | easy | 12
@@theory
Bản đồ viết bằng chữ vừa dễ nhìn vừa dễ sửa:

```
S.#
..E
```

Thay vì mảng hai chiều, ta dồn tất cả vào **một** mảng `o` và nhớ số cột. Ô ở hàng `h`, cột `c` có số thứ tự `h * cot + c`. Từ số `i` đổi ngược lại: cột là `i % cot`, hàng là `Math.floor(i / cot)`.

Một con số làm khóa cho `Map` và `Set` gọn hơn nhiều so với cặp `[h, c]`: hai mảng `[1, 2]` khác nhau không bao giờ bằng nhau.

Bốn hàng xóm của `i` là `i - cot`, `i + 1`, `i + cot`, `i - 1`. Coi chừng **mép bản đồ**: ô cuối hàng cộng 1 thì nhảy sang đầu hàng dưới, hai ô đó không hề cạnh nhau.
@@task
Viết hai hàm:

- `docLuoi(chu)` trả về `{ o, cot, dau, dich }`: mảng ký tự, số cột, số thứ tự của ô `S` và ô `E`. Bỏ các dòng trống ở đầu và cuối
- `ke(luoi, i)`: mảng số thứ tự các ô cạnh `i` mà đi vào được, theo thứ tự **trên, phải, dưới, trái**. Tường `#` thì không vào được
@@starter
import { useEffect, useMemo, useState } from 'react'

// S: xuất phát, E: đích, #: tường, ~: bùn
const BAN_DO = `
S.....#.......
.####.#.#####.
....#...#.....
.##.#####.###.
..#.~~~~~...#.
#.#.#####.#.#.
..#.......#..E
.####.#####.#.
......#.......
`

function docLuoi(chu) {
  const dong = chu.trim().split('\n')

}

function ke({ o, cot }, i) {}

console.log(docLuoi('S.#\n..E'))

export default function App() {
  return <h1>Tìm đường</h1>
}
@@solution
import { useEffect, useMemo, useState } from 'react'

// S: xuất phát, E: đích, #: tường, ~: bùn
const BAN_DO = `
S.....#.......
.####.#.#####.
....#...#.....
.##.#####.###.
..#.~~~~~...#.
#.#.#####.#.#.
..#.......#..E
.####.#####.#.
......#.......
`

function docLuoi(chu) {
  const dong = chu.trim().split('\n')
  const o = dong.join('').split('')
  return { o, cot: dong[0].length, dau: o.indexOf('S'), dich: o.indexOf('E') }
}

function ke({ o, cot }, i) {
  const c = i % cot
  return [i - cot, c < cot - 1 ? i + 1 : -1, i + cot, c > 0 ? i - 1 : -1]
    .filter((k) => k >= 0 && k < o.length && o[k] !== '#')
}

console.log(docLuoi('S.#\n..E'))

export default function App() {
  return <h1>Tìm đường</h1>
}
@@tests
const nho = '\nS.#\n..E\n'
test('Đọc bản đồ', () => { expect(docLuoi(nho)).toEqual({ o: ['S', '.', '#', '.', '.', 'E'], cot: 3, dau: 0, dich: 5 }) })
test('Hàng xóm theo thứ tự trên, phải, dưới, trái', () => { const l = docLuoi('...\n.S.\n..E'); expect(ke(l, 4)).toEqual([1, 5, 7, 3]) })
test('Không đi xuyên mép bản đồ', () => { const l = docLuoi('S..\n..E'); expect(ke(l, 2), 'cuối hàng đầu').toEqual([5, 1]); expect(ke(l, 3), 'đầu hàng hai').toEqual([0, 4]) })
test('Không vào tường', () => { expect(ke(docLuoi(nho), 1)).toEqual([4, 0]) })
@@hints
- dong.join('').split('') cho ra mảng ký tự của cả bản đồ.
- indexOf('S') cho luôn số thứ tự của ô xuất phát.
- Chỉ được sang phải khi cột nhỏ hơn cot - 1, sang trái khi cột lớn hơn 0. Trên và dưới thì kiểm tra số có nằm trong mảng không.

@@lesson da-tim-duong-2 | Bước 2: Loang như nước | medium | 14
@@theory
BFS ở đây trả về **hai** thứ:

- `tham`: các ô theo đúng thứ tự được xét. Đây là nguyên liệu cho hoạt ảnh
- `duong`: đường đi ngắn nhất

Thuật toán chạy xong trong chưa tới một mili giây. Hoạt ảnh sau này chỉ là **phát lại** mảng `tham` thật chậm. Tách như vậy thì hàm tìm đường không cần biết gì về màn hình, và rất dễ kiểm tra.
@@task
Viết `loang(luoi)` trả về `{ tham, duong }`:

- `tham`: các ô lấy ra khỏi hàng đợi, bắt đầu bằng ô xuất phát, dừng ngay khi lấy ra ô đích (tính cả ô đích)
- `duong`: từ xuất phát tới đích, tính cả hai đầu. Không tới được thì là `[]`

Xét hàng xóm theo thứ tự mà `ke` trả về.
@@solution
import { useEffect, useMemo, useState } from 'react'

// S: xuất phát, E: đích, #: tường, ~: bùn
const BAN_DO = `
S.....#.......
.####.#.#####.
....#...#.....
.##.#####.###.
..#.~~~~~...#.
#.#.#####.#.#.
..#.......#..E
.####.#####.#.
......#.......
`

function docLuoi(chu) {
  const dong = chu.trim().split('\n')
  const o = dong.join('').split('')
  return { o, cot: dong[0].length, dau: o.indexOf('S'), dich: o.indexOf('E') }
}

function ke({ o, cot }, i) {
  const c = i % cot
  return [i - cot, c < cot - 1 ? i + 1 : -1, i + cot, c > 0 ? i - 1 : -1]
    .filter((k) => k >= 0 && k < o.length && o[k] !== '#')
}

function lanNguoc(toiTu, dich) {
  const duong = []
  for (let i = dich; i !== -1; i = toiTu.get(i)) duong.push(i)
  return duong.reverse()
}

function loang(luoi) {
  const toiTu = new Map([[luoi.dau, -1]])
  const hang = [luoi.dau]
  const tham = []
  for (let n = 0; n < hang.length; n++) {
    const i = hang[n]
    tham.push(i)
    if (i === luoi.dich) return { tham, duong: lanNguoc(toiTu, i) }
    for (const k of ke(luoi, i)) if (!toiTu.has(k)) {
      toiTu.set(k, i)
      hang.push(k)
    }
  }
  return { tham, duong: [] }
}

console.log(loang(docLuoi(BAN_DO)))

export default function App() {
  return <h1>Tìm đường</h1>
}
@@tests
test('Đường ngắn nhất', () => { const l = docLuoi('S.#\n..E'); expect(loang(l).duong).toEqual([0, 1, 4, 5]) })
test('Thứ tự xét từng ô', () => { const l = docLuoi('S.#\n..E'); expect(loang(l).tham).toEqual([0, 1, 3, 4, 5]) })
test('Không có đường', () => { const kq = loang(docLuoi('S#E')); expect(kq.duong).toEqual([]); expect(kq.tham).toEqual([0]) })
test('Mỗi ô chỉ xét một lần, đường liền mạch', () => { const l = docLuoi(BAN_DO); const { tham, duong } = loang(l); expect(new Set(tham).size).toBe(tham.length); expect(duong.at(-1)).toBe(l.dich); expect(duong.slice(1).every((x, n) => ke(l, duong[n]).includes(x)), 'các ô nối liền nhau').toBe(true) })
@@hints
- Dùng một Map ghi "tới ô này từ ô nào", ô xuất phát ghi là -1.
- Duyệt hàng đợi bằng chỉ số n, vừa đi vừa push thêm vào cuối.
- Tới đích thì lần ngược theo Map rồi reverse.

@@lesson da-tim-duong-3 | Bước 3: Bùn thì đi chậm | hard | 18
@@theory
Ô bùn `~` tốn **5** lần công sức so với ô thường. Đường ít bước nhất giờ chưa chắc là đường rẻ nhất, nên cần Dijkstra.

Quy ước: giá của một đường là tổng giá các ô **đi vào**, không tính ô xuất phát.

Bài Dijkstra ở chương trước dùng heap. Bản đồ này chỉ có hơn trăm ô, nên quét một lượt để tìm ô gần nhất là đủ nhanh, và code ngắn hơn. Khi bản đồ lên hàng nghìn ô thì thay bằng heap.

Các ô đang chờ xét để trong một `Set`. `Set` nhớ thứ tự thêm vào, nên khi nhiều ô cùng khoảng cách thì ô vào trước được xét trước.
@@task
1. `gia(luoi, i)`: giá đi vào ô `i`, bùn là `5`, còn lại là `1`
2. `tongGia(luoi, duong)`: tổng giá của một đường, không tính ô đầu
3. `reNhat(luoi)`: trả về `{ tham, duong }` như `loang`, nhưng `duong` có tổng giá nhỏ nhất. `tham` là các ô theo thứ tự được **chốt**
@@solution
import { useEffect, useMemo, useState } from 'react'

// S: xuất phát, E: đích, #: tường, ~: bùn
const BAN_DO = `
S.....#.......
.####.#.#####.
....#...#.....
.##.#####.###.
..#.~~~~~...#.
#.#.#####.#.#.
..#.......#..E
.####.#####.#.
......#.......
`

function docLuoi(chu) {
  const dong = chu.trim().split('\n')
  const o = dong.join('').split('')
  return { o, cot: dong[0].length, dau: o.indexOf('S'), dich: o.indexOf('E') }
}

function ke({ o, cot }, i) {
  const c = i % cot
  return [i - cot, c < cot - 1 ? i + 1 : -1, i + cot, c > 0 ? i - 1 : -1]
    .filter((k) => k >= 0 && k < o.length && o[k] !== '#')
}

function lanNguoc(toiTu, dich) {
  const duong = []
  for (let i = dich; i !== -1; i = toiTu.get(i)) duong.push(i)
  return duong.reverse()
}

function loang(luoi) {
  const toiTu = new Map([[luoi.dau, -1]])
  const hang = [luoi.dau]
  const tham = []
  for (let n = 0; n < hang.length; n++) {
    const i = hang[n]
    tham.push(i)
    if (i === luoi.dich) return { tham, duong: lanNguoc(toiTu, i) }
    for (const k of ke(luoi, i)) if (!toiTu.has(k)) {
      toiTu.set(k, i)
      hang.push(k)
    }
  }
  return { tham, duong: [] }
}

const gia = (luoi, i) => (luoi.o[i] === '~' ? 5 : 1)
const tongGia = (luoi, duong) => duong.slice(1).reduce((t, i) => t + gia(luoi, i), 0)

function reNhat(luoi) {
  const xa = new Map([[luoi.dau, 0]])
  const toiTu = new Map([[luoi.dau, -1]])
  const cho = new Set([luoi.dau])
  const tham = []
  while (cho.size) {
    let i = -1
    let nho = Infinity
    for (const k of cho) if (xa.get(k) < nho) {
      i = k
      nho = xa.get(k)
    }
    cho.delete(i)
    tham.push(i)
    if (i === luoi.dich) return { tham, duong: lanNguoc(toiTu, i) }
    for (const k of ke(luoi, i)) {
      const moi = xa.get(i) + gia(luoi, k)
      if (moi < (xa.get(k) ?? Infinity)) {
        xa.set(k, moi)
        toiTu.set(k, i)
        cho.add(k)
      }
    }
  }
  return { tham, duong: [] }
}

const thu = docLuoi(BAN_DO)
console.log('BFS:', tongGia(thu, loang(thu).duong), 'Dijkstra:', tongGia(thu, reNhat(thu).duong))

export default function App() {
  return <h1>Tìm đường</h1>
}
@@tests
test('Giá của ô và của đường', () => { const l = docLuoi('S~.E'); expect([gia(l, 1), gia(l, 2), gia(l, 3)]).toEqual([5, 1, 1]); expect(tongGia(l, [0, 1, 2, 3])).toBe(7); expect(tongGia(l, [])).toBe(0) })
test('Đi vòng để tránh bùn', () => { const l = docLuoi('S~E\n...'); expect(loang(l).duong).toEqual([0, 1, 2]); expect(reNhat(l).duong).toEqual([0, 3, 4, 5, 2]) })
test('Bùn mà rẻ hơn thì vẫn lội', () => { const l = docLuoi('S~E\n.#.\n...\n...'); expect(tongGia(l, reNhat(l).duong)).toBe(6) })
test('Trên bản đồ lớn, rẻ hơn BFS', () => { const l = docLuoi(BAN_DO); const re = tongGia(l, reNhat(l).duong); expect(re).toBeLessThan(tongGia(l, loang(l).duong)); expect(re).toBe(23) })
test('Dừng khi chốt được đích', () => { const { tham } = reNhat(docLuoi('SE..')); expect(tham).toEqual([0, 1]) })
test('Dijkstra báo khi không có đường', () => { expect(reNhat(docLuoi('S.#E')).duong).toEqual([]) })
@@hints
- Lặp khi Set các ô chờ còn phần tử: tìm ô có khoảng cách nhỏ nhất, xóa khỏi Set, thêm vào tham.
- Đi qua i tới k tốn xa.get(i) + gia(luoi, k). Nhỏ hơn giá trị đang biết thì cập nhật.
- Dùng lại hàm lần ngược của bước 2.

@@lesson da-tim-duong-4 | Bước 4: Nhìn nó chạy | hard | 22
@@theory
Có `tham` rồi thì hoạt ảnh chỉ cần **một con số**: đã phát tới bước thứ mấy.

```jsx
useEffect(() => {
  if (!kq || xong) return
  const id = setInterval(() => setBuoc((b) => b + 1), nhip)
  return () => clearInterval(id)
}, [kq, xong, nhip])
```

Mọi thứ khác **tính ra được** từ `kq` và `buoc`, nên không cần thêm state: ô nào đã xét là `kq.tham.slice(0, buoc)`, chạy xong chưa là `buoc >= kq.tham.length`.

Hàm dọn dẹp rất quan trọng: đổi thuật toán giữa chừng mà không `clearInterval` thì hai bộ đếm cùng chạy.

Các thuật toán cùng nhận `luoi` và cùng trả `{ tham, duong }`, nên cất vào một bảng tra. Thêm thuật toán mới chỉ là thêm một dòng. Bạn vừa dùng pattern Strategy.
@@task
`App({ banDo, nhip })`, mặc định là `BAN_DO` và 25 mili giây mỗi ô:

1. `<select aria-label="Thuật toán">` có `BFS` và `Dijkstra`. Đổi thuật toán thì xóa kết quả cũ
2. Nút `Tìm đường`
3. `<div role="grid" aria-label="Bản đồ">` chứa các ô `role="gridcell"`. Mỗi ô có `data-tham` và `data-duong` là `true` hoặc `false`
4. Bấm nút: các ô lần lượt được đánh dấu đã xét theo `tham`. Xét hết rồi mới hiện đường đi
5. Khi xong, `<p role="status">` hiện `Đi 5 bước, giá 9, đã xét 12 ô`, hoặc `Không có đường tới đích`
@@solution
import { useEffect, useMemo, useState } from 'react'

// S: xuất phát, E: đích, #: tường, ~: bùn
const BAN_DO = `
S.....#.......
.####.#.#####.
....#...#.....
.##.#####.###.
..#.~~~~~...#.
#.#.#####.#.#.
..#.......#..E
.####.#####.#.
......#.......
`

function docLuoi(chu) {
  const dong = chu.trim().split('\n')
  const o = dong.join('').split('')
  return { o, cot: dong[0].length, dau: o.indexOf('S'), dich: o.indexOf('E') }
}

function ke({ o, cot }, i) {
  const c = i % cot
  return [i - cot, c < cot - 1 ? i + 1 : -1, i + cot, c > 0 ? i - 1 : -1]
    .filter((k) => k >= 0 && k < o.length && o[k] !== '#')
}

function lanNguoc(toiTu, dich) {
  const duong = []
  for (let i = dich; i !== -1; i = toiTu.get(i)) duong.push(i)
  return duong.reverse()
}

function loang(luoi) {
  const toiTu = new Map([[luoi.dau, -1]])
  const hang = [luoi.dau]
  const tham = []
  for (let n = 0; n < hang.length; n++) {
    const i = hang[n]
    tham.push(i)
    if (i === luoi.dich) return { tham, duong: lanNguoc(toiTu, i) }
    for (const k of ke(luoi, i)) if (!toiTu.has(k)) {
      toiTu.set(k, i)
      hang.push(k)
    }
  }
  return { tham, duong: [] }
}

const gia = (luoi, i) => (luoi.o[i] === '~' ? 5 : 1)
const tongGia = (luoi, duong) => duong.slice(1).reduce((t, i) => t + gia(luoi, i), 0)

function reNhat(luoi) {
  const xa = new Map([[luoi.dau, 0]])
  const toiTu = new Map([[luoi.dau, -1]])
  const cho = new Set([luoi.dau])
  const tham = []
  while (cho.size) {
    let i = -1
    let nho = Infinity
    for (const k of cho) if (xa.get(k) < nho) {
      i = k
      nho = xa.get(k)
    }
    cho.delete(i)
    tham.push(i)
    if (i === luoi.dich) return { tham, duong: lanNguoc(toiTu, i) }
    for (const k of ke(luoi, i)) {
      const moi = xa.get(i) + gia(luoi, k)
      if (moi < (xa.get(k) ?? Infinity)) {
        xa.set(k, moi)
        toiTu.set(k, i)
        cho.add(k)
      }
    }
  }
  return { tham, duong: [] }
}

const CACH = { BFS: loang, Dijkstra: reNhat }

const NEN = { '#': '#3b352f', '~': '#b08a5b', S: '#2f9d58', E: '#e5304f' }

export default function App({ banDo = BAN_DO, nhip = 25 }) {
  const luoi = useMemo(() => docLuoi(banDo), [banDo])
  const [cach, setCach] = useState('BFS')
  const [kq, setKq] = useState(null)
  const [buoc, setBuoc] = useState(0)
  const xong = kq && buoc >= kq.tham.length

  useEffect(() => {
    if (!kq || xong) return
    const id = setInterval(() => setBuoc((b) => b + 1), nhip)
    return () => clearInterval(id)
  }, [kq, xong, nhip])

  const daTham = new Set(kq?.tham.slice(0, buoc))
  const tren = new Set(xong ? kq.duong : [])

  return (
    <main>
      <h1>Tìm đường</h1>
      <p>
        <select aria-label="Thuật toán" value={cach} onChange={(e) => { setCach(e.target.value); setKq(null) }}>
          {Object.keys(CACH).map((t) => <option key={t}>{t}</option>)}
        </select>{' '}
        <button onClick={() => { setKq(CACH[cach](luoi)); setBuoc(0) }}>Tìm đường</button>
      </p>
      <div role="grid" aria-label="Bản đồ" style={{ display: 'grid', gridTemplateColumns: `repeat(${luoi.cot}, 26px)`, gap: 2 }}>
        {luoi.o.map((o, i) => (
          <div
            key={i}
            role="gridcell"
            data-tham={daTham.has(i)}
            data-duong={tren.has(i)}
            style={{
              height: 26, borderRadius: 5, transition: 'background .2s',
              background: NEN[o] && (o !== '~' || !tren.has(i)) ? NEN[o] : tren.has(i) ? '#f2c14e' : daTham.has(i) ? '#9cc9ee' : '#e9e4dc',
              outline: o === '~' && daTham.has(i) ? '2px solid #9cc9ee' : 'none',
            }}
          />
        ))}
      </div>
      <p role="status">
        {xong && (kq.duong.length
          ? `Đi ${kq.duong.length - 1} bước, giá ${tongGia(luoi, kq.duong)}, đã xét ${kq.tham.length} ô`
          : 'Không có đường tới đích')}
      </p>
    </main>
  )
}
@@tests
const o = () => screen.getAllByRole('gridcell')
const co = (ten) => o().flatMap((x, i) => (x.dataset[ten] === 'true' ? [i] : []))
const chay = async (map, cach) => { render(<App banDo={map} nhip={1} />); if (cach) await user.selectOptions(screen.getByLabelText('Thuật toán'), cach); await user.click(screen.getByRole('button', { name: 'Tìm đường' })) }
test('Vẽ đủ ô, chưa ô nào được đánh dấu', () => { render(<App />); expect(o()).toHaveLength(126); expect(co('tham')).toEqual([]) })
test('BFS chạy xong thì hiện đường và số liệu', async () => { await chay('S~E\n...'); await screen.findByText('Đi 2 bước, giá 6, đã xét 4 ô'); expect(co('duong')).toEqual([0, 1, 2]) })
test('Dijkstra tránh bùn', async () => { await chay('S~E\n...', 'Dijkstra'); await screen.findByText(/^Đi 4 bước, giá 4/); expect(co('duong')).toEqual([0, 2, 3, 4, 5]) })
test('Không có đường', async () => { await chay('S.#E'); await screen.findByText('Không có đường tới đích') })
test('Các ô sáng dần, chưa hiện đường giữa chừng', async () => { render(<App banDo={'S.........E'} nhip={40} />); await user.click(screen.getByRole('button', { name: 'Tìm đường' })); await waitFor(() => expect(co('tham').length).toBeGreaterThan(1)); expect(co('tham').length).toBeLessThan(11); expect(co('duong')).toEqual([]) })
test('Đổi thuật toán thì xóa kết quả cũ', async () => { await chay('S.E'); await screen.findByText(/^Đi 2 bước/); await user.selectOptions(screen.getByLabelText('Thuật toán'), 'Dijkstra'); expect(co('tham')).toEqual([]); expect(screen.getByRole('status').textContent).toBe('') })
@@hints
- Hai state là đủ: kq (kết quả của thuật toán) và buoc (đã phát tới đâu).
- const CACH = { BFS: loang, Dijkstra: reNhat }, rồi gọi CACH[cach](luoi).
- Tạo Set từ kq.tham.slice(0, buoc) để kiểm tra từng ô cho nhanh.

@@lesson da-tim-duong-5 | Bước 5: A* và những bức tường của bạn | hard | 22
@@theory
Dijkstra loang đều ra mọi phía, kể cả phía ngược với đích. **A\*** thêm một phỏng đoán: ưu tiên ô có

```
đã đi + đoán số còn lại
```

nhỏ nhất. Đoán bằng khoảng cách đi ngang dọc, coi như không có tường và bùn:

```
|cột - cột đích| + |hàng - hàng đích|
```

Điều kiện để A\* luôn đúng: phỏng đoán **không bao giờ lớn hơn thực tế**. Đoán như trên thỏa điều kiện, vì mỗi bước tốn ít nhất 1. Đoán bằng 0 thì A\* trở lại thành Dijkstra, nên bạn chỉ cần thêm **một tham số** vào `reNhat`.

Phần giao diện: ô giờ bấm được để xây hoặc phá tường. Hãy thay ô bằng `<button role="gridcell">` để dùng được cả bàn phím. `luoi` chuyển từ giá trị tính sẵn sang state. Phương thức `mang.with(i, x)` trả về mảng mới đã thay phần tử `i`, rất hợp với React.
@@task
1. `doan(luoi, i)`: khoảng cách ngang dọc từ ô `i` tới đích
2. Thêm `A*` vào danh sách thuật toán. Giá đường đi phải bằng Dijkstra
3. Bấm vào ô thường hoặc ô bùn thì thành tường, bấm vào tường thì thành ô thường. Không đụng được vào `S` và `E`. Mỗi lần đổi thì xóa kết quả cũ
4. Mỗi ô có `aria-label` dạng `Hàng 1 cột 2`, đếm từ 1
5. Nút `So sánh` hiện một bảng ba dòng: tên cách, giá, số ô đã xét
@@solution
import { useEffect, useState } from 'react'

// S: xuất phát, E: đích, #: tường, ~: bùn
const BAN_DO = `
S.....#.......
.####.#.#####.
....#...#.....
.##.#####.###.
..#.~~~~~...#.
#.#.#####.#.#.
..#.......#..E
.####.#####.#.
......#.......
`

function docLuoi(chu) {
  const dong = chu.trim().split('\n')
  const o = dong.join('').split('')
  return { o, cot: dong[0].length, dau: o.indexOf('S'), dich: o.indexOf('E') }
}

function ke({ o, cot }, i) {
  const c = i % cot
  return [i - cot, c < cot - 1 ? i + 1 : -1, i + cot, c > 0 ? i - 1 : -1]
    .filter((k) => k >= 0 && k < o.length && o[k] !== '#')
}

function lanNguoc(toiTu, dich) {
  const duong = []
  for (let i = dich; i !== -1; i = toiTu.get(i)) duong.push(i)
  return duong.reverse()
}

function loang(luoi) {
  const toiTu = new Map([[luoi.dau, -1]])
  const hang = [luoi.dau]
  const tham = []
  for (let n = 0; n < hang.length; n++) {
    const i = hang[n]
    tham.push(i)
    if (i === luoi.dich) return { tham, duong: lanNguoc(toiTu, i) }
    for (const k of ke(luoi, i)) if (!toiTu.has(k)) {
      toiTu.set(k, i)
      hang.push(k)
    }
  }
  return { tham, duong: [] }
}

const gia = (luoi, i) => (luoi.o[i] === '~' ? 5 : 1)
const tongGia = (luoi, duong) => duong.slice(1).reduce((t, i) => t + gia(luoi, i), 0)

// Đoán số bước còn lại, bỏ qua tường và bùn. Không bao giờ đoán quá.
const doan = ({ cot, dich }, i) =>
  Math.abs((i % cot) - (dich % cot)) + Math.abs(Math.floor(i / cot) - Math.floor(dich / cot))

function reNhat(luoi, uoc = () => 0) {
  const xa = new Map([[luoi.dau, 0]])
  const toiTu = new Map([[luoi.dau, -1]])
  const cho = new Set([luoi.dau])
  const tham = []
  while (cho.size) {
    let i = -1
    let nho = Infinity
    for (const k of cho) {
      const diem = xa.get(k) + uoc(luoi, k)
      if (diem < nho) {
        i = k
        nho = diem
      }
    }
    cho.delete(i)
    tham.push(i)
    if (i === luoi.dich) return { tham, duong: lanNguoc(toiTu, i) }
    for (const k of ke(luoi, i)) {
      const moi = xa.get(i) + gia(luoi, k)
      if (moi < (xa.get(k) ?? Infinity)) {
        xa.set(k, moi)
        toiTu.set(k, i)
        cho.add(k)
      }
    }
  }
  return { tham, duong: [] }
}

const CACH = { BFS: loang, Dijkstra: reNhat, 'A*': (luoi) => reNhat(luoi, doan) }

const NEN = { '#': '#3b352f', '~': '#b08a5b', S: '#2f9d58', E: '#e5304f' }

export default function App({ banDo = BAN_DO, nhip = 25 }) {
  const [luoi, setLuoi] = useState(() => docLuoi(banDo))
  const [cach, setCach] = useState('BFS')
  const [kq, setKq] = useState(null)
  const [buoc, setBuoc] = useState(0)
  const [bang, setBang] = useState(null)
  const xong = kq && buoc >= kq.tham.length

  useEffect(() => {
    if (!kq || xong) return
    const id = setInterval(() => setBuoc((b) => b + 1), nhip)
    return () => clearInterval(id)
  }, [kq, xong, nhip])

  const daTham = new Set(kq?.tham.slice(0, buoc))
  const tren = new Set(xong ? kq.duong : [])

  const doiTuong = (i) => {
    if (i === luoi.dau || i === luoi.dich) return
    setLuoi({ ...luoi, o: luoi.o.with(i, luoi.o[i] === '#' ? '.' : '#') })
    setKq(null)
    setBang(null)
  }
  const soSanh = () => setBang(Object.entries(CACH).map(([ten, tim]) => {
    const { duong, tham } = tim(luoi)
    return { ten, gia: duong.length ? tongGia(luoi, duong) : 'không tới được', xet: tham.length }
  }))

  return (
    <main>
      <h1>Tìm đường</h1>
      <p>
        <select aria-label="Thuật toán" value={cach} onChange={(e) => { setCach(e.target.value); setKq(null) }}>
          {Object.keys(CACH).map((t) => <option key={t}>{t}</option>)}
        </select>{' '}
        <button onClick={() => { setKq(CACH[cach](luoi)); setBuoc(0) }}>Tìm đường</button>{' '}
        <button onClick={soSanh}>So sánh</button>
      </p>
      <div role="grid" aria-label="Bản đồ" style={{ display: 'grid', gridTemplateColumns: `repeat(${luoi.cot}, 26px)`, gap: 2 }}>
        {luoi.o.map((o, i) => (
          <button
            key={i}
            role="gridcell"
            aria-label={`Hàng ${Math.floor(i / luoi.cot) + 1} cột ${(i % luoi.cot) + 1}`}
            data-tham={daTham.has(i)}
            data-duong={tren.has(i)}
            onClick={() => doiTuong(i)}
            style={{
              height: 26, padding: 0, border: 0, borderRadius: 5, transition: 'background .2s',
              background: NEN[o] && (o !== '~' || !tren.has(i)) ? NEN[o] : tren.has(i) ? '#f2c14e' : daTham.has(i) ? '#9cc9ee' : '#e9e4dc',
              outline: o === '~' && daTham.has(i) ? '2px solid #9cc9ee' : 'none',
            }}
          />
        ))}
      </div>
      <p role="status">
        {xong && (kq.duong.length
          ? `Đi ${kq.duong.length - 1} bước, giá ${tongGia(luoi, kq.duong)}, đã xét ${kq.tham.length} ô`
          : 'Không có đường tới đích')}
      </p>
      {bang && (
        <table>
          <thead><tr><th>Cách</th><th>Giá</th><th>Số ô đã xét</th></tr></thead>
          <tbody>{bang.map((b) => <tr key={b.ten}><td>{b.ten}</td><td>{b.gia}</td><td>{b.xet}</td></tr>)}</tbody>
        </table>
      )}
    </main>
  )
}
@@tests
const cacDong = () => screen.getAllByRole('row').slice(1).map((d) => within(d).getAllByRole('cell').map((x) => x.textContent))
const oThu = (ten) => screen.getByRole('gridcell', { name: ten })
test('Phỏng đoán khoảng cách', () => { const l = docLuoi('S..\n..E'); expect([doan(l, 0), doan(l, 2), doan(l, 5)]).toEqual([3, 1, 0]) })
test('A* tìm được đường', async () => { await chay('S~E\n...', 'A*'); await screen.findByText(/^Đi 4 bước, giá 4/) })
test('So sánh: A* rẻ như Dijkstra mà xét ít ô hơn', async () => { render(<App />); await user.click(screen.getByRole('button', { name: 'So sánh' })); const d = cacDong(); expect(d.map((x) => x[0])).toEqual(['BFS', 'Dijkstra', 'A*']); expect(d[2][1]).toBe(d[1][1]); expect(Number(d[2][2]), 'số ô A* xét').toBeLessThan(Number(d[1][2])) })
test('Xây tường chặn đường', async () => { render(<App banDo="S.E" nhip={1} />); await user.click(oThu('Hàng 1 cột 2')); await user.click(screen.getByRole('button', { name: 'Tìm đường' })); await screen.findByText('Không có đường tới đích') })
test('Phá tường mở đường, và xóa kết quả cũ', async () => { await chay('S#E'); await screen.findByText('Không có đường tới đích'); await user.click(oThu('Hàng 1 cột 2')); expect(screen.getByRole('status').textContent).toBe(''); await user.click(screen.getByRole('button', { name: 'Tìm đường' })); await screen.findByText(/^Đi 2 bước/) })
test('Không xây được tường lên S và E', async () => { render(<App banDo="S.E" nhip={1} />); await user.click(oThu('Hàng 1 cột 1')); await user.click(oThu('Hàng 1 cột 3')); await user.click(screen.getByRole('button', { name: 'Tìm đường' })); await screen.findByText(/^Đi 2 bước/) })
@@hints
- reNhat nhận thêm tham số uoc = () => 0. Chỗ duy nhất phải sửa là lúc chọn ô nhỏ nhất: xa.get(k) + uoc(luoi, k).
- Khoảng cách lưu trong xa vẫn là giá thật, đừng cộng phỏng đoán vào đó.
- So sánh chạy cả ba thuật toán một lượt bằng Object.entries(CACH).
