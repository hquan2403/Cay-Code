@@unit da-go-phim | js | Dự án thực tế | Luyện gõ mười ngón | dom
@@summary
Trang luyện gõ tiếng Việt: chữ đổi màu theo từng phím, đo tốc độ, nhớ kỷ lục và biết bạn hay sai phím nào để ra bài luyện riêng. Có một thử thách mà các trang tiếng Anh không gặp: dấu.
@@brief
- Tô màu đúng, sai, thiếu dấu theo thời gian thực
- Đo số từ mỗi phút và độ chính xác
- Kỷ lục được lưu lại, chặn dán chữ
- Thống kê phím hay sai và ra bài luyện từ đó
@@goals
- Xử lý chữ tiếng Việt đúng cách với chuẩn Unicode
- Làm việc với bộ gõ Telex và VNI, nơi một chữ cần nhiều phím
- Đo thời gian mà không bị lệch
@@guide
- Lấy chữ từ sự kiện input, đừng đếm từng keydown: bộ gõ tiếng Việt gửi nhiều phím cho một chữ.
- Bật Unikey hoặc bộ gõ của hệ điều hành lên, gõ thử thật ở khung xem trước.
- Phần HTML và CSS đã có sẵn đủ cho cả năm bước.
@@project
Thêm biểu đồ tốc độ qua từng ngày, và chế độ đua với chính lần gõ tốt nhất của bạn.
@@docs
- MDN: String.prototype.normalize | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize
- MDN: input event | https://developer.mozilla.org/en-US/docs/Web/API/Element/input_event
- MDN: isComposing | https://developer.mozilla.org/en-US/docs/Web/API/InputEvent/isComposing

@@lesson da-go-phim-1 | Bước 1: Tô màu từng chữ | medium | 18
@@theory
Chữ `ế` có **hai** cách lưu trong máy: một ký tự trọn vẹn, hoặc chữ `e` cộng hai dấu rời. Nhìn y hệt nhau mà so bằng `===` thì khác.

```js
'ế' === 'ê\u0301'                    // false
'ế'.normalize('NFC') === 'ê\u0301'.normalize('NFC')   // true
```

`normalize('NFC')` gộp dấu vào chữ. `normalize('NFD')` tách dấu ra, tiện để bỏ dấu. Riêng `đ` là chữ riêng, không phải `d` thêm dấu, nên phải tự thay.

Chuyện thứ hai: gõ Telex thì `e`, `e`, `s` mới ra `ế`. Sau phím đầu tiên, màn hình có `e` trong khi đáp án là `ế`. Báo **sai** ngay thì người dùng sẽ thấy đỏ rực suốt. Vì vậy cần trạng thái thứ ba:

| Trạng thái | Khi nào |
| --- | --- |
| `dung` | giống hệt |
| `gan` | giống nếu bỏ dấu, và chữ này thuộc **từ đang gõ** |
| `sai` | còn lại |
| `cho` | chưa gõ tới |

Đã gõ dấu cách sang từ khác rồi mà vẫn thiếu dấu thì là `sai` thật.
@@task
1. `trangThai(mau, go)`: trả về mảng trạng thái cho từng chữ của `mau`, theo bảng trên
2. Vẽ `BAI[0]` vào `#bai`, mỗi chữ một `<span>` có class là trạng thái. Chữ kế tiếp cần gõ có thêm class `tiep`
3. Mỗi lần gõ vào `#go` thì vẽ lại
@@html
<h1>Luyện gõ</h1>
<p id="bai" lang="vi"></p>
<textarea id="go" aria-label="Gõ vào đây" rows="3" spellcheck="false" autocomplete="off"></textarea>
<p>
  Tốc độ <output id="toc-do" aria-label="Tốc độ">0</output> từ/phút,
  chính xác <output id="chinh-xac" aria-label="Chính xác">100</output>%,
  kỷ lục <output id="ky-luc" aria-label="Kỷ lục">0</output>
</p>
<p id="kq" aria-live="polite"></p>
<p>
  <button id="lai">Làm lại</button>
  <button id="khac">Bài khác</button>
  <button id="luyen">Luyện phím hay sai</button>
</p>
<ol id="hay-sai" aria-label="Phím hay sai"></ol>
<style>
  #bai { font-size: 22px; line-height: 1.7 }
  #go { width: 100%; font: inherit; padding: 10px }
  .cho { opacity: .45 }
  .dung { color: #2f9d58 }
  .gan { color: #c98a12 }
  .sai { color: #d0342c; background: #d0342c22; border-radius: 3px }
  .tiep { border-bottom: 3px solid #f0661a }
</style>
@@starter
const BAI = [
  'Trời hôm nay thật đẹp',
  'Học một chút mỗi ngày sẽ đi rất xa',
  'Code chạy được rồi mới tính tới chuyện chạy nhanh',
]

const boDau = (chu) => chu.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D')

function trangThai(mau, go) {}

const $ = (id) => document.getElementById(id)
const oGo = $('go')
let mau = BAI[0]

function ve() {}

oGo.addEventListener('input', ve)
ve()
@@solution
const BAI = [
  'Trời hôm nay thật đẹp',
  'Học một chút mỗi ngày sẽ đi rất xa',
  'Code chạy được rồi mới tính tới chuyện chạy nhanh',
]

const boDau = (chu) => chu.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D')

function trangThai(mau, go) {
  const m = [...mau.normalize('NFC')]
  const g = [...go.normalize('NFC')]
  const dauTu = g.lastIndexOf(' ') + 1 // chữ đầu của từ đang gõ
  return m.map((chu, i) => {
    if (i >= g.length) return 'cho'
    if (g[i] === chu) return 'dung'
    return i >= dauTu && boDau(g[i]) === boDau(chu) ? 'gan' : 'sai'
  })
}

const $ = (id) => document.getElementById(id)
const oGo = $('go')
let mau = BAI[0]

function ve() {
  const tt = trangThai(mau, oGo.value)
  const tiep = tt.indexOf('cho')
  $('bai').replaceChildren(...[...mau.normalize('NFC')].map((chu, i) => {
    const s = document.createElement('span')
    s.textContent = chu
    s.className = tt[i] + (i === tiep ? ' tiep' : '')
    return s
  }))
}

oGo.addEventListener('input', ve)
ve()
@@tests
const o = () => screen.getByLabelText('Gõ vào đây')
const nhap = (chu) => fireEvent.input(o(), { target: { value: chu } })
const lop = () => [...document.querySelectorAll('#bai span')].map((s) => s.className.split(' ')[0])
test('Đúng, sai, chưa gõ', () => { expect(trangThai('abc', 'ax')).toEqual(['dung', 'sai', 'cho']) })
test('Thiếu dấu trong từ đang gõ', () => { expect(trangThai('thế à', 'the')).toEqual(['dung', 'dung', 'gan', 'cho', 'cho']); expect(trangThai('đi', 'd')).toEqual(['gan', 'cho']) })
test('Sang từ khác mà vẫn thiếu dấu là sai', () => { expect(trangThai('thế à', 'the a')).toEqual(['dung', 'dung', 'sai', 'dung', 'gan']) })
test('Hai cách lưu dấu coi như nhau', () => { expect(trangThai('thế', 'thê\u0301')).toEqual(['dung', 'dung', 'dung']) })
test('Vẽ bài lúc đầu', () => { expect(document.getElementById('bai').textContent).toBe('Trời hôm nay thật đẹp'); expect(lop().every((x) => x === 'cho')).toBe(true); expect(document.querySelectorAll('#bai span')[0].classList.contains('tiep')).toBe(true) })
test('Gõ thì đổi màu, chữ kế tiếp được gạch chân', () => { nhap('Trờx'); expect(lop().slice(0, 5)).toEqual(['dung', 'dung', 'dung', 'sai', 'cho']); expect([...document.querySelectorAll('#bai span')].findIndex((s) => s.classList.contains('tiep'))).toBe(4) })
@@hints
- Tách chuỗi thành từng chữ bằng [...chuoi.normalize('NFC')].
- Từ đang gõ bắt đầu ngay sau dấu cách cuối cùng: g.lastIndexOf(' ') + 1
- Chữ kế tiếp cần gõ là vị trí đầu tiên có trạng thái cho.

@@lesson da-go-phim-2 | Bước 2: Nhanh cỡ nào? | medium | 16
@@theory
Tốc độ gõ tính bằng **từ mỗi phút**, và quy ước quốc tế coi 5 ký tự là một từ, để bài có từ dài hay ngắn đều công bằng.

Độ chính xác tính theo **từ đã gõ xong**. Từ đang gõ dở thì chưa xét, vì có thể còn thiếu dấu.

Đồng hồ chỉ bắt đầu từ **phím đầu tiên**, không phải lúc mở trang.

Đừng đếm thời gian bằng cách cộng 1 mỗi lần `setInterval` chạy: trình duyệt làm chậm nó khi thẻ bị ẩn. Hãy ghi **mốc bắt đầu** rồi trừ đi. Dùng `performance.now()` thay cho `Date.now()`, vì đồng hồ máy có thể bị chỉnh giữa chừng.
@@task
1. `tocDo(go, ms)`: số từ mỗi phút, làm tròn. `ms` bằng 0 thì trả `0`
2. `chinhXac(mau, go)`: phần trăm từ đúng trên số từ **đã gõ xong**, làm tròn. Từ xong khi có dấu cách sau nó, hoặc khi đã gõ đủ độ dài cả bài. Chưa xong từ nào thì `100`
3. Đồng hồ chạy từ phím đầu tiên. `#toc-do` và `#chinh-xac` cập nhật mỗi lần gõ và mỗi giây
@@html
<h1>Luyện gõ</h1>
<p id="bai" lang="vi"></p>
<textarea id="go" aria-label="Gõ vào đây" rows="3" spellcheck="false" autocomplete="off"></textarea>
<p>
  Tốc độ <output id="toc-do" aria-label="Tốc độ">0</output> từ/phút,
  chính xác <output id="chinh-xac" aria-label="Chính xác">100</output>%,
  kỷ lục <output id="ky-luc" aria-label="Kỷ lục">0</output>
</p>
<p id="kq" aria-live="polite"></p>
<p>
  <button id="lai">Làm lại</button>
  <button id="khac">Bài khác</button>
  <button id="luyen">Luyện phím hay sai</button>
</p>
<ol id="hay-sai" aria-label="Phím hay sai"></ol>
<style>
  #bai { font-size: 22px; line-height: 1.7 }
  #go { width: 100%; font: inherit; padding: 10px }
  .cho { opacity: .45 }
  .dung { color: #2f9d58 }
  .gan { color: #c98a12 }
  .sai { color: #d0342c; background: #d0342c22; border-radius: 3px }
  .tiep { border-bottom: 3px solid #f0661a }
</style>
@@solution
const BAI = [
  'Trời hôm nay thật đẹp',
  'Học một chút mỗi ngày sẽ đi rất xa',
  'Code chạy được rồi mới tính tới chuyện chạy nhanh',
]

const boDau = (chu) => chu.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D')

function trangThai(mau, go) {
  const m = [...mau.normalize('NFC')]
  const g = [...go.normalize('NFC')]
  const dauTu = g.lastIndexOf(' ') + 1 // chữ đầu của từ đang gõ
  return m.map((chu, i) => {
    if (i >= g.length) return 'cho'
    if (g[i] === chu) return 'dung'
    return i >= dauTu && boDau(g[i]) === boDau(chu) ? 'gan' : 'sai'
  })
}

function tocDo(go, ms) {
  return ms > 0 ? Math.round([...go.normalize('NFC')].length / 5 / (ms / 60000)) : 0
}

function chinhXac(mau, go) {
  const m = mau.normalize('NFC').split(' ')
  const g = go.normalize('NFC').split(' ')
  const xong = go.length >= mau.length ? g.length : g.length - 1
  if (xong < 1) return 100
  const dung = g.slice(0, xong).filter((t, i) => t === m[i]).length
  return Math.round((dung / xong) * 100)
}

const $ = (id) => document.getElementById(id)
const oGo = $('go')
let mau = BAI[0]
let batDau = 0

function ve() {
  const tt = trangThai(mau, oGo.value)
  const tiep = tt.indexOf('cho')
  $('bai').replaceChildren(...[...mau.normalize('NFC')].map((chu, i) => {
    const s = document.createElement('span')
    s.textContent = chu
    s.className = tt[i] + (i === tiep ? ' tiep' : '')
    return s
  }))
  $('toc-do').textContent = batDau ? tocDo(oGo.value, performance.now() - batDau) : 0
  $('chinh-xac').textContent = chinhXac(mau, oGo.value)
}

oGo.addEventListener('input', () => {
  batDau ||= performance.now()
  ve()
})
setInterval(() => batDau && ve(), 1000)
ve()
@@tests
const so = (nhan) => Number(screen.getByLabelText(nhan).textContent)
const voiGio = async (viec) => { let t = 1000; const cu = performance.now; performance.now = () => t; try { await viec((ms) => { t += ms }) } finally { delete performance.now; if (performance.now !== cu) performance.now = cu } }
test('Tốc độ', () => { expect([tocDo('a'.repeat(50), 60000), tocDo('a'.repeat(50), 30000), tocDo('', 0), tocDo('a', 0)]).toEqual([10, 20, 0, 0]) })
test('Chữ có dấu rời vẫn là một chữ', () => { expect(tocDo('ê\u0301'.repeat(50), 60000)).toBe(10) })
test('Chính xác theo từ đã xong', () => { expect(chinhXac('một hai ba', '')).toBe(100); expect(chinhXac('một hai ba', 'mot')).toBe(100); expect(chinhXac('một hai ba', 'mot ')).toBe(0); expect(chinhXac('một hai ba', 'một hay b')).toBe(50); expect(chinhXac('một hai ba', 'một hai bà')).toBe(67) })
test('Đồng hồ chạy từ phím đầu tiên', () => voiGio((troi) => { troi(60000); nhap('T'); expect(so('Tốc độ'), 'vừa gõ phím đầu').toBe(0); troi(6000); nhap('Trời hôm n'); expect(so('Tốc độ')).toBe(20) }))
test('Chính xác hiện trên trang', () => { nhap('Trời hom '); expect(so('Chính xác')).toBe(50) })
@@hints
- Số từ = số ký tự / 5. Số phút = ms / 60000.
- split(' ') cho mảng từ, phần tử cuối là từ đang gõ dở, trừ khi đã gõ hết bài.
- batDau ||= performance.now() chỉ gán khi batDau còn bằng 0.

@@lesson da-go-phim-3 | Bước 3: Về đích | medium | 15
@@theory
Khi nào thì xong? Đủ số chữ. Nhưng nếu chữ cuối là `ẹ` mà người dùng mới gõ `e`, thì phải **chờ** họ gõ nốt dấu. Trạng thái `gan` ở bước 1 giờ có ích.

Bộ gõ của hệ điều hành (macOS, điện thoại) còn có lúc đang **soạn** một chữ. Khi đó sự kiện `input` có `isComposing` là `true`. Khóa ô nhập đúng lúc này sẽ làm mất chữ.

Chặn dán chữ: nghe sự kiện `paste` rồi gọi `preventDefault()`. Nếu không, ai cũng đạt 9.000 từ mỗi phút.

Người luyện gõ không muốn rời tay khỏi bàn phím, nên cho phím `Esc` làm lại từ đầu.
@@task
1. Gõ đủ số chữ và không còn chữ nào ở trạng thái `gan` thì kết thúc: khóa `#go`, hiện `Xong! 42 từ/phút, chính xác 95%` trong `#kq`. Đang soạn chữ (`isComposing`) thì chưa kết thúc
2. Không cho dán vào `#go`
3. Nút `Làm lại` và phím `Esc`: xóa hết, mở khóa ô nhập, đưa con trỏ vào đó
@@html
<h1>Luyện gõ</h1>
<p id="bai" lang="vi"></p>
<textarea id="go" aria-label="Gõ vào đây" rows="3" spellcheck="false" autocomplete="off"></textarea>
<p>
  Tốc độ <output id="toc-do" aria-label="Tốc độ">0</output> từ/phút,
  chính xác <output id="chinh-xac" aria-label="Chính xác">100</output>%,
  kỷ lục <output id="ky-luc" aria-label="Kỷ lục">0</output>
</p>
<p id="kq" aria-live="polite"></p>
<p>
  <button id="lai">Làm lại</button>
  <button id="khac">Bài khác</button>
  <button id="luyen">Luyện phím hay sai</button>
</p>
<ol id="hay-sai" aria-label="Phím hay sai"></ol>
<style>
  #bai { font-size: 22px; line-height: 1.7 }
  #go { width: 100%; font: inherit; padding: 10px }
  .cho { opacity: .45 }
  .dung { color: #2f9d58 }
  .gan { color: #c98a12 }
  .sai { color: #d0342c; background: #d0342c22; border-radius: 3px }
  .tiep { border-bottom: 3px solid #f0661a }
</style>
@@solution
const BAI = [
  'Trời hôm nay thật đẹp',
  'Học một chút mỗi ngày sẽ đi rất xa',
  'Code chạy được rồi mới tính tới chuyện chạy nhanh',
]

const boDau = (chu) => chu.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D')

function trangThai(mau, go) {
  const m = [...mau.normalize('NFC')]
  const g = [...go.normalize('NFC')]
  const dauTu = g.lastIndexOf(' ') + 1 // chữ đầu của từ đang gõ
  return m.map((chu, i) => {
    if (i >= g.length) return 'cho'
    if (g[i] === chu) return 'dung'
    return i >= dauTu && boDau(g[i]) === boDau(chu) ? 'gan' : 'sai'
  })
}

function tocDo(go, ms) {
  return ms > 0 ? Math.round([...go.normalize('NFC')].length / 5 / (ms / 60000)) : 0
}

function chinhXac(mau, go) {
  const m = mau.normalize('NFC').split(' ')
  const g = go.normalize('NFC').split(' ')
  const xong = go.length >= mau.length ? g.length : g.length - 1
  if (xong < 1) return 100
  const dung = g.slice(0, xong).filter((t, i) => t === m[i]).length
  return Math.round((dung / xong) * 100)
}

const $ = (id) => document.getElementById(id)
const oGo = $('go')
let mau = BAI[0]
let batDau = 0

function ve() {
  const tt = trangThai(mau, oGo.value)
  const tiep = tt.indexOf('cho')
  $('bai').replaceChildren(...[...mau.normalize('NFC')].map((chu, i) => {
    const s = document.createElement('span')
    s.textContent = chu
    s.className = tt[i] + (i === tiep ? ' tiep' : '')
    return s
  }))
  $('toc-do').textContent = batDau ? tocDo(oGo.value, performance.now() - batDau) : 0
  $('chinh-xac').textContent = chinhXac(mau, oGo.value)
}

function batLai(baiMoi = mau) {
  mau = baiMoi
  batDau = 0
  oGo.value = ''
  oGo.disabled = false
  $('kq').textContent = ''
  ve()
  oGo.focus()
}

function ketThuc() {
  ve()
  oGo.disabled = true
  $('kq').textContent = `Xong! ${$('toc-do').textContent} từ/phút, chính xác ${$('chinh-xac').textContent}%`
  batDau = 0
}

oGo.addEventListener('input', (e) => {
  batDau ||= performance.now()
  const go = oGo.value.normalize('NFC')
  const du = [...go].length >= [...mau.normalize('NFC')].length
  // Chữ cuối còn thiếu dấu thì chờ người dùng gõ nốt dấu
  if (du && !e.isComposing && !trangThai(mau, go).includes('gan')) ketThuc()
  else ve()
})
oGo.addEventListener('paste', (e) => e.preventDefault())
$('lai').addEventListener('click', () => batLai())
document.addEventListener('keydown', (e) => e.key === 'Escape' && batLai())
setInterval(() => batDau && ve(), 1000)
ve()
@@tests
const kq = () => document.getElementById('kq').textContent
const nut = (ten) => screen.getByRole('button', { name: ten })
test('Gõ xong thì hiện kết quả và khóa ô nhập', () => voiGio((troi) => { nhap('T'); troi(60000); nhap('Trời hôm nay thật đẹp'); expect(kq()).toContain('Xong! 4 từ/phút, chính xác 100%'); expect(o().disabled).toBe(true) }))
test('Còn thiếu dấu ở từ cuối thì chờ', () => { nhap('Trời hôm nay thật dep'); expect(kq()).toBe(''); nhap('Trời hôm nay thật đẹp'); expect(kq()).toMatch(/^Xong!/) })
test('Sai chữ vẫn kết thúc', () => { nhap('Trời hôm nay thật xấu'); expect(kq()).toMatch(/chính xác 80%/) })
test('Đang soạn chữ thì chưa kết thúc', () => { o().value = 'Trời hôm nay thật đẹp'; o().dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true })); expect(kq()).toBe('') })
test('Không dán được', () => { const e = new Event('paste', { bubbles: true, cancelable: true }); o().dispatchEvent(e); expect(e.defaultPrevented).toBe(true) })
test('Làm lại bằng nút và bằng Esc', async () => { nhap('Trời hôm nay thật đẹp'); await user.click(nut('Làm lại')); expect([o().value, o().disabled, kq(), so('Tốc độ')]).toEqual(['', false, '', 0]); expect(document.activeElement).toBe(o()); nhap('Tr'); await user.keyboard('{Escape}'); expect(o().value).toBe('') })
@@hints
- trangThai(mau, go).includes('gan') cho biết còn chữ nào thiếu dấu không.
- Viết hàm batLai() dùng chung cho cả nút và phím Esc.
- Ô bị disabled thì không nhận phím, nên nghe Esc trên document.

@@lesson da-go-phim-4 | Bước 4: Kỷ lục và bài khác | medium | 13
@@theory
Gõ bừa thật nhanh cũng ra tốc độ cao. Kỷ lục chỉ nên tính khi độ chính xác từ **90%** trở lên.

`localStorage` chỉ lưu chuỗi, và có thể chứa bất cứ thứ gì: bản cũ của ứng dụng, người dùng tự sửa. Gói việc đọc vào một hàm có giá trị mặc định, dùng lại cho mọi khóa.
@@task
1. Kết thúc với độ chính xác từ 90% và nhanh hơn kỷ lục cũ: lưu vào `localStorage` khóa `go-phim`, cập nhật `#ky-luc`, và thêm `. Kỷ lục mới!` vào sau câu kết quả
2. Mở trang thì hiện kỷ lục đã lưu. Dữ liệu hỏng thì coi như `0`
3. Nút `Bài khác` chuyển sang bài kế tiếp trong `BAI`, hết thì quay về bài đầu
@@html
<h1>Luyện gõ</h1>
<p id="bai" lang="vi"></p>
<textarea id="go" aria-label="Gõ vào đây" rows="3" spellcheck="false" autocomplete="off"></textarea>
<p>
  Tốc độ <output id="toc-do" aria-label="Tốc độ">0</output> từ/phút,
  chính xác <output id="chinh-xac" aria-label="Chính xác">100</output>%,
  kỷ lục <output id="ky-luc" aria-label="Kỷ lục">0</output>
</p>
<p id="kq" aria-live="polite"></p>
<p>
  <button id="lai">Làm lại</button>
  <button id="khac">Bài khác</button>
  <button id="luyen">Luyện phím hay sai</button>
</p>
<ol id="hay-sai" aria-label="Phím hay sai"></ol>
<style>
  #bai { font-size: 22px; line-height: 1.7 }
  #go { width: 100%; font: inherit; padding: 10px }
  .cho { opacity: .45 }
  .dung { color: #2f9d58 }
  .gan { color: #c98a12 }
  .sai { color: #d0342c; background: #d0342c22; border-radius: 3px }
  .tiep { border-bottom: 3px solid #f0661a }
</style>
@@solution
const BAI = [
  'Trời hôm nay thật đẹp',
  'Học một chút mỗi ngày sẽ đi rất xa',
  'Code chạy được rồi mới tính tới chuyện chạy nhanh',
]

const boDau = (chu) => chu.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D')

function trangThai(mau, go) {
  const m = [...mau.normalize('NFC')]
  const g = [...go.normalize('NFC')]
  const dauTu = g.lastIndexOf(' ') + 1 // chữ đầu của từ đang gõ
  return m.map((chu, i) => {
    if (i >= g.length) return 'cho'
    if (g[i] === chu) return 'dung'
    return i >= dauTu && boDau(g[i]) === boDau(chu) ? 'gan' : 'sai'
  })
}

function tocDo(go, ms) {
  return ms > 0 ? Math.round([...go.normalize('NFC')].length / 5 / (ms / 60000)) : 0
}

function chinhXac(mau, go) {
  const m = mau.normalize('NFC').split(' ')
  const g = go.normalize('NFC').split(' ')
  const xong = go.length >= mau.length ? g.length : g.length - 1
  if (xong < 1) return 100
  const dung = g.slice(0, xong).filter((t, i) => t === m[i]).length
  return Math.round((dung / xong) * 100)
}

function doc(khoa, macDinh) {
  try {
    return JSON.parse(localStorage.getItem(khoa)) ?? macDinh
  } catch {
    return macDinh
  }
}
const luu = (khoa, x) => localStorage.setItem(khoa, JSON.stringify(x))

const $ = (id) => document.getElementById(id)
const oGo = $('go')
let mau = BAI[0]
let batDau = 0
let kyLuc = doc('go-phim', 0)

function ve() {
  const tt = trangThai(mau, oGo.value)
  const tiep = tt.indexOf('cho')
  $('bai').replaceChildren(...[...mau.normalize('NFC')].map((chu, i) => {
    const s = document.createElement('span')
    s.textContent = chu
    s.className = tt[i] + (i === tiep ? ' tiep' : '')
    return s
  }))
  $('toc-do').textContent = batDau ? tocDo(oGo.value, performance.now() - batDau) : 0
  $('chinh-xac').textContent = chinhXac(mau, oGo.value)
}

function batLai(baiMoi = mau) {
  mau = baiMoi
  batDau = 0
  oGo.value = ''
  oGo.disabled = false
  $('kq').textContent = ''
  ve()
  oGo.focus()
}

function ketThuc() {
  ve()
  oGo.disabled = true
  const toc = Number($('toc-do').textContent)
  const dung = Number($('chinh-xac').textContent)
  $('kq').textContent = `Xong! ${toc} từ/phút, chính xác ${dung}%`
  batDau = 0
  if (dung >= 90 && toc > kyLuc) {
    kyLuc = toc
    luu('go-phim', kyLuc)
    $('ky-luc').textContent = kyLuc
    $('kq').textContent += '. Kỷ lục mới!'
  }
}

oGo.addEventListener('input', (e) => {
  batDau ||= performance.now()
  const du = [...oGo.value.normalize('NFC')].length >= [...mau.normalize('NFC')].length
  // Chữ cuối còn thiếu dấu thì chờ người dùng gõ nốt dấu
  if (du && !e.isComposing && !trangThai(mau, oGo.value).includes('gan')) ketThuc()
  else ve()
})
oGo.addEventListener('paste', (e) => e.preventDefault())
$('lai').addEventListener('click', () => batLai())
$('khac').addEventListener('click', () => batLai(BAI[(BAI.indexOf(mau) + 1) % BAI.length]))
document.addEventListener('keydown', (e) => e.key === 'Escape' && batLai())
setInterval(() => batDau && ve(), 1000)
$('ky-luc').textContent = kyLuc
ve()
@@tests
const goHet = (chu, ms) => voiGio((troi) => { nhap(chu[0]); troi(ms); nhap(chu) })
test('Kỷ lục mới được lưu', async () => { await goHet('Trời hôm nay thật đẹp', 6000); expect(kq()).toBe('Xong! 42 từ/phút, chính xác 100%. Kỷ lục mới!'); expect(so('Kỷ lục')).toBe(42); expect(localStorage.getItem('go-phim')).toBe('42') })
test('Chậm hơn hoặc sai nhiều thì không tính', async () => { await goHet('Trời hôm nay thật đẹp', 6000); await user.click(nut('Làm lại')); await goHet('Trời hôm nay thật đẹp', 12000); expect(so('Kỷ lục')).toBe(42); await user.click(nut('Làm lại')); await goHet('Trời hôm nay thật xấu', 1000); expect(so('Kỷ lục')).toBe(42); expect(kq()).not.toContain('Kỷ lục') })
test('Mở lại vẫn còn kỷ lục', async () => { await goHet('Trời hôm nay thật đẹp', 6000); await reload(); expect(so('Kỷ lục')).toBe(42) })
test('Dữ liệu hỏng thì về 0', async () => { localStorage.setItem('go-phim', '{hỏng'); await reload(); expect(so('Kỷ lục')).toBe(0) })
test('Bài khác xoay vòng', async () => { const bai = () => document.getElementById('bai').textContent; const dau = bai(); await user.click(nut('Bài khác')); expect(bai()).not.toBe(dau); for (let i = 1; i < BAI.length; i++) await user.click(nut('Bài khác')); expect(bai()).toBe(dau) })
@@hints
- Hàm batLai nhận bài mới làm tham số, mặc định là bài hiện tại.
- (BAI.indexOf(mau) + 1) % BAI.length cho bài kế tiếp.
- JSON.parse(null) trả về null, nên ?? giá trị mặc định là đủ cho lần đầu.

@@lesson da-go-phim-5 | Bước 5: Phím nào hay sai? | hard | 20
@@theory
Biết mình yếu ở đâu mới tiến bộ được. So từng từ trong bài với từ đã gõ, chữ nào khác thì ghi cho **phím** đó một lỗi. Phím ở đây là chữ đã bỏ dấu và viết thường: gõ sai `ế` hay `Ê` đều tính cho phím `e`.

So theo **từng từ** chứ không theo cả bài. Nếu so cả bài thì gõ thiếu một chữ sẽ làm mọi chữ phía sau bị lệch và thành sai hết.

Có thống kê rồi thì ra bài riêng: chấm điểm mỗi từ trong kho theo số phím yếu nó chứa, lấy các từ điểm cao nhất. `toSorted` của JavaScript là sắp xếp ổn định, nên các từ bằng điểm giữ nguyên thứ tự trong kho.
@@task
1. `demSai(mau, go)`: object đếm lỗi theo phím, ví dụ `{ e: 2, t: 1 }`. Từ chưa gõ tới thì không tính, từ gõ thiếu chữ thì các chữ thiếu tính là sai
2. `taoBai(tu, phim, so = 8)`: chọn `so` từ chứa nhiều phím yếu nhất trong mảng `phim`, nối bằng dấu cách. Bằng điểm thì giữ thứ tự trong `tu`
3. Kết thúc mỗi bài thì cộng dồn lỗi vào `localStorage` khóa `go-phim-sai`. `#hay-sai` hiện tối đa 5 phím nhiều lỗi nhất, mỗi `<li>` dạng `e: 3 lần`
4. Nút `Luyện phím hay sai` tạo bài từ kho `TU` với các phím đó. Chưa có lỗi nào thì nút bị khóa
@@html
<h1>Luyện gõ</h1>
<p id="bai" lang="vi"></p>
<textarea id="go" aria-label="Gõ vào đây" rows="3" spellcheck="false" autocomplete="off"></textarea>
<p>
  Tốc độ <output id="toc-do" aria-label="Tốc độ">0</output> từ/phút,
  chính xác <output id="chinh-xac" aria-label="Chính xác">100</output>%,
  kỷ lục <output id="ky-luc" aria-label="Kỷ lục">0</output>
</p>
<p id="kq" aria-live="polite"></p>
<p>
  <button id="lai">Làm lại</button>
  <button id="khac">Bài khác</button>
  <button id="luyen">Luyện phím hay sai</button>
</p>
<ol id="hay-sai" aria-label="Phím hay sai"></ol>
<style>
  #bai { font-size: 22px; line-height: 1.7 }
  #go { width: 100%; font: inherit; padding: 10px }
  .cho { opacity: .45 }
  .dung { color: #2f9d58 }
  .gan { color: #c98a12 }
  .sai { color: #d0342c; background: #d0342c22; border-radius: 3px }
  .tiep { border-bottom: 3px solid #f0661a }
</style>
@@solution
const BAI = [
  'Trời hôm nay thật đẹp',
  'Học một chút mỗi ngày sẽ đi rất xa',
  'Code chạy được rồi mới tính tới chuyện chạy nhanh',
]

const boDau = (chu) => chu.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D')

function trangThai(mau, go) {
  const m = [...mau.normalize('NFC')]
  const g = [...go.normalize('NFC')]
  const dauTu = g.lastIndexOf(' ') + 1 // chữ đầu của từ đang gõ
  return m.map((chu, i) => {
    if (i >= g.length) return 'cho'
    if (g[i] === chu) return 'dung'
    return i >= dauTu && boDau(g[i]) === boDau(chu) ? 'gan' : 'sai'
  })
}

function tocDo(go, ms) {
  return ms > 0 ? Math.round([...go.normalize('NFC')].length / 5 / (ms / 60000)) : 0
}

function chinhXac(mau, go) {
  const m = mau.normalize('NFC').split(' ')
  const g = go.normalize('NFC').split(' ')
  const xong = go.length >= mau.length ? g.length : g.length - 1
  if (xong < 1) return 100
  const dung = g.slice(0, xong).filter((t, i) => t === m[i]).length
  return Math.round((dung / xong) * 100)
}

function demSai(mau, go) {
  const m = mau.normalize('NFC').split(' ')
  const g = go.normalize('NFC').split(' ')
  const dem = {}
  m.forEach((tu, n) => [...tu].forEach((chu, i) => {
    if (g[n] === undefined || g[n][i] === chu) return
    const phim = boDau(chu).toLowerCase()
    dem[phim] = (dem[phim] ?? 0) + 1
  }))
  return dem
}

function taoBai(tu, phim, so = 8) {
  const diem = (t) => [...boDau(t).toLowerCase()].filter((c) => phim.includes(c)).length
  return tu.toSorted((a, b) => diem(b) - diem(a)).slice(0, so).join(' ')
}

const TU = [
  'nghiêng', 'nghĩa', 'nghe', 'người', 'ngoài', 'quyển', 'quý', 'quanh', 'phượng', 'phút',
  'thước', 'thích', 'trường', 'trưa', 'khuya', 'khỏe', 'giếng', 'giữa', 'đường', 'được',
  'xanh', 'xuân', 'sương', 'sách', 'lưu', 'lửa', 'mưa', 'mây', 'bưởi', 'bước', 'vườn', 'viết',
]

function doc(khoa, macDinh) {
  try {
    return JSON.parse(localStorage.getItem(khoa)) ?? macDinh
  } catch {
    return macDinh
  }
}
const luu = (khoa, x) => localStorage.setItem(khoa, JSON.stringify(x))

const $ = (id) => document.getElementById(id)
const oGo = $('go')
let mau = BAI[0]
let batDau = 0
let kyLuc = doc('go-phim', 0)
const tongSai = doc('go-phim-sai', {})

function ve() {
  const tt = trangThai(mau, oGo.value)
  const tiep = tt.indexOf('cho')
  $('bai').replaceChildren(...[...mau.normalize('NFC')].map((chu, i) => {
    const s = document.createElement('span')
    s.textContent = chu
    s.className = tt[i] + (i === tiep ? ' tiep' : '')
    return s
  }))
  $('toc-do').textContent = batDau ? tocDo(oGo.value, performance.now() - batDau) : 0
  $('chinh-xac').textContent = chinhXac(mau, oGo.value)
}

const haySai = () => Object.entries(tongSai).sort((a, b) => b[1] - a[1]).slice(0, 5)

function veHaySai() {
  $('hay-sai').replaceChildren(...haySai().map(([phim, lan]) => {
    const li = document.createElement('li')
    li.textContent = `${phim}: ${lan} lần`
    return li
  }))
  $('luyen').disabled = !haySai().length
}

function batLai(baiMoi = mau) {
  mau = baiMoi
  batDau = 0
  oGo.value = ''
  oGo.disabled = false
  $('kq').textContent = ''
  ve()
  oGo.focus()
}

function ketThuc() {
  ve()
  oGo.disabled = true
  const toc = Number($('toc-do').textContent)
  const dung = Number($('chinh-xac').textContent)
  $('kq').textContent = `Xong! ${toc} từ/phút, chính xác ${dung}%`
  batDau = 0
  if (dung >= 90 && toc > kyLuc) {
    kyLuc = toc
    luu('go-phim', kyLuc)
    $('ky-luc').textContent = kyLuc
    $('kq').textContent += '. Kỷ lục mới!'
  }
  for (const [phim, lan] of Object.entries(demSai(mau, oGo.value))) tongSai[phim] = (tongSai[phim] ?? 0) + lan
  luu('go-phim-sai', tongSai)
  veHaySai()
}

oGo.addEventListener('input', (e) => {
  batDau ||= performance.now()
  const du = [...oGo.value.normalize('NFC')].length >= [...mau.normalize('NFC')].length
  // Chữ cuối còn thiếu dấu thì chờ người dùng gõ nốt dấu
  if (du && !e.isComposing && !trangThai(mau, oGo.value).includes('gan')) ketThuc()
  else ve()
})
oGo.addEventListener('paste', (e) => e.preventDefault())
$('lai').addEventListener('click', () => batLai())
$('khac').addEventListener('click', () => batLai(BAI[(BAI.indexOf(mau) + 1) % BAI.length]))
$('luyen').addEventListener('click', () => batLai(taoBai(TU, haySai().map((x) => x[0]))))
document.addEventListener('keydown', (e) => e.key === 'Escape' && batLai())
setInterval(() => batDau && ve(), 1000)
$('ky-luc').textContent = kyLuc
veHaySai()
ve()
@@tests
const ds = () => [...document.querySelectorAll('#hay-sai li')].map((x) => x.textContent)
test('Đếm lỗi theo phím, bỏ dấu và viết thường', () => { expect(demSai('Thế à', 'The a')).toEqual({ e: 1, a: 1 }); expect(demSai('Êm', 'xm')).toEqual({ e: 1 }) })
test('Thiếu một chữ không làm hỏng các từ sau', () => { expect(demSai('một hai ba', 'mt hai ba')).toEqual({ o: 1, t: 1 }) })
test('Từ chưa gõ tới thì không tính', () => { expect(demSai('một hai ba', 'một')).toEqual({}) })
test('Chọn từ có nhiều phím yếu', () => { expect(taoBai(['ba', 'na', 'cá', 'anh', 'bà ba'.slice(0, 2)], ['n', 'h'], 2)).toBe('anh na'); expect(taoBai(['xa', 'đi', 'đá'], ['d'], 2)).toBe('đi đá') })
test('Hiện và cộng dồn phím hay sai', async () => { expect(nut('Luyện phím hay sai').disabled).toBe(true); nhap('Trời hôm nay thật xấx'); expect(ds()).toHaveLength(3); await user.click(nut('Làm lại')); nhap('Trời hôm nay thật đẹx'); expect(ds()[0]).toBe('p: 2 lần') })
test('Mở lại vẫn nhớ, và ra bài luyện riêng', async () => { nhap('Trời hôm nay thật xấx'); await reload(); expect(ds()).toHaveLength(3); await user.click(nut('Luyện phím hay sai')); const bai = document.getElementById('bai').textContent; expect(bai.split(' ')).toHaveLength(8); expect(bai).not.toBe('Trời hôm nay thật đẹp'); expect(o().disabled).toBe(false) })
@@hints
- demSai: tách cả hai bên theo dấu cách, so từng từ, trong mỗi từ so từng chữ.
- g[n]?.[i] là undefined khi thiếu chữ, tự động khác với chữ trong bài.
- Object.entries(tongSai).sort((a, b) => b[1] - a[1]).slice(0, 5) cho năm phím đứng đầu.
