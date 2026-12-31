@@unit re-7 | react | Để dành | React nâng cao: tự viết thư viện | jsx
@@summary
Sáu mảnh ghép mà các thư viện nổi tiếng được dựng nên từ đó: tab dùng được bằng bàn phím, ô gợi ý, danh sách vạn dòng, hook quản lý form, hoàn tác, và một kho state như Zustand.
@@later
Khi đã làm xong ít nhất hai dự án React. Bạn sẽ tự viết những thứ trước giờ vẫn dùng của người khác.
@@goals
- Thiết kế component mà người khác dễ dùng và khó dùng sai
- Làm giao diện dùng được bằng bàn phím và trình đọc màn hình
- Hiểu cách các thư viện state nối vào React
@@guide
- Trước mỗi bài, thử dùng một thư viện có sẵn làm việc đó và để ý từng chi tiết nhỏ.
- Đặt tay lên bàn phím, bỏ chuột ra, rồi thử lại component của bạn.
@@project
Gom các component này thành một thư viện nhỏ có trang tài liệu, mỗi component có ví dụ chạy được.
@@docs
- WAI-ARIA: Mẫu thiết kế | https://www.w3.org/WAI/ARIA/apg/patterns/
- React: useSyncExternalStore | https://react.dev/reference/react/useSyncExternalStore

@@lesson re-tabs | Tabs dùng được bằng bàn phím | hard | 20
@@theory
**Compound component** là nhóm component hiểu ngầm nhau, người dùng tự do sắp xếp:

```jsx
<Tabs macDinh="a">
  <DanhSachTab>
    <Tab ma="a">Mô tả</Tab>
    <Tab ma="b">Đánh giá</Tab>
  </DanhSachTab>
  <NoiDung ma="a">...</NoiDung>
  <NoiDung ma="b">...</NoiDung>
</Tabs>
```

`Tabs` giữ state và chia sẻ qua context. So với một component nhận mảng `items`, cách này cho phép chèn thêm bất cứ thứ gì vào giữa.

**Bàn phím.** Theo chuẩn, cả nhóm tab chỉ chiếm **một** điểm dừng của phím Tab, và người dùng di chuyển bên trong bằng mũi tên. Làm được nhờ `tabIndex`: tab đang chọn là `0`, các tab khác là `-1` (vẫn focus được bằng code, nhưng phím Tab bỏ qua).

Khi bấm mũi tên, tìm các tab anh em ngay trong DOM:

```js
const cac = [...e.currentTarget.querySelectorAll('[role=tab]')]
```
@@task
Viết `Tabs`, `DanhSachTab`, `Tab`, `NoiDung`:

- `DanhSachTab` có `role="tablist"`. `Tab` là `<button role="tab">` có `aria-selected` và `tabIndex` như trên. `NoiDung` có `role="tabpanel"`, chỉ vẽ khi mã của nó đang được chọn
- Bấm chuột vào tab thì chọn tab đó
- Trong danh sách tab: `ArrowRight`, `ArrowLeft` chuyển sang tab kế, đi hết thì vòng lại. `Home`, `End` về tab đầu, cuối. Chuyển tới đâu thì **chọn và focus** tới đó
- Hai bộ `Tabs` trên cùng trang không ảnh hưởng nhau
@@starter
import { createContext, useContext, useState } from 'react'

function Tabs({ macDinh, children }) {
  return <div>{children}</div>
}

function DanhSachTab({ children }) {
  return <div>{children}</div>
}

function Tab({ ma, children }) {
  return <button>{children}</button>
}

function NoiDung({ ma, children }) {
  return <div>{children}</div>
}

export default function App() {
  return (
    <Tabs macDinh="mo-ta">
      <DanhSachTab>
        <Tab ma="mo-ta">Mô tả</Tab>
        <Tab ma="thong-so">Thông số</Tab>
        <Tab ma="danh-gia">Đánh giá</Tab>
      </DanhSachTab>
      <NoiDung ma="mo-ta">Bàn phím cơ gõ êm.</NoiDung>
      <NoiDung ma="thong-so">87 phím, 900 gram.</NoiDung>
      <NoiDung ma="danh-gia">4,8 trên 5 sao.</NoiDung>
    </Tabs>
  )
}
@@solution
import { createContext, useContext, useState } from 'react'

const TabsContext = createContext(null)

function Tabs({ macDinh, children }) {
  const [chon, setChon] = useState(macDinh)
  return <TabsContext value={{ chon, setChon }}>{children}</TabsContext>
}

function DanhSachTab({ children }) {
  const phim = (e) => {
    const cac = [...e.currentTarget.querySelectorAll('[role=tab]')]
    const i = cac.indexOf(document.activeElement)
    const toi = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: -1 }[e.key]
    if (toi === undefined) return
    e.preventDefault()
    const tab = cac.at(toi % cac.length)
    tab.focus()
    tab.click()
  }
  return (
    <div role="tablist" onKeyDown={phim}>
      {children}
    </div>
  )
}

function Tab({ ma, children }) {
  const { chon, setChon } = useContext(TabsContext)
  const dang = chon === ma
  return (
    <button role="tab" aria-selected={dang} tabIndex={dang ? 0 : -1} className={dang ? 'active' : ''} onClick={() => setChon(ma)}>
      {children}
    </button>
  )
}

function NoiDung({ ma, children }) {
  const { chon } = useContext(TabsContext)
  return chon === ma && <div role="tabpanel">{children}</div>
}

export default function App() {
  return (
    <Tabs macDinh="mo-ta">
      <DanhSachTab>
        <Tab ma="mo-ta">Mô tả</Tab>
        <Tab ma="thong-so">Thông số</Tab>
        <Tab ma="danh-gia">Đánh giá</Tab>
      </DanhSachTab>
      <NoiDung ma="mo-ta">Bàn phím cơ gõ êm.</NoiDung>
      <NoiDung ma="thong-so">87 phím, 900 gram.</NoiDung>
      <NoiDung ma="danh-gia">4,8 trên 5 sao.</NoiDung>
    </Tabs>
  )
}
@@tests
const chon = () => screen.getAllByRole('tab').filter((x) => x.getAttribute('aria-selected') === 'true').map((x) => x.textContent)
const an = (k) => user.keyboard(`{${k}}`)
test('Ban đầu', () => { render(<App />); expect(chon(), 'tab đang chọn').toEqual(['Mô tả']); expect(screen.getByRole('tabpanel'), 'nội dung').toHaveTextContent('Bàn phím cơ gõ êm.') })
test('Bấm chuột', async () => { render(<App />); await user.click(screen.getByRole('tab', { name: 'Đánh giá' })); expect(chon(), 'tab đang chọn').toEqual(['Đánh giá']); expect(screen.getByRole('tabpanel'), 'nội dung').toHaveTextContent('4,8 trên 5 sao.') })
test('Mũi tên, có vòng lại', async () => { render(<App />); await user.click(screen.getByRole('tab', { name: 'Mô tả' })); await an('ArrowRight'); expect(chon(), 'sau mũi tên phải').toEqual(['Thông số']); expect(document.activeElement.textContent, 'phần tử đang focus').toBe('Thông số'); await an('ArrowLeft'); await an('ArrowLeft'); expect(chon(), 'vòng về cuối').toEqual(['Đánh giá']); await an('ArrowRight'); expect(chon(), 'vòng về đầu').toEqual(['Mô tả']) })
test('Home và End', async () => { render(<App />); await user.click(screen.getByRole('tab', { name: 'Thông số' })); await an('End'); expect(chon(), 'sau End').toEqual(['Đánh giá']); await an('Home'); expect(chon(), 'sau Home').toEqual(['Mô tả']) })
test('Phím Tab chỉ dừng ở tab đang chọn', async () => { render(<App />); await user.click(screen.getByRole('tab', { name: 'Thông số' })); expect(screen.getAllByRole('tab').map((x) => x.tabIndex), 'tabIndex của ba tab').toEqual([-1, 0, -1]) })
test('Hai bộ Tabs độc lập', async () => { render(<><App /><App /></>); await user.click(screen.getAllByRole('tab', { name: 'Đánh giá' })[1]); await an('ArrowRight'); expect(chon(), 'tab chọn của hai bộ').toEqual(['Mô tả', 'Mô tả']); await an('ArrowRight'); expect(chon(), 'tab chọn của hai bộ').toEqual(['Mô tả', 'Thông số']) })
@@hints
- Tabs chỉ giữ state và cung cấp context. Ba component còn lại đọc context.
- onKeyDown đặt ở tablist. Tìm vị trí tab đang focus trong mảng tab anh em, tính vị trí mới, rồi gọi focus() và click().
- mảng.at(-1) lấy phần tử cuối, nên đi lùi từ đầu tự vòng về cuối. Đi tới thì dùng phép chia dư.

@@lesson re-combobox | Ô tìm kiếm có gợi ý | hard | 25
@@theory
Ô gợi ý trông đơn giản nhưng có đủ thứ dễ hỏng: gọi API mỗi phím bấm, kết quả cũ về sau kết quả mới, và không dùng được bằng bàn phím.

**Chờ người dùng ngừng gõ.** Đặt `setTimeout` trong effect và hủy nó ở phần dọn dẹp. Mỗi phím mới sẽ hủy hẹn của phím trước.

**Kết quả về sai thứ tự.** Gõ `a` rồi `an`. Nếu câu trả lời cho `a` về sau, nó sẽ đè lên kết quả của `an`. Chính phần dọn dẹp đó giúp luôn: đánh dấu lần gọi cũ là đã hết hạn.

```js
useEffect(() => {
  let conDung = true
  const hen = setTimeout(async () => {
    const ds = await tim(chu)
    if (conDung) setDs(ds)
  }, 200)
  return () => { conDung = false; clearTimeout(hen) }
}, [chu])
```

**Bàn phím.** Con trỏ luôn ở trong ô nhập. Mũi tên chỉ đổi mục đang sáng, đánh dấu bằng `aria-selected`.
@@task
Viết `GoiY({ tim, chon })`, với `tim(chu)` trả về Promise của mảng chuỗi:

- Ô nhập có `role="combobox"`. Gõ xong 200ms mới gọi `tim`. Ô rỗng thì không gọi và không hiện gợi ý
- Kết quả là `<ul role="listbox">` gồm các `<li role="option">`. Không có kết quả thì không vẽ danh sách
- `ArrowDown`, `ArrowUp` đổi mục đang sáng (`aria-selected`), có vòng lại. Lúc đầu chưa mục nào sáng
- `Enter` khi có mục sáng, hoặc bấm chuột vào mục: gọi `chon(muc)`, điền mục đó vào ô nhập và đóng danh sách, **không** tìm lại
- `Escape` đóng danh sách
- Kết quả của lần gõ cũ không được đè lên lần gõ mới
@@starter
import { useEffect, useState } from 'react'

function GoiY({ tim, chon }) {
  return <input role="combobox" aria-expanded={false} />
}

const TINH = ['An Giang', 'Bắc Ninh', 'Cà Mau', 'Cần Thơ', 'Đà Nẵng', 'Đắk Lắk', 'Hà Nội', 'Hải Phòng', 'Huế']
const timTinh = async (chu) => TINH.filter((t) => t.toLowerCase().includes(chu.toLowerCase()))

export default function App() {
  const [ai, setAi] = useState('')
  return (
    <div>
      <GoiY tim={timTinh} chon={setAi} />
      <p>Đã chọn: {ai}</p>
    </div>
  )
}
@@solution
import { useEffect, useState } from 'react'

function GoiY({ tim, chon }) {
  const [chu, setChu] = useState('')
  const [canTim, setCanTim] = useState('')
  const [ds, setDs] = useState([])
  const [sang, setSang] = useState(-1)

  useEffect(() => {
    if (!canTim.trim()) return
    let conDung = true
    const hen = setTimeout(async () => {
      const kq = await tim(canTim)
      if (!conDung) return
      setDs(kq)
      setSang(-1)
    }, 200)
    return () => {
      conDung = false
      clearTimeout(hen)
    }
  }, [canTim])

  const dong = () => {
    setDs([])
    setSang(-1)
    setCanTim('')
  }
  const lay = (muc) => {
    setChu(muc)
    dong()
    chon(muc)
  }
  const phim = (e) => {
    if (e.key === 'Escape') return dong()
    if (!ds.length) return
    if (e.key === 'ArrowDown') setSang((sang + 1) % ds.length)
    else if (e.key === 'ArrowUp') setSang(sang <= 0 ? ds.length - 1 : sang - 1)
    else if (e.key === 'Enter' && sang >= 0) lay(ds[sang])
    else return
    e.preventDefault()
  }

  return (
    <div>
      <input
        role="combobox"
        aria-expanded={ds.length > 0}
        value={chu}
        onKeyDown={phim}
        onChange={(e) => {
          setChu(e.target.value)
          setCanTim(e.target.value)
          if (!e.target.value.trim()) dong()
        }}
      />
      {ds.length > 0 && (
        <ul role="listbox" className="card" style={{ listStyle: 'none' }}>
          {ds.map((muc, i) => (
            <li key={muc} role="option" aria-selected={i === sang} style={{ background: i === sang ? '#ffe3d1' : '', cursor: 'pointer' }} onClick={() => lay(muc)}>
              {muc}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const TINH = ['An Giang', 'Bắc Ninh', 'Cà Mau', 'Cần Thơ', 'Đà Nẵng', 'Đắk Lắk', 'Hà Nội', 'Hải Phòng', 'Huế']
const timTinh = async (chu) => TINH.filter((t) => t.toLowerCase().includes(chu.toLowerCase()))

export default function App() {
  const [ai, setAi] = useState('')
  return (
    <div>
      <GoiY tim={timTinh} chon={setAi} />
      <p>Đã chọn: {ai}</p>
    </div>
  )
}
@@tests
const o = () => screen.getByRole('combobox')
const muc = () => screen.queryAllByRole('option').map((x) => x.textContent)
const sang = () => screen.queryAllByRole('option').filter((x) => x.getAttribute('aria-selected') === 'true').map((x) => x.textContent)
const mo = async (ds = ['An', 'Bình', 'Chi']) => { const tim = fn(async () => ds), chon = fn(); render(<GoiY tim={tim} chon={chon} />); await user.type(o(), 'a'); await screen.findByRole('listbox'); return { tim, chon } }
test('Chỉ tìm khi ngừng gõ', async () => { const tim = fn(async (c) => [c + '!']); render(<GoiY tim={tim} chon={fn()} />); await user.type(o(), 'abc'); expect(tim, 'tim khi đang gõ').toHaveBeenCalledTimes(0); expect((await screen.findByRole('option')).textContent, 'gợi ý').toBe('abc!'); expect(tim, 'tim').toHaveBeenCalledTimes(1) })
test('Chọn bằng bàn phím', async () => { const { chon, tim } = await mo(); expect(sang(), 'mục sáng lúc đầu').toEqual([]); await user.keyboard('{ArrowDown}{ArrowDown}'); expect(sang(), 'mục sáng').toEqual(['Bình']); await user.keyboard('{Enter}'); expect(chon, 'chon').toHaveBeenCalledWith('Bình'); expect(o(), 'ô nhập').toHaveValue('Bình'); expect(muc(), 'gợi ý còn hiện').toEqual([]); await delay(300); expect(tim, 'tim sau khi đã chọn').toHaveBeenCalledTimes(1) })
test('Mũi tên vòng lại', async () => { await mo(); await user.keyboard('{ArrowUp}'); expect(sang(), 'mũi tên lên từ đầu').toEqual(['Chi']); await user.keyboard('{ArrowDown}'); expect(sang(), 'mũi tên xuống từ cuối').toEqual(['An']) })
test('Chọn bằng chuột', async () => { const { chon } = await mo(); await user.click(screen.getByText('Chi')); expect(chon, 'chon').toHaveBeenCalledWith('Chi'); expect(muc(), 'gợi ý còn hiện').toEqual([]) })
test('Escape đóng danh sách', async () => { await mo(); await user.keyboard('{Escape}'); expect(muc(), 'gợi ý còn hiện').toEqual([]) })
test('Xóa trắng thì hết gợi ý', async () => { const { tim } = await mo(); await user.clear(o()); await delay(260); expect(muc(), 'gợi ý còn hiện').toEqual([]); expect(tim, 'tim').toHaveBeenCalledTimes(1) })
test('Kết quả cũ về muộn bị bỏ qua', async () => { const tim = async (c) => { await delay(c === 'a' ? 500 : 10); return ['kết quả ' + c] }; render(<GoiY tim={tim} chon={fn()} />); await user.type(o(), 'a'); await delay(250); await user.type(o(), 'n'); await screen.findByText('kết quả an'); await delay(450); expect(muc(), 'gợi ý').toEqual(['kết quả an']) })
@@hints
- Tách chữ trong ô (chu) khỏi chữ cần tìm (canTim). Chọn một mục thì chỉ đổi chu, nên không tìm lại.
- sang = -1 nghĩa là chưa mục nào sáng. Đi xuống: (sang + 1) % n. Đi lên: sang <= 0 ? n - 1 : sang - 1.
- Đặt onKeyDown ở ô nhập, vì con trỏ luôn nằm ở đó.

@@lesson re-virtual | Danh sách 10.000 dòng | hard | 20
@@theory
Vẽ 10.000 thẻ `<li>` làm trình duyệt khựng vài giây. Nhưng màn hình chỉ thấy được chừng 20 dòng. **Ảo hóa** nghĩa là chỉ vẽ những dòng đang nhìn thấy, và giả vờ phần còn lại vẫn ở đó.

Cấu trúc ba lớp:

```text
khung cuộn   (cao 300px, overflow: auto)
  tấm nền    (cao n x 30px, để thanh cuộn đúng tỉ lệ, position: relative)
    các dòng đang thấy   (position: absolute, top = i x 30px)
```

Từ `scrollTop` tính ra dòng đầu và dòng cuối:

```js
const dau = Math.floor(scrollTop / caoDong)
const cuoi = Math.ceil((scrollTop + caoKhung) / caoDong)
```

Vẽ dư vài dòng ở hai đầu để khi cuộn nhanh không bị nháy trắng. Nhớ chặn không cho vượt ra ngoài mảng.
@@task
Viết `DanhSachAo({ ds, caoDong, caoKhung, veDong })`:

- Khung ngoài có `role="list"`, cao `caoKhung` px, cuộn được
- Bên trong có tấm nền cao bằng `ds.length * caoDong`
- Mỗi dòng đang thấy là phần tử `role="listitem"` chứa `veDong(phanTu, i)`, đặt đúng vị trí
- Vẽ dư 3 dòng mỗi đầu, không nhiều hơn
- Cuộn tới đâu vẽ tới đó
@@starter
import { useState } from 'react'

function DanhSachAo({ ds, caoDong, caoKhung, veDong }) {
  return (
    <div role="list">
      {ds.map((x, i) => (
        <div role="listitem" key={i}>{veDong(x, i)}</div>
      ))}
    </div>
  )
}

// Làm xong hãy đổi 100 thành 10000
const DS = Array.from({ length: 100 }, (_, i) => `Khách hàng số ${i + 1}`)

export default function App() {
  return <DanhSachAo ds={DS} caoDong={30} caoKhung={300} veDong={(x) => x} />
}
@@solution
import { useState } from 'react'

const DU = 3

function DanhSachAo({ ds, caoDong, caoKhung, veDong }) {
  const [cuon, setCuon] = useState(0)
  const dau = Math.max(0, Math.floor(cuon / caoDong) - DU)
  const cuoi = Math.min(ds.length, Math.ceil((cuon + caoKhung) / caoDong) + DU)

  return (
    <div role="list" style={{ height: caoKhung, overflow: 'auto' }} onScroll={(e) => setCuon(e.currentTarget.scrollTop)}>
      <div style={{ height: ds.length * caoDong, position: 'relative' }}>
        {ds.slice(dau, cuoi).map((x, j) => {
          const i = dau + j
          return (
            <div role="listitem" key={i} style={{ position: 'absolute', top: i * caoDong, height: caoDong, left: 0, right: 0 }}>
              {veDong(x, i)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const DS = Array.from({ length: 10000 }, (_, i) => `Khách hàng số ${i + 1}`)

export default function App() {
  return <DanhSachAo ds={DS} caoDong={30} caoKhung={300} veDong={(x) => x} />
}
@@tests
const NGHIN = Array.from({ length: 10000 }, (_, i) => 'dòng ' + i)
const ve = (ds = NGHIN) => render(<DanhSachAo ds={ds} caoDong={30} caoKhung={300} veDong={(x, i) => `${x} (${i})`} />)
const dong = () => screen.queryAllByRole('listitem').map((x) => x.textContent)
const cuon = async (px) => { const k = screen.getByRole('list'); k.scrollTop = px; fireEvent.scroll(k); await delay(30) }
test('Chỉ vẽ phần nhìn thấy', () => { ve(); expect(dong().length, 'số dòng được vẽ').toBeLessThan(15); expect(dong().length, 'số dòng được vẽ').toBeGreaterThanOrEqual(10); expect(dong()[0], 'dòng đầu').toBe('dòng 0 (0)') })
test('Thanh cuộn đúng tỉ lệ', () => { ve(); const k = screen.getByRole('list'); expect(k.clientHeight, 'chiều cao khung').toBe(300); expect(k.scrollHeight, 'chiều cao nội dung').toBe(300000) })
test('Cuộn xuống giữa', async () => { ve(); await cuon(15000); const d = dong(); expect(d, 'các dòng').toContain('dòng 500 (500)'); expect(d, 'các dòng').toContain('dòng 509 (509)'); expect(d.length, 'số dòng được vẽ').toBeLessThan(18) })
test('Dòng nằm đúng vị trí', async () => { ve(); await cuon(15000); const k = screen.getByRole('list').getBoundingClientRect().top; const d = screen.getByText('dòng 500 (500)').getBoundingClientRect().top; expect(Math.round(d - k), 'khoảng cách từ đỉnh khung tới dòng 500').toBe(0) })
test('Cuộn tới cuối', async () => { ve(); await cuon(299700); expect(dong().at(-1), 'dòng cuối').toBe('dòng 9999 (9999)') })
test('Danh sách ngắn', () => { ve(['a', 'b']); expect(dong()).toEqual(['a (0)', 'b (1)']) })
@@hints
- State duy nhất là scrollTop, cập nhật trong onScroll.
- dau = Math.max(0, ... - 3), cuoi = Math.min(ds.length, ... + 3)
- Sau khi slice, chỉ số thật của dòng là dau + j. Dùng nó cho cả key, top lẫn veDong.

@@lesson re-undo | Hook hoàn tác | medium | 15
@@theory
Ctrl + Z cần nhớ lịch sử. Mẫu phổ biến chia thành ba phần:

```js
{ truoc: [1, 2], nay: 3, sau: [] }
```

- **Đặt giá trị mới:** `nay` vào cuối `truoc`, và `sau` bị xóa sạch
- **Hoàn tác:** `nay` sang đầu `sau`, lấy phần tử cuối của `truoc` làm `nay`
- **Làm lại:** ngược lại

Vì sao phải xóa `sau`? Khi đã hoàn tác rồi viết điều khác, "tương lai" cũ không còn ý nghĩa. Mọi trình soạn thảo đều làm vậy.

Ba mảnh luôn đổi cùng lúc nên gom vào **một** state. Tách thành ba `useState` rất dễ để chúng lệch nhau.

React không bao giờ sửa state cũ, mà luôn tạo cái mới. Nhờ vậy lưu lịch sử gần như miễn phí: chỉ cần giữ lại các bản cũ.
@@task
Viết hook `useHoanTac(banDau)` trả về `{ giaTri, dat, hoanTac, lamLai, coTruoc, coSau }`:

- `dat(x)`: nhận giá trị mới hoặc hàm `(cu) => moi` như `setState`. Giá trị không đổi (`Object.is`) thì không ghi lịch sử
- `hoanTac()`, `lamLai()`: không còn gì thì không làm gì
- `coTruoc`, `coSau`: boolean, để bật tắt nút

Gọi `dat` nhiều lần liên tiếp trong một sự kiện vẫn phải đúng.
@@starter
import { useState } from 'react'

function useHoanTac(banDau) {
  const [giaTri, dat] = useState(banDau)
  return { giaTri, dat, hoanTac() {}, lamLai() {}, coTruoc: false, coSau: false }
}

export default function App() {
  const { giaTri, dat, hoanTac, lamLai, coTruoc, coSau } = useHoanTac(0)
  return (
    <div>
      <h2>{giaTri}</h2>
      <button onClick={() => dat((n) => n + 1)}>Cộng 1</button>
      <button onClick={() => { dat((n) => n + 1); dat((n) => n * 2) }}>Cộng 1 rồi nhân 2</button>
      <button onClick={() => dat((n) => n)}>Giữ nguyên</button>
      <button onClick={hoanTac} disabled={!coTruoc}>Hoàn tác</button>
      <button onClick={lamLai} disabled={!coSau}>Làm lại</button>
    </div>
  )
}
@@solution
import { useState } from 'react'

function useHoanTac(banDau) {
  const [ls, setLs] = useState({ truoc: [], nay: banDau, sau: [] })

  const dat = (x) =>
    setLs((s) => {
      const moi = typeof x === 'function' ? x(s.nay) : x
      return Object.is(moi, s.nay) ? s : { truoc: [...s.truoc, s.nay], nay: moi, sau: [] }
    })
  const hoanTac = () =>
    setLs((s) => (s.truoc.length ? { truoc: s.truoc.slice(0, -1), nay: s.truoc.at(-1), sau: [s.nay, ...s.sau] } : s))
  const lamLai = () =>
    setLs((s) => (s.sau.length ? { truoc: [...s.truoc, s.nay], nay: s.sau[0], sau: s.sau.slice(1) } : s))

  return { giaTri: ls.nay, dat, hoanTac, lamLai, coTruoc: ls.truoc.length > 0, coSau: ls.sau.length > 0 }
}

export default function App() {
  const { giaTri, dat, hoanTac, lamLai, coTruoc, coSau } = useHoanTac(0)
  return (
    <div>
      <h2>{giaTri}</h2>
      <button onClick={() => dat((n) => n + 1)}>Cộng 1</button>
      <button onClick={() => { dat((n) => n + 1); dat((n) => n * 2) }}>Cộng 1 rồi nhân 2</button>
      <button onClick={() => dat((n) => n)}>Giữ nguyên</button>
      <button onClick={hoanTac} disabled={!coTruoc}>Hoàn tác</button>
      <button onClick={lamLai} disabled={!coSau}>Làm lại</button>
    </div>
  )
}
@@tests
let h
const Thu = ({ dau = 0 }) => { h = useHoanTac(dau); return <><b data-testid="v">{String(h.giaTri)}</b>{[['+1', () => h.dat((n) => n + 1)], ['x3', () => { h.dat((n) => n + 1); h.dat((n) => n + 1); h.dat((n) => n + 1) }], ['=0', () => h.dat(0)], ['lùi', h.hoanTac], ['tới', h.lamLai], ['lùi2', () => { h.hoanTac(); h.hoanTac() }]].map(([t, f]) => <button key={t} onClick={f}>{t}</button>)}</> }
const v = () => screen.getByTestId('v').textContent
const b = async (...ten) => { for (const t of ten) await user.click(screen.getByRole('button', { name: t })) }
test('Hoàn tác và làm lại', async () => { render(<Thu />); await b('+1', '+1', 'lùi'); expect(v(), 'sau khi hoàn tác').toBe('1'); await b('lùi'); expect(v(), 'hoàn tác lần hai').toBe('0'); await b('tới', 'tới'); expect(v(), 'sau hai lần làm lại').toBe('2') })
test('Hết lịch sử thì đứng yên', async () => { render(<Thu />); await b('lùi', 'tới'); expect(v()).toBe('0'); expect([h.coTruoc, h.coSau], '[coTruoc, coSau]').toEqual([false, false]) })
test('Cờ coTruoc và coSau', async () => { render(<Thu />); await b('+1'); expect([h.coTruoc, h.coSau], 'sau khi thêm').toEqual([true, false]); await b('lùi'); expect([h.coTruoc, h.coSau], 'sau khi hoàn tác').toEqual([false, true]) })
test('Đổi hướng thì mất tương lai cũ', async () => { render(<Thu />); await b('+1', '+1', 'lùi', '=0'); expect(h.coSau, 'coSau').toBe(false); await b('lùi'); expect(v()).toBe('1') })
test('Nhiều lần dat trong một sự kiện', async () => { render(<Thu />); await b('x3'); expect(v()).toBe('3'); await b('lùi'); expect(v(), 'sau khi hoàn tác một bước').toBe('2'); await b('lùi2'); expect(v(), 'sau khi hoàn tác hai bước').toBe('0') })
test('Giá trị không đổi thì không ghi', async () => { render(<Thu />); await b('=0'); expect(h.coTruoc, 'coTruoc').toBe(false) })
@@hints
- Một state { truoc, nay, sau }. Mọi thay đổi đều dùng dạng hàm setLs((s) => ...) để nhiều lần gọi liên tiếp vẫn đúng.
- Trả về chính s khi không có gì thay đổi, React sẽ bỏ qua lần render đó.
- s.truoc.slice(0, -1) là mọi phần tử trừ phần tử cuối.

@@lesson re-form-hook | Hook quản lý form | hard | 25
@@theory
Form thật có vô số chi tiết: giá trị, lỗi, ô nào đã chạm vào, đang gửi hay không. Viết tay cho từng form rất mệt, vì vậy mới có React Hook Form.

Trải nghiệm tốt nhất về **lúc nào hiện lỗi**:

- Đang gõ lần đầu: **không** hiện. Mới gõ chữ `l` mà đã báo "email sai" thì rất khó chịu
- Rời khỏi ô (`onBlur`): hiện nếu sai
- Bấm gửi: hiện mọi lỗi

Lỗi không cần là state. Nó **tính được** từ giá trị hiện tại: `loi = kiemTra(giaTri)`. State chỉ cần nhớ ô nào **đã chạm**, và lỗi hiện ra khi ô đó đã chạm.

Một hàm `o(ten)` trả về các props cần thiết, để người dùng chỉ việc rải ra:

```jsx
<input {...form.o('email')} />
```
@@task
Viết hook `useForm({ banDau, kiemTra, gui })` trả về `{ o, loi, dangGui, onSubmit }`:

- `o(ten)`: `{ name, value, onChange, onBlur }`
- `kiemTra(giaTri)` trả về object lỗi `{ ten: 'thông báo' }`, không lỗi thì `{}`
- `loi`: chỉ gồm lỗi của những ô đã rời khỏi, hoặc mọi ô sau khi bấm gửi. Sửa đúng thì lỗi biến mất ngay
- `onSubmit`: chặn tải lại trang. Còn lỗi thì không gọi `gui`. Hợp lệ thì gọi `gui(giaTri)` và chờ nó, trong lúc đó `dangGui` là `true` và gửi thêm lần nữa không có tác dụng. `gui` có lỗi thì `dangGui` vẫn phải về `false`
@@starter
import { useState } from 'react'

function useForm({ banDau, kiemTra, gui }) {
  return {
    o: (ten) => ({ name: ten }),
    loi: {},
    dangGui: false,
    onSubmit() {},
  }
}

const kiemTra = ({ ten, email }) => ({
  ...(!ten.trim() && { ten: 'Thiếu tên' }),
  ...(!email.includes('@') && { email: 'Email sai' }),
})

export default function App({ gui = async () => {} }) {
  const f = useForm({ banDau: { ten: '', email: '' }, kiemTra, gui })
  return (
    <form onSubmit={f.onSubmit}>
      <p><input placeholder="Tên" {...f.o('ten')} /> <span className="error">{f.loi.ten}</span></p>
      <p><input placeholder="Email" {...f.o('email')} /> <span className="error">{f.loi.email}</span></p>
      <button>{f.dangGui ? 'Đang gửi...' : 'Gửi'}</button>
    </form>
  )
}
@@solution
import { useRef, useState } from 'react'

function useForm({ banDau, kiemTra, gui }) {
  const [giaTri, setGiaTri] = useState(banDau)
  const [daCham, setDaCham] = useState({})
  const [dangGui, setDangGui] = useState(false)
  const khoa = useRef(false)

  const tatCaLoi = kiemTra(giaTri)
  const loi = Object.fromEntries(Object.entries(tatCaLoi).filter(([ten]) => daCham[ten]))

  return {
    loi,
    dangGui,
    o: (ten) => ({
      name: ten,
      value: giaTri[ten],
      onChange: (e) => {
        const { value } = e.target
        setGiaTri((cu) => ({ ...cu, [ten]: value }))
      },
      onBlur: () => setDaCham((cu) => ({ ...cu, [ten]: true })),
    }),
    async onSubmit(e) {
      e.preventDefault()
      setDaCham(Object.fromEntries(Object.keys(banDau).map((ten) => [ten, true])))
      if (khoa.current || Object.keys(tatCaLoi).length) return
      khoa.current = true
      setDangGui(true)
      try {
        await gui(giaTri)
      } catch (err) {
        console.error(err)
      } finally {
        khoa.current = false
        setDangGui(false)
      }
    },
  }
}

const kiemTra = ({ ten, email }) => ({
  ...(!ten.trim() && { ten: 'Thiếu tên' }),
  ...(!email.includes('@') && { email: 'Email sai' }),
})

export default function App({ gui = async () => {} }) {
  const f = useForm({ banDau: { ten: '', email: '' }, kiemTra, gui })
  return (
    <form onSubmit={f.onSubmit}>
      <p><input placeholder="Tên" {...f.o('ten')} /> <span className="error">{f.loi.ten}</span></p>
      <p><input placeholder="Email" {...f.o('email')} /> <span className="error">{f.loi.email}</span></p>
      <button>{f.dangGui ? 'Đang gửi...' : 'Gửi'}</button>
    </form>
  )
}
@@tests
const go = (o, x) => user.type(screen.getByPlaceholderText(o), x)
const nut = () => screen.getByRole('button')
const co = (t) => screen.queryByText(t) !== null
test('Đang gõ thì chưa báo lỗi', async () => { render(<App />); await go('Email', 'lan'); expect(co('Email sai'), 'đang hiện lỗi email').toBe(false) })
test('Rời ô thì báo lỗi, chỉ ô đó', async () => { render(<App />); await go('Email', 'lan'); await user.tab(); expect(co('Email sai'), 'đang hiện lỗi email').toBe(true); expect(co('Thiếu tên'), 'đang hiện lỗi tên').toBe(false) })
test('Sửa đúng thì lỗi biến mất ngay', async () => { render(<App />); await go('Email', 'lan'); await user.tab(); await go('Email', '@m.vn'); expect(co('Email sai'), 'đang hiện lỗi email').toBe(false) })
test('Bấm gửi hiện mọi lỗi và không gửi', async () => { const gui = fn(async () => {}); render(<App gui={gui} />); await user.click(nut()); expect([co('Thiếu tên'), co('Email sai')], 'hiện hai lỗi').toEqual([true, true]); expect(gui, 'gui').toHaveBeenCalledTimes(0) })
test('Gửi dữ liệu hợp lệ', async () => { const gui = fn(async () => {}); render(<App gui={gui} />); await go('Tên', 'Lan'); await go('Email', 'l@m.vn'); await user.click(nut()); expect(gui, 'gui').toHaveBeenCalledWith({ ten: 'Lan', email: 'l@m.vn' }) })
test('Không gửi trùng', async () => { const gui = fn(() => delay(80)); render(<App gui={gui} />); await go('Tên', 'Lan'); await go('Email', 'l@m.vn'); await user.click(nut()); expect(nut(), 'nút trong lúc gửi').toHaveTextContent('Đang gửi...'); await user.click(nut()); await waitFor(() => expect(nut().textContent, 'chữ trên nút khi xong').toBe('Gửi')); expect(gui, 'gui').toHaveBeenCalledTimes(1) })
test('Gửi lỗi thì nút vẫn trở lại', async () => { render(<App gui={async () => { await delay(20); throw new Error('mạng') }} />); await go('Tên', 'Lan'); await go('Email', 'l@m.vn'); await user.click(nut()); await waitFor(() => expect(nut().textContent, 'chữ trên nút').toBe('Gửi')) })
@@hints
- Hai state chính: giaTri và daCham. Lỗi hiển thị là kiemTra(giaTri) lọc theo daCham.
- Bấm gửi thì đánh dấu mọi ô trong banDau là đã chạm.
- setGiaTri dùng dạng hàm để hai ô đổi gần nhau không đè mất nhau.
- try/finally đảm bảo dangGui luôn về false. Dùng ref để chặn lần bấm thứ hai ngay lập tức, không cần chờ render.

@@lesson re-store | Tự viết Zustand trong 20 dòng | hard | 20
@@theory
Zustand trông như phép màu, nhưng lõi của nó rất nhỏ. Một kho state nằm **ngoài** React chỉ cần ba thứ:

- `getState()`
- `setState(thayDoi)`: gộp vào state, rồi báo cho người nghe
- `subscribe(ham)`: đăng ký nghe, trả về hàm hủy

Để component vẽ lại khi kho đổi, React có hook dành riêng:

```js
const giaTri = useSyncExternalStore(subscribe, () => chon(getState()))
```

React tự đăng ký, tự hủy, và **chỉ vẽ lại khi kết quả của hàm thứ hai thay đổi**. Vì vậy mỗi component dùng một hàm chọn để lấy đúng phần nó cần. Component chỉ đọc `ten` sẽ không vẽ lại khi `soLuong` đổi. Đây là lợi thế lớn so với context, nơi mọi người dùng đều vẽ lại.
@@task
Viết hàm `taoKho(khoiTao)`:

- `khoiTao(set, get)` trả về state ban đầu, gồm cả các hàm hành động
- `set(x)`: `x` là object hoặc hàm `(state) => object`, kết quả được **gộp** vào state thành một object mới. Không có gì đổi (`Object.is` từng trường) thì không báo ai
- Trả về một hook `useKho(chon)`. Không truyền `chon` thì trả về cả state
- Hook có sẵn `useKho.getState`, `useKho.setState`, `useKho.subscribe`

Không dùng gói `zustand`.
@@starter
import { useSyncExternalStore } from 'react'

function taoKho(khoiTao) {
  function useKho(chon = (s) => s) {

  }
  return useKho
}

const useGio = taoKho((set, get) => ({
  soLuong: 0,
  ten: 'Giỏ của Lan',
  them: () => set((s) => ({ soLuong: s.soLuong + 1 })),
}))

export default function App() {
  return <h2>Kho của tôi</h2>
}
@@solution
import { useSyncExternalStore } from 'react'

function taoKho(khoiTao) {
  let state
  const nguoiNghe = new Set()

  const getState = () => state
  const setState = (x) => {
    const them = typeof x === 'function' ? x(state) : x
    if (Object.keys(them).every((k) => Object.is(them[k], state[k]))) return
    state = { ...state, ...them }
    nguoiNghe.forEach((ham) => ham(state))
  }
  const subscribe = (ham) => {
    nguoiNghe.add(ham)
    return () => nguoiNghe.delete(ham)
  }
  state = khoiTao(setState, getState)

  function useKho(chon = (s) => s) {
    return useSyncExternalStore(subscribe, () => chon(state))
  }
  return Object.assign(useKho, { getState, setState, subscribe })
}

const useGio = taoKho((set, get) => ({
  soLuong: 0,
  ten: 'Giỏ của Lan',
  them: () => set((s) => ({ soLuong: s.soLuong + 1 })),
}))

export default function App() {
  const soLuong = useGio((s) => s.soLuong)
  const ten = useGio((s) => s.ten)
  const them = useGio((s) => s.them)
  return (
    <div className="card">
      <h2>{ten}</h2>
      <button onClick={them}>Thêm món ({soLuong})</button>
    </div>
  )
}
@@tests
const kho = () => taoKho((set, get) => ({ a: 1, b: 1, tangA: () => set((s) => ({ a: s.a + 1 })), tong: () => get().a + get().b }))
test('Đọc và ghi ngoài component', () => { const k = kho(); k.setState({ b: 5 }); expect(k.getState().a, 'a').toBe(1); expect(k.getState().tong(), 'tong()').toBe(6); k.getState().tangA(); expect(k.getState().a, 'a sau khi tăng').toBe(2) })
test('Component vẽ lại khi kho đổi', async () => { const useK = kho(); const X = () => <button onClick={useK((s) => s.tangA)}>{useK((s) => s.a)}</button>; render(<X />); await user.click(screen.getByRole('button')); expect(screen.getByRole('button').textContent, 'chữ trên nút').toBe('2') })
test('Hai component dùng chung', async () => { const useK = kho(); const X = () => <i>{useK((s) => s.a)}</i>; const Y = () => <button onClick={useK((s) => s.tangA)}>tăng</button>; const { container } = render(<><X /><X /><Y /></>); await user.click(screen.getByRole('button')); expect([...container.querySelectorAll('i')].map((x) => x.textContent), 'hai nơi hiển thị').toEqual(['2', '2']) })
test('Chỉ vẽ lại khi phần đã chọn thay đổi', async () => { const useK = kho(); let lan = 0; const X = () => { useK((s) => s.b); lan++; return null }; render(<X />); const dau = lan; useK.setState({ a: 9 }); await delay(20); expect(lan - dau, 'số lần vẽ lại khi a đổi').toBe(0); useK.setState({ b: 9 }); await delay(20); expect(lan - dau, 'số lần vẽ lại khi b đổi').toBe(1) })
test('Nghe, hủy nghe, và không báo khi không đổi', () => { const k = kho(); const ham = fn(); const huy = k.subscribe(ham); k.setState({ a: 1 }); expect(ham, 'khi giá trị như cũ').toHaveBeenCalledTimes(0); k.setState({ a: 2 }); huy(); k.setState({ a: 3 }); expect(ham, 'tổng số lần báo').toHaveBeenCalledTimes(1) })
test('Tự viết, không dùng gói zustand', () => { expect(/from ['"]zustand/.test(source), 'code có import zustand').toBe(false) })
@@hints
- state là biến thường trong closure, người nghe nằm trong một Set.
- useSyncExternalStore(subscribe, () => chon(state)): tham số đầu là hàm đăng ký, tham số sau trả về phần cần dùng.
- Object.assign(useKho, { getState, setState, subscribe }) gắn thêm phương thức cho một hàm.

@@quiz re-7-quiz | Ôn tập: React nâng cao
? Trong nhóm tab, vì sao các tab không được chọn có tabIndex là -1?
- Để không ai bấm vào được
+ Để phím Tab bỏ qua chúng, nhưng vẫn focus được bằng mũi tên
- Để ẩn chúng khỏi trình đọc màn hình
- Để React vẽ chúng sau
> Cả nhóm chỉ là một điểm dừng của phím Tab. Người dùng bàn phím đi vào nội dung nhanh hơn.
? Ô gợi ý gõ "a" rồi "an", câu trả lời của "a" về sau. Xử lý thế nào?
- Không sao, React tự sắp xếp
- Tăng thời gian chờ lên 1 giây
+ Phần dọn dẹp của effect đánh dấu lần gọi cũ là hết hạn
- Dùng useMemo
> Debounce chỉ làm lỗi hiếm hơn. Muốn hết hẳn phải bỏ qua kết quả của lần gọi cũ.
? Danh sách ảo cần tấm nền cao bằng tổng mọi dòng để làm gì?
+ Để thanh cuộn có độ dài và vị trí đúng
- Để CSS chạy nhanh hơn
- Để giữ các dòng cũ trong bộ nhớ
- Để dòng chữ không bị cắt
> Trình duyệt tính thanh cuộn theo chiều cao nội dung. Tấm nền giả vờ rằng mọi dòng đều có mặt.
? So với context, kho dùng useSyncExternalStore có lợi gì?
- Không cần viết component
- Tự lưu vào localStorage
+ Component chỉ vẽ lại khi phần nó chọn thay đổi
- Chạy được không cần React
> Khi giá trị của context đổi, mọi component đọc context đó đều vẽ lại, dù nó chỉ cần một phần nhỏ.
