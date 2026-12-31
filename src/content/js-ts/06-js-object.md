@@unit js-6 | js | Làm chủ dữ liệu | Object | js
@@summary
Object gom các thông tin liên quan vào một chỗ. Dữ liệu JSON từ mọi API đều có dạng này.
@@goals
- Đọc, ghi, xóa thuộc tính
- Dùng destructuring và spread để viết gọn
- Sao chép object mà không sửa nhầm bản gốc
- Đọc dữ liệu lồng nhau an toàn với ?.
@@guide
- Spread chỉ sao chép một tầng. Object lồng bên trong vẫn dùng chung với bản gốc.
- Thói quen "tạo bản mới thay vì sửa bản cũ" trong chương này là điều kiện bắt buộc để dùng React.
@@project
Mô tả một công thức nấu ăn bằng object: tên, khẩu phần, danh sách nguyên liệu. Viết hàm đổi khẩu phần từ 2 người sang n người mà không sửa công thức gốc.
@@docs
- MDN: Làm việc với object | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Working_with_objects
- javascript.info: Destructuring | https://javascript.info/destructuring-assignment

@@lesson js-obj | Hồ sơ nhân vật | easy | 5
@@theory
Object là tập hợp các cặp **khóa: giá trị**.

```js run
const nv = { ten: 'Tèo', mau: 100 }
nv.mau -= 20
nv.capDo = 2
console.log(nv.ten, nv['mau'], nv)
console.log('capDo' in nv, nv.giap)
```

- Dùng dấu chấm khi biết trước tên khóa.
- Dùng ngoặc vuông khi tên khóa nằm trong biến: `nv[khoa]`.
- Đọc khóa không tồn tại cho ra `undefined`, không báo lỗi.
- Nếu tên biến trùng tên khóa, viết tắt được: `{ ten, mau }` thay cho `{ ten: ten, mau: mau }`.
@@task
Viết hàm `capNhat(nhanVat, thuocTinh, luong)`:

- Cộng `luong` vào thuộc tính có tên là `thuocTinh`
- Nếu nhân vật chưa có thuộc tính đó, coi như đang là `0`
- Sửa trực tiếp và trả về `nhanVat`
@@starter
function capNhat(nhanVat, thuocTinh, luong) {

}

console.log(capNhat({ ten: 'Tèo', mau: 80 }, 'mau', 15))
@@solution
function capNhat(nhanVat, thuocTinh, luong) {
  nhanVat[thuocTinh] = (nhanVat[thuocTinh] ?? 0) + luong
  return nhanVat
}

console.log(capNhat({ ten: 'Tèo', mau: 80 }, 'mau', 15))
@@tests
test('Tăng máu', () => { expect(capNhat({ ten: 'Tèo', mau: 80 }, 'mau', 15)).toEqual({ ten: 'Tèo', mau: 95 }) })
test('Thuộc tính chưa có', () => { expect(capNhat({ ten: 'Tí' }, 'giap', 5)).toEqual({ ten: 'Tí', giap: 5 }) })
test('Giảm bằng số âm', () => { expect(capNhat({ mana: 10 }, 'mana', -4)).toEqual({ mana: 6 }) })
@@hints
- nhanVat.thuocTinh sẽ tìm khóa tên là "thuocTinh". Bạn cần nhanVat[thuocTinh].
- Dùng ?? 0 để xử lý thuộc tính chưa có.

@@lesson js-destructuring | Destructuring | easy | 5
@@theory
**Destructuring** lấy nhiều thuộc tính ra biến trong một dòng:

```js run
const user = { ten: 'Mai', diaChi: { tp: 'Huế' }, vaiTro: 'admin' }
const { ten, tuoi = 18, vaiTro: role } = user
const { diaChi: { tp } } = user
console.log(ten, tuoi, role, tp)

const [dau, , cuoi] = ['vàng', 'bạc', 'đồng']
console.log(dau, cuoi)
```

- `tuoi = 18`: giá trị mặc định khi thuộc tính vắng mặt
- `vaiTro: role`: lấy `vaiTro` nhưng đặt tên biến là `role`
- Với mảng thì lấy theo vị trí

Dùng được ngay trong tham số hàm. React component viết theo cách này: `function Card({ title, children })`.
@@task
Viết hàm `tomTat` nhận một object bài viết, dùng destructuring **ngay trong tham số**:

- `tieuDe`
- `tacGia`, là object có `ten`
- `luotXem`, mặc định `0`

Trả về `'<tieuDe> - <tên tác giả> (<luotXem> lượt xem)'`.
@@starter
function tomTat(baiViet) {
  return ''
}

console.log(tomTat({ tieuDe: 'Học JS', tacGia: { ten: 'Lan' }, luotXem: 99 }))
@@solution
function tomTat({ tieuDe, tacGia: { ten }, luotXem = 0 }) {
  return `${tieuDe} - ${ten} (${luotXem} lượt xem)`
}

console.log(tomTat({ tieuDe: 'Học JS', tacGia: { ten: 'Lan' }, luotXem: 99 }))
@@tests
test('Đủ dữ liệu', () => { expect(tomTat({ tieuDe: 'Học JS', tacGia: { ten: 'Lan' }, luotXem: 99 })).toBe('Học JS - Lan (99 lượt xem)') })
test('Thiếu lượt xem', () => { expect(tomTat({ tieuDe: 'Bài mới', tacGia: { ten: 'Nam' } })).toBe('Bài mới - Nam (0 lượt xem)') })
test('Destructuring trong tham số', () => { expect(/tomTat\s*(=\s*)?\(\s*\{/.test(source), 'tham số viết dạng { ... }').toBe(true) })
@@hints
- Đổi (baiViet) thành ({ tieuDe, ... })
- Lấy tên tác giả ở tầng trong: tacGia: { ten }

@@lesson js-spread | Sao chép bằng spread | medium | 6
@@theory
Gán object cho biến khác **không tạo bản sao**. Cả hai tên cùng trỏ vào một object:

```js run
const a = { x: 1 }
const b = a
b.x = 99
console.log(a.x)

const c = { ...a, x: 5, y: 2 }
console.log(a, c)
```

`{ ...a, x: 5 }` tạo object mới: chép mọi thứ từ `a`, rồi ghi đè `x`. Thứ tự quan trọng, cái viết sau thắng.

Với dữ liệu lồng nhau, chép lại **từng tầng** mà bạn muốn đổi:

```js
const moi = { ...user, diaChi: { ...user.diaChi, tp: 'Hà Nội' } }
```

Mảng cũng vậy: `[...ds, phanTuMoi]` tạo mảng mới có thêm phần tử ở cuối.
@@task
Viết hàm `doiThanhPho(user, tp)` trả về user **mới** có `diaChi.tp` được đổi, giữ nguyên mọi thứ khác. Object gốc, kể cả `diaChi` bên trong, không được thay đổi.
@@starter
function doiThanhPho(user, tp) {
  const moi = { ...user }
  moi.diaChi.tp = tp
  return moi
}

const u = { ten: 'An', diaChi: { tp: 'Huế', duong: 'Lê Lợi' } }
console.log(doiThanhPho(u, 'Vinh'))
console.log('gốc:', u)
@@solution
function doiThanhPho(user, tp) {
  return { ...user, diaChi: { ...user.diaChi, tp } }
}

const u = { ten: 'An', diaChi: { tp: 'Huế', duong: 'Lê Lợi' } }
console.log(doiThanhPho(u, 'Vinh'))
console.log('gốc:', u)
@@tests
test('Thành phố được đổi, phần khác giữ nguyên', () => { expect(doiThanhPho({ ten: 'An', diaChi: { tp: 'Huế', duong: 'Lê Lợi' } }, 'Vinh')).toEqual({ ten: 'An', diaChi: { tp: 'Vinh', duong: 'Lê Lợi' } }) })
test('Object gốc không đổi', () => { const g = { ten: 'An', diaChi: { tp: 'Huế' } }; doiThanhPho(g, 'Vinh'); expect(g, 'object gốc').toEqual({ ten: 'An', diaChi: { tp: 'Huế' } }) })
test('Trả về object mới', () => { const g = { diaChi: {} }; expect(doiThanhPho(g, 'A') === g, 'cùng một object').toBe(false) })
@@hints
- Chạy thử code ban đầu: object gốc cũng bị đổi, vì diaChi vẫn là một object dùng chung.
- Cần hai lần spread: một cho user, một cho user.diaChi.

@@lesson js-entries | Duyệt object | medium | 6
@@theory
Object không có `map`, nhưng bạn đổi nó sang mảng rồi đổi lại được:

```js run
const kho = { tao: 5, cam: 0 }
console.log(Object.keys(kho))
console.log(Object.values(kho))
console.log(Object.entries(kho))
console.log(Object.fromEntries([['tao', 1], ['le', 2]]))
```

Mẫu quen thuộc để biến đổi một object: `Object.entries` ra mảng cặp, dùng `map` / `filter`, rồi `Object.fromEntries` ghép lại.

```js
for (const [khoa, giaTri] of Object.entries(kho)) { /* ... */ }
```
@@task
Viết hàm `locKho(kho, toiThieu)`: từ object `{ tenHang: soLuong }`, trả về object mới chỉ gồm các mặt hàng có số lượng từ `toiThieu` trở lên.
@@starter
function locKho(kho, toiThieu) {

}

console.log(locKho({ tao: 5, cam: 0, le: 12 }, 5))
@@solution
function locKho(kho, toiThieu) {
  return Object.fromEntries(
    Object.entries(kho).filter(([, soLuong]) => soLuong >= toiThieu),
  )
}

console.log(locKho({ tao: 5, cam: 0, le: 12 }, 5))
@@tests
test('Giữ hàng đủ số lượng', () => { expect(locKho({ tao: 5, cam: 0, le: 12 }, 5)).toEqual({ tao: 5, le: 12 }) })
test('Không có gì phù hợp', () => { expect(locKho({ a: 1 }, 10)).toEqual({}) })
test('Không đổi kho gốc', () => { const k = { a: 1, b: 9 }; locKho(k, 5); expect(k, 'kho gốc').toEqual({ a: 1, b: 9 }) })
@@hints
- Object.entries(kho) cho mảng các cặp [tên, số lượng]. Lọc trên mảng đó.
- Trong filter dùng destructuring: ([ten, soLuong]) => ...

@@lesson js-optional | Đọc dữ liệu lồng nhau với ?. | easy | 4
@@theory
Đọc thuộc tính của `undefined` làm chương trình dừng lại. Đây là lỗi hay gặp nhất khi làm việc với API:

```js run
const user = { ten: 'An' }
console.log(user.diaChi?.tp)
console.log(user.diaChi?.tp ?? 'Chưa cập nhật')
console.log(user.chao?.())
```

`?.` dừng lại và trả về `undefined` nếu bên trái là `null` hoặc `undefined`. Kết hợp với `??` để có giá trị mặc định.

Đừng rải `?.` khắp nơi. Chỉ dùng ở chỗ dữ liệu **thật sự có thể vắng mặt**, nếu không bạn sẽ che mất lỗi thật.
@@task
Viết hàm `layEmail(phanHoi)`: phản hồi API có dạng `{ data: { user: { lienHe: { email } } } }`, nhưng tầng nào cũng có thể thiếu, kể cả `phanHoi` là `null`.

Trả về email, hoặc `'Không có email'` nếu thiếu.
@@starter
function layEmail(phanHoi) {
  return phanHoi.data.user.lienHe.email
}

console.log(layEmail({ data: { user: { lienHe: { email: 'an@example.com' } } } }))
@@solution
function layEmail(phanHoi) {
  return phanHoi?.data?.user?.lienHe?.email ?? 'Không có email'
}

console.log(layEmail({ data: { user: { lienHe: { email: 'an@example.com' } } } }))
@@tests
test('Đủ dữ liệu', () => { expect(layEmail({ data: { user: { lienHe: { email: 'a@b.c' } } } })).toBe('a@b.c') })
test('Thiếu lienHe', () => { expect(layEmail({ data: { user: {} } })).toBe('Không có email') })
test('Thiếu data', () => { expect(layEmail({})).toBe('Không có email') })
test('phanHoi là null', () => { expect(layEmail(null)).toBe('Không có email') })
@@hints
- Thay mỗi dấu . bằng ?. ở những chỗ bên trái có thể thiếu.
- Thêm ?? 'Không có email' ở cuối.

@@quiz js-6-quiz | Ôn tập: Object
? Đoạn code in ra gì?
```js
const a = { n: 1 }
const b = a
b.n = 2
console.log(a.n)
```
- 1
+ 2
- undefined
- Báo lỗi
> a và b cùng trỏ tới một object. Muốn có bản sao, viết { ...a }.
? { ...{ x: 1, y: 2 }, x: 9 } cho ra gì?
- { x: 1, y: 2 }
+ { x: 9, y: 2 }
- { x: 1, y: 2, x: 9 }
- Báo lỗi trùng khóa
> Thuộc tính viết sau ghi đè thuộc tính viết trước.
? { a: 1 } === { a: 1 } cho ra gì?
- true
+ false
- undefined
- Tùy trình duyệt
> Object so sánh theo địa chỉ, không theo nội dung. Hai object khác nhau thì không bao giờ ===.
? const khoa = 'ten'. Cách nào đọc được user.ten?
- user.khoa
+ user[khoa]
- user['khoa']
- user->khoa
> Ngoặc vuông lấy giá trị của biến khoa làm tên thuộc tính.
