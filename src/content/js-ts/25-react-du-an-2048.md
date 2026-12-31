@@unit da-2048 | react | Dự án thực tế | Game 2048 | jsx
@@summary
Trò chơi ghép số từng gây nghiện cả thế giới. Bạn viết luật chơi bằng hàm thuần, rồi để React lo phần hiển thị.
@@brief
- Bàn cờ 4x4 điều khiển bằng phím mũi tên
- Ghép ô, cộng điểm, lưu kỷ lục
- Nhận biết thắng, thua và chơi ván mới
@@goals
- Tách luật chơi khỏi giao diện để dễ kiểm tra
- Lắng nghe bàn phím bằng useEffect và dọn dẹp đúng cách
- Xử lý yếu tố ngẫu nhiên trong code có kiểm tra
@@guide
- Hai bước đầu chưa có gì để nhìn. Dùng console.log và bài chấm để kiểm tra luật chơi trước.
- Bấm vào khung xem trước rồi mới dùng phím mũi tên, để khung đó nhận được phím.
@@project
Thêm thao tác vuốt trên điện thoại, hiệu ứng trượt ô, và nút hoàn tác một nước.
@@docs
- React: useEffect | https://react.dev/reference/react/useEffect
- Bản 2048 gốc | https://play2048.co

@@lesson g2-hang | Bước 1: Trượt một hàng | medium | 15
@@theory
Luật 2048: khi trượt sang trái, các số dồn về bên trái, hai số bằng nhau chạm nhau thì gộp làm một. Mỗi ô chỉ gộp **một lần** trong một nước.

- `[2, 0, 2, 4]` thành `[4, 4, 0, 0]`, không phải `[8, 0, 0, 0]`
- `[2, 2, 2, 2]` thành `[4, 4, 0, 0]`

Thuật toán ba bước:

1. Bỏ hết số 0
2. Đi từ trái sang, nếu số hiện tại bằng số kế tiếp thì gộp và **nhảy qua cả hai**
3. Thêm số 0 vào cuối cho đủ độ dài

Đây là **hàm thuần**: cùng đầu vào luôn cho cùng đầu ra, không đụng tới gì bên ngoài. Hàm thuần dễ kiểm tra nhất, nên ta viết luật chơi bằng hàm thuần trước khi vẽ bất cứ thứ gì.
@@task
Viết hàm `truotHang(hang)` nhận một mảng số, trả về `{ hang, diem }`:

- `hang`: hàng mới sau khi trượt sang trái, cùng độ dài
- `diem`: tổng giá trị các ô vừa được tạo ra khi gộp

Không được sửa mảng đầu vào.
@@starter
function truotHang(hang) {

  return { hang, diem: 0 }
}

console.log(truotHang([2, 0, 2, 4]))

export default function App() {
  return <h1>2048</h1>
}
@@solution
function truotHang(hang) {
  const so = hang.filter((x) => x)
  const ra = []
  let diem = 0
  for (let i = 0; i < so.length; i++) {
    if (so[i] === so[i + 1]) {
      ra.push(so[i] * 2)
      diem += so[i] * 2
      i++
    } else {
      ra.push(so[i])
    }
  }
  while (ra.length < hang.length) ra.push(0)
  return { hang: ra, diem }
}

console.log(truotHang([2, 0, 2, 4]))

export default function App() {
  return <h1>2048</h1>
}
@@tests
test('Dồn sang trái', () => { expect(truotHang([0, 2, 0, 4])).toEqual({ hang: [2, 4, 0, 0], diem: 0 }) })
test('Gộp hai số bằng nhau', () => { expect(truotHang([2, 0, 2, 4])).toEqual({ hang: [4, 4, 0, 0], diem: 4 }) })
test('Mỗi ô chỉ gộp một lần', () => { expect(truotHang([2, 2, 2, 2])).toEqual({ hang: [4, 4, 0, 0], diem: 8 }); expect(truotHang([4, 2, 2, 0]).hang).toEqual([4, 4, 0, 0]) })
test('Ưu tiên gộp từ bên trái', () => { expect(truotHang([2, 2, 2, 0]).hang).toEqual([4, 2, 0, 0]) })
test('Không sửa mảng gốc', () => { const h = [0, 2, 2, 0]; truotHang(h); expect(h).toEqual([0, 2, 2, 0]) })
@@hints
- hang.filter((x) => x) bỏ hết số 0 vì 0 là falsy.
- Khi gộp, tăng i thêm 1 để bỏ qua ô thứ hai của cặp.

@@lesson g2-ban | Bước 2: Trượt cả bàn, bốn hướng | hard | 20
@@theory
Đừng viết bốn hàm cho bốn hướng. Chỉ có **trái** là thật, ba hướng kia đưa về trái được:

- **Phải**: đảo ngược từng hàng, trượt trái, đảo lại
- **Lên**: xoay để cột thành hàng, trượt trái, xoay lại
- **Xuống**: xoay, làm như phải, xoay lại

"Xoay" ở đây là phép **chuyển vị**: phần tử ở hàng `i` cột `j` sang hàng `j` cột `i`.

```js
const chuyenVi = (ban) => ban[0].map((_, j) => ban.map((hang) => hang[j]))
```

Chuyển vị hai lần thì về như cũ, rất tiện.

Trò chơi còn cần biết bàn cờ có thay đổi không, vì nước đi không làm gì thì không được sinh ô mới.
@@task
Viết hàm `truot(ban, huong)` với `ban` là mảng 4 hàng, `huong` là `'trai'`, `'phai'`, `'len'` hoặc `'xuong'`. Trả về `{ ban, diem, doi }`:

- `ban`: bàn cờ mới, không sửa bàn cũ
- `diem`: tổng điểm của nước đi
- `doi`: `true` nếu bàn cờ có thay đổi
@@solution
function truotHang(hang) {
  const so = hang.filter((x) => x)
  const ra = []
  let diem = 0
  for (let i = 0; i < so.length; i++) {
    if (so[i] === so[i + 1]) {
      ra.push(so[i] * 2)
      diem += so[i] * 2
      i++
    } else {
      ra.push(so[i])
    }
  }
  while (ra.length < hang.length) ra.push(0)
  return { hang: ra, diem }
}

const chuyenVi = (ban) => ban[0].map((_, j) => ban.map((hang) => hang[j]))
const daoHang = (ban) => ban.map((hang) => [...hang].reverse())

function truot(ban, huong) {
  const doc = huong === 'len' || huong === 'xuong'
  const nguoc = huong === 'phai' || huong === 'xuong'

  let b = doc ? chuyenVi(ban) : ban
  if (nguoc) b = daoHang(b)
  const kq = b.map(truotHang)
  b = kq.map((k) => k.hang)
  if (nguoc) b = daoHang(b)
  if (doc) b = chuyenVi(b)

  return {
    ban: b,
    diem: kq.reduce((t, k) => t + k.diem, 0),
    doi: b.some((hang, i) => hang.some((x, j) => x !== ban[i][j])),
  }
}

export default function App() {
  return <h1>2048</h1>
}
@@tests
const MAU = [[2, 0, 0, 2], [4, 0, 0, 0], [4, 8, 0, 0], [0, 0, 0, 0]]
test('Trượt trái', () => { expect(truot(MAU, 'trai').ban).toEqual([[4, 0, 0, 0], [4, 0, 0, 0], [4, 8, 0, 0], [0, 0, 0, 0]]) })
test('Trượt phải', () => { expect(truot(MAU, 'phai').ban).toEqual([[0, 0, 0, 4], [0, 0, 0, 4], [0, 0, 4, 8], [0, 0, 0, 0]]) })
test('Trượt lên', () => { const r = truot(MAU, 'len'); expect(r.ban, 'bàn cờ').toEqual([[2, 8, 0, 2], [8, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]); expect(r.diem, 'điểm').toBe(8) })
test('Trượt xuống', () => { expect(truot(MAU, 'xuong').ban).toEqual([[0, 0, 0, 0], [0, 0, 0, 0], [2, 0, 0, 0], [8, 8, 0, 2]]) })
test('Biết khi nào không có gì thay đổi', () => { const b = [[2, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; expect(truot(b, 'trai').doi, 'doi khi trượt trái').toBe(false); expect(truot(b, 'phai').doi, 'doi khi trượt phải').toBe(true) })
@@hints
- Viết hai hàm nhỏ: chuyenVi(ban) và daoHang(ban). Mỗi hướng là một cách kết hợp hai hàm này với truotHang.
- Thứ tự: chuyển vị (nếu dọc), đảo (nếu ngược chiều), trượt, đảo lại, chuyển vị lại.
- [...hang].reverse() để không sửa hàng gốc.

@@lesson g2-ve | Bước 3: Vẽ bàn cờ và bàn phím | hard | 25
@@theory
Luật chơi đã xong, giờ nối vào React.

**Sinh ô ngẫu nhiên.** Sau mỗi nước đi hợp lệ, một ô trống ngẫu nhiên nhận số 2 (90%) hoặc 4 (10%).

**Bàn phím.** Phím mũi tên phải bắt ở `window`, không phải ở một phần tử, nên cần `useEffect`:

```jsx
useEffect(() => {
  const phim = (e) => { ... }
  window.addEventListener('keydown', phim)
  return () => window.removeEventListener('keydown', phim)
})
```

Không có mảng phụ thuộc nghĩa là gắn lại sau mỗi lần render, nhờ vậy `phim` luôn thấy bàn cờ mới nhất. Gắn và gỡ sự kiện rất rẻ nên cách này ổn.

**Dễ thử.** `App` nhận prop `banDau` để bắt đầu từ một bàn cờ cho trước. Chỗ nào có ngẫu nhiên, hãy chừa một cửa để đưa giá trị cố định vào.
@@task
1. Viết `themO(ban)` trả về bàn mới có thêm một ô:
   - Gom các ô trống theo thứ tự từ trên xuống, từ trái sang vào mảng `trong`, rồi chọn `trong[Math.floor(Math.random() * trong.length)]`
   - Giá trị là 2 nếu `Math.random() < 0.9`, ngược lại là 4
2. `App({ banDau })`: có `banDau` thì dùng nó, không thì bắt đầu với bàn trống thêm hai ô
3. Vẽ `<div role="grid" aria-label="Bàn cờ">` chứa 16 phần tử `role="gridcell"`, ô 0 thì để trống
4. Bốn phím `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown` trượt bàn cờ. Bàn có thay đổi thì mới thêm ô mới. Gọi `e.preventDefault()` để trang không cuộn
@@solution
import { useEffect, useState } from 'react'

const RONG = [0, 0, 0, 0].map(() => [0, 0, 0, 0])
const PHIM = { ArrowLeft: 'trai', ArrowRight: 'phai', ArrowUp: 'len', ArrowDown: 'xuong' }
const MAU_O = {
  2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f', 64: '#f65e3b',
  128: '#edcf72', 256: '#edcc61', 512: '#edc850', 1024: '#edc53f', 2048: '#edc22e',
}

function truotHang(hang) {
  const so = hang.filter((x) => x)
  const ra = []
  let diem = 0
  for (let i = 0; i < so.length; i++) {
    if (so[i] === so[i + 1]) {
      ra.push(so[i] * 2)
      diem += so[i] * 2
      i++
    } else {
      ra.push(so[i])
    }
  }
  while (ra.length < hang.length) ra.push(0)
  return { hang: ra, diem }
}

const chuyenVi = (ban) => ban[0].map((_, j) => ban.map((hang) => hang[j]))
const daoHang = (ban) => ban.map((hang) => [...hang].reverse())

function truot(ban, huong) {
  const doc = huong === 'len' || huong === 'xuong'
  const nguoc = huong === 'phai' || huong === 'xuong'

  let b = doc ? chuyenVi(ban) : ban
  if (nguoc) b = daoHang(b)
  const kq = b.map(truotHang)
  b = kq.map((k) => k.hang)
  if (nguoc) b = daoHang(b)
  if (doc) b = chuyenVi(b)

  return {
    ban: b,
    diem: kq.reduce((t, k) => t + k.diem, 0),
    doi: b.some((hang, i) => hang.some((x, j) => x !== ban[i][j])),
  }
}

function themO(ban) {
  const trong = ban.flatMap((hang, i) => hang.flatMap((x, j) => (x ? [] : [[i, j]])))
  if (!trong.length) return ban
  const [i, j] = trong[Math.floor(Math.random() * trong.length)]
  const so = Math.random() < 0.9 ? 2 : 4
  return ban.map((hang, a) => hang.map((x, b) => (a === i && b === j ? so : x)))
}

function BanCo({ ban }) {
  return (
    <div
      role="grid"
      aria-label="Bàn cờ"
      style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 72px)', gap: 8, padding: 8, width: 'max-content', background: '#bbada0', borderRadius: 10 }}
    >
      {ban.flat().map((x, i) => (
        <div
          key={i}
          role="gridcell"
          style={{ height: 72, display: 'grid', placeItems: 'center', borderRadius: 6, fontWeight: 700, fontSize: x > 512 ? 22 : 28, background: MAU_O[x] ?? '#cdc1b4', color: x > 4 ? '#fff' : '#776e65' }}
        >
          {x || ''}
        </div>
      ))}
    </div>
  )
}

export default function App({ banDau }) {
  const [ban, setBan] = useState(() => banDau ?? themO(themO(RONG)))

  useEffect(() => {
    const phim = (e) => {
      const huong = PHIM[e.key]
      if (!huong) return
      e.preventDefault()
      const kq = truot(ban, huong)
      if (kq.doi) setBan(themO(kq.ban))
    }
    window.addEventListener('keydown', phim)
    return () => window.removeEventListener('keydown', phim)
  })

  return (
    <main>
      <h1>2048</h1>
      <BanCo ban={ban} />
    </main>
  )
}
@@tests
const O = () => screen.getAllByRole('gridcell').map((x) => Number(x.textContent))
const Z = [0, 0, 0, 0]
const an = (k) => user.keyboard(`{${k}}`)
const khongNgauNhien = async (so, viec) => { const cu = Math.random; Math.random = () => so; try { await viec() } finally { Math.random = cu } }
test('themO chọn đúng ô và giá trị', () => khongNgauNhien(0, () => { expect(themO([[2, 0, 0, 0], Z, Z, Z])).toEqual([[2, 2, 0, 0], Z, Z, Z]) }))
test('themO sinh số 4 khi ngẫu nhiên từ 0.9', () => khongNgauNhien(0.95, () => { expect(themO([Z, Z, Z, [2, 2, 0, 0]])).toEqual([Z, Z, Z, [2, 2, 0, 4]]) }))
test('Bắt đầu với hai ô', () => { render(<App />); expect(O().length, 'số ô').toBe(16); expect(O().filter(Boolean).length, 'số ô có số').toBe(2) })
test('Phím mũi tên trượt bàn cờ', async () => { render(<App banDau={[[0, 0, 2, 2], Z, Z, Z]} />); await an('ArrowLeft'); expect(O()[0], 'ô góc trên trái').toBe(4); expect(O().filter(Boolean).length, 'số ô có số').toBe(2) })
test('Nước đi vô ích không sinh ô mới', async () => { render(<App banDau={[[2, 4, 0, 0], Z, Z, Z]} />); await an('ArrowLeft'); await an('ArrowUp'); expect(O().filter(Boolean).length, 'số ô có số').toBe(2) })
test('Đi nhiều nước liên tiếp', async () => { render(<App banDau={[[2, 2, 0, 0], [4, 0, 0, 0], Z, Z]} />); await an('ArrowLeft'); await an('ArrowUp'); expect(O()[0], 'ô góc trên trái').toBe(8) })
@@hints
- Tìm ô trống: ban.flatMap((hang, i) => hang.flatMap((x, j) => (x ? [] : [[i, j]])))
- Bảng tra { ArrowLeft: 'trai', ... } gọn hơn bốn câu if.
- useState(() => banDau ?? themO(themO(RONG))): truyền hàm để chỉ sinh ngẫu nhiên một lần.
- Vẽ 16 ô bằng ban.flat().map(...) trong một grid có gridTemplateColumns: 'repeat(4, 72px)'.

@@lesson g2-diem | Bước 4: Điểm và kỷ lục | medium | 15
@@theory
Bàn cờ và điểm luôn đổi **cùng lúc**, nên để chung trong một state là hợp lý:

```jsx
const [van, setVan] = useState({ ban, diem: 0 })
```

Kỷ lục thì khác: nó sống lâu hơn một ván. Bạn có thể tính `Math.max(kyLuc, diem)` ngay lúc render thay vì đồng bộ hai state với nhau, rồi dùng effect để lưu xuống `localStorage`.
@@task
- Hiện điểm trong `<output aria-label="Điểm">` và kỷ lục trong `<output aria-label="Kỷ lục">`
- Mỗi nước đi cộng thêm điểm của nước đó. Kỷ lục không bao giờ nhỏ hơn điểm hiện tại
- Lưu kỷ lục vào `localStorage` khóa `2048-ky-luc`, mở lại vẫn còn
- Nút `Ván mới`: điểm về 0, bàn cờ mới với hai ô, giữ kỷ lục
@@solution
import { useEffect, useState } from 'react'

const RONG = [0, 0, 0, 0].map(() => [0, 0, 0, 0])
const PHIM = { ArrowLeft: 'trai', ArrowRight: 'phai', ArrowUp: 'len', ArrowDown: 'xuong' }
const MAU_O = {
  2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f', 64: '#f65e3b',
  128: '#edcf72', 256: '#edcc61', 512: '#edc850', 1024: '#edc53f', 2048: '#edc22e',
}

function truotHang(hang) {
  const so = hang.filter((x) => x)
  const ra = []
  let diem = 0
  for (let i = 0; i < so.length; i++) {
    if (so[i] === so[i + 1]) {
      ra.push(so[i] * 2)
      diem += so[i] * 2
      i++
    } else {
      ra.push(so[i])
    }
  }
  while (ra.length < hang.length) ra.push(0)
  return { hang: ra, diem }
}

const chuyenVi = (ban) => ban[0].map((_, j) => ban.map((hang) => hang[j]))
const daoHang = (ban) => ban.map((hang) => [...hang].reverse())

function truot(ban, huong) {
  const doc = huong === 'len' || huong === 'xuong'
  const nguoc = huong === 'phai' || huong === 'xuong'

  let b = doc ? chuyenVi(ban) : ban
  if (nguoc) b = daoHang(b)
  const kq = b.map(truotHang)
  b = kq.map((k) => k.hang)
  if (nguoc) b = daoHang(b)
  if (doc) b = chuyenVi(b)

  return {
    ban: b,
    diem: kq.reduce((t, k) => t + k.diem, 0),
    doi: b.some((hang, i) => hang.some((x, j) => x !== ban[i][j])),
  }
}

function themO(ban) {
  const trong = ban.flatMap((hang, i) => hang.flatMap((x, j) => (x ? [] : [[i, j]])))
  if (!trong.length) return ban
  const [i, j] = trong[Math.floor(Math.random() * trong.length)]
  const so = Math.random() < 0.9 ? 2 : 4
  return ban.map((hang, a) => hang.map((x, b) => (a === i && b === j ? so : x)))
}

function BanCo({ ban }) {
  return (
    <div
      role="grid"
      aria-label="Bàn cờ"
      style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 72px)', gap: 8, padding: 8, width: 'max-content', background: '#bbada0', borderRadius: 10 }}
    >
      {ban.flat().map((x, i) => (
        <div
          key={i}
          role="gridcell"
          style={{ height: 72, display: 'grid', placeItems: 'center', borderRadius: 6, fontWeight: 700, fontSize: x > 512 ? 22 : 28, background: MAU_O[x] ?? '#cdc1b4', color: x > 4 ? '#fff' : '#776e65' }}
        >
          {x || ''}
        </div>
      ))}
    </div>
  )
}

const vanMoi = () => ({ ban: themO(themO(RONG)), diem: 0 })

export default function App({ banDau }) {
  const [van, setVan] = useState(() => (banDau ? { ban: banDau, diem: 0 } : vanMoi()))
  const [kyLucCu] = useState(() => Number(localStorage.getItem('2048-ky-luc') ?? 0))
  const [caoNhat, setCaoNhat] = useState(kyLucCu)
  const { ban, diem } = van
  const kyLuc = Math.max(caoNhat, diem)

  useEffect(() => {
    localStorage.setItem('2048-ky-luc', kyLuc)
  }, [kyLuc])

  useEffect(() => {
    const phim = (e) => {
      const huong = PHIM[e.key]
      if (!huong) return
      e.preventDefault()
      const kq = truot(ban, huong)
      if (kq.doi) setVan({ ban: themO(kq.ban), diem: diem + kq.diem })
    }
    window.addEventListener('keydown', phim)
    return () => window.removeEventListener('keydown', phim)
  })

  return (
    <main>
      <h1>2048</h1>
      <p>
        Điểm: <output aria-label="Điểm">{diem}</output>, kỷ lục: <output aria-label="Kỷ lục">{kyLuc}</output>{' '}
        <button
          onClick={() => {
            setCaoNhat(kyLuc)
            setVan(vanMoi())
          }}
        >
          Ván mới
        </button>
      </p>
      <BanCo ban={ban} />
    </main>
  )
}
@@tests
const diem = () => screen.getByLabelText('Điểm').textContent
const kyLuc = () => screen.getByLabelText('Kỷ lục').textContent
test('Cộng điểm khi gộp', async () => { render(<App banDau={[[4, 4, 0, 0], [8, 8, 0, 0], Z, Z]} />); expect(diem(), 'điểm lúc đầu').toBe('0'); await an('ArrowLeft'); expect(diem(), 'điểm').toBe('24'); expect(kyLuc(), 'kỷ lục').toBe('24') })
test('Ván mới giữ kỷ lục', async () => { render(<App banDau={[[4, 4, 0, 0], Z, Z, Z]} />); await an('ArrowLeft'); await user.click(screen.getByRole('button', { name: 'Ván mới' })); expect(diem(), 'điểm').toBe('0'); expect(kyLuc(), 'kỷ lục').toBe('8'); expect(O().filter(Boolean).length, 'số ô có số').toBe(2) })
test('Mở lại vẫn còn kỷ lục', async () => { const { unmount } = render(<App banDau={[[4, 4, 0, 0], Z, Z, Z]} />); await an('ArrowLeft'); unmount(); render(<App />); expect(kyLuc(), 'kỷ lục sau khi mở lại').toBe('8'); expect(diem(), 'điểm').toBe('0') })
@@hints
- Gộp hai state thành một: { ban, diem }. Khi đi một nước: setVan({ ban: themO(kq.ban), diem: diem + kq.diem })
- Kỷ lục đọc từ localStorage trả về chuỗi hoặc null, nhớ Number(... ?? 0).
- Trước khi về ván mới, hãy cất kỷ lục hiện tại vào state, nếu không nó sẽ mất cùng với điểm.

@@lesson g2-ket | Bước 5: Thắng và thua | medium | 15
@@theory
Khi nào thì hết nước đi? Không cần viết thuật toán riêng: **thử cả bốn hướng**, không hướng nào làm bàn cờ thay đổi thì là thua. Hàm `truot` của bạn đã trả lời sẵn câu hỏi đó qua `doi`.

Đây là phần thưởng của việc tách luật chơi thành hàm thuần: tính năng mới ghép từ những mảnh đã chạy đúng.

Thắng hay thua đều **tính ra được** từ bàn cờ, nên đừng tạo thêm state cho chúng:

```jsx
const thua = hetNuoc(ban)
const thang = ban.flat().includes(2048)
```
@@task
1. Viết `hetNuoc(ban)` trả về `true` khi không còn nước đi nào
2. Thua thì hiện `<p role="alert">Hết nước đi!</p>`
3. Có ô 2048 thì hiện `<p role="alert">Bạn thắng!</p>`, vẫn cho chơi tiếp. Vừa có ô 2048 vừa hết nước thì chỉ hiện `Hết nước đi!`
4. Bấm `Ván mới` thì thông báo biến mất
@@solution
import { useEffect, useState } from 'react'

const RONG = [0, 0, 0, 0].map(() => [0, 0, 0, 0])
const PHIM = { ArrowLeft: 'trai', ArrowRight: 'phai', ArrowUp: 'len', ArrowDown: 'xuong' }
const MAU_O = {
  2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f', 64: '#f65e3b',
  128: '#edcf72', 256: '#edcc61', 512: '#edc850', 1024: '#edc53f', 2048: '#edc22e',
}

function truotHang(hang) {
  const so = hang.filter((x) => x)
  const ra = []
  let diem = 0
  for (let i = 0; i < so.length; i++) {
    if (so[i] === so[i + 1]) {
      ra.push(so[i] * 2)
      diem += so[i] * 2
      i++
    } else {
      ra.push(so[i])
    }
  }
  while (ra.length < hang.length) ra.push(0)
  return { hang: ra, diem }
}

const chuyenVi = (ban) => ban[0].map((_, j) => ban.map((hang) => hang[j]))
const daoHang = (ban) => ban.map((hang) => [...hang].reverse())

function truot(ban, huong) {
  const doc = huong === 'len' || huong === 'xuong'
  const nguoc = huong === 'phai' || huong === 'xuong'

  let b = doc ? chuyenVi(ban) : ban
  if (nguoc) b = daoHang(b)
  const kq = b.map(truotHang)
  b = kq.map((k) => k.hang)
  if (nguoc) b = daoHang(b)
  if (doc) b = chuyenVi(b)

  return {
    ban: b,
    diem: kq.reduce((t, k) => t + k.diem, 0),
    doi: b.some((hang, i) => hang.some((x, j) => x !== ban[i][j])),
  }
}

function themO(ban) {
  const trong = ban.flatMap((hang, i) => hang.flatMap((x, j) => (x ? [] : [[i, j]])))
  if (!trong.length) return ban
  const [i, j] = trong[Math.floor(Math.random() * trong.length)]
  const so = Math.random() < 0.9 ? 2 : 4
  return ban.map((hang, a) => hang.map((x, b) => (a === i && b === j ? so : x)))
}

const hetNuoc = (ban) => Object.values(PHIM).every((huong) => !truot(ban, huong).doi)

function BanCo({ ban }) {
  return (
    <div
      role="grid"
      aria-label="Bàn cờ"
      style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 72px)', gap: 8, padding: 8, width: 'max-content', background: '#bbada0', borderRadius: 10 }}
    >
      {ban.flat().map((x, i) => (
        <div
          key={i}
          role="gridcell"
          style={{ height: 72, display: 'grid', placeItems: 'center', borderRadius: 6, fontWeight: 700, fontSize: x > 512 ? 22 : 28, background: MAU_O[x] ?? '#cdc1b4', color: x > 4 ? '#fff' : '#776e65' }}
        >
          {x || ''}
        </div>
      ))}
    </div>
  )
}

const vanMoi = () => ({ ban: themO(themO(RONG)), diem: 0 })

export default function App({ banDau }) {
  const [van, setVan] = useState(() => (banDau ? { ban: banDau, diem: 0 } : vanMoi()))
  const [kyLucCu] = useState(() => Number(localStorage.getItem('2048-ky-luc') ?? 0))
  const [caoNhat, setCaoNhat] = useState(kyLucCu)
  const { ban, diem } = van
  const kyLuc = Math.max(caoNhat, diem)
  const thua = hetNuoc(ban)
  const thang = !thua && ban.flat().includes(2048)

  useEffect(() => {
    localStorage.setItem('2048-ky-luc', kyLuc)
  }, [kyLuc])

  useEffect(() => {
    const phim = (e) => {
      const huong = PHIM[e.key]
      if (!huong) return
      e.preventDefault()
      const kq = truot(ban, huong)
      if (kq.doi) setVan({ ban: themO(kq.ban), diem: diem + kq.diem })
    }
    window.addEventListener('keydown', phim)
    return () => window.removeEventListener('keydown', phim)
  })

  return (
    <main>
      <h1>2048</h1>
      <p>
        Điểm: <output aria-label="Điểm">{diem}</output>, kỷ lục: <output aria-label="Kỷ lục">{kyLuc}</output>{' '}
        <button
          onClick={() => {
            setCaoNhat(kyLuc)
            setVan(vanMoi())
          }}
        >
          Ván mới
        </button>
      </p>
      {thua && <p role="alert">Hết nước đi!</p>}
      {thang && <p role="alert">Bạn thắng!</p>}
      <BanCo ban={ban} />
    </main>
  )
}
@@tests
const KET = [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]
test('hetNuoc', () => { expect(hetNuoc(KET)).toBe(true); expect(hetNuoc([[2, 2, 8, 4], ...KET.slice(1)])).toBe(false); expect(hetNuoc([[0, 4, 2, 4], ...KET.slice(1)])).toBe(false) })
test('Thông báo thua', () => { render(<App banDau={KET} />); expect(screen.getByRole('alert'), 'thông báo').toHaveTextContent('Hết nước đi!') })
test('Thông báo thắng và chơi tiếp', () => khongNgauNhien(0.99, async () => { render(<App banDau={[[1024, 1024, 0, 0], Z, Z, Z]} />); expect(screen.queryByRole('alert')).toBeNull(); await an('ArrowLeft'); expect(screen.getByRole('alert'), 'thông báo').toHaveTextContent('Bạn thắng!'); await an('ArrowRight'); expect(O()[3], 'ô góc trên phải').toBe(2048) }))
test('Ván mới xóa thông báo', async () => { render(<App banDau={KET} />); await user.click(screen.getByRole('button', { name: 'Ván mới' })); expect(screen.queryByRole('alert')).toBeNull() })
@@hints
- hetNuoc: ['trai', 'phai', 'len', 'xuong'].every((h) => !truot(ban, h).doi)
- Đừng dùng useState cho thắng, thua. Tính từ ban ở mỗi lần render là luôn đúng.
