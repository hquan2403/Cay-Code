@@unit js-4 | js | Nền tảng | Hàm | js
@@summary
Đóng gói code thành những khối có tên, dùng lại được. Hàm trong JavaScript còn truyền đi được như một giá trị.
@@goals
- Viết hàm bằng function và arrow function
- Dùng tham số mặc định và tham số rest
- Truyền hàm vào hàm khác (callback)
- Hiểu closure: hàm nhớ được biến xung quanh nó
@@guide
- Một hàm nên làm một việc. Nếu khó đặt tên cho hàm, có lẽ nó đang ôm nhiều việc.
- Phân biệt in ra và trả về: console.log chỉ để nhìn, return mới đưa giá trị ra ngoài để dùng tiếp.
- Closure là khái niệm khó nhất chương. Đọc lại hai ba lần là bình thường.
@@project
Viết bộ hàm chuyển đổi đơn vị: độ C sang độ F, kilômét sang dặm, và một hàm nhận tên phép đổi để chọn đúng công thức.
@@docs
- MDN: Hàm | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions
- javascript.info: Closure | https://javascript.info/closure

@@lesson js-arrow | Hàm và arrow function | easy | 5
@@theory
Ba cách viết cùng một hàm:

```js run
function cong(a, b) {
  return a + b
}
const cong2 = (a, b) => {
  return a + b
}
const cong3 = (a, b) => a + b

console.log(cong(1, 2), cong2(1, 2), cong3(1, 2))
```

Cách cuối là **arrow function** rút gọn: thân chỉ có một biểu thức thì bỏ được `{}` và `return`.

Tham số có thể có **giá trị mặc định**, dùng khi người gọi bỏ trống:

```js run
const chao = (ten = 'bạn') => `Chào ${ten}!`
console.log(chao(), chao('Mai'))
```

Muốn arrow function trả về object, bọc nó trong ngoặc tròn: `() => ({ a: 1 })`. Nếu không, `{` bị hiểu là mở đầu thân hàm.
@@task
Viết arrow function `tinhThue(gia, thueSuat)` trả về giá sau thuế, làm tròn bằng `Math.round`. Nếu không truyền `thueSuat`, dùng `0.1`.

Ví dụ: `tinhThue(100000)` là `110000`.
@@starter
const tinhThue = (gia, thueSuat) => gia

console.log(tinhThue(100000))
@@solution
const tinhThue = (gia, thueSuat = 0.1) => Math.round(gia * (1 + thueSuat))

console.log(tinhThue(100000))
@@tests
test('Mặc định 10%', () => { expect(tinhThue(100000)).toBe(110000) })
test('Thuế 8%', () => { expect(tinhThue(50000, 0.08)).toBe(54000) })
test('Thuế 0 vẫn hợp lệ', () => { expect(tinhThue(200, 0)).toBe(200) })
test('Kết quả được làm tròn', () => { expect(tinhThue(99, 0.055)).toBe(104) })
test('Là arrow function', () => { expect(source.includes('=>'), 'code có dùng =>').toBe(true) })
@@hints
- Đặt giá trị mặc định ngay trong danh sách tham số: thueSuat = 0.1
- Giá sau thuế = gia * (1 + thueSuat). Bọc cả phép tính trong Math.round().

@@lesson js-rest | Tham số rest | easy | 5
@@theory
Đôi khi bạn không biết trước người gọi truyền bao nhiêu tham số. Dấu ba chấm `...` gom phần còn lại thành một mảng:

```js run
function gioiThieu(ten, ...soThich) {
  console.log(ten, 'thích', soThich.length, 'thứ:', soThich)
}
gioiThieu('Nam', 'bóng đá', 'phở', 'nhạc')
```

`for...of` duyệt từng phần tử của mảng, gọn hơn vòng `for` với chỉ số:

```js
for (const mon of soThich) console.log(mon)
```

Chiều ngược lại, `...` khi **gọi hàm** sẽ trải mảng ra thành từng tham số: `Math.max(...[3, 9, 2])`.
@@task
Viết hàm `trungBinh(...cacSo)` nhận số lượng tham số bất kỳ và trả về trung bình cộng. Không có tham số nào thì trả về `0`.
@@starter
function trungBinh() {

}

console.log(trungBinh(8, 9, 10))
@@solution
function trungBinh(...cacSo) {
  if (cacSo.length === 0) return 0
  let tong = 0
  for (const so of cacSo) tong += so
  return tong / cacSo.length
}

console.log(trungBinh(8, 9, 10))
@@tests
test('Ba số', () => { expect(trungBinh(8, 9, 10)).toBe(9) })
test('Một số', () => { expect(trungBinh(7)).toBe(7) })
test('Không có số nào', () => { expect(trungBinh()).toBe(0) })
test('Có số âm và số lẻ', () => { expect(trungBinh(-1, 2)).toBe(0.5) })
@@hints
- Khai báo tham số là ...cacSo, bên trong hàm nó là một mảng bình thường.
- Chia cho 0 ra NaN, nên xử lý trường hợp mảng rỗng trước.

@@lesson js-callback | Callback: truyền hàm vào hàm | medium | 7
@@theory
Trong JavaScript, hàm cũng là một giá trị. Bạn cất nó vào biến, đưa nó cho hàm khác. Hàm được đưa đi như thế gọi là **callback**.

```js run
function lapLai(soLan, hanhDong) {
  for (let i = 0; i < soLan; i++) hanhDong(i)
}
lapLai(3, (i) => console.log('Lần', i))
```

Để ý: truyền `hanhDong`, **không phải** `hanhDong()`. Có ngoặc tròn là gọi hàm ngay lập tức và truyền đi kết quả của nó.

Hầu hết những thứ bạn sắp học đều dựa trên ý tưởng này: `map`, `filter`, sự kiện click, `useEffect`, middleware của Express.
@@task
Viết hàm `apDung(mang, bienDoi)`: trả về **mảng mới**, mỗi phần tử là kết quả gọi `bienDoi(phanTu, viTri)` trên phần tử tương ứng.

Tự viết bằng vòng lặp, chưa dùng `map`. Không làm thay đổi mảng gốc.
@@starter
function apDung(mang, bienDoi) {
  const ketQua = []

  return ketQua
}

console.log(apDung([1, 2, 3], (x) => x * 10))
@@solution
function apDung(mang, bienDoi) {
  const ketQua = []
  for (let i = 0; i < mang.length; i++) {
    ketQua.push(bienDoi(mang[i], i))
  }
  return ketQua
}

console.log(apDung([1, 2, 3], (x) => x * 10))
@@tests
test('Nhân 10', () => { expect(apDung([1, 2, 3], (x) => x * 10)).toEqual([10, 20, 30]) })
test('Callback nhận được vị trí', () => { expect(apDung(['a', 'b'], (x, i) => `${i}${x}`)).toEqual(['0a', '1b']) })
test('Gọi callback đúng một lần cho mỗi phần tử', () => { const f = fn(); apDung([5, 6, 7], f); expect(f, 'callback').toHaveBeenCalledTimes(3) })
test('Không đổi mảng gốc', () => { const g = [1, 2]; apDung(g, (x) => x + 1); expect(g, 'mảng gốc').toEqual([1, 2]) })
test('Tự viết, không dùng map', () => { expect(/\.map\(/.test(source), 'code có dùng map').toBe(false) })
@@hints
- Dùng vòng for với chỉ số i, vì callback cần cả phần tử lẫn vị trí.
- Trong vòng lặp: gọi bienDoi(mang[i], i) rồi push kết quả vào ketQua.

@@lesson js-closure | Closure: chiếc hộp có trí nhớ | medium | 8
@@theory
Khi một hàm được tạo bên trong hàm khác, nó **nhớ** các biến xung quanh, kể cả khi hàm ngoài đã chạy xong. Đó là **closure**.

```js run
function taoLoiChao(loi) {
  return (ten) => `${loi}, ${ten}!`
}
const chaoViet = taoLoiChao('Xin chào')
const chaoAnh = taoLoiChao('Hello')
console.log(chaoViet('An'))
console.log(chaoAnh('An'))
```

Mỗi lần gọi `taoLoiChao` tạo ra một bộ biến riêng. `chaoViet` và `chaoAnh` không ảnh hưởng tới nhau.

Closure dùng để **giấu dữ liệu**: biến nằm trong hàm ngoài, bên ngoài không chạm vào được, chỉ đổi được qua các hàm bạn cho phép.
@@task
Viết hàm `taoBoDem(batDau = 0)` trả về một object có ba hàm:

- `tang()`: tăng 1 và trả về giá trị mới
- `giam()`: giảm 1 và trả về giá trị mới
- `xem()`: trả về giá trị hiện tại

Bên ngoài không được truy cập trực tiếp vào số đếm.
@@starter
function taoBoDem(batDau = 0) {
  return {
    tang: () => {},
    giam: () => {},
    xem: () => {},
  }
}

const dem = taoBoDem()
dem.tang()
console.log(dem.xem())
@@solution
function taoBoDem(batDau = 0) {
  let giaTri = batDau
  return {
    tang: () => ++giaTri,
    giam: () => --giaTri,
    xem: () => giaTri,
  }
}

const dem = taoBoDem()
dem.tang()
console.log(dem.xem())
@@tests
test('Tăng và xem', () => { const d = taoBoDem(); d.tang(); expect(d.tang()).toBe(2); expect(d.xem()).toBe(2) })
test('Giảm', () => { const d = taoBoDem(10); expect(d.giam()).toBe(9) })
test('Hai bộ đếm độc lập', () => { const a = taoBoDem(), b = taoBoDem(5); a.tang(); expect(a.xem()).toBe(1); expect(b.xem()).toBe(5) })
test('Chỉ lộ ra ba hàm', () => { expect(Object.keys(taoBoDem()).sort()).toEqual(['giam', 'tang', 'xem']) })
@@hints
- Tạo biến let giaTri = batDau ở trong taoBoDem, phía trên return. Ba hàm bên dưới đều nhìn thấy nó.
- ++giaTri tăng rồi trả về giá trị mới. giaTri++ thì trả về giá trị cũ.

@@quiz js-4-quiz | Ôn tập: Hàm
? Hàm không có return thì trả về gì?
- null
- 0
+ undefined
- Báo lỗi
> Mọi hàm đều trả về một giá trị. Không ghi rõ thì đó là undefined.
? Cách nào truyền đúng hàm xuLy làm callback?
+ nut.onClick(xuLy)
- nut.onClick(xuLy())
- nut.onClick('xuLy')
- nut.onClick(return xuLy)
> xuLy() gọi hàm ngay và truyền kết quả. Ta cần truyền chính hàm đó để nó được gọi sau.
? Đoạn code in ra gì?
```js
const f = () => { ten: 'An' }
console.log(f())
```
- { ten: 'An' }
- 'An'
+ undefined
- Báo lỗi cú pháp
> Dấu { bị hiểu là thân hàm và ten: là một nhãn. Muốn trả về object, viết () => ({ ten: 'An' }).
? Closure là gì?
- Cách đóng một hàm lại
+ Hàm nhớ được biến ở nơi nó được tạo ra
- Hàm không có tham số
- Hàm tự gọi chính nó
> Hàm tự gọi chính nó là đệ quy. Closure là hàm đi kèm với các biến xung quanh nó.
