@@unit re-1 | react | Nền tảng React | Component và JSX | jsx
@@summary
Chia giao diện thành những mảnh ghép độc lập, mỗi mảnh là một hàm trả về giao diện.
@@goals
- Viết component và JSX
- Truyền dữ liệu bằng props
- Hiển thị danh sách và nội dung có điều kiện
@@guide
- Component phải export default thì khung xem trước mới hiện được.
- Tên component viết hoa chữ đầu. Viết thường thì React hiểu là thẻ HTML.
- Cần vững map, destructuring và toán tử ba ngôi. Nếu lúng túng, quay lại chặng JavaScript ôn nhanh.
@@project
Dựng lại trang hồ sơ cá nhân của bạn trên một mạng xã hội bằng các component: Avatar, ThongTin, DanhSachBaiViet.
@@docs
- React: Bắt đầu nhanh | https://react.dev/learn
- React: Mô tả giao diện | https://react.dev/learn/describing-the-ui

@@lesson re-jsx | Component đầu tiên | easy | 5
@@theory
Component là một **hàm trả về JSX**. JSX trông như HTML nhưng nằm trong JavaScript:

```jsx
export default function App() {
  const ten = 'An'
  return (
    <div className="card">
      <h1>Chào {ten}</h1>
      <p>2 + 2 = {2 + 2}</p>
    </div>
  )
}
```

Khác HTML ở vài điểm:

- Ngoặc nhọn `{}` chèn giá trị JavaScript
- `class` viết là `className`, `for` viết là `htmlFor`
- Mọi thẻ phải đóng: `<img />`, `<br />`
- Chỉ trả về **một** phần tử gốc. Không muốn thêm thẻ thừa thì bọc bằng `<>...</>`
@@task
Viết component `App` hiển thị:

- Thẻ `<h1>` có nội dung `Quán Cà Phê`
- Thẻ `<p>` có nội dung `Hôm nay có 12 món`, số `12` lấy từ biến `soMon`

Cả hai nằm trong một `<div>` có class `card`.
@@starter
const soMon = 12

export default function App() {
  return <div>Xin chào</div>
}
@@solution
const soMon = 12

export default function App() {
  return (
    <div className="card">
      <h1>Quán Cà Phê</h1>
      <p>Hôm nay có {soMon} món</p>
    </div>
  )
}
@@tests
test('Có tiêu đề', () => { render(<App />); expect(screen.getByRole('heading', { level: 1 }), 'thẻ h1').toHaveTextContent('Quán Cà Phê') })
test('Có dòng số món', () => { const { container } = render(<App />); expect(container.querySelector('p'), 'thẻ p').toHaveTextContent('Hôm nay có 12 món') })
test('Bọc trong .card', () => { const { container } = render(<App />); expect(container.querySelector('.card h1'), 'h1 trong .card').toBeInTheDocument() })
@@hints
- Dùng className="card", không phải class.
- Chèn biến bằng {soMon}

@@lesson re-props | Props: truyền dữ liệu vào component | easy | 6
@@theory
**Props** là tham số của component. Nhờ props, một component dùng lại được ở nhiều nơi.

```jsx
function Avatar({ ten, size = 40 }) {
  return <img alt={ten} width={size} />
}

<Avatar ten="An" />
<Avatar ten="Mai" size={80} />
```

- Chuỗi truyền trong nháy, thứ khác truyền trong `{}`
- Nhận bằng destructuring, đặt được giá trị mặc định
- Props **chỉ đọc**. Component không được sửa props của mình

Nội dung nằm giữa thẻ mở và thẻ đóng được truyền qua prop đặc biệt `children`:

```jsx
function Khung({ children }) {
  return <div className="card">{children}</div>
}
```
@@task
Viết component `TheMon` nhận `ten`, `gia`, và `moi` (mặc định `false`):

- Thẻ `<h3>` chứa tên món
- Thẻ `<p>` chứa giá, dạng `45000đ`
- Nếu `moi` là `true`, thêm `<strong>Mới</strong>`

Trong `App`, hiển thị hai món: Phở giá 45000 và Bún chả giá 50000, món sau là món mới.
@@starter
function TheMon() {
  return <div className="card"></div>
}

export default function App() {
  return (
    <div>
      <TheMon />
    </div>
  )
}
@@solution
function TheMon({ ten, gia, moi = false }) {
  return (
    <div className="card">
      <h3>{ten}</h3>
      <p>{gia}đ</p>
      {moi && <strong>Mới</strong>}
    </div>
  )
}

export default function App() {
  return (
    <div>
      <TheMon ten="Phở" gia={45000} />
      <TheMon ten="Bún chả" gia={50000} moi />
    </div>
  )
}
@@tests
test('TheMon hiện tên và giá', () => { render(<TheMon ten="Trà đá" gia={5000} />); expect(screen.getByRole('heading'), 'tiêu đề').toHaveTextContent('Trà đá'); expect(screen.getByText('5000đ')).toBeInTheDocument() })
test('Nhãn Mới chỉ hiện khi cần', () => { render(<TheMon ten="A" gia={1} />); expect(screen.queryByText('Mới')).toBeNull(); render(<TheMon ten="B" gia={1} moi />); expect(screen.getByText('Mới')).toBeInTheDocument() })
test('App có hai món', () => { render(<App />); expect(screen.getAllByRole('heading').map((h) => h.textContent), 'tên các món').toEqual(['Phở', 'Bún chả']) })
@@hints
- Nhận props bằng destructuring: function TheMon({ ten, gia, moi = false })
- {moi && <strong>Mới</strong>} chỉ hiện khi moi là true.
- Số phải truyền trong ngoặc nhọn: gia={45000}. Viết moi không kèm giá trị nghĩa là true.

@@lesson re-list | Danh sách và key | easy | 6
@@theory
Biến mảng dữ liệu thành mảng phần tử bằng `map`:

```jsx
const ds = [{ id: 1, ten: 'An' }, { id: 2, ten: 'Mai' }]

<ul>
  {ds.map((nguoi) => (
    <li key={nguoi.id}>{nguoi.ten}</li>
  ))}
</ul>
```

Mỗi phần tử cần một `key` **duy nhất và ổn định**, để React nhận ra phần tử nào được thêm, xóa, đổi chỗ. Dùng `id` của dữ liệu.

Tránh dùng chỉ số mảng làm key khi danh sách có thể đổi thứ tự hoặc bị xóa bớt: trạng thái của mục này sẽ nhảy sang mục khác.
@@task
Viết component `DanhSach` nhận prop `viec`, là mảng `{ id, ten, xong }`:

- Hiển thị `<ul>`, mỗi việc là một `<li>` có `key`
- Việc đã xong có class `done`
- Nếu mảng rỗng, thay bằng `<p>Chưa có việc nào</p>`
@@starter
function DanhSach({ viec }) {
  return <ul></ul>
}

export default function App() {
  return (
    <DanhSach
      viec={[
        { id: 1, ten: 'Học JSX', xong: true },
        { id: 2, ten: 'Học props', xong: false },
      ]}
    />
  )
}
@@solution
function DanhSach({ viec }) {
  if (viec.length === 0) return <p>Chưa có việc nào</p>
  return (
    <ul>
      {viec.map((v) => (
        <li key={v.id} className={v.xong ? 'done' : ''}>
          {v.ten}
        </li>
      ))}
    </ul>
  )
}

export default function App() {
  return (
    <DanhSach
      viec={[
        { id: 1, ten: 'Học JSX', xong: true },
        { id: 2, ten: 'Học props', xong: false },
      ]}
    />
  )
}
@@tests
const ds = [{ id: 1, ten: 'A', xong: true }, { id: 2, ten: 'B', xong: false }]
test('Hiện đủ các việc', () => { render(<DanhSach viec={ds} />); expect(screen.getAllByRole('listitem').map((x) => x.textContent), 'nội dung các li').toEqual(['A', 'B']) })
test('Việc xong có class done', () => { render(<DanhSach viec={ds} />); expect(screen.getByText('A').className, 'class của việc đã xong').toContain('done'); expect(screen.getByText('B').className.includes('done'), 'việc chưa xong có class done').toBe(false) })
test('Danh sách rỗng', () => { render(<DanhSach viec={[]} />); expect(screen.getByText('Chưa có việc nào')).toBeInTheDocument() })
test('Có dùng key', () => { expect(/key=\{/.test(source), 'li có thuộc tính key').toBe(true) })
@@hints
- Kiểm tra mảng rỗng trước và return sớm.
- className={v.xong ? 'done' : ''}

@@lesson re-compose | Ghép component với children | easy | 6
@@theory
Giao diện lớn được ghép từ component nhỏ. Thay vì truyền thật nhiều props, hãy để component cha **đặt nội dung vào chỗ trống**:

```jsx
function HopThoai({ tieuDe, children }) {
  return (
    <section className="card">
      <h2>{tieuDe}</h2>
      {children}
    </section>
  )
}

<HopThoai tieuDe="Xác nhận">
  <p>Bạn chắc chứ?</p>
  <button>Đồng ý</button>
</HopThoai>
```

`HopThoai` không cần biết bên trong có gì. Cách này linh hoạt hơn nhiều so với kế thừa.

Cẩn thận với `&&`: `{ds.length && <p>...</p>}` sẽ in ra số `0` khi mảng rỗng. Hãy viết `ds.length > 0 && ...`.
@@task
1. Viết `Khung` nhận `tieuDe`, `soLuong` và `children`:
   - `<section>` chứa `<h2>` với tiêu đề
   - Nếu `soLuong` lớn hơn 0, hiện `<span>` chứa số đó. Bằng 0 hoặc không truyền thì không hiện gì cả
   - Hiện `children` bên dưới
2. Trong `App`, dùng `Khung` với tiêu đề `Thông báo`, số lượng `3`, bên trong là `<p>Bạn có tin mới</p>`
@@starter
function Khung({ tieuDe, soLuong, children }) {
  return (
    <section className="card">
      <h2>{tieuDe}</h2>
      {soLuong && <span>{soLuong}</span>}
    </section>
  )
}

export default function App() {
  return <Khung tieuDe="Thông báo" soLuong={0} />
}
@@solution
function Khung({ tieuDe, soLuong, children }) {
  return (
    <section className="card">
      <h2>{tieuDe}</h2>
      {soLuong > 0 && <span>{soLuong}</span>}
      {children}
    </section>
  )
}

export default function App() {
  return (
    <Khung tieuDe="Thông báo" soLuong={3}>
      <p>Bạn có tin mới</p>
    </Khung>
  )
}
@@tests
test('Hiện children', () => { render(<Khung tieuDe="A"><em>bên trong</em></Khung>); expect(screen.getByText('bên trong')).toBeInTheDocument() })
test('Không in ra số 0', () => { const { container } = render(<Khung tieuDe="A" soLuong={0} />); expect(container.textContent, 'toàn bộ chữ').toBe('A') })
test('Không truyền soLuong', () => { const { container } = render(<Khung tieuDe="A" />); expect(container.textContent, 'toàn bộ chữ').toBe('A') })
test('App đúng nội dung', () => { const { container } = render(<App />); expect(container, 'App').toHaveTextContent('Thông báo3Bạn có tin mới') })
@@hints
- soLuong && ... trả về chính số 0, và React in số 0 ra. Đổi thành soLuong > 0 && ...
- Đặt {children} vào chỗ bạn muốn nội dung con xuất hiện.

@@quiz re-1-quiz | Ôn tập: Component
? Vì sao key không nên là chỉ số mảng khi danh sách có thể xóa phần tử?
- React báo lỗi và dừng
+ Trạng thái của mục này có thể nhảy sang mục khác
- Chỉ số mảng không phải chuỗi
- Danh sách sẽ bị đảo ngược
> Xóa mục đầu thì mục thứ hai nhận key 0. React tưởng đó vẫn là mục cũ và giữ lại trạng thái sai.
? <Nut mau="do" /> và function nut() {}. Vì sao <nut /> không hiển thị component?
- Thiếu dấu chấm phẩy
+ Tên component phải viết hoa chữ đầu
- Thiếu props
- Phải dùng class
> Chữ thường được hiểu là thẻ HTML, React sẽ tạo ra thẻ <nut> thật.
? Component con muốn thay đổi props nó nhận được. Đúng hay sai?
- Đúng, gán trực tiếp props.x = ...
+ Sai, props chỉ đọc
- Đúng, nhưng chỉ với object
- Đúng, nếu dùng let
> Dữ liệu chảy một chiều từ cha xuống con. Muốn đổi, con gọi một hàm mà cha truyền xuống.
