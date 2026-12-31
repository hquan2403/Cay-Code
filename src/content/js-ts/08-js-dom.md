@@unit js-8 | js | JavaScript trong trình duyệt | DOM và sự kiện | dom
@@summary
Dùng JavaScript điều khiển trang web: đổi nội dung, phản ứng khi người dùng bấm và gõ. Hiểu phần này rồi, bạn sẽ thấy React giải quyết vấn đề gì.
@@goals
- Tìm và thay đổi phần tử trên trang
- Lắng nghe sự kiện click, submit, input
- Vẽ giao diện từ dữ liệu
@@guide
- Khung bên phải hiển thị trang của bạn. Bấm thử vào nó như người dùng thật.
- HTML của mỗi bài được cho sẵn trong đề. Bạn chỉ viết JavaScript.
- Tách riêng hai việc: thay đổi dữ liệu, rồi vẽ lại giao diện từ dữ liệu. React cũng nghĩ theo cách này.
@@project
Làm một máy tính bỏ túi có bốn phép tính bằng HTML, CSS và JavaScript thuần trên máy của bạn.
@@docs
- MDN: Giới thiệu DOM | https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction
- javascript.info: Sự kiện | https://javascript.info/introduction-browser-events

@@lesson js-dom-chon | Tìm và đổi phần tử | easy | 5
@@theory
Trình duyệt biến HTML thành một cây các phần tử gọi là **DOM**. JavaScript đọc và sửa cây đó.

```js
const tieuDe = document.querySelector('h1')
tieuDe.textContent = 'Nội dung mới'
tieuDe.classList.add('active')
tieuDe.style.color = 'tomato'

const cacMuc = document.querySelectorAll('li')
cacMuc.forEach((li) => console.log(li.textContent))
```

`querySelector` nhận bộ chọn như trong CSS: `'h1'`, `'#id'`, `'.lop'`. Không tìm thấy thì trả về `null`.

Dùng `textContent` để đặt chữ. Tránh `innerHTML` với dữ liệu người dùng nhập, vì kẻ xấu có thể chèn mã độc vào đó.
@@task
HTML có sẵn:

```html
<h1 id="ten">Khách</h1>
<ul>
  <li class="viec">Học JS</li>
  <li class="viec">Tập thể dục</li>
</ul>
<p id="tong"></p>
```

1. Đổi chữ trong `#ten` thành `Minh`
2. Thêm class `done` cho **mọi** phần tử `.viec`
3. Ghi vào `#tong`: `Tổng: 2 việc`, với số việc đếm từ trang
@@html
<h1 id="ten">Khách</h1>
<ul>
  <li class="viec">Học JS</li>
  <li class="viec">Tập thể dục</li>
</ul>
<p id="tong"></p>
@@starter
const ten = document.querySelector('#ten')

@@solution
const ten = document.querySelector('#ten')
ten.textContent = 'Minh'

const viec = document.querySelectorAll('.viec')
viec.forEach((v) => v.classList.add('done'))

document.querySelector('#tong').textContent = `Tổng: ${viec.length} việc`
@@tests
test('Tên được đổi thành Minh', () => { expect(document.querySelector('#ten'), '#ten').toHaveTextContent(/^Minh$/) })
test('Mọi việc có class done', () => { expect(document.querySelectorAll('.viec.done').length, 'số phần tử .viec.done').toBe(2) })
test('Hiện tổng số việc', () => { expect(document.querySelector('#tong'), '#tong').toHaveTextContent('Tổng: 2 việc') })
@@hints
- querySelectorAll trả về danh sách, dùng forEach để đi qua từng phần tử.
- Số lượng phần tử nằm ở .length

@@lesson js-dom-su-kien | Nút bấm đếm số | easy | 6
@@theory
`addEventListener` đăng ký một hàm để chạy khi có sự kiện:

```js
const nut = document.querySelector('button')
nut.addEventListener('click', () => {
  console.log('Đã bấm!')
})
```

Hàm nhận được một object sự kiện, trong đó `event.target` là phần tử gây ra sự kiện. Các sự kiện hay dùng: `click`, `input`, `submit`, `keydown`.

Cách tổ chức nên theo: giữ **trạng thái** trong biến, viết một hàm `ve()` cập nhật giao diện từ trạng thái, và mỗi sự kiện chỉ làm hai việc là đổi trạng thái rồi gọi `ve()`.
@@task
HTML có sẵn:

```html
<p id="so">0</p>
<button id="giam">Giảm</button>
<button id="tang">Tăng</button>
```

- Bấm Tăng thì số tăng 1, bấm Giảm thì số giảm 1
- Số không xuống dưới 0
- Khi số là 0, nút Giảm bị vô hiệu hóa (`nut.disabled = true`), kể cả lúc mới mở trang
@@html
<p id="so">0</p>
<button id="giam">Giảm</button>
<button id="tang">Tăng</button>
@@starter
const so = document.querySelector('#so')
const giam = document.querySelector('#giam')
const tang = document.querySelector('#tang')

let dem = 0

function ve() {
  so.textContent = dem
}

@@solution
const so = document.querySelector('#so')
const giam = document.querySelector('#giam')
const tang = document.querySelector('#tang')

let dem = 0

function ve() {
  so.textContent = dem
  giam.disabled = dem === 0
}

tang.addEventListener('click', () => {
  dem++
  ve()
})
giam.addEventListener('click', () => {
  dem--
  ve()
})
ve()
@@tests
const nut = (t) => screen.getByRole('button', { name: t })
test('Bấm Tăng hai lần', async () => { await user.click(nut('Tăng')); await user.click(nut('Tăng')); expect(document.querySelector('#so'), '#so').toHaveTextContent(/^2$/) })
test('Tăng rồi Giảm', async () => { await user.click(nut('Tăng')); await user.click(nut('Tăng')); await user.click(nut('Giảm')); expect(document.querySelector('#so'), '#so').toHaveTextContent(/^1$/) })
test('Nút Giảm bị khóa lúc đầu', () => { expect(nut('Giảm'), 'nút Giảm').toBeDisabled() })
test('Nút Giảm mở khi số lớn hơn 0', async () => { await user.click(nut('Tăng')); expect(nut('Giảm'), 'nút Giảm').not.toBeDisabled() })
@@hints
- Đặt việc khóa nút trong hàm ve(): giam.disabled = dem === 0
- Gọi ve() một lần ở cuối để trạng thái ban đầu cũng đúng.

@@lesson js-dom-todo | Danh sách việc cần làm | medium | 10
@@theory
Tạo phần tử mới gồm hai bước: tạo, rồi gắn vào trang.

```js
const li = document.createElement('li')
li.textContent = 'Mua sữa'
document.querySelector('ul').append(li)
```

Với form, lắng nghe sự kiện `submit` trên `<form>` chứ không phải `click` trên nút, vì người dùng còn bấm Enter. Mặc định trình duyệt sẽ tải lại trang khi gửi form, nên phải chặn lại:

```js
form.addEventListener('submit', (e) => {
  e.preventDefault()
  console.log(input.value)
})
```

Khi danh sách thay đổi, cách đơn giản nhất là xóa sạch rồi vẽ lại: `ul.replaceChildren()`.
@@task
HTML có sẵn:

```html
<form>
  <input placeholder="Việc cần làm">
  <button>Thêm</button>
</form>
<ul></ul>
```

- Gửi form thì thêm một `<li>` có chữ vừa nhập, sau đó xóa trắng ô nhập
- Bỏ qua nếu ô nhập rỗng hoặc chỉ có dấu cách
- Bấm vào một `<li>` thì xóa việc đó
@@html
<form>
  <input placeholder="Việc cần làm">
  <button>Thêm</button>
</form>
<ul></ul>
@@starter
const form = document.querySelector('form')
const input = document.querySelector('input')
const ul = document.querySelector('ul')

form.addEventListener('submit', (e) => {
  e.preventDefault()

})
@@solution
const form = document.querySelector('form')
const input = document.querySelector('input')
const ul = document.querySelector('ul')

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const chu = input.value.trim()
  if (!chu) return
  const li = document.createElement('li')
  li.textContent = chu
  li.addEventListener('click', () => li.remove())
  ul.append(li)
  input.value = ''
})
@@tests
const o = () => screen.getByPlaceholderText('Việc cần làm')
const cac = () => [...document.querySelectorAll('li')].map((x) => x.textContent)
test('Thêm việc bằng phím Enter', async () => { await user.type(o(), 'Mua sữa{Enter}'); expect(cac(), 'các việc trên trang').toEqual(['Mua sữa']) })
test('Ô nhập được xóa trắng', async () => { await user.type(o(), 'A{Enter}'); expect(o(), 'ô nhập').toHaveValue('') })
test('Bỏ qua chuỗi trống', async () => { await user.type(o(), '   {Enter}'); expect(cac(), 'các việc trên trang').toEqual([]) })
test('Bấm vào để xóa', async () => { await user.type(o(), 'A{Enter}'); await user.type(o(), 'B{Enter}'); await user.click(screen.getByText('A')); expect(cac(), 'các việc trên trang').toEqual(['B']) })
@@hints
- input.value.trim() bỏ dấu cách hai đầu. Nếu còn lại chuỗi rỗng thì return luôn.
- Gắn sự kiện click cho từng li ngay lúc tạo, bên trong gọi li.remove()

@@quiz js-8-quiz | Ôn tập: DOM
? querySelector không tìm thấy phần tử thì trả về gì?
- undefined
+ null
- []
- Báo lỗi
> Lỗi "Cannot read properties of null" thường xuất phát từ đây: bộ chọn viết sai hoặc phần tử chưa có trên trang.
? Vì sao cần e.preventDefault() khi xử lý submit?
- Để form gửi nhanh hơn
+ Để trình duyệt không tải lại trang
- Để xóa ô nhập
- Để chặn người dùng bấm hai lần
> Hành vi mặc định của form là gửi dữ liệu và tải trang mới.
? Hiển thị tên do người dùng nhập, cách nào an toàn?
+ el.textContent = ten
- el.innerHTML = ten
- document.write(ten)
- eval(ten)
> innerHTML biến chuỗi thành HTML thật, nên một cái tên chứa thẻ có thể chạy mã độc (tấn công XSS).
