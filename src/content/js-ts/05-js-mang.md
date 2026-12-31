@@unit js-5 | js | Làm chủ dữ liệu | Mảng | js
@@summary
Danh sách sản phẩm, tin nhắn, người dùng: phần lớn dữ liệu bạn xử lý là mảng. Chương này được dùng lại nhiều nhất khi sang React.
@@goals
- Thêm, xóa, tìm phần tử trong mảng
- Biến đổi dữ liệu bằng map, filter, reduce
- Sắp xếp mà không làm hỏng mảng gốc
@@guide
- Với mỗi hàm, tự hỏi hai điều: nó trả về gì, và nó có đổi mảng gốc không.
- Nối các hàm thành chuỗi: filter trước để giảm số phần tử, rồi map.
- reduce khó hơn hai hàm kia. Nếu rối, viết bằng for...of trước rồi chuyển sang.
@@project
Tạo mảng 10 bộ phim có tên, năm, điểm. In ra 3 phim điểm cao nhất sau năm 2015, theo dạng "1. Tên (năm)".
@@docs
- MDN: Array | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array
- javascript.info: Các hàm của mảng | https://javascript.info/array-methods

@@lesson js-mang-co-ban | Hàng đợi quán phở | easy | 5
@@theory
Mảng đánh số từ **0**. Phần tử đầu là `ds[0]`, phần tử cuối là `ds.at(-1)`.

```js run
const ds = ['An', 'Bình']
ds.push('Chi')
ds.unshift('Dũng')
console.log(ds)
console.log(ds.shift(), ds.pop(), ds)
console.log(ds.includes('An'), ds.indexOf('Bình'))
```

| Hàm | Tác dụng |
|---|---|
| `push` / `pop` | thêm / lấy ra ở **cuối** |
| `unshift` / `shift` | thêm / lấy ra ở **đầu** |
| `slice(a, b)` | sao chép đoạn từ a đến trước b |
| `splice(i, n)` | xóa n phần tử tại vị trí i, đổi mảng gốc |
@@task
Viết hàm `phucVu(hangDoi, khachMoi)`:

1. Lấy người **đầu hàng** ra để phục vụ
2. Cho `khachMoi` vào **cuối hàng**
3. Trả về tên người vừa được phục vụ

Hàm này được phép thay đổi `hangDoi`.
@@starter
function phucVu(hangDoi, khachMoi) {

}

const hang = ['An', 'Bình']
console.log(phucVu(hang, 'Chi'), hang)
@@solution
function phucVu(hangDoi, khachMoi) {
  const khach = hangDoi.shift()
  hangDoi.push(khachMoi)
  return khach
}

const hang = ['An', 'Bình']
console.log(phucVu(hang, 'Chi'), hang)
@@tests
test('Trả về người đầu hàng', () => { expect(phucVu(['An', 'Bình'], 'Chi')).toBe('An') })
test('Khách mới đứng cuối', () => { const h = ['An', 'Bình']; phucVu(h, 'Chi'); expect(h, 'hàng đợi').toEqual(['Bình', 'Chi']) })
test('Hàng có một người', () => { const h = ['An']; phucVu(h, 'Em'); expect(h, 'hàng đợi').toEqual(['Em']) })
@@hints
- shift() vừa xóa phần tử đầu, vừa trả về nó.
- Cất kết quả của shift() vào biến, vì bạn còn phải push rồi mới return.

@@lesson js-map | map: biến đổi từng phần tử | easy | 5
@@theory
`map` tạo mảng mới cùng độ dài, mỗi phần tử là kết quả của hàm bạn đưa vào. Đây chính là hàm `apDung` bạn đã tự viết.

```js run
const gia = [10, 20, 30]
console.log(gia.map((g) => g * 2))

const sp = [{ ten: 'Bút', gia: 5 }, { ten: 'Vở', gia: 12 }]
console.log(sp.map((s) => s.ten))
```

Mảng gốc không đổi. Nếu bạn chỉ muốn làm gì đó với từng phần tử mà không cần mảng mới, dùng `for...of`.
@@task
Viết hàm `nhanGia(sanPham)` nhận mảng object `{ ten, gia }`, trả về mảng chuỗi dạng `'Bút: 5000đ'`.
@@starter
function nhanGia(sanPham) {

}

console.log(nhanGia([{ ten: 'Bút', gia: 5000 }]))
@@solution
function nhanGia(sanPham) {
  return sanPham.map((s) => `${s.ten}: ${s.gia}đ`)
}

console.log(nhanGia([{ ten: 'Bút', gia: 5000 }]))
@@tests
test('Hai sản phẩm', () => { expect(nhanGia([{ ten: 'Bút', gia: 5000 }, { ten: 'Vở', gia: 12000 }])).toEqual(['Bút: 5000đ', 'Vở: 12000đ']) })
test('Mảng rỗng', () => { expect(nhanGia([])).toEqual([]) })
@@hints
- Nhớ return kết quả của map.
- Trong callback, truy cập thuộc tính bằng dấu chấm: s.ten, s.gia

@@lesson js-filter | filter và find | easy | 5
@@theory
- `filter`: giữ lại **mọi** phần tử khiến hàm trả về `true`. Luôn trả về mảng.
- `find`: trả về phần tử **đầu tiên** khớp, hoặc `undefined`.
- `some` / `every`: có ít nhất một / tất cả đều khớp? Trả về `true` hoặc `false`.

```js run
const diem = [4, 9, 6, 10]
console.log(diem.filter((d) => d >= 5))
console.log(diem.find((d) => d > 8))
console.log(diem.some((d) => d === 10), diem.every((d) => d >= 5))
```

Nối chuỗi các hàm để đọc như một câu: lọc ra học sinh đậu, rồi lấy tên.
@@task
Viết hàm `tenConHang(sanPham, giaToiDa)`: từ mảng `{ ten, gia, ton }`, trả về mảng **tên** các sản phẩm còn hàng (`ton > 0`) và có giá không vượt quá `giaToiDa`.
@@starter
function tenConHang(sanPham, giaToiDa) {

}

const kho = [
  { ten: 'Chuột', gia: 200, ton: 3 },
  { ten: 'Phím', gia: 900, ton: 1 },
  { ten: 'Tai nghe', gia: 150, ton: 0 },
]
console.log(tenConHang(kho, 500))
@@solution
function tenConHang(sanPham, giaToiDa) {
  return sanPham.filter((s) => s.ton > 0 && s.gia <= giaToiDa).map((s) => s.ten)
}

const kho = [
  { ten: 'Chuột', gia: 200, ton: 3 },
  { ten: 'Phím', gia: 900, ton: 1 },
  { ten: 'Tai nghe', gia: 150, ton: 0 },
]
console.log(tenConHang(kho, 500))
@@tests
const k = [{ ten: 'Chuột', gia: 200, ton: 3 }, { ten: 'Phím', gia: 900, ton: 1 }, { ten: 'Tai nghe', gia: 150, ton: 0 }]
test('Lọc cả giá lẫn tồn kho', () => { expect(tenConHang(k, 500)).toEqual(['Chuột']) })
test('Giá bằng đúng mức tối đa vẫn lấy', () => { expect(tenConHang(k, 900)).toEqual(['Chuột', 'Phím']) })
test('Không có sản phẩm nào', () => { expect(tenConHang(k, 10)).toEqual([]) })
@@hints
- Hai điều kiện cùng phải đúng: nối bằng &&
- filter trả về mảng sản phẩm. Nối thêm .map() để lấy tên.

@@lesson js-reduce | reduce: gom về một giá trị | medium | 7
@@theory
`reduce` đi qua từng phần tử và mang theo một **giá trị tích lũy**:

```js run
const tong = [5, 10, 20].reduce((tich, x) => {
  console.log(`đang có ${tich}, gặp ${x}`)
  return tich + x
}, 0)
console.log(tong)
```

- Tham số đầu là hàm nhận `(giá trị tích lũy, phần tử hiện tại)` và **trả về giá trị tích lũy mới**
- Tham số sau (`0`) là giá trị khởi đầu. Luôn ghi nó ra, nếu không mảng rỗng sẽ gây lỗi.

Giá trị tích lũy không nhất thiết là số. Nó có thể là object, mảng, chuỗi.
@@task
Viết hàm `tongGioHang(gio)` với `gio` là mảng `{ gia, soLuong }`. Trả về tổng tiền. Nếu tổng từ `500000` trở lên thì giảm 5%.
@@starter
function tongGioHang(gio) {
  const tong = 0
  return tong
}

console.log(tongGioHang([{ gia: 100000, soLuong: 2 }]))
@@solution
function tongGioHang(gio) {
  const tong = gio.reduce((t, sp) => t + sp.gia * sp.soLuong, 0)
  return tong >= 500000 ? tong * 0.95 : tong
}

console.log(tongGioHang([{ gia: 100000, soLuong: 2 }]))
@@tests
test('Hai món', () => { expect(tongGioHang([{ gia: 100000, soLuong: 2 }, { gia: 50000, soLuong: 1 }])).toBe(250000) })
test('Đúng 500000 thì được giảm', () => { expect(tongGioHang([{ gia: 250000, soLuong: 2 }])).toBe(475000) })
test('Giỏ rỗng', () => { expect(tongGioHang([])).toBe(0) })
@@hints
- Mỗi vòng cộng thêm gia * soLuong vào giá trị tích lũy.
- Đừng quên số 0 ở cuối reduce, nó giúp giỏ rỗng trả về 0.

@@lesson js-sort | Sắp xếp không phá mảng gốc | medium | 7
@@theory
`sort` có hai cái bẫy:

```js run
const so = [10, 9, 1]
console.log(so.sort())
const goc = [3, 1, 2]
const moi = goc.toSorted((a, b) => a - b)
console.log(goc, moi)
```

1. Mặc định `sort()` so sánh theo **chữ**, nên `10` đứng trước `9`. Với số, phải truyền hàm so sánh.
2. `sort()` **thay đổi mảng gốc**. `toSorted()` trả về mảng mới, an toàn hơn. Cách cũ tương đương là `[...goc].sort()`.

Hàm so sánh `(a, b)` trả về số âm thì `a` đứng trước, số dương thì `b` đứng trước. Vì thế `a - b` là tăng dần, `b - a` là giảm dần. Với chuỗi tiếng Việt, dùng `a.localeCompare(b, 'vi')`.
@@task
Viết hàm `bangXepHang(nguoiChoi)` với mảng `{ ten, diem }`:

- Sắp xếp điểm **giảm dần**, bằng điểm thì xếp tên theo bảng chữ cái
- Trả về mảng tên của tối đa **3** người đứng đầu
- Không làm thay đổi mảng gốc
@@starter
function bangXepHang(nguoiChoi) {

}

console.log(bangXepHang([
  { ten: 'Cường', diem: 50 },
  { ten: 'An', diem: 90 },
  { ten: 'Bình', diem: 50 },
]))
@@solution
function bangXepHang(nguoiChoi) {
  return nguoiChoi
    .toSorted((a, b) => b.diem - a.diem || a.ten.localeCompare(b.ten, 'vi'))
    .slice(0, 3)
    .map((n) => n.ten)
}

console.log(bangXepHang([
  { ten: 'Cường', diem: 50 },
  { ten: 'An', diem: 90 },
  { ten: 'Bình', diem: 50 },
]))
@@tests
const ds = [{ ten: 'Cường', diem: 50 }, { ten: 'An', diem: 90 }, { ten: 'Bình', diem: 50 }, { ten: 'Dũng', diem: 100 }]
test('Lấy 3 người điểm cao nhất', () => { expect(bangXepHang(ds)).toEqual(['Dũng', 'An', 'Bình']) })
test('Ít hơn 3 người', () => { expect(bangXepHang(ds.slice(0, 2))).toEqual(['An', 'Cường']) })
test('Không đổi mảng gốc', () => { const g = ds.map((x) => x.ten); bangXepHang(ds); expect(ds.map((x) => x.ten), 'thứ tự mảng gốc').toEqual(g) })
@@hints
- Khi điểm bằng nhau, b.diem - a.diem là 0, mà 0 là falsy. Tận dụng điều đó với ||
- Thứ tự các bước: toSorted, slice(0, 3), map lấy tên.

@@quiz js-5-quiz | Ôn tập: Mảng
? Hàm nào thay đổi mảng gốc?
- map
- filter
+ sort
- slice
> sort, push, pop, shift, unshift, splice, reverse đều đổi mảng gốc. toSorted và toReversed là bản an toàn.
? [1, 2, 3].find(x => x > 5) trả về gì?
- []
- null
+ undefined
- false
> find trả về undefined khi không thấy. filter thì trả về mảng rỗng.
? Kết quả của đoạn code?
```js
[1, 2, 3].map((x) => { x * 2 })
```
- [2, 4, 6]
+ [undefined, undefined, undefined]
- [1, 2, 3]
- Báo lỗi
> Có ngoặc nhọn thì phải viết return. Bỏ ngoặc nhọn đi: x => x * 2.
? Muốn biết có ít nhất một đơn hàng chưa thanh toán, dùng hàm nào hợp nhất?
- map
- reduce
- every
+ some
> some dừng ngay khi gặp phần tử đầu tiên khớp và trả về true hoặc false.
