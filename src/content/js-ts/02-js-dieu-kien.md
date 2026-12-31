@@unit js-2 | js | Nền tảng | Toán tử và rẽ nhánh | js
@@summary
Dạy chương trình cách ra quyết định: nếu thế này thì làm thế kia.
@@goals
- So sánh giá trị an toàn với ===
- Rẽ nhánh bằng if, else và toán tử ba ngôi
- Hiểu truthy, falsy và toán tử ??
@@guide
- Trước khi gõ if, viết ra giấy các trường hợp và kết quả mong muốn của từng trường hợp.
- Kiểm tra các giá trị ở ranh giới, ví dụ đúng 5 điểm. Lỗi hay nằm ở đó.
- Trong chương này bài tập được bọc sẵn trong hàm. Bạn chỉ cần biết: return là giá trị trả về.
@@project
Viết chương trình tính tiền điện theo bậc thang: 50 số đầu một giá, 50 số tiếp theo giá cao hơn, phần còn lại giá cao nhất.
@@docs
- MDN: if...else | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/if...else
- javascript.info: Toán tử logic | https://javascript.info/logical-operators

@@lesson js-chan-le | Số chẵn, số lẻ | easy | 4
@@theory
Phép so sánh luôn cho ra `true` hoặc `false`.

```js run
console.log(5 > 3, 5 === 5, 5 !== 5)
console.log(5 == '5', 5 === '5')
console.log(17 % 5)
```

- Luôn dùng `===` và `!==`. Bản hai dấu `==` tự đổi kiểu trước khi so sánh nên hay cho kết quả bất ngờ.
- `%` là phép **chia lấy dư**. `17 % 5` là `2` vì 17 = 5 × 3 + 2.

Kết hợp điều kiện bằng `&&` (và), `||` (hoặc), `!` (phủ định).

Từ bài này, code nằm trong một **hàm**. Cứ hình dung hàm là chiếc hộp: đưa dữ liệu vào trong ngoặc tròn, `return` trả kết quả ra.
@@task
Hoàn thành hàm `laSoChan(n)`: trả về `true` nếu `n` là số chẵn, ngược lại trả về `false`.
@@starter
function laSoChan(n) {
  // n % 2 cho biết điều gì?
  return
}

console.log(laSoChan(4))
@@solution
function laSoChan(n) {
  return n % 2 === 0
}

console.log(laSoChan(4))
@@tests
test('4 là số chẵn', () => { expect(laSoChan(4)).toBe(true) })
test('7 không phải số chẵn', () => { expect(laSoChan(7)).toBe(false) })
test('0 là số chẵn', () => { expect(laSoChan(0)).toBe(true) })
test('Số âm cũng đúng', () => { expect(laSoChan(-3)).toBe(false); expect(laSoChan(-8)).toBe(true) })
@@hints
- Số chẵn là số chia 2 dư 0.
- Phép so sánh đã cho ra true hoặc false, nên bạn return thẳng nó, không cần if.

@@lesson js-xep-loai | Xếp loại học lực | easy | 5
@@theory
`if` chạy khối lệnh khi điều kiện đúng. `else if` và `else` xử lý các trường hợp còn lại.

```js run
const nhietDo = 31
if (nhietDo >= 35) {
  console.log('Nóng gắt')
} else if (nhietDo >= 28) {
  console.log('Nóng')
} else {
  console.log('Dễ chịu')
}
```

Máy kiểm tra **từ trên xuống** và dừng ở nhánh đúng đầu tiên. Vì thế ở nhánh thứ hai, ta đã biết chắc nhiệt độ dưới 35, không cần viết lại điều kiện đó.

Trong hàm, `return` kết thúc hàm ngay. Nhờ vậy bạn có thể bỏ `else`:

```js
if (tuoi < 0) return 'Không hợp lệ'
if (tuoi < 18) return 'Trẻ em'
return 'Người lớn'
```
@@task
Viết hàm `xepLoai(diem)`:

- Nhỏ hơn 0 hoặc lớn hơn 10: `'Không hợp lệ'`
- Từ 8 trở lên: `'Giỏi'`
- Từ 6.5 đến dưới 8: `'Khá'`
- Từ 5 đến dưới 6.5: `'Trung bình'`
- Còn lại: `'Yếu'`
@@starter
function xepLoai(diem) {

}

console.log(xepLoai(7))
@@solution
function xepLoai(diem) {
  if (diem < 0 || diem > 10) return 'Không hợp lệ'
  if (diem >= 8) return 'Giỏi'
  if (diem >= 6.5) return 'Khá'
  if (diem >= 5) return 'Trung bình'
  return 'Yếu'
}

console.log(xepLoai(7))
@@tests
test('Các trường hợp thường gặp', () => { expect(xepLoai(9)).toBe('Giỏi'); expect(xepLoai(7)).toBe('Khá'); expect(xepLoai(5.5)).toBe('Trung bình'); expect(xepLoai(3)).toBe('Yếu') })
test('Giá trị ở ranh giới', () => { expect(xepLoai(8)).toBe('Giỏi'); expect(xepLoai(6.5)).toBe('Khá'); expect(xepLoai(5)).toBe('Trung bình') })
test('0 và 10 vẫn hợp lệ', () => { expect(xepLoai(0)).toBe('Yếu'); expect(xepLoai(10)).toBe('Giỏi') })
test('Điểm không hợp lệ', () => { expect(xepLoai(-1)).toBe('Không hợp lệ'); expect(xepLoai(11)).toBe('Không hợp lệ') })
@@hints
- Xử lý trường hợp không hợp lệ trước tiên, rồi đi từ điểm cao xuống thấp.
- "Từ 8 trở lên" là >= 8, không phải > 8.

@@lesson js-ba-ngoi | Toán tử ba ngôi | easy | 4
@@theory
Khi chỉ cần chọn một trong hai giá trị, `if/else` hơi dài. **Toán tử ba ngôi** gọn hơn:

```js run
const gio = 9
const loiChao = gio < 12 ? 'Chào buổi sáng' : 'Chào buổi chiều'
console.log(loiChao)
```

Đọc là: *điều kiện* **?** *giá trị nếu đúng* **:** *giá trị nếu sai*.

Bạn sẽ dùng nó liên tục trong React. Nhưng đừng lồng nhiều tầng ba ngôi vào nhau, lúc đó `if` dễ đọc hơn.
@@task
Viết hàm `giaVe(tuoi, laThanhVien)`:

- Dưới 12 tuổi: giá gốc là `40000`, còn lại là `80000`
- Nếu `laThanhVien` là `true`, giảm 10% trên giá gốc

Trả về số tiền phải trả.
@@starter
function giaVe(tuoi, laThanhVien) {
  const giaGoc = 80000
  return giaGoc
}

console.log(giaVe(10, true))
@@solution
function giaVe(tuoi, laThanhVien) {
  const giaGoc = tuoi < 12 ? 40000 : 80000
  return laThanhVien ? giaGoc * 0.9 : giaGoc
}

console.log(giaVe(10, true))
@@tests
test('Trẻ em, không phải thành viên', () => { expect(giaVe(8, false)).toBe(40000) })
test('Người lớn, không phải thành viên', () => { expect(giaVe(30, false)).toBe(80000) })
test('Thành viên được giảm 10%', () => { expect(giaVe(8, true)).toBe(36000); expect(giaVe(30, true)).toBe(72000) })
test('Đúng 12 tuổi tính giá người lớn', () => { expect(giaVe(12, false)).toBe(80000) })
@@hints
- Chia thành hai bước: tính giaGoc trước, rồi mới xét giảm giá.
- Giảm 10% tức là còn 90%: nhân với 0.9

@@lesson js-truthy | Truthy, falsy và ?? | medium | 6
@@theory
Trong `if`, giá trị nào cũng được đổi sang đúng hoặc sai. Các giá trị bị coi là **sai** (falsy) là:

`false`, `0`, `''`, `null`, `undefined`, `NaN`

Tất cả còn lại là **truthy**, kể cả `'0'`, `[]` và `{}`.

Hai toán tử hay dùng để đặt giá trị mặc định:

```js run
const soLuong = 0
console.log(soLuong || 10)
console.log(soLuong ?? 10)
```

- `a || b`: lấy `b` khi `a` là **falsy**. Ở đây số 0 bị coi là "không có", thường là một lỗi.
- `a ?? b`: chỉ lấy `b` khi `a` là `null` hoặc `undefined`. An toàn hơn khi `0` hay `''` là giá trị hợp lệ.
@@task
Viết hàm `caiDat(amLuong, ten)` trả về chuỗi `'<tên>: <âm lượng>'`:

- `amLuong` bị thiếu (`null` hoặc `undefined`) thì dùng `50`. Âm lượng `0` là **hợp lệ** (tắt tiếng).
- `ten` bị thiếu hoặc là chuỗi rỗng thì dùng `'Khách'`.
@@starter
function caiDat(amLuong, ten) {
  const a = amLuong || 50
  const t = ten || 'Khách'
  return `${t}: ${a}`
}

console.log(caiDat(0, 'An'))
@@solution
function caiDat(amLuong, ten) {
  const a = amLuong ?? 50
  const t = ten || 'Khách'
  return `${t}: ${a}`
}

console.log(caiDat(0, 'An'))
@@tests
test('Đủ dữ liệu', () => { expect(caiDat(80, 'An')).toBe('An: 80') })
test('Âm lượng 0 được giữ nguyên', () => { expect(caiDat(0, 'An')).toBe('An: 0') })
test('Thiếu âm lượng thì dùng 50', () => { expect(caiDat(undefined, 'An')).toBe('An: 50'); expect(caiDat(null, 'An')).toBe('An: 50') })
test('Tên rỗng hoặc thiếu thì là Khách', () => { expect(caiDat(10, '')).toBe('Khách: 10'); expect(caiDat(10)).toBe('Khách: 10') })
@@hints
- Chỉ một trong hai dòng bị sai. Dòng nào đang hiểu nhầm số 0?
- Tên rỗng cũng cần thay bằng Khách, nên || đúng với tên. Với âm lượng, hãy đổi sang ??

@@quiz js-2-quiz | Ôn tập: Rẽ nhánh
? Giá trị nào dưới đây là truthy?
- 0
- ''
+ []
- NaN
> Mảng rỗng vẫn là một object, mà object luôn truthy. Muốn biết mảng có rỗng không, kiểm tra .length.
? 0 ?? 5 cho ra gì?
+ 0
- 5
- null
- NaN
> ?? chỉ thay thế null và undefined. Số 0 được giữ lại.
? Vì sao nên dùng === thay cho ==?
- Chạy nhanh hơn nhiều
+ Không tự đổi kiểu nên kết quả dễ đoán
- == đã bị xóa khỏi JavaScript
- === so sánh được cả nội dung object
> == đổi kiểu ngầm: '' == 0 là true. === so sánh cả giá trị lẫn kiểu.
? Đoạn code in ra gì?
```js
const x = 7
if (x > 5) console.log('A')
else if (x > 6) console.log('B')
else console.log('C')
```
+ A
- B
- A và B
- C
> Máy dừng ở nhánh đúng đầu tiên. Nhánh B không bao giờ chạy được vì mọi số lớn hơn 6 đều đã lớn hơn 5.
