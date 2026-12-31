@@unit js-1 | js | Nền tảng | Làm quen với JavaScript | js
@@summary
Biến, kiểu dữ liệu, in kết quả ra màn hình. Đây là những viên gạch mà mọi dòng code sau này đều dùng.
@@goals
- In kết quả ra console và đọc được thông báo lỗi
- Phân biệt let và const, biết khi nào dùng cái nào
- Nhận ra các kiểu dữ liệu cơ bản
- Ghép chuỗi bằng template literal
@@guide
- Gõ lại code bằng tay, đừng copy. Tay quen thì đầu mới nhớ cú pháp.
- Khi gặp chữ đỏ, đọc dòng cuối của thông báo lỗi trước. Nó thường nói thẳng chỗ sai.
- Sửa thử ví dụ trong phần lý thuyết rồi bấm Chạy để xem điều gì thay đổi.
@@project
Viết đoạn code in ra một tấm danh thiếp của bạn: tên, tuổi, nghề, một câu giới thiệu. Mỗi thông tin là một biến.
@@docs
- MDN: Những bước đầu với JavaScript | https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting
- javascript.info: Biến | https://javascript.info/variables

@@lesson js-xin-chao | Xin chào, console | easy | 3
@@theory
Chương trình cần một nơi để "nói chuyện" với bạn. Trong JavaScript, nơi đó là **console**, và lệnh để in ra là `console.log()`.

```js run
console.log('Tôi đang học JavaScript')
console.log(2 + 3)
console.log('Tổng là', 2 + 3)
```

Ba điều cần nhớ:

- Chữ phải nằm trong dấu nháy `'...'` hoặc `"..."`. Đó gọi là **chuỗi** (string).
- Số thì không cần nháy. `2 + 3` được tính ra `5` rồi mới in.
- Muốn in nhiều thứ trên một dòng, ngăn cách chúng bằng dấu phẩy.

Dòng bắt đầu bằng `//` là **ghi chú**. Máy bỏ qua nó, chỉ con người đọc.
@@task
In ra console đúng **hai dòng**:

1. `Xin chào JavaScript`
2. Kết quả của phép tính `12 * 12` (để máy tự tính)
@@starter
// Viết code của bạn ở dưới dòng này

@@solution
console.log('Xin chào JavaScript')
console.log(12 * 12)
@@tests
test('Dòng 1 là lời chào', () => { expect(logs[0], 'dòng 1').toBe('Xin chào JavaScript') })
test('Dòng 2 là kết quả 12 * 12', () => { expect(logs[1], 'dòng 2').toBe('144') })
test('Để máy tự tính, không gõ sẵn 144', () => { expect(source.includes('144'), 'code có chứa số 144').toBe(false) })
@@hints
- Mỗi lần gọi console.log() in ra một dòng, nên bạn cần gọi hai lần.
- Lời chào là chuỗi nên cần dấu nháy. Phép tính thì không, nếu có nháy máy sẽ in nguyên chữ 12 * 12.

@@lesson js-bien | Biến: let và const | easy | 4
@@theory
**Biến** là một cái tên gắn cho một giá trị, để bạn dùng lại sau này.

```js run
const ten = 'Lan'
let diem = 5
diem = diem + 2
console.log(ten, diem)
```

- `const`: gắn một lần, không gán lại được. **Hãy dùng `const` làm mặc định.**
- `let`: gán lại được. Dùng khi giá trị thật sự cần thay đổi, như điểm số hay bộ đếm.
- `var`: cách viết cũ, phạm vi hoạt động dễ gây nhầm. Bạn sẽ gặp trong code cũ, nhưng đừng viết mới.

Dấu `=` nghĩa là "gán giá trị bên phải cho tên bên trái", không phải "bằng nhau" như trong toán. Vì vậy `diem = diem + 2` hoàn toàn hợp lý: lấy giá trị cũ, cộng 2, cất lại.

Vài cách viết tắt: `diem += 2`, `diem -= 1`, `diem++` (tăng 1).
@@task
Bạn có một ví tiền. Hãy:

1. Tạo hằng `chuVi` với giá trị `'Minh'`
2. Tạo biến `soDu` ban đầu là `100`
3. Cộng thêm `50` vào `soDu` (lương về)
4. Trừ `30` khỏi `soDu` (đi ăn)
@@starter
// 1. chuVi

// 2. soDu

// 3 và 4. thay đổi soDu

@@solution
const chuVi = 'Minh'
let soDu = 100
soDu += 50
soDu -= 30
@@tests
test("chuVi là 'Minh'", () => { expect(chuVi).toBe('Minh') })
test('soDu cuối cùng là 120', () => { expect(soDu).toBe(120) })
test('chuVi khai báo bằng const', () => { expect(/const\s+chuVi/.test(source), 'dùng const cho chuVi').toBe(true) })
test('soDu được thay đổi, không gán thẳng 120', () => { expect(source.includes('120'), 'code có chứa số 120').toBe(false) })
@@hints
- soDu sẽ thay đổi nên phải khai báo bằng let.
- Ở bước 3 và 4 đừng viết lại chữ let. Chỉ khai báo một lần, sau đó gán: soDu = soDu + 50

@@lesson js-kieu | Kiểu dữ liệu và typeof | easy | 5
@@theory
Mỗi giá trị có một **kiểu**. Kiểu quyết định bạn làm được gì với nó.

| Kiểu | Ví dụ |
|---|---|
| `string` | `'xin chào'` |
| `number` | `42`, `3.14` |
| `boolean` | `true`, `false` |
| `undefined` | chưa được gán giá trị |
| `null` | cố ý để trống |
| `object` | `{ ten: 'An' }`, `[1, 2]` |

Toán tử `typeof` cho biết kiểu của một giá trị. Cẩn thận khi trộn chuỗi với số:

```js run
console.log(typeof 'hello', typeof 42)
console.log('5' + 1)
console.log(Number('5') + 1)
console.log(Number('abc'))
```

Dấu `+` gặp chuỗi sẽ **nối chữ**, nên `'5' + 1` ra `'51'`. Dữ liệu người dùng gõ vào luôn là chuỗi, vì vậy hãy đổi sang số bằng `Number()` trước khi tính. Nếu không đổi được, kết quả là `NaN` ("không phải số").
@@task
Người dùng nhập giá và số lượng qua ô nhập liệu, nên cả hai đều là **chuỗi**.

- Tạo `tong` là tổng tiền dạng **số**: giá nhân số lượng, cộng `phiShip`
- Tạo `kieuCuaTong` chứa kiểu của `tong` (dùng `typeof`)
@@starter
const gia = '25000'
const soLuong = '3'
const phiShip = '15000'

const tong = gia * soLuong + phiShip
const kieuCuaTong = ''
@@solution
const gia = '25000'
const soLuong = '3'
const phiShip = '15000'

const tong = Number(gia) * Number(soLuong) + Number(phiShip)
const kieuCuaTong = typeof tong
@@tests
test('tong là số 90000', () => { expect(tong).toBe(90000) })
test("kieuCuaTong là 'number'", () => { expect(kieuCuaTong).toBe('number') })
test('Có dùng typeof', () => { expect(source.includes('typeof'), 'code có dùng typeof').toBe(true) })
@@hints
- Chạy thử code ban đầu và in tong ra. Phép nhân tự đổi sang số, nhưng phép cộng thì nối chuỗi.
- Bọc phiShip bằng Number(phiShip) trước khi cộng.

@@lesson js-template | Ghép chuỗi bằng template literal | easy | 4
@@theory
Nối chuỗi bằng `+` nhanh chóng trở nên khó đọc. **Template literal** dùng dấu huyền `` ` `` (phím bên trái số 1) và chèn giá trị bằng `${...}`:

```js run
const ten = 'Hoa'
const tuoi = 20
console.log('Chào ' + ten + ', sang năm bạn ' + (tuoi + 1) + ' tuổi')
console.log(`Chào ${ten}, sang năm bạn ${tuoi + 1} tuổi`)
```

Bên trong `${}` là một biểu thức bất kỳ: phép tính, lời gọi hàm, toán tử điều kiện.

Template literal cũng cho phép xuống dòng thoải mái mà không cần `\n`.
@@task
Dùng template literal tạo biến `hoaDon` có nội dung:

`Cà phê sữa x2 = 58000đ`

Các phần tên món, số lượng và thành tiền phải lấy từ biến có sẵn.
@@starter
const mon = 'Cà phê sữa'
const soLuong = 2
const donGia = 29000

const hoaDon = ''
@@solution
const mon = 'Cà phê sữa'
const soLuong = 2
const donGia = 29000

const hoaDon = `${mon} x${soLuong} = ${soLuong * donGia}đ`
@@tests
test('hoaDon đúng nội dung', () => { expect(hoaDon).toBe('Cà phê sữa x2 = 58000đ') })
test('Dùng ${} để chèn giá trị', () => { expect((source.match(/\$\{/g) || []).length, 'số lần dùng ${}').toBeGreaterThanOrEqual(3) })
@@hints
- Dùng dấu huyền ` chứ không phải dấu nháy đơn, nếu không ${} sẽ in ra nguyên chữ.
- Thành tiền tính ngay trong chuỗi được: ${soLuong * donGia}

@@quiz js-1-quiz | Ôn tập: Làm quen
? Đoạn code này in ra gì?
```js
console.log('2' + 2)
```
- 4
+ 22
- NaN
- Báo lỗi
> Dấu + gặp chuỗi thì nối chữ, nên số 2 được đổi thành '2' rồi ghép lại.
? Khi nào nên dùng let thay cho const?
- Luôn dùng let cho chắc
- Khi giá trị là chuỗi
+ Khi biến cần được gán lại
- Khi biến nằm trong hàm
> Mặc định dùng const. Chỉ đổi sang let khi bạn thật sự gán lại giá trị.
? typeof null trả về gì?
- 'null'
- 'undefined'
+ 'object'
- 'boolean'
> Đây là một lỗi từ phiên bản đầu của JavaScript, được giữ lại để không làm hỏng web cũ. Muốn kiểm tra null, hãy so sánh === null.
? Giá trị của Number('12px') là gì?
- 12
+ NaN
- '12'
- 0
> Number() đòi cả chuỗi phải là số hợp lệ. Muốn lấy phần số ở đầu, dùng parseInt('12px').
