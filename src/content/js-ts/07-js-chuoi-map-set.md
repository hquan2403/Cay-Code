@@unit js-7 | js | Làm chủ dữ liệu | Chuỗi, Map, Set và Regex | js
@@summary
Xử lý văn bản và chọn đúng cấu trúc dữ liệu cho từng việc.
@@goals
- Cắt, ghép, tìm kiếm trong chuỗi
- Đếm và gom nhóm với Map
- Loại phần tử trùng với Set
- Kiểm tra định dạng bằng biểu thức chính quy
@@guide
- Chuỗi không thể sửa trực tiếp. Mọi hàm của chuỗi đều trả về chuỗi mới, nhớ gán lại.
- Regex không cần học thuộc. Biết đọc, biết thử trên regex101.com là đủ dùng.
@@project
Dán một đoạn văn dài, in ra 5 từ xuất hiện nhiều nhất cùng số lần của chúng.
@@docs
- MDN: String | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String
- MDN: Map | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map
- Thử regex trực tuyến | https://regex101.com

@@lesson js-palindrome | Chuỗi đối xứng | easy | 6
@@theory
Những hàm chuỗi dùng hằng ngày:

```js run
const s = '  Học JavaScript  '
console.log(s.trim().toLowerCase())
console.log('a,b,c'.split(','))
console.log(['x', 'y'].join('-'))
console.log('banana'.replaceAll('a', 'o'))
console.log('ảnh.png'.endsWith('.png'), 'hello'.slice(1, 3))
```

Muốn dùng hàm của mảng trên chuỗi, tách nó ra trước: `[...'abc']` cho `['a', 'b', 'c']`.
@@task
Chuỗi **đối xứng** đọc xuôi hay ngược đều như nhau. Viết hàm `doiXung(s)` trả về `true` hoặc `false`, bỏ qua dấu cách và chữ hoa, chữ thường.

Ví dụ: `doiXung('Never odd or even')` là `true`.
@@starter
function doiXung(s) {

}

console.log(doiXung('Never odd or even'))
@@solution
function doiXung(s) {
  const sach = s.toLowerCase().replaceAll(' ', '')
  return sach === [...sach].reverse().join('')
}

console.log(doiXung('Never odd or even'))
@@tests
test('level', () => { expect(doiXung('level')).toBe(true) })
test('Bỏ qua dấu cách và hoa thường', () => { expect(doiXung('Never odd or even')).toBe(true) })
test('Không đối xứng', () => { expect(doiXung('hello')).toBe(false) })
test('Chuỗi rỗng và một ký tự', () => { expect(doiXung('')).toBe(true); expect(doiXung('a')).toBe(true) })
@@hints
- Làm sạch chuỗi trước: chữ thường, bỏ dấu cách.
- Đảo ngược chuỗi: tách thành mảng, reverse(), rồi join('').

@@lesson js-map-dem | Đếm từ với Map | medium | 7
@@theory
`Map` lưu cặp khóa và giá trị như object, nhưng khóa là **bất kỳ kiểu gì**, nhớ đúng thứ tự thêm vào và có sẵn `size`.

```js run
const m = new Map()
m.set('táo', 3).set('cam', 1)
console.log(m.get('táo'), m.has('lê'), m.size)
m.set('táo', m.get('táo') + 1)
for (const [ten, sl] of m) console.log(ten, sl)
```

Mẫu đếm kinh điển: lấy giá trị cũ, chưa có thì là 0, cộng 1 rồi cất lại.

```js
dem.set(x, (dem.get(x) ?? 0) + 1)
```

Dùng object cho dữ liệu có các trường cố định. Dùng Map khi khóa thay đổi liên tục hoặc không biết trước.
@@task
Viết hàm `demTu(cau)` trả về một `Map` từ mỗi từ (chữ thường) sang số lần xuất hiện. Các từ cách nhau bởi một hoặc nhiều dấu cách. Chuỗi rỗng cho Map rỗng.
@@starter
function demTu(cau) {
  const dem = new Map()

  return dem
}

console.log(demTu('học học nữa Học mãi'))
@@solution
function demTu(cau) {
  const dem = new Map()
  for (const tu of cau.toLowerCase().split(' ')) {
    if (tu === '') continue
    dem.set(tu, (dem.get(tu) ?? 0) + 1)
  }
  return dem
}

console.log(demTu('học học nữa Học mãi'))
@@tests
test('Đếm đúng, không phân biệt hoa thường', () => { expect(demTu('học học nữa Học mãi')).toEqual(new Map([['học', 3], ['nữa', 1], ['mãi', 1]])) })
test('Nhiều dấu cách liền nhau', () => { expect(demTu('  a   b ')).toEqual(new Map([['a', 1], ['b', 1]])) })
test('Chuỗi rỗng', () => { expect(demTu('').size).toBe(0) })
@@hints
- split(' ') trên chuỗi có nhiều dấu cách tạo ra các phần tử rỗng ''. Bỏ qua chúng.
- Dùng mẫu đếm trong phần lý thuyết.

@@lesson js-set | Bạn chung với Set | easy | 5
@@theory
`Set` là tập hợp **không có phần tử trùng**. Tra cứu bằng `has` nhanh hơn `includes` của mảng rất nhiều khi dữ liệu lớn.

```js run
const the = ['js', 'css', 'js']
console.log([...new Set(the)])
const s = new Set([1, 2])
s.add(2).add(3)
console.log(s.has(3), s.size)
```

`[...new Set(mang)]` là cách ngắn nhất để loại phần tử trùng. Set nhận ra trùng lặp bằng cách so sánh như `===`, nên hai object có nội dung giống nhau vẫn được tính là khác.
@@task
Viết hàm `banChung(a, b)` nhận hai mảng tên, trả về mảng những tên có ở **cả hai**, không trùng lặp, theo thứ tự xuất hiện trong `a`.
@@starter
function banChung(a, b) {

}

console.log(banChung(['An', 'Bình', 'An', 'Chi'], ['Chi', 'An']))
@@solution
function banChung(a, b) {
  const tapB = new Set(b)
  return [...new Set(a)].filter((ten) => tapB.has(ten))
}

console.log(banChung(['An', 'Bình', 'An', 'Chi'], ['Chi', 'An']))
@@tests
test('Có bạn chung', () => { expect(banChung(['An', 'Bình', 'An', 'Chi'], ['Chi', 'An'])).toEqual(['An', 'Chi']) })
test('Không có bạn chung', () => { expect(banChung(['A'], ['B'])).toEqual([]) })
test('Dữ liệu lớn vẫn nhanh', () => { const a = Array.from({ length: 30000 }, (_, i) => i); const t = Date.now(); expect(banChung(a, a).length, 'số phần tử chung').toBe(30000); expect(Date.now() - t, 'thời gian chạy (ms)').toBeLessThan(200) })
@@hints
- Đổi b thành Set để tra cứu nhanh bằng has().
- Loại trùng trong a bằng [...new Set(a)] rồi filter.

@@lesson js-regex | Kiểm tra số điện thoại | medium | 7
@@theory
**Regex** mô tả hình dạng của một chuỗi. Viết giữa hai dấu gạch chéo:

```js run
console.log(/^\d{3}$/.test('123'), /^\d{3}$/.test('12a'))
console.log('Giá 250k và 90k'.match(/\d+/g))
console.log('2026-12-31'.replace(/(\d+)-(\d+)-(\d+)/, '$3/$2/$1'))
```

| Ký hiệu | Nghĩa |
|---|---|
| `^` `$` | đầu và cuối chuỗi |
| `\d` `\w` `\s` | chữ số, ký tự chữ/số, khoảng trắng |
| `[abc]` | một trong các ký tự này |
| `+` `*` `?` | từ một lần, từ không lần, có hoặc không |
| `{8}` | đúng 8 lần |
| `(...)` | nhóm lại để lấy ra |

Quên `^` và `$` là lỗi hay gặp: khi đó chỉ cần **một phần** chuỗi khớp là đã `true`.
@@task
Viết hàm `chuanHoaSdt(s)` cho số di động Việt Nam:

- Bỏ hết dấu cách, dấu chấm, dấu gạch ngang
- Đổi `+84` ở đầu thành `0`
- Hợp lệ khi: bắt đầu bằng `0`, chữ số thứ hai là `3`, `5`, `7`, `8` hoặc `9`, tổng cộng 10 chữ số
- Trả về số đã chuẩn hóa, hoặc `null` nếu không hợp lệ
@@starter
function chuanHoaSdt(s) {

}

console.log(chuanHoaSdt('+84 912.345.678'))
@@solution
function chuanHoaSdt(s) {
  const so = s.replace(/[\s.-]/g, '').replace(/^\+84/, '0')
  return /^0[35789]\d{8}$/.test(so) ? so : null
}

console.log(chuanHoaSdt('+84 912.345.678'))
@@tests
test('Số có sẵn dạng chuẩn', () => { expect(chuanHoaSdt('0912345678')).toBe('0912345678') })
test('Có +84 và dấu ngăn cách', () => { expect(chuanHoaSdt('+84 912.345.678')).toBe('0912345678'); expect(chuanHoaSdt('091-234-5678')).toBe('0912345678') })
test('Sai độ dài', () => { expect(chuanHoaSdt('091234567')).toBeNull(); expect(chuanHoaSdt('09123456789')).toBeNull() })
test('Sai đầu số', () => { expect(chuanHoaSdt('0112345678')).toBeNull() })
test('Có chữ cái', () => { expect(chuanHoaSdt('09123a5678')).toBeNull() })
@@hints
- Làm hai lần replace: một cho ký tự ngăn cách với cờ g, một cho +84 ở đầu. Dấu + trong regex phải viết là \+
- Mẫu kiểm tra: ^0, rồi [35789], rồi \d{8}, rồi $

@@quiz js-7-quiz | Ôn tập: Chuỗi, Map, Set
? new Set([1, 1, 2]).size là bao nhiêu?
- 3
+ 2
- 1
- undefined
> Set bỏ qua phần tử trùng, chỉ còn 1 và 2.
? Điều gì xảy ra?
```js
let s = 'cat'
s.toUpperCase()
console.log(s)
```
- CAT
+ cat
- Cat
- Báo lỗi
> Chuỗi không thể thay đổi. toUpperCase trả về chuỗi mới, phải gán lại: s = s.toUpperCase().
? /\d{4}/.test('abc12345') trả về gì?
+ true
- false
- '1234'
- null
> Không có ^ và $ nên chỉ cần tìm thấy 4 chữ số liền nhau ở đâu đó.
? Khi nào Map hợp hơn object?
- Khi có đúng 3 trường cố định
- Khi cần chuyển sang JSON
+ Khi khóa là object hoặc thêm xóa liên tục
- Không bao giờ
> Object hợp với dữ liệu có hình dạng cố định và chuyển sang JSON dễ dàng. Map linh hoạt hơn về khóa.
