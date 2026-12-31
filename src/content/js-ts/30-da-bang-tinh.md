@@unit da-bang-tinh | react | Dự án thực tế | Bảng tính mini | jsx
@@summary
Excel thu nhỏ: gõ số, gõ công thức, sửa một ô là mọi ô liên quan tự tính lại. Phần khó nằm ở bộ tính công thức, và bạn sẽ tự viết nó mà không dùng eval.
@@brief
- Công thức có cộng trừ nhân chia, ngoặc, tham chiếu ô
- SUM, AVERAGE, MIN, MAX trên cả vùng
- Báo lỗi rõ ràng: chia cho 0, vòng lặp, sai cú pháp
- Đi bằng phím mũi tên, chép công thức, tự lưu
@@goals
- Viết bộ phân tích biểu thức bằng đệ quy
- Tính lại dữ liệu phụ thuộc nhau và phát hiện vòng lặp
- Tách phần tính toán khỏi React
@@guide
- Ba bước đầu là hàm thuần, kiểm tra bằng console.log.
- Tuyệt đối không dùng eval: người khác gửi file bảng tính cho bạn là họ chạy được code tùy ý trên máy bạn.
- Ở bước 4, thử sửa giá ở B2 và nhìn cột D cùng ô tổng đổi theo.
@@project
Thêm hàm IF, định dạng tiền tệ, và nút xuất ra file CSV mở được bằng Excel.
@@docs
- React: useMemo | https://react.dev/reference/react/useMemo
- MDN: RegExp sticky | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/sticky

@@lesson da-bang-tinh-1 | Bước 1: Địa chỉ của ô | easy | 10
@@theory
Trong code, ô nằm ở hàng 0 cột 0. Người dùng gọi nó là `A1`. Việc đầu tiên là đổi qua lại giữa hai cách gọi.

Mỗi chữ cái có một mã số: `'A'` là 65, `'B'` là 66.

```js
'C'.charCodeAt(0) - 65        // 2
String.fromCharCode(65 + 2)   // 'C'
```

Bảng tính này có tối đa 26 cột, nên một chữ cái là đủ.

Vùng `A1:B2` là hình chữ nhật có hai góc đó. Người dùng có thể viết ngược `B2:A1`, kết quả phải như nhau.
@@task
Viết ba hàm:

- `tenO(h, c)`: hàng và cột (từ 0) sang tên. `tenO(1, 2)` là `'C2'`
- `viTri(ten)`: ngược lại. `viTri('C2')` là `{ h: 1, c: 2 }`
- `khoang(tu, den)`: mảng tên mọi ô trong vùng, đi hết hàng này rồi mới sang hàng sau. `khoang('A1', 'B2')` là `['A1', 'B1', 'A2', 'B2']`
@@starter
import { useEffect, useMemo, useRef, useState } from 'react'

const tenO = (h, c) => ''
const viTri = (ten) => ({ h: 0, c: 0 })

function khoang(tu, den) {}

console.log(khoang('A1', 'B2'))

export default function App() {
  return <h1>Bảng tính</h1>
}
@@solution
import { useEffect, useMemo, useRef, useState } from 'react'

const tenO = (h, c) => String.fromCharCode(65 + c) + (h + 1)
const viTri = (ten) => ({ h: Number(ten.slice(1)) - 1, c: ten.charCodeAt(0) - 65 })

function khoang(tu, den) {
  const [a, b] = [viTri(tu), viTri(den)]
  const kq = []
  for (let h = Math.min(a.h, b.h); h <= Math.max(a.h, b.h); h++)
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) kq.push(tenO(h, c))
  return kq
}

console.log(khoang('A1', 'B2'))

export default function App() {
  return <h1>Bảng tính</h1>
}
@@tests
test('Từ hàng cột sang tên', () => { expect([tenO(0, 0), tenO(1, 2), tenO(9, 25)]).toEqual(['A1', 'C2', 'Z10']) })
test('Từ tên sang hàng cột', () => { expect(viTri('C2')).toEqual({ h: 1, c: 2 }); expect(viTri('Z10')).toEqual({ h: 9, c: 25 }) })
test('Vùng nhiều ô', () => { expect(khoang('A1', 'B2')).toEqual(['A1', 'B1', 'A2', 'B2']); expect(khoang('B2', 'B4')).toEqual(['B2', 'B3', 'B4']) })
test('Vùng viết ngược', () => { expect(khoang('B2', 'A1')).toEqual(['A1', 'B1', 'A2', 'B2']) })
test('Vùng một ô', () => { expect(khoang('D5', 'D5')).toEqual(['D5']) })
@@hints
- Phần chữ là ten[0], phần số là ten.slice(1).
- Hàng hiển thị đếm từ 1, trong code đếm từ 0.
- Dùng Math.min và Math.max cho cả hàng lẫn cột trước khi chạy hai vòng lặp.

@@lesson da-bang-tinh-2 | Bước 2: Hiểu công thức | hard | 28
@@theory
`2+3*(A1-1)` phải nhân trước cộng sau. Cách viết kinh điển là **phân tích đệ quy**, mỗi mức ưu tiên một hàm:

```
tong   = tich  ( (+|-) tich )*
tich   = donVi ( (*|/) donVi )*
donVi  = số | ô | -donVi | ( tong ) | HÀM( ... )
```

`tong` gọi `tich` trước, nên phép nhân được gom lại trước khi cộng. Gặp ngoặc thì `donVi` gọi ngược lên `tong`.

Trước đó phải **tách** chuỗi thành các mảnh. Biểu thức chính quy với cờ `y` khớp đúng tại vị trí `lastIndex`, nên đi từng mảnh rất gọn. Phần này có sẵn cho bạn trong hàm `tach`:

```js
tach('A1+2.5')
// [{ loai: 'o', gia: 'A1' }, { loai: 'dau', gia: '+' }, { loai: 'so', gia: 2.5 }]
```

Hàm `tinh` không biết dữ liệu nằm ở đâu. Nó nhận `lay`, một hàm trả về giá trị của một ô. Nhờ vậy kiểm tra rất dễ: đưa vào hàm giả là được.
@@task
Viết `tinh(congThuc, lay)`, công thức đã bỏ dấu `=` và viết hoa. Trả về một số.

1. Cộng, trừ, nhân, chia đúng thứ tự ưu tiên, có ngoặc và dấu âm
2. Tên ô như `B2` thì gọi `lay('B2')`
3. `SUM`, `AVERAGE`, `MIN`, `MAX`. Trong ngoặc là một hay nhiều phần cách nhau bằng dấu phẩy, mỗi phần là một vùng `A1:A3` hoặc một biểu thức
4. Chia cho 0 thì ném `Error('#CHIA0')`. Sai cú pháp, thừa hoặc thiếu ký tự, tên hàm lạ thì ném `Error('#LỖI')`
@@starter
import { useEffect, useMemo, useRef, useState } from 'react'

const tenO = (h, c) => String.fromCharCode(65 + c) + (h + 1)
const viTri = (ten) => ({ h: Number(ten.slice(1)) - 1, c: ten.charCodeAt(0) - 65 })

function khoang(tu, den) {
  const [a, b] = [viTri(tu), viTri(den)]
  const kq = []
  for (let h = Math.min(a.h, b.h); h <= Math.max(a.h, b.h); h++)
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) kq.push(tenO(h, c))
  return kq
}

// Có sẵn: tách chuỗi thành từng mảnh
function tach(chu) {
  const mau = /\s*(?:(\d+(?:\.\d+)?)|([A-Z]+\d+)|([A-Z]+)|([-+*/():,]))/gy
  const kq = []
  while (mau.lastIndex < chu.trimEnd().length) {
    const m = mau.exec(chu)
    if (!m) throw new Error('#LỖI')
    if (m[1]) kq.push({ loai: 'so', gia: Number(m[1]) })
    else if (m[2]) kq.push({ loai: 'o', gia: m[2] })
    else if (m[3]) kq.push({ loai: 'ham', gia: m[3] })
    else kq.push({ loai: 'dau', gia: m[4] })
  }
  return kq
}

function tinh(congThuc, lay) {
  const ds = tach(congThuc)
  let p = 0 // đang đọc tới mảnh nào

}

console.log(tinh('2+3*(A1-1)', () => 5))

export default function App() {
  return <h1>Bảng tính</h1>
}
@@solution
import { useEffect, useMemo, useRef, useState } from 'react'

const tenO = (h, c) => String.fromCharCode(65 + c) + (h + 1)
const viTri = (ten) => ({ h: Number(ten.slice(1)) - 1, c: ten.charCodeAt(0) - 65 })

function khoang(tu, den) {
  const [a, b] = [viTri(tu), viTri(den)]
  const kq = []
  for (let h = Math.min(a.h, b.h); h <= Math.max(a.h, b.h); h++)
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) kq.push(tenO(h, c))
  return kq
}

function tach(chu) {
  const mau = /\s*(?:(\d+(?:\.\d+)?)|([A-Z]+\d+)|([A-Z]+)|([-+*/():,]))/gy
  const kq = []
  while (mau.lastIndex < chu.trimEnd().length) {
    const m = mau.exec(chu)
    if (!m) throw new Error('#LỖI')
    if (m[1]) kq.push({ loai: 'so', gia: Number(m[1]) })
    else if (m[2]) kq.push({ loai: 'o', gia: m[2] })
    else if (m[3]) kq.push({ loai: 'ham', gia: m[3] })
    else kq.push({ loai: 'dau', gia: m[4] })
  }
  return kq
}

const HAM = {
  SUM: (a) => a.reduce((t, x) => t + x, 0),
  AVERAGE: (a) => a.reduce((t, x) => t + x, 0) / a.length,
  MIN: (a) => Math.min(...a),
  MAX: (a) => Math.max(...a),
}

function tinh(congThuc, lay) {
  const ds = tach(congThuc)
  let p = 0
  const la = (gia) => ds[p]?.gia === gia
  const can = (gia) => {
    if (!la(gia)) throw new Error('#LỖI')
    p++
  }

  const tong = () => {
    let x = tich()
    while (la('+') || la('-')) x = ds[p++].gia === '+' ? x + tich() : x - tich()
    return x
  }
  const tich = () => {
    let x = donVi()
    while (la('*') || la('/')) {
      if (ds[p++].gia === '*') x *= donVi()
      else {
        const chia = donVi()
        if (chia === 0) throw new Error('#CHIA0')
        x /= chia
      }
    }
    return x
  }
  const donVi = () => {
    const t = ds[p++]
    if (!t) throw new Error('#LỖI')
    if (t.gia === '-') return -donVi()
    if (t.gia === '(') {
      const x = tong()
      can(')')
      return x
    }
    if (t.loai === 'so') return t.gia
    if (t.loai === 'o') return lay(t.gia)
    if (t.loai === 'ham' && HAM[t.gia]) {
      can('(')
      const so = []
      do {
        if (la(',')) p++
        if (ds[p]?.loai === 'o' && ds[p + 1]?.gia === ':') {
          const [tu, , den] = ds.slice(p, p + 3)
          if (den?.loai !== 'o') throw new Error('#LỖI')
          so.push(...khoang(tu.gia, den.gia).map(lay))
          p += 3
        } else so.push(tong())
      } while (la(','))
      can(')')
      return HAM[t.gia](so)
    }
    throw new Error('#LỖI')
  }

  const kq = tong()
  if (p < ds.length) throw new Error('#LỖI')
  return kq
}

console.log(tinh('2+3*(A1-1)', () => 5))

export default function App() {
  return <h1>Bảng tính</h1>
}
@@tests
const O = { A1: 5, A2: 7, A3: 3, B1: 10 }
const t = (c) => tinh(c, (x) => O[x] ?? 0)
const loiCua = (c) => { try { t(c) } catch (e) { return e.message } return 'không lỗi' }
test('Thứ tự ưu tiên và ngoặc', () => { expect([t('2+3*4'), t('(2+3)*4'), t('10-4-3'), t('20/2/5')]).toEqual([14, 20, 3, 2]) })
test('Dấu âm và số thập phân', () => { expect([t('-3+5'), t('2*-4'), t('-(1+2)'), t('0.5*8')]).toEqual([2, -8, -3, 4]) })
test('Tham chiếu ô, bỏ qua khoảng trắng', () => { expect([t('A1*B1'), t(' A1 + A2 ')]).toEqual([50, 12]) })
test('Hàm trên vùng', () => { expect([t('SUM(A1:A3)'), t('AVERAGE(A1:A3)'), t('MIN(A1:A3)'), t('MAX(A1:B1)')]).toEqual([15, 5, 3, 10]) })
test('Nhiều phần trong một hàm, hàm lồng trong biểu thức', () => { expect(t('SUM(A1:A2,B1,2*3)')).toBe(28); expect(t('SUM(A1:A3)*2+MAX(1,2)')).toBe(32) })
test('Chia cho 0', () => { expect(loiCua('A1/0')).toBe('#CHIA0'); expect(loiCua('1/(A1-5)')).toBe('#CHIA0') })
test('Sai cú pháp', () => { for (const c of ['', '2+', '(1+2', '1 2', 'ABC(1)', '2)', 'SUM(A1:)', '3$4']) expect(loiCua(c), `công thức "${c}"`).toBe('#LỖI') })
@@hints
- Viết ba hàm con bên trong tinh: tong, tich, donVi. Chúng dùng chung biến p.
- tong: lấy x = tich(), rồi trong lúc mảnh hiện tại là + hoặc - thì đọc tiếp và cộng trừ vào x.
- donVi gặp dấu trừ thì trả -donVi(), gặp ngoặc mở thì gọi tong() rồi đòi ngoặc đóng.
- Đọc xong mà p chưa tới cuối ds nghĩa là còn thừa ký tự, cũng là lỗi.

@@lesson da-bang-tinh-3 | Bước 3: Ô này kéo theo ô kia | hard | 20
@@theory
`D5` cần `D2` và `D3`, còn `D2` lại cần `B2`. Tính theo thứ tự nào? Không cần sắp xếp trước: cứ tính `D5`, cần ô nào thì tính ô đó ngay lúc ấy. Kết quả **ghi lại** để không tính hai lần. Đây chính là đệ quy có nhớ.

Nguy hiểm: `A1` là `=B1`, `B1` là `=A1`. Đệ quy sẽ chạy mãi. Cách phát hiện: giữ một `Set` các ô **đang tính dở**. Gặp lại một ô đang tính dở là có vòng.

Lỗi **lan truyền**: ô nào dùng tới ô bị lỗi thì cũng hiện đúng lỗi đó. Nhìn vào là lần ra được gốc.

Quy ước giá trị của một ô:

| Nội dung | Giá trị |
| --- | --- |
| `12.5` | số 12.5 |
| `Trà đá` | chuỗi, dùng trong công thức thì báo `#CHỮ` |
| trống | `''`, dùng trong công thức thì tính là 0 |
| `=...` | kết quả, hoặc chuỗi lỗi bắt đầu bằng `#` |
@@task
Viết `tinhHet(o)`, với `o` là object `{ A1: '5', B1: '=A1*2' }`. Trả về object cùng khóa, chứa giá trị đã tính theo bảng trên.

- Có vòng lặp thì mọi ô trong vòng, và mọi ô dùng tới chúng, là `'#VÒNG'`
- Người dùng gõ `=a1+sum(b1:b2)` chữ thường cũng được
- Mỗi ô chỉ tính một lần
@@solution
import { useEffect, useMemo, useRef, useState } from 'react'

const tenO = (h, c) => String.fromCharCode(65 + c) + (h + 1)
const viTri = (ten) => ({ h: Number(ten.slice(1)) - 1, c: ten.charCodeAt(0) - 65 })

function khoang(tu, den) {
  const [a, b] = [viTri(tu), viTri(den)]
  const kq = []
  for (let h = Math.min(a.h, b.h); h <= Math.max(a.h, b.h); h++)
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) kq.push(tenO(h, c))
  return kq
}

function tach(chu) {
  const mau = /\s*(?:(\d+(?:\.\d+)?)|([A-Z]+\d+)|([A-Z]+)|([-+*/():,]))/gy
  const kq = []
  while (mau.lastIndex < chu.trimEnd().length) {
    const m = mau.exec(chu)
    if (!m) throw new Error('#LỖI')
    if (m[1]) kq.push({ loai: 'so', gia: Number(m[1]) })
    else if (m[2]) kq.push({ loai: 'o', gia: m[2] })
    else if (m[3]) kq.push({ loai: 'ham', gia: m[3] })
    else kq.push({ loai: 'dau', gia: m[4] })
  }
  return kq
}

const HAM = {
  SUM: (a) => a.reduce((t, x) => t + x, 0),
  AVERAGE: (a) => a.reduce((t, x) => t + x, 0) / a.length,
  MIN: (a) => Math.min(...a),
  MAX: (a) => Math.max(...a),
}

function tinh(congThuc, lay) {
  const ds = tach(congThuc)
  let p = 0
  const la = (gia) => ds[p]?.gia === gia
  const can = (gia) => {
    if (!la(gia)) throw new Error('#LỖI')
    p++
  }

  const tong = () => {
    let x = tich()
    while (la('+') || la('-')) x = ds[p++].gia === '+' ? x + tich() : x - tich()
    return x
  }
  const tich = () => {
    let x = donVi()
    while (la('*') || la('/')) {
      if (ds[p++].gia === '*') x *= donVi()
      else {
        const chia = donVi()
        if (chia === 0) throw new Error('#CHIA0')
        x /= chia
      }
    }
    return x
  }
  const donVi = () => {
    const t = ds[p++]
    if (!t) throw new Error('#LỖI')
    if (t.gia === '-') return -donVi()
    if (t.gia === '(') {
      const x = tong()
      can(')')
      return x
    }
    if (t.loai === 'so') return t.gia
    if (t.loai === 'o') return lay(t.gia)
    if (t.loai === 'ham' && HAM[t.gia]) {
      can('(')
      const so = []
      do {
        if (la(',')) p++
        if (ds[p]?.loai === 'o' && ds[p + 1]?.gia === ':') {
          const [tu, , den] = ds.slice(p, p + 3)
          if (den?.loai !== 'o') throw new Error('#LỖI')
          so.push(...khoang(tu.gia, den.gia).map(lay))
          p += 3
        } else so.push(tong())
      } while (la(','))
      can(')')
      return HAM[t.gia](so)
    }
    throw new Error('#LỖI')
  }

  const kq = tong()
  if (p < ds.length) throw new Error('#LỖI')
  return kq
}

function tinhHet(o) {
  const kq = {}
  const dangTinh = new Set()

  const lay = (ten) => {
    const x = giaTri(ten)
    if (typeof x === 'string' && x.startsWith('#')) throw new Error(x)
    if (x === '') return 0
    if (typeof x !== 'number') throw new Error('#CHỮ')
    return x
  }
  const giaTri = (ten) => {
    if (ten in kq) return kq[ten]
    const chu = o[ten] ?? ''
    if (!chu.startsWith('=')) return (kq[ten] = chu.trim() !== '' && !isNaN(chu) ? Number(chu) : chu)
    if (dangTinh.has(ten)) return '#VÒNG'
    dangTinh.add(ten)
    try {
      kq[ten] = tinh(chu.slice(1).toUpperCase(), lay)
    } catch (e) {
      kq[ten] = e.message
    }
    dangTinh.delete(ten)
    return kq[ten]
  }

  for (const ten of Object.keys(o)) giaTri(ten)
  return kq
}

console.log(tinhHet({ A1: '5', B1: '=A1*2', C1: '=B1+A1' }))

export default function App() {
  return <h1>Bảng tính</h1>
}
@@tests
test('Số, chữ và công thức', () => { expect(tinhHet({ A1: '5', A2: 'Trà đá', B1: '=A1*2', C1: '=B1+A1' })).toMatchObject({ A1: 5, A2: 'Trà đá', B1: 10, C1: 15 }) })
test('Thứ tự khai báo không quan trọng', () => { expect(tinhHet({ C1: '=B1+1', B1: '=A1+1', A1: '1' })).toMatchObject({ C1: 3, B1: 2 }) })
test('Ô trống tính là 0, chữ thường cũng hiểu', () => { expect(tinhHet({ A1: '=z9+2', B1: '3', B2: '4', C1: '=sum(b1:b2)' })).toMatchObject({ A1: 2, C1: 7 }) })
test('Dùng chữ để tính', () => { expect(tinhHet({ A1: 'Trà', B1: '=A1+1' }).B1).toBe('#CHỮ') })
test('Lỗi lan sang ô phụ thuộc', () => { expect(tinhHet({ A1: '=1/0', B1: '=A1+1', C1: '=B1' })).toMatchObject({ A1: '#CHIA0', B1: '#CHIA0', C1: '#CHIA0' }) })
test('Vòng lặp', () => { expect(tinhHet({ A1: '=B1', B1: '=A1', C1: '=A1+1', D1: '=D1' })).toMatchObject({ A1: '#VÒNG', B1: '#VÒNG', C1: '#VÒNG', D1: '#VÒNG' }) })
test('Mỗi ô tính một lần', () => { const o = { A1: '1' }; for (let i = 2; i <= 40; i++) o['A' + i] = `=A${i - 1}+A${i - 1}`; expect(tinhHet(o).A40).toBe(2 ** 39) })
@@hints
- Viết hàm giaTri(ten): có trong kq rồi thì trả luôn, chưa có thì tính rồi ghi lại.
- Trước khi tính một công thức thì thêm tên ô vào Set đang tính, xong thì xóa ra.
- Hàm lay đưa cho tinh sẽ gọi giaTri, đổi ô trống thành 0, và ném lỗi nếu gặp chữ hoặc gặp chuỗi bắt đầu bằng #.

@@lesson da-bang-tinh-4 | Bước 4: Lên màn hình | medium | 20
@@theory
State chỉ gồm **những gì người dùng gõ** và ô đang chọn. Kết quả tính được từ đó nên không cho vào state:

```jsx
const kq = useMemo(() => tinhHet(o), [o])
```

`useMemo` để khi chỉ đổi ô đang chọn thì không phải tính lại cả bảng.

Giống Excel, ô trong bảng hiện **kết quả**, còn thanh công thức ở trên hiện **nội dung gốc** của ô đang chọn.

Mỗi ô là một `<button>` có `aria-label` là tên ô, để bàn phím và trình đọc màn hình đều dùng được.
@@task
`App({ banDau })`, mặc định là bảng mẫu có sẵn trong lời giải của bạn (tự đặt cũng được):

1. Bảng 8 hàng, 6 cột (`A` tới `F`), có tiêu đề hàng và cột
2. Mỗi ô là nút có `aria-label` là tên ô, hiện giá trị đã tính. Số viết theo kiểu Việt Nam: `90000` hiện là `90.000`
3. Bấm vào ô thì chọn nó (`aria-pressed` là `true`). Lúc đầu chọn `A1`
4. Ô nhập `aria-label="Công thức"` hiện nội dung gốc của ô đang chọn. Gõ vào đó thì ô và mọi ô liên quan đổi ngay
@@solution
import { useEffect, useMemo, useRef, useState } from 'react'

const tenO = (h, c) => String.fromCharCode(65 + c) + (h + 1)
const viTri = (ten) => ({ h: Number(ten.slice(1)) - 1, c: ten.charCodeAt(0) - 65 })

function khoang(tu, den) {
  const [a, b] = [viTri(tu), viTri(den)]
  const kq = []
  for (let h = Math.min(a.h, b.h); h <= Math.max(a.h, b.h); h++)
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) kq.push(tenO(h, c))
  return kq
}

function tach(chu) {
  const mau = /\s*(?:(\d+(?:\.\d+)?)|([A-Z]+\d+)|([A-Z]+)|([-+*/():,]))/gy
  const kq = []
  while (mau.lastIndex < chu.trimEnd().length) {
    const m = mau.exec(chu)
    if (!m) throw new Error('#LỖI')
    if (m[1]) kq.push({ loai: 'so', gia: Number(m[1]) })
    else if (m[2]) kq.push({ loai: 'o', gia: m[2] })
    else if (m[3]) kq.push({ loai: 'ham', gia: m[3] })
    else kq.push({ loai: 'dau', gia: m[4] })
  }
  return kq
}

const HAM = {
  SUM: (a) => a.reduce((t, x) => t + x, 0),
  AVERAGE: (a) => a.reduce((t, x) => t + x, 0) / a.length,
  MIN: (a) => Math.min(...a),
  MAX: (a) => Math.max(...a),
}

function tinh(congThuc, lay) {
  const ds = tach(congThuc)
  let p = 0
  const la = (gia) => ds[p]?.gia === gia
  const can = (gia) => {
    if (!la(gia)) throw new Error('#LỖI')
    p++
  }

  const tong = () => {
    let x = tich()
    while (la('+') || la('-')) x = ds[p++].gia === '+' ? x + tich() : x - tich()
    return x
  }
  const tich = () => {
    let x = donVi()
    while (la('*') || la('/')) {
      if (ds[p++].gia === '*') x *= donVi()
      else {
        const chia = donVi()
        if (chia === 0) throw new Error('#CHIA0')
        x /= chia
      }
    }
    return x
  }
  const donVi = () => {
    const t = ds[p++]
    if (!t) throw new Error('#LỖI')
    if (t.gia === '-') return -donVi()
    if (t.gia === '(') {
      const x = tong()
      can(')')
      return x
    }
    if (t.loai === 'so') return t.gia
    if (t.loai === 'o') return lay(t.gia)
    if (t.loai === 'ham' && HAM[t.gia]) {
      can('(')
      const so = []
      do {
        if (la(',')) p++
        if (ds[p]?.loai === 'o' && ds[p + 1]?.gia === ':') {
          const [tu, , den] = ds.slice(p, p + 3)
          if (den?.loai !== 'o') throw new Error('#LỖI')
          so.push(...khoang(tu.gia, den.gia).map(lay))
          p += 3
        } else so.push(tong())
      } while (la(','))
      can(')')
      return HAM[t.gia](so)
    }
    throw new Error('#LỖI')
  }

  const kq = tong()
  if (p < ds.length) throw new Error('#LỖI')
  return kq
}

function tinhHet(o) {
  const kq = {}
  const dangTinh = new Set()

  const lay = (ten) => {
    const x = giaTri(ten)
    if (typeof x === 'string' && x.startsWith('#')) throw new Error(x)
    if (x === '') return 0
    if (typeof x !== 'number') throw new Error('#CHỮ')
    return x
  }
  const giaTri = (ten) => {
    if (ten in kq) return kq[ten]
    const chu = o[ten] ?? ''
    if (!chu.startsWith('=')) return (kq[ten] = chu.trim() !== '' && !isNaN(chu) ? Number(chu) : chu)
    if (dangTinh.has(ten)) return '#VÒNG'
    dangTinh.add(ten)
    try {
      kq[ten] = tinh(chu.slice(1).toUpperCase(), lay)
    } catch (e) {
      kq[ten] = e.message
    }
    dangTinh.delete(ten)
    return kq[ten]
  }

  for (const ten of Object.keys(o)) giaTri(ten)
  return kq
}

const MAU = {
  A1: 'Món', B1: 'Giá', C1: 'Số lượng', D1: 'Thành tiền',
  A2: 'Trà đá', B2: '5000', C2: '4', D2: '=B2*C2',
  A3: 'Bún chả', B3: '45000', C3: '2', D3: '=B3*C3',
  A5: 'Tổng', D5: '=SUM(D2:D3)',
}
const HANG = 8
const COT = 6
const hien = (x) => (typeof x === 'number' ? x.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : x)

const vien = { border: '1px solid #d5cec3', padding: 0 }
const kieuO = (chon, x) => ({
  width: 92, height: 28, padding: '0 6px', border: 0, background: 'none', font: 'inherit',
  textAlign: typeof x === 'number' ? 'right' : 'left', outline: chon ? '2px solid #2f7fe0' : 'none',
  color: String(x).startsWith('#') ? '#d0342c' : 'inherit', overflow: 'hidden', whiteSpace: 'nowrap',
})

export default function App({ banDau = MAU }) {
  const [o, setO] = useState(banDau)
  const [chon, setChon] = useState('A1')
  const kq = useMemo(() => tinhHet(o), [o])
  const ghi = (ten, chu) => setO((cu) => ({ ...cu, [ten]: chu }))

  return (
    <main>
      <h1>Bảng tính</h1>
      <p>
        <b>{chon}</b>{' '}
        <input aria-label="Công thức" value={o[chon] ?? ''} onChange={(e) => ghi(chon, e.target.value)} style={{ width: 320 }} />
      </p>
      <table style={{ borderCollapse: 'collapse' }}>
        <thead>
          <tr><th />{Array.from({ length: COT }, (_, c) => <th key={c}>{String.fromCharCode(65 + c)}</th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: HANG }, (_, h) => (
            <tr key={h}>
              <th>{h + 1}</th>
              {Array.from({ length: COT }, (_, c) => {
                const ten = tenO(h, c)
                const x = kq[ten] ?? ''
                return (
                  <td key={ten} style={vien}>
                    <button aria-label={ten} aria-pressed={ten === chon} onClick={() => setChon(ten)} style={kieuO(ten === chon, x)}>{hien(x)}</button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
@@tests
const o = (ten) => screen.getByRole('button', { name: ten })
const thanh = () => screen.getByLabelText('Công thức')
const go = async (ten, chu) => { await user.click(o(ten)); await user.clear(thanh()); if (chu) await user.type(thanh(), chu) }
const bay = (x = {}) => { localStorage.clear(); render(<App banDau={x} />) }
test('Hiện kết quả, không hiện công thức', () => { bay({ A1: '30000', B1: '3', C1: '=A1*B1', D1: 'Trà' }); expect([o('C1'), o('A1'), o('D1'), o('F8')].map((x) => x.textContent)).toEqual(['90.000', '30.000', 'Trà', '']) })
test('Chọn ô thì thanh công thức hiện nội dung gốc', async () => { bay({ A1: '2', C1: '=A1*3' }); expect(thanh().value).toBe('2'); await user.click(o('C1')); expect(thanh().value).toBe('=A1*3'); expect(o('C1').getAttribute('aria-pressed')).toBe('true'); expect(o('A1').getAttribute('aria-pressed')).toBe('false') })
test('Sửa một ô, mọi ô liên quan đổi theo', async () => { bay({ A1: '2', B1: '=A1*10', C1: '=SUM(A1:B1)' }); await go('A1', '5'); expect([o('B1').textContent, o('C1').textContent]).toEqual(['50', '55']) })
test('Gõ công thức mới', async () => { bay({ A1: '7' }); await go('B2', '=a1+1'); expect(o('B2').textContent).toBe('8') })
test('Lỗi hiện ngay trong ô, sửa được', async () => { bay({ A1: '=1/0' }); expect(o('A1').textContent).toBe('#CHIA0'); await go('A1', '4'); expect(o('A1').textContent).toBe('4') })
@@hints
- Hai state: o (nội dung gốc) và chon (tên ô).
- ghi(ten, chu) tạo object mới: setO((cu) => ({ ...cu, [ten]: chu }))
- Số thì dùng toLocaleString('vi-VN'), còn lại hiện nguyên.

@@lesson da-bang-tinh-5 | Bước 5: Dùng được thật | hard | 22
@@theory
**Phím mũi tên.** Bảng 48 ô mà phải bấm Tab 48 lần thì không ai dùng nổi. Mẫu chuẩn là chỉ **một** ô nhận Tab (`tabIndex={0}`), các ô khác là `-1`, còn mũi tên di chuyển giữa các ô. Đổi ô được chọn thì phải gọi `focus()` cho ô mới.

**Chép công thức.** Chép `=B2*C2` xuống một hàng thì phải thành `=B3*C3`. Tham chiếu trong công thức là **tương đối**: nó có nghĩa "ô cách tôi hai cột về bên trái".

**Lưu.** Mỗi lần đổi thì ghi vào `localStorage`. Dữ liệu trong đó có thể hỏng, hoặc do phiên bản cũ ghi, nên lúc đọc phải bọc `try...catch`.
@@task
1. `doiCho(chu, dh, dc)`: dời mọi tham chiếu trong công thức đi `dh` hàng, `dc` cột. Không phải công thức thì giữ nguyên. Tham chiếu bị đẩy ra ngoài mép trên hoặc trái thì thay bằng `#LỖI`
2. Nút `Chép xuống`: chép ô đang chọn xuống ô ngay dưới (có dời tham chiếu) rồi chọn ô đó. Ở hàng cuối thì không làm gì
3. Khi đang ở trong bảng: phím mũi tên đổi ô được chọn và chuyển focus, không đi ra ngoài mép. `Delete` hoặc `Backspace` xóa ô
4. Tự lưu vào `localStorage` khóa `bang-tinh`, mở lại vẫn còn. Dữ liệu hỏng thì dùng `banDau`
@@solution
import { useEffect, useMemo, useRef, useState } from 'react'

const tenO = (h, c) => String.fromCharCode(65 + c) + (h + 1)
const viTri = (ten) => ({ h: Number(ten.slice(1)) - 1, c: ten.charCodeAt(0) - 65 })

function khoang(tu, den) {
  const [a, b] = [viTri(tu), viTri(den)]
  const kq = []
  for (let h = Math.min(a.h, b.h); h <= Math.max(a.h, b.h); h++)
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) kq.push(tenO(h, c))
  return kq
}

function tach(chu) {
  const mau = /\s*(?:(\d+(?:\.\d+)?)|([A-Z]+\d+)|([A-Z]+)|([-+*/():,]))/gy
  const kq = []
  while (mau.lastIndex < chu.trimEnd().length) {
    const m = mau.exec(chu)
    if (!m) throw new Error('#LỖI')
    if (m[1]) kq.push({ loai: 'so', gia: Number(m[1]) })
    else if (m[2]) kq.push({ loai: 'o', gia: m[2] })
    else if (m[3]) kq.push({ loai: 'ham', gia: m[3] })
    else kq.push({ loai: 'dau', gia: m[4] })
  }
  return kq
}

const HAM = {
  SUM: (a) => a.reduce((t, x) => t + x, 0),
  AVERAGE: (a) => a.reduce((t, x) => t + x, 0) / a.length,
  MIN: (a) => Math.min(...a),
  MAX: (a) => Math.max(...a),
}

function tinh(congThuc, lay) {
  const ds = tach(congThuc)
  let p = 0
  const la = (gia) => ds[p]?.gia === gia
  const can = (gia) => {
    if (!la(gia)) throw new Error('#LỖI')
    p++
  }

  const tong = () => {
    let x = tich()
    while (la('+') || la('-')) x = ds[p++].gia === '+' ? x + tich() : x - tich()
    return x
  }
  const tich = () => {
    let x = donVi()
    while (la('*') || la('/')) {
      if (ds[p++].gia === '*') x *= donVi()
      else {
        const chia = donVi()
        if (chia === 0) throw new Error('#CHIA0')
        x /= chia
      }
    }
    return x
  }
  const donVi = () => {
    const t = ds[p++]
    if (!t) throw new Error('#LỖI')
    if (t.gia === '-') return -donVi()
    if (t.gia === '(') {
      const x = tong()
      can(')')
      return x
    }
    if (t.loai === 'so') return t.gia
    if (t.loai === 'o') return lay(t.gia)
    if (t.loai === 'ham' && HAM[t.gia]) {
      can('(')
      const so = []
      do {
        if (la(',')) p++
        if (ds[p]?.loai === 'o' && ds[p + 1]?.gia === ':') {
          const [tu, , den] = ds.slice(p, p + 3)
          if (den?.loai !== 'o') throw new Error('#LỖI')
          so.push(...khoang(tu.gia, den.gia).map(lay))
          p += 3
        } else so.push(tong())
      } while (la(','))
      can(')')
      return HAM[t.gia](so)
    }
    throw new Error('#LỖI')
  }

  const kq = tong()
  if (p < ds.length) throw new Error('#LỖI')
  return kq
}

function tinhHet(o) {
  const kq = {}
  const dangTinh = new Set()

  const lay = (ten) => {
    const x = giaTri(ten)
    if (typeof x === 'string' && x.startsWith('#')) throw new Error(x)
    if (x === '') return 0
    if (typeof x !== 'number') throw new Error('#CHỮ')
    return x
  }
  const giaTri = (ten) => {
    if (ten in kq) return kq[ten]
    const chu = o[ten] ?? ''
    if (!chu.startsWith('=')) return (kq[ten] = chu.trim() !== '' && !isNaN(chu) ? Number(chu) : chu)
    if (dangTinh.has(ten)) return '#VÒNG'
    dangTinh.add(ten)
    try {
      kq[ten] = tinh(chu.slice(1).toUpperCase(), lay)
    } catch (e) {
      kq[ten] = e.message
    }
    dangTinh.delete(ten)
    return kq[ten]
  }

  for (const ten of Object.keys(o)) giaTri(ten)
  return kq
}

const doiCho = (chu, dh, dc) => (!chu.startsWith('=') ? chu : chu.toUpperCase().replace(/[A-Z]\d+/g, (ten) => {
  const { h, c } = viTri(ten)
  return h + dh < 0 || c + dc < 0 ? '#LỖI' : tenO(h + dh, c + dc)
}))

const MAU = {
  A1: 'Món', B1: 'Giá', C1: 'Số lượng', D1: 'Thành tiền',
  A2: 'Trà đá', B2: '5000', C2: '4', D2: '=B2*C2',
  A3: 'Bún chả', B3: '45000', C3: '2', D3: '=B3*C3',
  A5: 'Tổng', D5: '=SUM(D2:D3)',
}
const HANG = 8
const COT = 6
const hien = (x) => (typeof x === 'number' ? x.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : x)
const KHOA = 'bang-tinh'
const HUONG = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }

function doc(banDau) {
  try {
    return JSON.parse(localStorage.getItem(KHOA)) ?? banDau
  } catch {
    return banDau
  }
}

const vien = { border: '1px solid #d5cec3', padding: 0 }
const kieuO = (chon, x) => ({
  width: 92, height: 28, padding: '0 6px', border: 0, background: 'none', font: 'inherit',
  textAlign: typeof x === 'number' ? 'right' : 'left', outline: chon ? '2px solid #2f7fe0' : 'none',
  color: String(x).startsWith('#') ? '#d0342c' : 'inherit', overflow: 'hidden', whiteSpace: 'nowrap',
})

export default function App({ banDau = MAU }) {
  const [o, setO] = useState(() => doc(banDau))
  const [chon, setChon] = useState('A1')
  const bang = useRef(null)
  const kq = useMemo(() => tinhHet(o), [o])
  const ghi = (ten, chu) => setO((cu) => ({ ...cu, [ten]: chu }))

  useEffect(() => {
    localStorage.setItem(KHOA, JSON.stringify(o))
  }, [o])

  const { h, c } = viTri(chon)
  const phim = (e) => {
    const [dh, dc] = HUONG[e.key] ?? []
    if (dh !== undefined) {
      e.preventDefault()
      const moi = tenO(Math.min(HANG - 1, Math.max(0, h + dh)), Math.min(COT - 1, Math.max(0, c + dc)))
      setChon(moi)
      bang.current.querySelector(`[aria-label="${moi}"]`).focus()
    } else if (e.key === 'Delete' || e.key === 'Backspace') ghi(chon, '')
  }
  const chepXuong = () => {
    if (h + 1 >= HANG) return
    ghi(tenO(h + 1, c), doiCho(o[chon] ?? '', 1, 0))
    setChon(tenO(h + 1, c))
  }

  return (
    <main>
      <h1>Bảng tính</h1>
      <p>
        <b>{chon}</b>{' '}
        <input aria-label="Công thức" value={o[chon] ?? ''} onChange={(e) => ghi(chon, e.target.value)} style={{ width: 320 }} />{' '}
        <button onClick={chepXuong}>Chép xuống</button>
      </p>
      <table ref={bang} onKeyDown={phim} style={{ borderCollapse: 'collapse' }}>
        <thead>
          <tr><th />{Array.from({ length: COT }, (_, cot) => <th key={cot}>{String.fromCharCode(65 + cot)}</th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: HANG }, (_, hang) => (
            <tr key={hang}>
              <th>{hang + 1}</th>
              {Array.from({ length: COT }, (_, cot) => {
                const ten = tenO(hang, cot)
                const x = kq[ten] ?? ''
                return (
                  <td key={ten} style={vien}>
                    <button aria-label={ten} aria-pressed={ten === chon} tabIndex={ten === chon ? 0 : -1} onClick={() => setChon(ten)} style={kieuO(ten === chon, x)}>{hien(x)}</button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
@@tests
test('Dời tham chiếu', () => { expect(doiCho('=B2*C2', 1, 0)).toBe('=B3*C3'); expect(doiCho('=sum(a1:a3)+2', 0, 1)).toBe('=SUM(B1:B3)+2'); expect([doiCho('Trà A1', 1, 0), doiCho('12', 1, 0)]).toEqual(['Trà A1', '12']); expect(doiCho('=A1', -1, 0)).toBe('=#LỖI') })
test('Chép xuống', async () => { bay({ A1: '2', A2: '3', B1: '=A1*10' }); await user.click(o('B1')); await user.click(screen.getByRole('button', { name: 'Chép xuống' })); expect(o('B2').textContent).toBe('30'); expect(o('B2').getAttribute('aria-pressed')).toBe('true'); expect(thanh().value).toBe('=A2*10') })
test('Phím mũi tên', async () => { bay({}); await user.click(o('A1')); await user.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}'); expect(o('B3').getAttribute('aria-pressed')).toBe('true'); expect(document.activeElement).toBe(o('B3')); await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}'); expect(document.activeElement).toBe(o('A3')) })
test('Mũi tên trong thanh công thức không đổi ô', async () => { bay({ A1: '12' }); await user.click(thanh()); await user.keyboard('{ArrowDown}'); expect(o('A1').getAttribute('aria-pressed')).toBe('true') })
test('Xóa ô bằng phím', async () => { bay({ A1: '12' }); await user.click(o('A1')); await user.keyboard('{Delete}'); expect(o('A1').textContent).toBe('') })
test('Mở lại vẫn còn', async () => { localStorage.clear(); const lanDau = render(<App banDau={{ A1: '1' }} />); await go('A1', '99'); expect(JSON.parse(localStorage.getItem('bang-tinh')).A1).toBe('99'); lanDau.unmount(); render(<App banDau={{ A1: '1' }} />); expect(o('A1').textContent).toBe('99') })
test('Dữ liệu lưu bị hỏng', () => { localStorage.setItem('bang-tinh', '{hỏng'); render(<App banDau={{ A1: '8' }} />); expect(o('A1').textContent).toBe('8') })
@@hints
- doiCho dùng replace với biểu thức /[A-Z]\d+/g và một hàm: đổi tên ô ra vị trí, cộng thêm, đổi lại thành tên.
- Gắn onKeyDown lên thẻ table, không gắn lên window, để không cướp phím của thanh công thức.
- useState(() => doc(banDau)) để chỉ đọc localStorage một lần khi mở.
