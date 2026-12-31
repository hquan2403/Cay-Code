@@unit pv-4 | phong-van | Vòng kỹ thuật | React | jsx
@@summary
Câu hỏi về vòng đời component đã nhường chỗ cho câu hỏi về việc khi nào không cần effect, React Compiler làm gì, và Server Component chạy ở đâu. Vòng code thường là dựng một component nhỏ trong 30 đến 45 phút.
@@goals
- Giải thích được khi nào component render lại, và cách tìm chỗ chậm
- Nói rõ Server Component, hydration, React Compiler
- Dựng một component có bàn phím, có trạng thái biên, trong thời gian giới hạn
@@guide
- Vòng dựng component: hỏi yêu cầu, vẽ state cần có, làm bản chạy được trước, rồi mới tới bàn phím và giao diện.
- Nói ra điều bạn đang nghĩ. Im lặng mười phút thì người hỏi không có gì để chấm.
- Câu nào cũng nên kèm một lần bạn gặp nó trong dự án thật.
@@project
Bấm giờ 45 phút dựng một trong các thứ sau từ trang trắng: carousel, bảng có sắp xếp, ô chọn nhiều thẻ, cây bình luận.
@@docs
- You Might Not Need an Effect | https://react.dev/learn/you-might-not-need-an-effect
- React Compiler | https://react.dev/learn/react-compiler
- GreatFrontEnd: React questions | https://www.greatfrontend.com/questions/react-interview-questions

@@cards pv-react-loi | React cốt lõi
? Khi nào một component render lại?
= Ba lý do:

1. **State** của nó đổi
2. **Cha** render lại. Con render theo dù props không đổi, trừ khi được ghi nhớ
3. **Context** nó đang đọc đổi giá trị

Hiểu nhầm hay gặp là "props đổi thì render lại". Thật ra là cha render, kéo con theo.

Render lại **không** có nghĩa là DOM đổi. React gọi hàm component, so kết quả với lần trước, rồi chỉ sửa chỗ khác.
> Làm sao tìm ra component nào render thừa?
> Đưa state xuống thấp hơn giúp gì?
? key dùng để làm gì? Vì sao không nên dùng index?
= `key` cho React biết phần tử nào **là phần tử nào** giữa hai lần render.

Dùng index mà danh sách bị chèn, xóa, sắp xếp thì React ghép nhầm: ô nhập giữ chữ của dòng khác, hiệu ứng chạy sai dòng.

Index chỉ ổn khi danh sách **không bao giờ đổi thứ tự** và phần tử không có state.

Mẹo hay: đổi `key` của một component để **đặt lại** toàn bộ state của nó. Ví dụ `<FormSua key={user.id} />`.
> Dùng key={Math.random()} thì chuyện gì xảy ra?
? Khi nào không cần useEffect?
= Effect dùng để đồng bộ với thứ **bên ngoài React**: mạng, timer, thư viện DOM. Không cần khi:

- **Tính từ state có sẵn**: tính thẳng trong lúc render. `const tong = gio.reduce(...)`
- **Phản ứng với hành động**: đặt trong hàm xử lý sự kiện, không phải effect
- **Đặt lại state khi props đổi**: dùng `key`

Chuỗi effect gọi `setState` để kích effect khác là dấu hiệu rõ nhất của thiết kế sai.
> Tải dữ liệu thì có nên dùng useEffect không?
? Stale closure trong React là gì?
= Mỗi lần render tạo ra các hàm **nhìn thấy state của lần render đó**. Hàm được giữ lại lâu, như trong `setInterval`, vẫn thấy giá trị cũ.

```jsx
useEffect(() => {
  const id = setInterval(() => setDem(dem + 1), 1000)  // dem mãi là 0
  return () => clearInterval(id)
}, [])
```

Sửa: `setDem((d) => d + 1)`, hoặc khai báo đủ phụ thuộc.

Khi effect cần **đọc** giá trị mới nhất mà không muốn chạy lại vì nó, React 19.2 có `useEffectEvent`.
> Vì sao không nên tắt luật exhaustive-deps của ESLint?
? useMemo và useCallback, giờ còn cần không?
= **React Compiler** (ổn định từ 10/2025) tự ghi nhớ giá trị và hàm lúc build, nên dự án bật nó thì hầu như không cần viết tay.

Vẫn cần hiểu vì:

- Nhiều dự án **chưa bật** compiler
- Compiler bỏ qua component vi phạm quy tắc React, như sửa props hoặc đọc ref lúc render
- Đôi khi cần kiểm soát chính xác, ví dụ giá trị làm phụ thuộc của effect

Dù có compiler hay không, `memo` không cứu được thuật toán chậm hay danh sách 10.000 dòng.
> Làm sao biết compiler có tối ưu một component hay không?
? State nên đặt ở đâu? Khi nào cần Redux hay Zustand?
= Hỏi lần lượt:

1. Có tính ra được từ thứ khác không? Thì **không phải state**
2. Dữ liệu từ **server**? Dùng TanStack Query hoặc tương tự, vì nó cần cache, tải lại, chống trùng
3. Nên nằm trên **URL**? Bộ lọc, trang, tab đang mở: có thể chia sẻ và F5 không mất
4. Chỉ một nhánh dùng: `useState` ở cha chung gần nhất
5. Nhiều nơi xa nhau cùng dùng: Zustand hoặc Redux Toolkit

Tách được dữ liệu server và URL ra thì phần state toàn cục thường còn rất ít.
> Context khác gì một thư viện quản lý state?

@@cards pv-react-moi | React hiện đại và hiệu năng
? Server Component là gì? Khác gì SSR?
= **Server Component** chỉ chạy trên server. Code của nó **không gửi xuống** trình duyệt, nên đọc thẳng database được và dùng thư viện nặng không tốn dung lượng tải. Đổi lại không có `useState`, effect hay `onClick`.

**SSR** là chuyện khác: dựng HTML trước cho nhanh thấy, rồi **vẫn gửi** JavaScript của component xuống để gắn sự kiện.

Hai thứ đi cùng nhau: Client Component cũng được SSR.

`'use client'` đánh dấu **ranh giới**: file này và mọi thứ nó import sẽ xuống trình duyệt. Đặt nó càng gần lá càng tốt.
> Truyền một hàm từ Server Component xuống Client Component được không?
? Hydration là gì? Lỗi hydration mismatch do đâu?
= Trình duyệt nhận HTML dựng sẵn, sau đó React chạy lại component và **gắn** sự kiện vào HTML đó. HTML hai bên phải **giống nhau**.

Lệch thường vì: `new Date()`, `Math.random()`, đọc `window` hoặc `localStorage` lúc render, định dạng số theo ngôn ngữ của máy, thẻ lồng sai như `<div>` trong `<p>`.

Sửa: đưa giá trị chỉ có ở trình duyệt vào effect, hoặc truyền từ server xuống.
> Vì sao trang đã thấy nút mà bấm chưa ăn?
? Trang bị chậm, em điều tra thế nào?
= **Đo trước**, đừng đoán. Hỏi chậm lúc nào: tải trang hay thao tác?

Ba chỉ số Core Web Vitals:

- **LCP**: phần lớn nhất hiện ra khi nào. Tốt là dưới 2,5 giây
- **INP**: bấm rồi bao lâu mới thấy phản hồi. Tốt là dưới 200 ms
- **CLS**: giao diện có nhảy không. Tốt là dưới 0,1

Rồi chọn thuốc: LCP thì ảnh, font, chia nhỏ code. INP thì tìm việc nặng trên luồng chính, bớt render, `startTransition`. CLS thì đặt sẵn kích thước ảnh.

Kết thúc bằng cách **kiểm chứng**: số trước, số sau, trên máy người dùng thật.
> Lighthouse 100 điểm mà người dùng vẫn kêu chậm, vì sao?
? useTransition và Suspense dùng khi nào?
= - `useTransition`: đánh dấu cập nhật **không gấp**. Gõ chữ vẫn mượt trong khi danh sách lớn vẽ lại sau
- `Suspense`: hiện phần chờ cho một vùng trong lúc code hoặc dữ liệu chưa tới

Dùng chung: chuyển tab trong transition thì React **giữ nội dung cũ** cho tới khi tab mới sẵn sàng, thay vì chớp vòng xoay.

React 19.2 có thêm `<Activity>`: ẩn một vùng mà **giữ nguyên state** của nó, hợp cho tab.
> useTransition khác debounce chỗ nào?
? Em biết gì về lỗ hổng React2Shell? Bài học là gì?
= CVE-2025-55182, công bố 12/2025, mức nghiêm trọng 10/10. Lỗi nằm ở cách React Server Components **giải mã dữ liệu** client gửi lên: một request được chế sẵn có thể chạy mã tùy ý trên server, không cần đăng nhập. Cách xử lý là nâng cấp React và framework ngay.

Bài học đáng nói khi phỏng vấn:

- Dữ liệu từ client không đáng tin, **kể cả** khi đi qua framework
- Server Action là một endpoint công khai: vẫn phải tự kiểm tra quyền và dữ liệu
- Cần quy trình vá nhanh: theo dõi cảnh báo, CI đủ tin để nâng cấp trong ngày
> Một Server Action xóaBaiViet(id) cần kiểm tra những gì?
? Em test component React thế nào?
= Test theo cách **người dùng** thấy, bằng Testing Library: tìm nút theo vai trò và tên, bấm, xem chữ hiện ra. Không kiểm tra state bên trong.

- Logic thuần: test riêng bằng Vitest, nhanh
- Component: Testing Library, giả mạng bằng MSW
- Vài luồng quan trọng nhất, như đăng nhập và thanh toán: Playwright

Tìm được phần tử bằng `getByRole` cũng nghĩa là trình đọc màn hình tìm được nó.
> Snapshot test có đáng dùng không?

@@lesson pv-dong-ho | Sửa đồng hồ có ba lỗi | medium | 14
@@theory
Dạng này ngày càng phổ biến: đưa code **đã có lỗi** và hỏi "có gì sai?". Nó giống việc hằng ngày hơn viết từ đầu.

Đọc hết trước khi sửa. Với mỗi effect hoặc timer, tự hỏi:

- Nó đang nhìn thấy state **của lần render nào**?
- Bấm hai lần liên tiếp thì có **hai** timer không?
- Component biến mất thì ai dọn?
- Đếm bằng cách cộng dồn có **trôi** không? `setInterval` không đảm bảo đúng nhịp, tab ẩn còn bị làm chậm

Câu cuối là điểm cộng: thời gian đã trôi phải tính từ `Date.now()`, không phải từ số lần timer chạy.
@@task
`DongHo` có các nút Chạy, Dừng, Đặt lại và hiện số giây với một chữ số lẻ, ví dụ `1.2s`. Sửa để:

- Thời gian tăng đúng theo **đồng hồ thật**, kể cả khi timer chạy trễ
- Bấm Chạy nhiều lần không làm nó nhanh lên
- Dừng rồi Chạy thì đi tiếp từ chỗ cũ
- Đặt lại thì về `0.0s` và dừng
- Gỡ component thì không còn timer nào
@@starter
import { useState, useRef } from 'react'

function DongHo() {
  const [ms, setMs] = useState(0)
  const id = useRef(null)

  const chay = () => {
    id.current = setInterval(() => setMs(ms + 100), 100)
  }
  const dung = () => clearInterval(id.current)
  const datLai = () => setMs(0)

  return (
    <div className="card">
      <p role="timer">{(ms / 1000).toFixed(1)}s</p>
      <button onClick={chay}>Chạy</button>
      <button onClick={dung}>Dừng</button>
      <button onClick={datLai}>Đặt lại</button>
    </div>
  )
}

export default function App() {
  return <DongHo />
}
@@solution
import { useState, useRef, useEffect } from 'react'

function DongHo() {
  const [ms, setMs] = useState(0)
  const id = useRef(null)

  const dung = () => {
    clearInterval(id.current)
    id.current = null
  }
  const chay = () => {
    if (id.current !== null) return
    const goc = Date.now() - ms
    id.current = setInterval(() => setMs(Date.now() - goc), 100)
  }
  const datLai = () => {
    dung()
    setMs(0)
  }

  useEffect(() => dung, [])

  return (
    <div className="card">
      <p role="timer">{(ms / 1000).toFixed(1)}s</p>
      <button onClick={chay}>Chạy</button>
      <button onClick={dung}>Dừng</button>
      <button onClick={datLai}>Đặt lại</button>
    </div>
  )
}

export default function App() {
  return <DongHo />
}
@@tests
const bam = (t) => user.click(screen.getByRole('button', { name: t }))
const so = () => parseFloat(screen.getByRole('timer').textContent)
const theoDoi = () => { const g = [setInterval, clearInterval]; const song = new Set(); window.setInterval = (...a) => { const i = g[0].call(window, ...a); song.add(i); return i }; window.clearInterval = (i) => { song.delete(i); g[1].call(window, i) }; return { song, tra() { [window.setInterval, window.clearInterval] = g } } }
test('Thời gian tăng liên tục', async () => { render(<DongHo />); expect(so()).toBe(0); await bam('Chạy'); await delay(650); expect(so(), 'sau hơn nửa giây').toBeGreaterThan(0.3) })
test('Đúng đồng hồ thật khi timer bị trễ', async () => { render(<DongHo />); await bam('Chạy'); await delay(130); const t = Date.now(); while (Date.now() - t < 500); await delay(230); expect(so(), 'sau khi luồng chính bị nghẽn').toBeGreaterThan(0.6) })
test('Bấm Chạy nhiều lần chỉ có một timer', async () => { const d = theoDoi(); try { render(<DongHo />); await bam('Chạy'); await bam('Chạy'); await bam('Chạy'); expect(d.song.size, 'số timer đang chạy').toBe(1); await bam('Dừng'); expect(d.song.size, 'số timer sau khi dừng').toBe(0) } finally { d.tra() } })
test('Dừng rồi chạy tiếp', async () => { render(<DongHo />); await bam('Chạy'); await delay(450); await bam('Dừng'); const a = so(); await delay(300); expect(so(), 'khi đang dừng').toBe(a); await bam('Chạy'); await delay(250); expect(so() >= a && so() < a + 0.6, 'tiếp từ chỗ cũ').toBe(true) })
test('Đặt lại', async () => { render(<DongHo />); await bam('Chạy'); await delay(250); await bam('Đặt lại'); await delay(250); expect(screen.getByRole('timer')).toHaveTextContent('0.0s') })
test('Gỡ component thì dọn timer', async () => { const d = theoDoi(); try { const { unmount } = render(<DongHo />); await bam('Chạy'); unmount(); expect(d.song.size, 'số timer còn sót').toBe(0) } finally { d.tra() } })
@@hints
- id.current khác null nghĩa là đang chạy. Dừng thì phải đặt nó về null.
- Lúc bắt đầu, tính mốc goc = Date.now() - ms. Mỗi nhịp, ms = Date.now() - goc.
- Đặt lại phải dừng timer trước, nếu không nhịp sau lại ghi đè.
- useEffect(() => dung, []) chạy dung khi component bị gỡ.

@@lesson pv-otp | Ô nhập mã OTP | hard | 20
@@theory
Một trong những đề dựng component được hỏi nhiều nhất, vì nhỏ mà nhiều trường hợp biên.

Yêu cầu thường được **hé dần**: ban đầu chỉ "sáu ô, gõ xong nhảy ô". Rồi: dán cả mã thì sao, xóa lùi thì sao, gõ chữ thì sao.

Quyết định đáng nói ra:

- **State ở đâu**: một mảng các ký tự ở cha, các ô chỉ hiển thị
- **Focus** là việc với DOM, nên dùng ref
- **Bàn phím điện thoại**: `inputMode="numeric"`, và `autoComplete="one-time-code"` để máy gợi ý mã từ tin nhắn
- **Tiếp cận**: mỗi ô có `aria-label`

Cách làm khác đáng nhắc: một ô `input` thật nằm ẩn dưới sáu ô vẽ. Dán, xóa, tự điền đều có sẵn.
@@task
Viết `Otp({ so = 6, xong })`:

- `so` ô nhập, mỗi ô có `aria-label` là `Số 1`, `Số 2`...
- Chỉ nhận chữ số. Gõ xong nhảy sang ô kế. Gõ đè lên ô đã có số thì thay số mới
- Backspace: ô đang có số thì xóa số đó. Ô trống thì lùi về ô trước và xóa số ở đó
- Mũi tên trái, phải để di chuyển
- Dán một chuỗi: lấy các chữ số, điền từ **ô đang đứng**, bỏ phần thừa
- Đủ số thì gọi `xong(ma)`, một lần cho mỗi lần thay đổi
@@starter
import { useState, useRef } from 'react'

function Otp({ so = 6, xong }) {
  return (
    <div>
      {Array.from({ length: so }, (_, i) => (
        <input key={i} aria-label={`Số ${i + 1}`} />
      ))}
    </div>
  )
}

export default function App() {
  const [ma, setMa] = useState('')
  return (
    <div className="card">
      <p>Nhập mã gửi tới số ******89</p>
      <Otp so={6} xong={setMa} />
      <p>{ma && `Đang kiểm tra ${ma}...`}</p>
    </div>
  )
}
@@solution
import { useState, useRef } from 'react'

function Otp({ so = 6, xong }) {
  const [ma, setMa] = useState(() => Array(so).fill(''))
  const o = useRef([])
  const toi = (i) => o.current[Math.max(0, Math.min(so - 1, i))]?.focus()

  const dien = (tu, chu) => {
    const moi = [...ma]
    const nhan = [...chu].slice(0, so - tu)
    nhan.forEach((c, k) => (moi[tu + k] = c))
    setMa(moi)
    toi(tu + nhan.length)
    if (moi.every(Boolean)) xong?.(moi.join(''))
  }
  const xoa = (i) => setMa(ma.map((c, k) => (k === i ? '' : c)))

  const phim = (e, i) => {
    if (e.key === 'ArrowLeft') toi(i - 1)
    else if (e.key === 'ArrowRight') toi(i + 1)
    else if (e.key === 'Backspace') {
      if (ma[i]) xoa(i)
      else if (i > 0) {
        xoa(i - 1)
        toi(i - 1)
      }
    } else return
    e.preventDefault()
  }

  const go = (e, i) => {
    const chu = e.target.value.replace(/\D/g, '')
    if (chu) dien(i, chu.at(-1))
  }

  const dan = (e, i) => {
    e.preventDefault()
    const chu = e.clipboardData.getData('text').replace(/\D/g, '')
    if (chu) dien(i, chu)
  }

  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {ma.map((c, i) => (
        <input
          key={i}
          ref={(el) => { o.current[i] = el }}
          aria-label={`Số ${i + 1}`}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          value={c}
          onChange={(e) => go(e, i)}
          onKeyDown={(e) => phim(e, i)}
          onPaste={(e) => dan(e, i)}
          onFocus={(e) => e.target.select()}
          style={{ width: 40, textAlign: 'center' }}
        />
      ))}
    </div>
  )
}

export default function App() {
  const [ma, setMa] = useState('')
  return (
    <div className="card">
      <p>Nhập mã gửi tới số ******89</p>
      <Otp so={6} xong={setMa} />
      <p>{ma && `Đang kiểm tra ${ma}...`}</p>
    </div>
  )
}
@@tests
const o = (i) => screen.getByLabelText('Số ' + i)
const ma = () => screen.getAllByRole('textbox').map((x) => x.value || '_').join('')
const dan = async (el, text) => { await user.click(el); await user.paste(text) }
test('Gõ xong nhảy ô', async () => { const xong = fn(); render(<Otp so={4} xong={xong} />); await user.click(o(1)); await user.keyboard('123'); expect(ma()).toBe('123_'); expect(document.activeElement === o(4), 'ô đang đứng').toBe(true); expect(xong).toHaveBeenCalledTimes(0); await user.keyboard('4'); expect(xong.calls).toEqual([['1234']]) })
test('Chỉ nhận chữ số', async () => { render(<Otp so={4} />); await user.click(o(1)); await user.keyboard('a1-b2'); expect(ma()).toBe('12__') })
test('Backspace', async () => { render(<Otp so={4} />); await user.click(o(1)); await user.keyboard('123'); await user.keyboard('{Backspace}'); expect(ma(), 'ô trống thì xóa ô trước').toBe('12__'); expect(document.activeElement === o(3), 'ô đang đứng').toBe(true); await user.click(o(1)); await user.keyboard('{Backspace}'); expect(ma(), 'ô có số thì xóa tại chỗ').toBe('_2__'); expect(document.activeElement === o(1), 'ô đang đứng').toBe(true) })
test('Gõ đè', async () => { render(<Otp so={3} />); await user.click(o(1)); await user.keyboard('12'); await user.click(o(1)); await user.keyboard('9'); expect(ma()).toBe('92_'); expect(document.activeElement === o(2), 'ô đang đứng').toBe(true) })
test('Mũi tên', async () => { render(<Otp so={3} />); await user.click(o(2)); await user.keyboard('{ArrowLeft}'); expect(document.activeElement === o(1), 'ô đang đứng').toBe(true); await user.keyboard('{ArrowLeft}{ArrowRight}{ArrowRight}'); expect(document.activeElement === o(3), 'ô đang đứng').toBe(true) })
test('Dán cả mã', async () => { const xong = fn(); render(<Otp so={6} xong={xong} />); await dan(o(1), ' 123-456 '); await waitFor(() => expect(ma()).toBe('123456')); expect(xong.calls).toEqual([['123456']]) })
test('Dán từ giữa, bỏ phần thừa', async () => { render(<Otp so={4} />); await user.click(o(1)); await user.keyboard('9'); await dan(o(2), '12345'); await waitFor(() => expect(ma()).toBe('9123')) })
@@hints
- Viết một hàm dien(tu, chuoi) dùng cho cả gõ lẫn dán: điền từ ô tu, chuyển focus, kiểm tra đủ chưa.
- Gọi xong trong hàm xử lý sự kiện với mảng mới tính được, không cần effect.
- Gõ đè: e.target.value có thể là hai ký tự, lấy ký tự cuối. onFocus bôi đen sẵn cũng giúp việc này.
- Nhớ preventDefault với Backspace, không thì trình duyệt xóa thêm lần nữa.

@@lesson pv-cay | Cây thư mục | medium | 16
@@theory
Đề này kiểm tra **đệ quy** trong giao diện: cây thư mục, cây bình luận, menu nhiều cấp đều cùng một dạng.

Câu hỏi thiết kế chính là **trạng thái mở nằm ở đâu**:

- Trong từng nút: đơn giản, nhưng không làm được "Thu gọn tất cả"
- Một `Set` các đường dẫn đang mở, đặt ở gốc: làm được tất cả, lưu lại được

Người phỏng vấn thường hỏi thêm "Thu gọn tất cả" sau khi bạn làm xong, để xem bạn có phải đập đi làm lại không.

Hai thư mục có thể **trùng tên** ở hai nơi khác nhau, nên khóa phải là đường dẫn đầy đủ: `src/lib`.
@@task
Dữ liệu là mảng `{ ten, con? }`. Có `con` nghĩa là thư mục, kể cả khi mảng rỗng.

Viết `Cay({ ds })`:

- Thư mục là `button` với `aria-expanded`, bấm để mở, đóng. Ban đầu đóng hết
- File là chữ thường, không phải nút
- Trong mỗi cấp: thư mục trước, file sau, rồi theo tên
- Thư mục rỗng khi mở hiện `(trống)`
- Đóng thư mục cha rồi mở lại thì các thư mục con **giữ nguyên** trạng thái
- Nút `Thu gọn tất cả`
@@starter
import { useState } from 'react'

function Cay({ ds }) {
  return (
    <ul>
      {ds.map((n) => <li key={n.ten}>{n.ten}</li>)}
    </ul>
  )
}

const DU_LIEU = [
  { ten: 'package.json' },
  { ten: 'src', con: [
    { ten: 'main.jsx' },
    { ten: 'lib', con: [{ ten: 'api.js' }] },
    { ten: 'assets', con: [] },
  ] },
]

export default function App() {
  return <Cay ds={DU_LIEU} />
}
@@solution
import { useState } from 'react'

const xep = (ds) => [...ds].sort((a, b) => !!b.con - !!a.con || a.ten.localeCompare(b.ten))

function Nhanh({ ds, cha, mo, doi }) {
  if (!ds.length) return <p>(trống)</p>
  return (
    <ul style={{ listStyle: 'none', paddingLeft: 16 }}>
      {xep(ds).map((n) => {
        const duong = `${cha}/${n.ten}`
        const dangMo = mo.has(duong)
        return (
          <li key={n.ten}>
            {n.con ? (
              <>
                <button aria-expanded={dangMo} onClick={() => doi(duong)}>{n.ten}</button>
                {dangMo && <Nhanh ds={n.con} cha={duong} mo={mo} doi={doi} />}
              </>
            ) : n.ten}
          </li>
        )
      })}
    </ul>
  )
}

function Cay({ ds }) {
  const [mo, setMo] = useState(() => new Set())
  const doi = (duong) => setMo((cu) => {
    const moi = new Set(cu)
    if (!moi.delete(duong)) moi.add(duong)
    return moi
  })
  return (
    <div>
      <button onClick={() => setMo(new Set())}>Thu gọn tất cả</button>
      <Nhanh ds={ds} cha="" mo={mo} doi={doi} />
    </div>
  )
}

const DU_LIEU = [
  { ten: 'package.json' },
  { ten: 'src', con: [
    { ten: 'main.jsx' },
    { ten: 'lib', con: [{ ten: 'api.js' }] },
    { ten: 'assets', con: [] },
  ] },
]

export default function App() {
  return <Cay ds={DU_LIEU} />
}
@@tests
const D = [{ ten: 'z.txt' }, { ten: 'a.txt' }, { ten: 'src', con: [{ ten: 'main.js' }, { ten: 'lib', con: [{ ten: 'x.js' }] }] }, { ten: 'docs', con: [{ ten: 'lib', con: [] }] }]
const nut = (t) => screen.getByRole('button', { name: t })
const dong = () => screen.getAllByRole('listitem').map((x) => (x.querySelector(':scope > button') ?? x).textContent)
test('Ban đầu đóng, thư mục trước', () => { render(<Cay ds={D} />); expect(dong()).toEqual(['docs', 'src', 'a.txt', 'z.txt']); expect(nut('src').getAttribute('aria-expanded'), 'aria-expanded').toBe('false'); expect(screen.queryByRole('button', { name: 'a.txt' })).toBeNull() })
test('Mở và đóng', async () => { render(<Cay ds={D} />); await user.click(nut('src')); expect(dong()).toEqual(['docs', 'src', 'lib', 'main.js', 'a.txt', 'z.txt']); expect(nut('src').getAttribute('aria-expanded'), 'aria-expanded').toBe('true'); await user.click(nut('src')); expect(screen.queryByText('main.js')).toBeNull() })
test('Con giữ trạng thái khi cha đóng', async () => { render(<Cay ds={D} />); await user.click(nut('src')); await user.click(nut('lib')); await user.click(nut('src')); await user.click(nut('src')); expect(screen.getByText('x.js')).toBeInTheDocument() })
test('Trùng tên ở hai nơi không lẫn nhau', async () => { render(<Cay ds={D} />); await user.click(nut('src')); await user.click(nut('docs')); const [a, b] = screen.getAllByRole('button', { name: 'lib' }); await user.click(a); expect(a.getAttribute('aria-expanded'), 'aria-expanded').toBe('true'); expect(b.getAttribute('aria-expanded'), 'aria-expanded').toBe('false'); expect(screen.getByText('(trống)')).toBeInTheDocument() })
test('Thu gọn tất cả', async () => { render(<Cay ds={D} />); await user.click(nut('src')); await user.click(nut('lib')); await user.click(nut('Thu gọn tất cả')); expect(dong().length).toBe(4); await user.click(nut('src')); expect(nut('lib').getAttribute('aria-expanded'), 'aria-expanded').toBe('false') })
test('Không sửa dữ liệu gốc', () => { const g = JSON.stringify(D); render(<Cay ds={D} />); expect(JSON.stringify(D)).toBe(g) })
@@hints
- Tách component Nhanh tự gọi lại chính nó cho n.con.
- State mo là một Set đường dẫn, đặt ở Cay và truyền xuống.
- Cập nhật Set phải tạo Set mới, sửa tại chỗ thì React không thấy đổi.
- [...ds].sort để không sửa props. Thư mục trước: !!b.con - !!a.con.

@@quiz pv-4-quiz | Tình huống React
? Bấm một lần, `dem` tăng bao nhiêu?
```jsx
onClick={() => { setDem(dem + 1); setDem(dem + 1); setDem((d) => d + 1) }}
```
- 1
+ 2
- 3
> Hai lệnh đầu cùng đặt dem cũ + 1. Lệnh thứ ba cộng thêm 1 vào kết quả đó.
? Ở chế độ phát triển, effect chạy hai lần khi mở trang. Nên làm gì?
- Bỏ StrictMode
- Dùng ref để chặn lần thứ hai
+ Viết hàm dọn dẹp cho đúng, và giữ StrictMode
> StrictMode cố ý chạy thêm một lần để lộ effect thiếu dọn dẹp. Bản production chỉ chạy một lần.
? Component nào **nên** có `'use client'`?
- Trang hiển thị bài viết lấy từ database
+ Nút Thích có state và onClick
- Chân trang toàn chữ
> Càng ít code xuống trình duyệt càng tốt. Chỉ phần tương tác mới cần.
? Gõ vào ô tìm kiếm bị giật vì danh sách 5.000 mục vẽ lại. Cách nào xử lý tận gốc?
- Thêm useCallback cho onChange
+ Chỉ vẽ các dòng đang thấy, kết hợp useDeferredValue
- Đổi sang class component
> Việc nặng là vẽ 5.000 dòng. Ghi nhớ hàm không làm việc đó nhẹ đi.
? `{ds.length && <Bang />}` có vấn đề gì?
- Không có gì
+ Danh sách rỗng thì hiện số 0 trên trang
- Bang không bao giờ hiện
> 0 && x cho ra 0, và React in số 0 ra. Viết ds.length > 0 &&.
