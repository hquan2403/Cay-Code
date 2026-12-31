@@unit da-chi-tieu | js | Dự án thực tế | Sổ chi tiêu | dom
@@summary
Một ứng dụng ghi chép chi tiêu chạy hoàn toàn trong trình duyệt, viết bằng JavaScript thuần. Không framework, không thư viện.
@@brief
- Thêm, xóa khoản chi, báo lỗi khi nhập sai
- Tổng tiền tự cập nhật theo bộ lọc
- Lưu lại sau khi tải lại trang
- Biểu đồ theo danh mục
@@goals
- Tổ chức code theo mẫu "một mảng dữ liệu, một hàm vẽ"
- Biến dữ liệu thành giao diện mà không để hai bên lệch nhau
- Lưu và đọc dữ liệu an toàn với localStorage
@@guide
- Mỗi bước viết tiếp trên code của bước trước, giống như đi làm thật.
- Bài chấm của các bước cũ vẫn chạy ở bước mới. Nếu dòng cũ chuyển đỏ, bạn vừa làm hỏng một tính năng đang chạy tốt.
- Xem khung xem trước và tự bấm thử trước khi nộp.
@@project
Thêm ngày cho mỗi khoản chi và cho xem tổng theo từng tháng. Sau đó đưa trang lên mạng bằng GitHub Pages.
@@docs
- MDN: FormData | https://developer.mozilla.org/en-US/docs/Web/API/FormData
- MDN: localStorage | https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage

@@lesson ct-them | Bước 1: Thêm khoản chi | medium | 15
@@theory
Ứng dụng có dữ liệu thay đổi rất dễ rối nếu mỗi sự kiện tự sửa một góc trang. Dự án này theo một mẫu đơn giản mà bền:

1. **Dữ liệu** nằm trong một mảng `ds`. Đây là nguồn sự thật duy nhất.
2. **Hàm `ve()`** đọc mảng và vẽ lại toàn bộ danh sách.
3. **Sự kiện** chỉ làm hai việc: sửa mảng, rồi gọi `ve()`.

React, Vue và nhiều thư viện khác được xây trên chính ý tưởng này.

Đọc cả form một lần bằng `FormData`, dựa vào thuộc tính `name` của từng ô:

```js
const { ten, tien, loai } = Object.fromEntries(new FormData(form))
```

Mọi giá trị đều là **chuỗi**, nên nhớ đổi `tien` sang số. Định dạng tiền Việt: `(35000).toLocaleString('vi-VN')` cho ra `35.000`.
@@task
HTML có sẵn form với ba ô `ten`, `tien`, `loai`, một `<p id="loi">` và danh sách `<ul id="ds">`.

Khi gửi form:

- Hợp lệ: thêm một `<li>` vào `#ds` có tên, danh mục và số tiền dạng `35.000 ₫`, rồi xóa trắng form
- Tên rỗng, hoặc số tiền không phải số lớn hơn 0: không thêm gì, hiện `Nhập tên và số tiền hợp lệ` trong `#loi`
- Lần thêm thành công kế tiếp phải xóa thông báo lỗi
@@html
<h1>Sổ chi tiêu</h1>
<form>
  <input name="ten" placeholder="Khoản chi">
  <input name="tien" placeholder="Số tiền" inputmode="numeric">
  <select name="loai" aria-label="Danh mục">
    <option>Ăn uống</option>
    <option>Đi lại</option>
    <option>Giải trí</option>
  </select>
  <button>Thêm</button>
</form>
<p id="loi" role="alert"></p>
<div class="card">
  <p>Tổng: <b id="tong">0 ₫</b></p>
  <select id="loc" aria-label="Lọc">
    <option>Tất cả</option>
    <option>Ăn uống</option>
    <option>Đi lại</option>
    <option>Giải trí</option>
  </select>
  <ul id="ds"></ul>
</div>
<section id="bieu-do" aria-label="Biểu đồ"></section>
@@starter
const form = document.querySelector('form')
const loi = document.querySelector('#loi')
const ul = document.querySelector('#ds')

let ds = []

const tienViet = (n) => n.toLocaleString('vi-VN') + ' ₫'

function ve() {
  // Vẽ lại #ds từ mảng ds
}

form.addEventListener('submit', (e) => {
  e.preventDefault()

})
@@solution
const form = document.querySelector('form')
const loi = document.querySelector('#loi')
const ul = document.querySelector('#ds')

let ds = []

const tienViet = (n) => n.toLocaleString('vi-VN') + ' ₫'

function ve() {
  ul.replaceChildren(
    ...ds.map((k) => {
      const li = document.createElement('li')
      li.textContent = `${k.ten} (${k.loai}): ${tienViet(k.tien)} `
      return li
    }),
  )
}

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const { ten, tien, loai } = Object.fromEntries(new FormData(form))
  const so = Number(tien)
  if (!ten.trim() || !(so > 0)) {
    loi.textContent = 'Nhập tên và số tiền hợp lệ'
    return
  }
  loi.textContent = ''
  ds.push({ id: crypto.randomUUID(), ten: ten.trim(), tien: so, loai })
  form.reset()
  ve()
})
@@tests
const oTen = () => screen.getByPlaceholderText('Khoản chi')
const oTien = () => screen.getByPlaceholderText('Số tiền')
const them = async (ten, tien, loai = 'Ăn uống') => {
  if (ten) await user.type(oTen(), ten)
  if (tien) await user.type(oTien(), String(tien))
  await user.selectOptions(screen.getByLabelText('Danh mục'), loai)
  await user.click(screen.getByRole('button', { name: 'Thêm' }))
}
const dong = () => [...document.querySelectorAll('#ds li')].map((x) => x.textContent)
const tong = () => document.querySelector('#tong').textContent
test('Thêm khoản chi', async () => { await them('Phở', 45000); expect(dong().length, 'số dòng').toBe(1); expect(dong()[0], 'dòng đầu').toContain('Phở'); expect(dong()[0], 'dòng đầu').toContain('45.000 ₫'); expect(dong()[0], 'dòng đầu').toContain('Ăn uống') })
test('Form được xóa trắng', async () => { await them('Phở', 45000); expect(oTen(), 'ô tên').toHaveValue(''); expect(oTien(), 'ô tiền').toHaveValue('') })
test('Báo lỗi khi nhập sai', async () => { await them('', 5000); expect(document.querySelector('#loi'), 'ô báo lỗi').toHaveTextContent('Nhập tên và số tiền hợp lệ'); expect(dong(), 'các dòng').toEqual([]) })
test('Số tiền âm hoặc là chữ cũng sai', async () => { await them('A', '-5'); await user.clear(oTien()); await user.type(oTien(), 'abc{Enter}'); expect(dong(), 'các dòng').toEqual([]) })
test('Thêm đúng thì hết báo lỗi', async () => { await them('Phở'); await user.type(oTien(), '45000{Enter}'); expect(document.querySelector('#loi').textContent, 'ô báo lỗi').toBe(''); expect(dong().length, 'số dòng').toBe(1) })
@@hints
- Number('abc') là NaN, và NaN > 0 là false. Vậy chỉ cần một điều kiện !(so > 0) để bắt cả chữ, số âm lẫn ô rỗng.
- Trong ve(): ul.replaceChildren(...ds.map((k) => { tạo li rồi return li }))
- form.reset() xóa trắng mọi ô cùng lúc.

@@lesson ct-tong | Bước 2: Tổng tiền và nút xóa | medium | 12
@@theory
Đừng giữ một biến `tong` rồi cộng trừ mỗi khi thêm, xóa. Chỉ cần quên một chỗ là con số sai mãi. **Thứ gì tính được từ dữ liệu thì tính lại mỗi lần vẽ.**

Mỗi khoản chi có `id` riêng để nút xóa biết phải xóa ai. Đừng xóa theo vị trí: vị trí đổi ngay khi có dòng khác bị xóa hoặc được lọc bớt.

```js
nut.addEventListener('click', () => {
  ds = ds.filter((x) => x.id !== k.id)
  ve()
})
```

Hàm `nut` "nhớ" được `k` nhờ closure.
@@task
- `#tong` luôn hiện tổng tiền, dạng `80.000 ₫`. Danh sách rỗng thì là `0 ₫`
- Mỗi `<li>` có thêm nút `Xóa`, bấm vào thì xóa đúng khoản đó và cập nhật tổng
@@solution
const form = document.querySelector('form')
const loi = document.querySelector('#loi')
const ul = document.querySelector('#ds')

const oTong = document.querySelector('#tong')

let ds = []

const tienViet = (n) => n.toLocaleString('vi-VN') + ' ₫'

function ve() {
  ul.replaceChildren(
    ...ds.map((k) => {
      const li = document.createElement('li')
      li.textContent = `${k.ten} (${k.loai}): ${tienViet(k.tien)} `
      const nut = document.createElement('button')
      nut.textContent = 'Xóa'
      nut.addEventListener('click', () => {
        ds = ds.filter((x) => x.id !== k.id)
        ve()
      })
      li.append(nut)
      return li
    }),
  )
  oTong.textContent = tienViet(ds.reduce((t, k) => t + k.tien, 0))
}

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const { ten, tien, loai } = Object.fromEntries(new FormData(form))
  const so = Number(tien)
  if (!ten.trim() || !(so > 0)) {
    loi.textContent = 'Nhập tên và số tiền hợp lệ'
    return
  }
  loi.textContent = ''
  ds.push({ id: crypto.randomUUID(), ten: ten.trim(), tien: so, loai })
  form.reset()
  ve()
})
@@tests
const xoa = (i) => user.click(screen.getAllByRole('button', { name: 'Xóa' })[i])
test('Tổng tiền tăng theo', async () => { await them('Phở', 45000); await them('Xăng', 60000, 'Đi lại'); expect(tong(), 'tổng').toBe('105.000 ₫') })
test('Xóa đúng khoản', async () => { await them('Phở', 45000); await them('Xăng', 60000, 'Đi lại'); await xoa(0); expect(dong().length, 'số dòng').toBe(1); expect(dong()[0], 'dòng còn lại').toContain('Xăng'); expect(tong(), 'tổng').toBe('60.000 ₫') })
test('Xóa hết thì tổng về 0', async () => { await them('Phở', 45000); await xoa(0); expect(tong(), 'tổng').toBe('0 ₫') })
@@hints
- Tổng: ds.reduce((t, k) => t + k.tien, 0). Đặt dòng cập nhật #tong ở cuối hàm ve().
- Tạo nút ngay trong vòng map, sau khi gán textContent cho li. Gán textContent sau khi append sẽ xóa mất nút.

@@lesson ct-loc | Bước 3: Lọc theo danh mục | medium | 10
@@theory
Lọc **không** được xóa dữ liệu khỏi `ds`. Nó chỉ quyết định cái gì được vẽ:

```js
const hien = ds.filter((k) => loc.value === 'Tất cả' || k.loai === loc.value)
```

Từ đây trong `ve()` có hai danh sách: `ds` là tất cả, `hien` là phần đang xem. Hãy tự hỏi mỗi con số trên màn hình nên tính từ danh sách nào.

Ô `<select>` phát sự kiện `change` khi người dùng chọn giá trị khác.
@@task
- Đổi ô `#loc` thì danh sách chỉ hiện khoản chi thuộc danh mục đó, `Tất cả` thì hiện hết
- `#tong` là tổng của **những khoản đang hiện**
- Thêm hay xóa trong lúc đang lọc vẫn phải đúng
@@solution
const form = document.querySelector('form')
const loi = document.querySelector('#loi')
const ul = document.querySelector('#ds')

const oTong = document.querySelector('#tong')
const loc = document.querySelector('#loc')

let ds = []

const tienViet = (n) => n.toLocaleString('vi-VN') + ' ₫'

function ve() {
  const hien = ds.filter((k) => loc.value === 'Tất cả' || k.loai === loc.value)
  ul.replaceChildren(
    ...hien.map((k) => {
      const li = document.createElement('li')
      li.textContent = `${k.ten} (${k.loai}): ${tienViet(k.tien)} `
      const nut = document.createElement('button')
      nut.textContent = 'Xóa'
      nut.addEventListener('click', () => {
        ds = ds.filter((x) => x.id !== k.id)
        ve()
      })
      li.append(nut)
      return li
    }),
  )
  oTong.textContent = tienViet(hien.reduce((t, k) => t + k.tien, 0))
}

loc.addEventListener('change', ve)

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const { ten, tien, loai } = Object.fromEntries(new FormData(form))
  const so = Number(tien)
  if (!ten.trim() || !(so > 0)) {
    loi.textContent = 'Nhập tên và số tiền hợp lệ'
    return
  }
  loi.textContent = ''
  ds.push({ id: crypto.randomUUID(), ten: ten.trim(), tien: so, loai })
  form.reset()
  ve()
})
@@tests
const chonLoc = (x) => user.selectOptions(screen.getByLabelText('Lọc'), x)
test('Lọc danh sách và tổng', async () => { await them('Phở', 45000); await them('Xăng', 60000, 'Đi lại'); await chonLoc('Đi lại'); expect(dong().length, 'số dòng').toBe(1); expect(dong()[0], 'dòng hiện ra').toContain('Xăng'); expect(tong(), 'tổng').toBe('60.000 ₫') })
test('Chọn Tất cả thì hiện lại đủ', async () => { await them('Phở', 45000); await them('Xăng', 60000, 'Đi lại'); await chonLoc('Giải trí'); expect(dong(), 'dòng Giải trí').toEqual([]); await chonLoc('Tất cả'); expect(dong().length, 'số dòng').toBe(2) })
test('Xóa trong lúc đang lọc', async () => { await them('Phở', 45000); await them('Xăng', 60000, 'Đi lại'); await them('Gửi xe', 5000, 'Đi lại'); await chonLoc('Đi lại'); await xoa(0); expect(tong(), 'tổng Đi lại').toBe('5.000 ₫'); await chonLoc('Tất cả'); expect(tong(), 'tổng tất cả').toBe('50.000 ₫') })
@@hints
- Đầu hàm ve() tính mảng hien, rồi thay ds bằng hien ở chỗ vẽ và chỗ tính tổng. Chỗ xóa vẫn sửa ds.
- loc.addEventListener('change', ve) là đủ, không cần hàm mới.

@@lesson ct-luu | Bước 4: Tải lại trang vẫn còn | medium | 12
@@theory
`localStorage` lưu chuỗi trong trình duyệt, tắt máy vẫn còn. Mảng phải đổi thành JSON:

```js
localStorage.setItem('chi-tieu', JSON.stringify(ds))
const ds = JSON.parse(localStorage.getItem('chi-tieu') ?? '[]')
```

Trong sản phẩm thật, đừng tin dữ liệu đọc ra: người dùng có thể đã sửa tay, hoặc phiên bản cũ lưu kiểu khác. `JSON.parse` gặp chuỗi hỏng sẽ ném lỗi, và lỗi đó xảy ra ngay dòng đầu nên **cả ứng dụng trắng trang**. Bọc nó trong `try/catch` rồi trả về mảng rỗng.

Lưu ở đâu? Trong `ve()` là chỗ tiện nhất, vì mọi thay đổi đều đi qua đó.
@@task
- Lưu mảng vào `localStorage` khóa `chi-tieu` mỗi khi thay đổi
- Khi mở trang, đọc lại và vẽ ngay
- Dữ liệu hỏng hoặc không phải mảng thì bắt đầu với danh sách rỗng, trang vẫn dùng được
@@solution
const form = document.querySelector('form')
const loi = document.querySelector('#loi')
const ul = document.querySelector('#ds')

const oTong = document.querySelector('#tong')
const loc = document.querySelector('#loc')

function doc() {
  try {
    const cu = JSON.parse(localStorage.getItem('chi-tieu'))
    return Array.isArray(cu) ? cu : []
  } catch {
    return []
  }
}

let ds = doc()

const tienViet = (n) => n.toLocaleString('vi-VN') + ' ₫'

function ve() {
  localStorage.setItem('chi-tieu', JSON.stringify(ds))
  const hien = ds.filter((k) => loc.value === 'Tất cả' || k.loai === loc.value)
  ul.replaceChildren(
    ...hien.map((k) => {
      const li = document.createElement('li')
      li.textContent = `${k.ten} (${k.loai}): ${tienViet(k.tien)} `
      const nut = document.createElement('button')
      nut.textContent = 'Xóa'
      nut.addEventListener('click', () => {
        ds = ds.filter((x) => x.id !== k.id)
        ve()
      })
      li.append(nut)
      return li
    }),
  )
  oTong.textContent = tienViet(hien.reduce((t, k) => t + k.tien, 0))
}

loc.addEventListener('change', ve)
ve()

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const { ten, tien, loai } = Object.fromEntries(new FormData(form))
  const so = Number(tien)
  if (!ten.trim() || !(so > 0)) {
    loi.textContent = 'Nhập tên và số tiền hợp lệ'
    return
  }
  loi.textContent = ''
  ds.push({ id: crypto.randomUUID(), ten: ten.trim(), tien: so, loai })
  form.reset()
  ve()
})
@@tests
test('Tải lại trang vẫn còn', async () => { await them('Phở', 45000); await them('Xăng', 60000, 'Đi lại'); await reload(); expect(dong().length, 'số dòng sau khi tải lại').toBe(2); expect(tong(), 'tổng sau khi tải lại').toBe('105.000 ₫') })
test('Xóa rồi tải lại thì không sống dậy', async () => { await them('Phở', 45000); await xoa(0); await reload(); expect(dong(), 'các dòng sau khi tải lại').toEqual([]) })
test('Dữ liệu hỏng không làm sập trang', async () => { localStorage.setItem('chi-tieu', '{hỏng'); await reload(); await them('Phở', 45000); expect(dong().length, 'số dòng').toBe(1) })
test('Dữ liệu sai kiểu cũng vậy', async () => { localStorage.setItem('chi-tieu', '{"a":1}'); await reload(); await them('Phở', 45000); expect(dong().length, 'số dòng').toBe(1) })
@@hints
- Viết hàm doc() trả về mảng, bên trong có try/catch. Sau đó let ds = doc().
- JSON.parse(null) trả về null chứ không lỗi. Array.isArray(null) là false, nên trường hợp chưa có gì cũng được xử lý luôn.
- Đừng quên gọi ve() một lần khi mở trang.

@@lesson ct-bieu-do | Bước 5: Biểu đồ theo danh mục | hard | 15
@@theory
Biểu đồ cột ngang chỉ là vài thẻ `div` có `width` theo phần trăm. Trước khi vẽ, bạn cần **gom nhóm**:

```js
const theoLoai = {}
for (const k of ds) theoLoai[k.loai] = (theoLoai[k.loai] ?? 0) + k.tien
// { 'Ăn uống': 75000, 'Đi lại': 25000 }
```

`Object.entries` đổi object thành mảng cặp để sắp xếp.

Biểu đồ nên tính từ `ds` hay từ `hien`? Khi đang lọc một danh mục, biểu đồ chỉ còn một cột 100%, chẳng nói lên điều gì. Vậy ở đây ta dùng **tất cả**.
@@task
Trong `#bieu-do`, vẽ mỗi danh mục **có chi tiêu** thành một `<div class="cot">`:

- Chữ có dạng `Ăn uống: 75%`, phần trăm làm tròn bằng `Math.round`
- Xếp từ nhiều tiền xuống ít tiền
- Tính trên toàn bộ dữ liệu, không phụ thuộc bộ lọc
- Chưa có khoản chi nào thì `#bieu-do` rỗng

Phần trang trí thanh màu tùy bạn, bài chấm chỉ đọc chữ.
@@solution
const form = document.querySelector('form')
const loi = document.querySelector('#loi')
const ul = document.querySelector('#ds')

const oTong = document.querySelector('#tong')
const loc = document.querySelector('#loc')

function doc() {
  try {
    const cu = JSON.parse(localStorage.getItem('chi-tieu'))
    return Array.isArray(cu) ? cu : []
  } catch {
    return []
  }
}

let ds = doc()

const tienViet = (n) => n.toLocaleString('vi-VN') + ' ₫'

function veBieuDo() {
  const tong = ds.reduce((t, k) => t + k.tien, 0)
  const theoLoai = {}
  for (const k of ds) theoLoai[k.loai] = (theoLoai[k.loai] ?? 0) + k.tien
  document.querySelector('#bieu-do').replaceChildren(
    ...Object.entries(theoLoai)
      .sort((a, b) => b[1] - a[1])
      .map(([loai, tien]) => {
        const phanTram = Math.round((tien / tong) * 100)
        const div = document.createElement('div')
        div.className = 'cot'
        div.textContent = `${loai}: ${phanTram}%`
        div.style.cssText = `
          margin-bottom: 6px; padding: 6px 10px; border-radius: 8px; white-space: nowrap;
          background: linear-gradient(90deg, #ffb58a ${phanTram}%, #f4f5f7 ${phanTram}%)`
        return div
      }),
  )
}

function ve() {
  veBieuDo()
  localStorage.setItem('chi-tieu', JSON.stringify(ds))
  const hien = ds.filter((k) => loc.value === 'Tất cả' || k.loai === loc.value)
  ul.replaceChildren(
    ...hien.map((k) => {
      const li = document.createElement('li')
      li.textContent = `${k.ten} (${k.loai}): ${tienViet(k.tien)} `
      const nut = document.createElement('button')
      nut.textContent = 'Xóa'
      nut.addEventListener('click', () => {
        ds = ds.filter((x) => x.id !== k.id)
        ve()
      })
      li.append(nut)
      return li
    }),
  )
  oTong.textContent = tienViet(hien.reduce((t, k) => t + k.tien, 0))
}

loc.addEventListener('change', ve)
ve()

form.addEventListener('submit', (e) => {
  e.preventDefault()
  const { ten, tien, loai } = Object.fromEntries(new FormData(form))
  const so = Number(tien)
  if (!ten.trim() || !(so > 0)) {
    loi.textContent = 'Nhập tên và số tiền hợp lệ'
    return
  }
  loi.textContent = ''
  ds.push({ id: crypto.randomUUID(), ten: ten.trim(), tien: so, loai })
  form.reset()
  ve()
})
@@tests
const cot = () => [...document.querySelectorAll('#bieu-do .cot')].map((x) => x.textContent.trim())
test('Chưa có gì thì biểu đồ rỗng', () => { expect(cot(), 'các cột').toEqual([]); expect(screen.getByLabelText('Lọc'), 'ô lọc').toHaveValue('Tất cả') })
test('Phần trăm từng danh mục, nhiều trước', async () => { await them('Xăng', 25000, 'Đi lại'); await them('Phở', 45000); await them('Cà phê', 30000); expect(cot(), 'các cột').toEqual(['Ăn uống: 75%', 'Đi lại: 25%']) })
test('Lọc không ảnh hưởng biểu đồ', async () => { await them('Xăng', 25000, 'Đi lại'); await them('Phở', 75000); await chonLoc('Đi lại'); expect(cot().length, 'số cột').toBe(2) })
test('Xóa thì biểu đồ đổi theo', async () => { await them('Phở', 45000); await them('Phim', 90000, 'Giải trí'); await user.click(screen.getAllByRole('button', { name: 'Xóa' })[1]); expect(cot(), 'các cột').toEqual(['Ăn uống: 100%']) })
@@hints
- Tách thành hàm veBieuDo() riêng và gọi nó trong ve().
- Object.entries(theoLoai).sort((a, b) => b[1] - a[1]) xếp theo tiền giảm dần.
- Màu nền kiểu thanh tiến độ: linear-gradient(90deg, cam 75%, xám 75%).
