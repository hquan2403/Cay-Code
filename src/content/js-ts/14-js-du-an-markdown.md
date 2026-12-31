@@unit da-markdown | js | Dự án thực tế | Bộ dịch Markdown | js
@@summary
Tự viết thư viện đổi Markdown thành HTML, thứ đứng sau README của GitHub, ghi chú Notion và chính phần lý thuyết bạn đang đọc.
@@brief
- Tiêu đề, đoạn văn, danh sách, khối code
- Chữ đậm, nghiêng, code và liên kết trong dòng
- An toàn trước mã độc XSS
- Tự tạo mục lục
@@goals
- Xử lý văn bản theo từng dòng và giữ trạng thái giữa các dòng
- Dùng regex có nhóm bắt đúng chỗ
- Hiểu XSS là gì và chặn nó ra sao
@@guide
- Nhìn vào đầu vào và đầu ra mong đợi trước, rồi mới nghĩ tới code.
- Khi hàm dài ra, tách phần xử lý một dòng thành hàm riêng.
- Mỗi lần thêm cú pháp mới, bài chấm cũ sẽ báo ngay nếu bạn làm hỏng cú pháp cũ.
@@project
Làm trang có ô nhập bên trái, kết quả bên phải, gọi bộ dịch của bạn mỗi khi gõ. Sau đó thử thêm bảng và ảnh.
@@docs
- Hướng dẫn cú pháp Markdown | https://www.markdownguide.org/basic-syntax/
- OWASP: Phòng chống XSS | https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html

@@lesson md-khoi | Bước 1: Tiêu đề và đoạn văn | medium | 15
@@theory
Markdown được chia thành các **khối**: tiêu đề, đoạn văn, danh sách. Đoạn văn có thể dài nhiều dòng và kết thúc khi gặp dòng trống:

```text
# Chào
Dòng một
dòng hai

Đoạn khác
```

Cách làm: đi qua từng dòng, giữ một mảng `doan` chứa các dòng của đoạn đang viết dở. Khi gặp dòng trống, tiêu đề, hoặc hết văn bản thì **đóng đoạn**: ghép lại thành một thẻ `<p>` rồi làm rỗng mảng.

Rất nhiều bộ đọc văn bản hoạt động theo kiểu này: một biến nhớ "mình đang ở giữa cái gì".

Regex cho tiêu đề: `/^(#{1,6}) +(.+)$/`. Nhóm 1 là các dấu thăng, nhóm 2 là chữ.
@@task
Viết hàm `markdown(text)` trả về chuỗi HTML, các khối cách nhau bằng `\n`:

- `# Chữ` đến `###### Chữ`: thẻ `<h1>` đến `<h6>`. Phải có dấu cách sau dấu `#`
- Các dòng liền nhau: một thẻ `<p>`, nối bằng dấu cách
- Dòng trống chỉ dùng để ngăn cách, không tạo ra gì
@@starter
function markdown(text) {
  const ra = []
  let doan = []

  for (const dong of text.split('\n')) {

  }

  return ra.join('\n')
}

console.log(markdown('# Chào\nDòng một\ndòng hai\n\nĐoạn khác'))
@@solution
function markdown(text) {
  const ra = []
  let doan = []
  const dongDoan = () => {
    if (doan.length) ra.push(`<p>${doan.join(' ')}</p>`)
    doan = []
  }

  for (const dong of text.split('\n')) {
    const tieuDe = dong.match(/^(#{1,6}) +(.+)$/)
    if (tieuDe) {
      dongDoan()
      const cap = tieuDe[1].length
      ra.push(`<h${cap}>${tieuDe[2].trim()}</h${cap}>`)
    } else if (!dong.trim()) {
      dongDoan()
    } else {
      doan.push(dong.trim())
    }
  }

  dongDoan()
  return ra.join('\n')
}

console.log(markdown('# Chào\nDòng một\ndòng hai\n\nĐoạn khác'))
@@tests
test('Tiêu đề các cấp', () => { expect(markdown('# Một')).toBe('<h1>Một</h1>'); expect(markdown('### Ba')).toBe('<h3>Ba</h3>') })
test('Các dòng liền nhau là một đoạn', () => { expect(markdown('Dòng một\ndòng hai')).toBe('<p>Dòng một dòng hai</p>') })
test('Dòng trống ngăn hai đoạn', () => { expect(markdown('A\n\n\nB')).toBe('<p>A</p>\n<p>B</p>') })
test('Tiêu đề ngay sau đoạn văn', () => { expect(markdown('A\n## B\nC')).toBe('<p>A</p>\n<h2>B</h2>\n<p>C</p>') })
test('Thiếu dấu cách thì không phải tiêu đề', () => { expect(markdown('#hashtag')).toBe('<p>#hashtag</p>') })
test('Văn bản rỗng', () => { expect(markdown('')).toBe('') })
@@hints
- Viết hàm phụ dongDoan(): nếu doan có gì thì đẩy <p>...</p> vào ra, rồi gán doan = [].
- Gọi dongDoan() ở ba chỗ: gặp tiêu đề, gặp dòng trống, và sau khi hết vòng lặp.
- Số dấu thăng là độ dài của nhóm 1, cũng chính là cấp của tiêu đề.

@@lesson md-xss | Bước 2: Chặn mã độc | medium | 12
@@theory
Giả sử ai đó gửi bình luận:

```text
Bài hay quá <img src=x onerror="layCookie()">
```

Nếu bạn chèn thẳng chuỗi này vào trang, trình duyệt sẽ **chạy** đoạn mã đó trên máy của mọi người đọc. Kiểu tấn công này gọi là **XSS**, một trong những lỗ hổng phổ biến nhất trên web.

Cách chặn: đổi các ký tự có ý nghĩa trong HTML thành ký tự thay thế, để chúng chỉ hiện ra như chữ.

- `&` thành `&amp;`
- `<` thành `&lt;`
- `>` thành `&gt;`
- `"` thành `&quot;`

`replace` nhận một hàm, được gọi cho từng chỗ khớp:

```js
'a-b'.replace(/[ab]/g, (c) => c.toUpperCase()) // 'A-B'
```
@@task
Viết hàm `thoat(s)` thay bốn ký tự trên, rồi dùng nó cho mọi chữ của người dùng trong `markdown`, cả tiêu đề lẫn đoạn văn.

Thứ tự rất quan trọng: thay từng ký tự nối tiếp nhau có thể thay nhầm chính dấu `&` vừa tạo ra.
@@solution
const THAY = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const thoat = (s) => s.replace(/[&<>"]/g, (c) => THAY[c])

// Xử lý phần chữ bên trong một khối
function trongDong(s) {
  return thoat(s)
}

function markdown(text) {
  const ra = []
  let doan = []
  const dongDoan = () => {
    if (doan.length) ra.push(`<p>${trongDong(doan.join(' '))}</p>`)
    doan = []
  }

  for (const dong of text.split('\n')) {
    const tieuDe = dong.match(/^(#{1,6}) +(.+)$/)
    if (tieuDe) {
      dongDoan()
      const cap = tieuDe[1].length
      ra.push(`<h${cap}>${trongDong(tieuDe[2].trim())}</h${cap}>`)
    } else if (!dong.trim()) {
      dongDoan()
    } else {
      doan.push(dong.trim())
    }
  }

  dongDoan()
  return ra.join('\n')
}

console.log(markdown('# Chào\nDòng một\ndòng hai\n\nĐoạn khác'))
@@tests
test('thoat thay đủ bốn ký tự', () => { expect(thoat('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;') })
test('Không thoát hai lần', () => { expect(thoat('<')).toBe('&lt;') })
test('Đoạn văn không chứa thẻ lạ', () => { expect(markdown('hay <img src=x onerror="a()">')).toBe('<p>hay &lt;img src=x onerror=&quot;a()&quot;&gt;</p>') })
test('Tiêu đề cũng vậy', () => { expect(markdown('# a < b & c')).toBe('<h1>a &lt; b &amp; c</h1>') })
@@hints
- Một lần replace duy nhất với /[&<>"]/g và bảng tra { '&': '&amp;', ... } thì không bao giờ thay hai lần.
- Tạo hàm trongDong(s) gọi thoat(s) và dùng ở cả hai chỗ. Bước sau bạn sẽ thêm chữ đậm, nghiêng vào đúng hàm này.

@@lesson md-dong | Bước 3: Đậm, nghiêng, code, liên kết | hard | 20
@@theory
Bên trong một dòng có bốn cú pháp:

- `**đậm**` thành `<strong>`
- `*nghiêng*` thành `<em>`
- code đặt giữa hai dấu huyền thành `<code>`
- `[chữ](địa chỉ)` thành `<a href="địa chỉ">chữ</a>`

Hai cái bẫy:

**Code không được định dạng bên trong.** Mẹo là tách chuỗi theo code trước. `split` với một nhóm bắt sẽ giữ lại phần khớp, và các phần đó luôn nằm ở **vị trí lẻ**:

```js
'a-1-b-2-c'.split(/-(\d)-/) // ['a', '1', 'b', '2', 'c']
```

**Liên kết có thể chứa mã độc.** `[bấm đi](javascript:layCookie())` không có ký tự nào bị thoát, nhưng bấm vào là chạy code. Chỉ cho phép địa chỉ bắt đầu bằng `http://`, `https://`, `/` hoặc `#`.

Dấu `?` trong `.+?` nghĩa là khớp **ít nhất có thể**, nhờ vậy `**a** và **b**` không bị gom thành một.
@@task
Hoàn thiện `trongDong(s)` cho bốn cú pháp trên.

- Bên trong code giữ nguyên chữ, chỉ thoát ký tự HTML
- Liên kết có địa chỉ không được phép thì chỉ giữ lại phần chữ, bỏ thẻ `<a>`
- Chữ vẫn phải được thoát như bước 2
@@solution
const THAY = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const thoat = (s) => s.replace(/[&<>"]/g, (c) => THAY[c])

const AN_TOAN = /^(https?:\/\/|\/|#)/i

const dinhDang = (s) =>
  s
    .replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_, chu, url) => (AN_TOAN.test(url) ? `<a href="${url}">${chu}</a>` : chu))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')

// Xử lý phần chữ bên trong một khối. Phần ở vị trí lẻ là code.
function trongDong(s) {
  return thoat(s)
    .split(/`([^`]+)`/)
    .map((p, i) => (i % 2 ? `<code>${p}</code>` : dinhDang(p)))
    .join('')
}

function markdown(text) {
  const ra = []
  let doan = []
  const dongDoan = () => {
    if (doan.length) ra.push(`<p>${trongDong(doan.join(' '))}</p>`)
    doan = []
  }

  for (const dong of text.split('\n')) {
    const tieuDe = dong.match(/^(#{1,6}) +(.+)$/)
    if (tieuDe) {
      dongDoan()
      const cap = tieuDe[1].length
      ra.push(`<h${cap}>${trongDong(tieuDe[2].trim())}</h${cap}>`)
    } else if (!dong.trim()) {
      dongDoan()
    } else {
      doan.push(dong.trim())
    }
  }

  dongDoan()
  return ra.join('\n')
}

console.log(markdown('# Chào\nDòng một\ndòng hai\n\nĐoạn khác'))
@@tests
test('Đậm và nghiêng', () => { expect(markdown('**a** và *b*')).toBe('<p><strong>a</strong> và <em>b</em></p>') })
test('Hai chữ đậm trong một dòng', () => { expect(markdown('**a** x **b**')).toBe('<p><strong>a</strong> x <strong>b</strong></p>') })
test('Code giữ nguyên bên trong', () => { expect(markdown('gõ `a **b** <i>` nhé')).toBe('<p>gõ <code>a **b** &lt;i&gt;</code> nhé</p>') })
test('Liên kết', () => { expect(markdown('[MDN](https://mdn.dev)')).toBe('<p><a href="https://mdn.dev">MDN</a></p>'); expect(markdown('[mục](#a)')).toBe('<p><a href="#a">mục</a></p>') })
test('Chặn javascript:', () => { expect(markdown('[bấm](javascript:alert)')).toBe('<p>bấm</p>'); expect(markdown('[bấm](JavaScript:alert)')).toBe('<p>bấm</p>') })
test('Có cả trong tiêu đề', () => { expect(markdown('## Học `map`')).toBe('<h2>Học <code>map</code></h2>') })
@@hints
- Thứ tự: thoat trước, rồi tách code bằng split, rồi mới định dạng các phần ở vị trí chẵn.
- Xử lý ** trước *, nếu không dấu * đơn sẽ ăn mất một nửa của dấu **.
- Với liên kết, truyền hàm cho replace: (_, chu, url) => được phép ? thẻ a : chu

@@lesson md-danh-sach | Bước 4: Danh sách | hard | 18
@@theory
Danh sách là khối gồm nhiều dòng liên tiếp:

```text
- Mua sữa
- Mua trứng

1. Đập trứng
2. Đun nước
```

Trước đây chỉ có một thứ có thể "đang viết dở" là đoạn văn. Giờ có thêm danh sách. Quy tắc vẫn vậy: gặp khối khác loại thì đóng cái đang mở.

Gợi ý cho trạng thái: `let ds = null`, hoặc `{ the: 'ul', muc: [] }`. Nhớ rằng `- ` đứng ngay sau `1. ` cũng là đổi loại, phải đóng `<ol>` rồi mới mở `<ul>`.

Nếu thấy nhiều chỗ phải gọi `dongDoan()` rồi `dongDs()`, hãy gộp thành một hàm `dongHet()`.
@@task
- Các dòng `- chữ` liên tiếp thành `<ul><li>chữ</li>...</ul>`, viết liền trên một dòng
- Các dòng `1. chữ` (số bất kỳ) thành `<ol>...</ol>`
- Nội dung mỗi mục vẫn dùng được chữ đậm, code, liên kết
- Đổi loại, gặp dòng trống, tiêu đề hoặc chữ thường thì đóng danh sách
@@solution
const THAY = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const thoat = (s) => s.replace(/[&<>"]/g, (c) => THAY[c])

const AN_TOAN = /^(https?:\/\/|\/|#)/i

const dinhDang = (s) =>
  s
    .replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_, chu, url) => (AN_TOAN.test(url) ? `<a href="${url}">${chu}</a>` : chu))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')

// Xử lý phần chữ bên trong một khối. Phần ở vị trí lẻ là code.
function trongDong(s) {
  return thoat(s)
    .split(/`([^`]+)`/)
    .map((p, i) => (i % 2 ? `<code>${p}</code>` : dinhDang(p)))
    .join('')
}

function markdown(text) {
  const ra = []
  let doan = []
  let ds = null
  const dongHet = () => {
    if (doan.length) ra.push(`<p>${trongDong(doan.join(' '))}</p>`)
    if (ds) ra.push(`<${ds.the}>${ds.muc.map((m) => `<li>${trongDong(m)}</li>`).join('')}</${ds.the}>`)
    doan = []
    ds = null
  }

  for (const dong of text.split('\n')) {
    const tieuDe = dong.match(/^(#{1,6}) +(.+)$/)
    const muc = dong.match(/^(-|\d+\.) +(.+)$/)
    if (tieuDe) {
      dongHet()
      const cap = tieuDe[1].length
      ra.push(`<h${cap}>${trongDong(tieuDe[2].trim())}</h${cap}>`)
    } else if (muc) {
      const the = muc[1] === '-' ? 'ul' : 'ol'
      if (ds?.the !== the) {
        dongHet()
        ds = { the, muc: [] }
      }
      ds.muc.push(muc[2].trim())
    } else if (!dong.trim()) {
      dongHet()
    } else {
      if (ds) dongHet()
      doan.push(dong.trim())
    }
  }

  dongHet()
  return ra.join('\n')
}

console.log(markdown('# Chào\nDòng một\ndòng hai\n\nĐoạn khác'))
@@tests
test('Danh sách gạch đầu dòng', () => { expect(markdown('- a\n- b')).toBe('<ul><li>a</li><li>b</li></ul>') })
test('Danh sách đánh số', () => { expect(markdown('1. a\n2. b\n10. c')).toBe('<ol><li>a</li><li>b</li><li>c</li></ol>') })
test('Đổi loại giữa chừng', () => { expect(markdown('- a\n1. b')).toBe('<ul><li>a</li></ul>\n<ol><li>b</li></ol>') })
test('Nằm giữa hai đoạn văn', () => { expect(markdown('Mua:\n- sữa\n\nHết')).toBe('<p>Mua:</p>\n<ul><li>sữa</li></ul>\n<p>Hết</p>') })
test('Chữ thường ngay sau danh sách', () => { expect(markdown('- a\nb')).toBe('<ul><li>a</li></ul>\n<p>b</p>') })
test('Định dạng trong mục', () => { expect(markdown('- **a** `b`')).toBe('<ul><li><strong>a</strong> <code>b</code></li></ul>') })
@@hints
- Regex cho cả hai loại: /^(-|\d+\.) +(.+)$/. Nhóm 1 là dấu gạch thì là ul, ngược lại là ol.
- Khi gặp một mục: nếu chưa có danh sách hoặc khác loại thì dongHet() rồi mở danh sách mới, sau đó mới thêm mục.
- Trong nhánh chữ thường, nếu đang có danh sách thì đóng nó trước khi thêm vào đoạn.

@@lesson md-code | Bước 5: Khối code | hard | 15
@@theory
Khối code bắt đầu và kết thúc bằng một dòng có ba dấu huyền. Dòng mở có thể kèm tên ngôn ngữ, ví dụ `js`.

Bên trong khối, **mọi quy tắc khác đều tắt**: dấu `#` không phải tiêu đề, dòng trống được giữ, khoảng trắng đầu dòng được giữ. Chỉ còn việc thoát ký tự HTML.

Vì vậy kiểm tra "đang trong khối code không" phải đứng **đầu tiên** trong vòng lặp:

```js
for (const dong of dongs) {
  if (code) {
    // đóng khối hoặc thêm dòng, rồi continue
  }
  // các quy tắc khác
}
```

Người viết có thể quên đóng khối. Đừng làm mất chữ của họ: hết văn bản mà khối còn mở thì coi như đóng ở cuối.
@@task
- Khối code thành `<pre><code>...</code></pre>`, các dòng nối bằng `\n`
- Có tên ngôn ngữ thì thêm `class="language-js"` vào thẻ `<code>`
- Bên trong giữ nguyên khoảng trắng và dòng trống, không định dạng, chỉ thoát HTML
- Quên dòng đóng thì khối kéo dài tới hết văn bản
@@solution
const THAY = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const thoat = (s) => s.replace(/[&<>"]/g, (c) => THAY[c])

const AN_TOAN = /^(https?:\/\/|\/|#)/i

const dinhDang = (s) =>
  s
    .replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_, chu, url) => (AN_TOAN.test(url) ? `<a href="${url}">${chu}</a>` : chu))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')

// Xử lý phần chữ bên trong một khối. Phần ở vị trí lẻ là code.
function trongDong(s) {
  return thoat(s)
    .split(/`([^`]+)`/)
    .map((p, i) => (i % 2 ? `<code>${p}</code>` : dinhDang(p)))
    .join('')
}

function markdown(text) {
  const ra = []
  let doan = []
  let ds = null
  let code = null
  const dongCode = () => {
    const lop = code.ngonNgu ? ` class="language-${code.ngonNgu}"` : ''
    ra.push(`<pre><code${lop}>${thoat(code.dong.join('\n'))}</code></pre>`)
    code = null
  }
  const dongHet = () => {
    if (doan.length) ra.push(`<p>${trongDong(doan.join(' '))}</p>`)
    if (ds) ra.push(`<${ds.the}>${ds.muc.map((m) => `<li>${trongDong(m)}</li>`).join('')}</${ds.the}>`)
    doan = []
    ds = null
  }

  for (const dong of text.split('\n')) {
    const rao = dong.match(/^```(\w*)\s*$/)
    if (code) {
      if (rao) dongCode()
      else code.dong.push(dong)
      continue
    }
    if (rao) {
      dongHet()
      code = { ngonNgu: rao[1], dong: [] }
      continue
    }
    const tieuDe = dong.match(/^(#{1,6}) +(.+)$/)
    const muc = dong.match(/^(-|\d+\.) +(.+)$/)
    if (tieuDe) {
      dongHet()
      const cap = tieuDe[1].length
      ra.push(`<h${cap}>${trongDong(tieuDe[2].trim())}</h${cap}>`)
    } else if (muc) {
      const the = muc[1] === '-' ? 'ul' : 'ol'
      if (ds?.the !== the) {
        dongHet()
        ds = { the, muc: [] }
      }
      ds.muc.push(muc[2].trim())
    } else if (!dong.trim()) {
      dongHet()
    } else {
      if (ds) dongHet()
      doan.push(dong.trim())
    }
  }

  if (code) dongCode()
  dongHet()
  return ra.join('\n')
}

console.log(markdown('# Chào\nDòng một\ndòng hai\n\nĐoạn khác'))
@@tests
const R = '`'.repeat(3)
test('Khối code có ngôn ngữ', () => { expect(markdown(`${R}js\nlet a = 1\n${R}`)).toBe('<pre><code class="language-js">let a = 1</code></pre>') })
test('Không có ngôn ngữ', () => { expect(markdown(`${R}\nx\n${R}`)).toBe('<pre><code>x</code></pre>') })
test('Giữ dòng trống và khoảng trắng', () => { expect(markdown(`${R}\na\n\n  b\n${R}`)).toBe('<pre><code>a\n\n  b</code></pre>') })
test('Bên trong không định dạng', () => { expect(markdown(`${R}\n# x **y** <b>\n- z\n${R}`)).toBe('<pre><code># x **y** &lt;b&gt;\n- z</code></pre>') })
test('Sau khối code mọi thứ lại bình thường', () => { expect(markdown(`A\n${R}\nx\n${R}\n# B`)).toBe('<p>A</p>\n<pre><code>x</code></pre>\n<h1>B</h1>') })
test('Quên đóng khối', () => { expect(markdown(`${R}js\nlet a`)).toBe('<pre><code class="language-js">let a</code></pre>') })
@@hints
- Biến code = null hoặc { ngonNgu, dong: [] }. Đầu vòng lặp: if (code) { ...; continue }
- Dùng thoat() chứ không dùng trongDong() cho nội dung khối.
- Thêm nguyên dong vào mảng, đừng trim.

@@lesson md-muc-luc | Bước 6: Mục lục | hard | 15
@@theory
Các trang tài liệu có mục lục, bấm vào thì nhảy tới tiêu đề. Mỗi mục cần một **neo** (slug): chuỗi không dấu, không khoảng trắng, dùng được trong địa chỉ. "Bất đồng bộ" thành `bat-dong-bo`.

Bỏ dấu tiếng Việt cần một mẹo. `normalize('NFD')` tách `ấ` thành chữ `a` và các dấu rời, rồi xóa các dấu đó. Riêng `đ` là một chữ cái riêng nên phải thay bằng tay:

```js
'Bất đồng'.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
// 'Bat dong'
```

`\p{M}` khớp mọi dấu kết hợp, cần cờ `u`.

Hai tiêu đề trùng tên phải có neo khác nhau, nếu không mục thứ hai sẽ nhảy nhầm chỗ.
@@task
1. `neo(chu)`: chữ thường, bỏ dấu, mọi cụm ký tự không phải chữ cái hoặc số thành một dấu `-`, không có `-` ở hai đầu
2. `mucLuc(text)`: trả về mảng `{ cap, chu, neo }` cho từng tiêu đề, theo thứ tự xuất hiện. Neo trùng thì thêm `-2`, `-3`

Dấu `#` nằm trong khối code không phải tiêu đề.
@@solution
const THAY = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const thoat = (s) => s.replace(/[&<>"]/g, (c) => THAY[c])

const AN_TOAN = /^(https?:\/\/|\/|#)/i

const dinhDang = (s) =>
  s
    .replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_, chu, url) => (AN_TOAN.test(url) ? `<a href="${url}">${chu}</a>` : chu))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')

// Xử lý phần chữ bên trong một khối. Phần ở vị trí lẻ là code.
function trongDong(s) {
  return thoat(s)
    .split(/`([^`]+)`/)
    .map((p, i) => (i % 2 ? `<code>${p}</code>` : dinhDang(p)))
    .join('')
}

const neo = (chu) =>
  chu
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function mucLuc(text) {
  const dem = new Map()
  const ra = []
  let trongCode = false
  for (const dong of text.split('\n')) {
    if (dong.startsWith('```')) trongCode = !trongCode
    const m = !trongCode && dong.match(/^(#{1,6}) +(.+)$/)
    if (!m) continue
    const chu = m[2].trim()
    const goc = neo(chu)
    const lan = (dem.get(goc) ?? 0) + 1
    dem.set(goc, lan)
    ra.push({ cap: m[1].length, chu, neo: lan > 1 ? `${goc}-${lan}` : goc })
  }
  return ra
}

function markdown(text) {
  const ra = []
  let doan = []
  let ds = null
  let code = null
  const dongCode = () => {
    const lop = code.ngonNgu ? ` class="language-${code.ngonNgu}"` : ''
    ra.push(`<pre><code${lop}>${thoat(code.dong.join('\n'))}</code></pre>`)
    code = null
  }
  const dongHet = () => {
    if (doan.length) ra.push(`<p>${trongDong(doan.join(' '))}</p>`)
    if (ds) ra.push(`<${ds.the}>${ds.muc.map((m) => `<li>${trongDong(m)}</li>`).join('')}</${ds.the}>`)
    doan = []
    ds = null
  }

  for (const dong of text.split('\n')) {
    const rao = dong.match(/^```(\w*)\s*$/)
    if (code) {
      if (rao) dongCode()
      else code.dong.push(dong)
      continue
    }
    if (rao) {
      dongHet()
      code = { ngonNgu: rao[1], dong: [] }
      continue
    }
    const tieuDe = dong.match(/^(#{1,6}) +(.+)$/)
    const muc = dong.match(/^(-|\d+\.) +(.+)$/)
    if (tieuDe) {
      dongHet()
      const cap = tieuDe[1].length
      ra.push(`<h${cap}>${trongDong(tieuDe[2].trim())}</h${cap}>`)
    } else if (muc) {
      const the = muc[1] === '-' ? 'ul' : 'ol'
      if (ds?.the !== the) {
        dongHet()
        ds = { the, muc: [] }
      }
      ds.muc.push(muc[2].trim())
    } else if (!dong.trim()) {
      dongHet()
    } else {
      if (ds) dongHet()
      doan.push(dong.trim())
    }
  }

  if (code) dongCode()
  dongHet()
  return ra.join('\n')
}

console.log(markdown('# Chào\nDòng một\ndòng hai\n\nĐoạn khác'))
@@tests
test('Neo tiếng Việt', () => { expect(neo('Bất đồng bộ')).toBe('bat-dong-bo'); expect(neo('Đường đi')).toBe('duong-di') })
test('Ký tự đặc biệt', () => { expect(neo('  map() & filter()!  ')).toBe('map-filter') })
test('Mục lục theo thứ tự', () => { expect(mucLuc('# Mở đầu\nchữ\n## Cài đặt')).toEqual([{ cap: 1, chu: 'Mở đầu', neo: 'mo-dau' }, { cap: 2, chu: 'Cài đặt', neo: 'cai-dat' }]) })
test('Neo trùng được đánh số', () => { expect(mucLuc('# Ví dụ\n# Ví dụ\n# Ví dụ').map((m) => m.neo)).toEqual(['vi-du', 'vi-du-2', 'vi-du-3']) })
test('Bỏ qua dấu # trong khối code', () => { expect(mucLuc(`# A\n${R}\n# không phải\n${R}\n# B`).map((m) => m.chu)).toEqual(['A', 'B']) })
@@hints
- Chuỗi biến đổi của neo: toLowerCase, normalize, xóa dấu, thay đ, thay cụm ký tự lạ bằng '-', cắt '-' ở hai đầu.
- Dùng Map đếm số lần mỗi neo gốc đã xuất hiện.
- Một biến trongCode đảo giá trị mỗi khi gặp dòng ba dấu huyền.
