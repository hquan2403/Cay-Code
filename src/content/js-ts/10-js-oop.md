@@unit js-9 | js | JavaScript hiện đại | Class và this | js
@@summary
Gom dữ liệu và hành vi vào một khuôn mẫu. Bạn sẽ gặp class trong nhiều thư viện và trong cách xử lý lỗi.
@@goals
- Viết class có constructor, phương thức, thuộc tính riêng tư
- Kế thừa bằng extends và super
- Đoán đúng this trong từng cách gọi hàm
@@guide
- Quy tắc nhớ this: nhìn vào thứ đứng trước dấu chấm lúc gọi, không phải lúc viết.
- Đừng lạm dụng class. Trong JavaScript, hàm và object thường đã đủ.
@@project
Mô phỏng vườn thú: class DongVat và vài class con, mỗi con có tiếng kêu riêng. Cho cả vườn cùng kêu trong một vòng lặp.
@@docs
- MDN: Class | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_classes
- javascript.info: this | https://javascript.info/object-methods

@@lesson js-class | Tài khoản ngân hàng | medium | 7
@@theory
Class là khuôn để tạo ra nhiều object cùng loại.

```js run
class NhanVat {
  #mau = 100
  constructor(ten) {
    this.ten = ten
  }
  trungDon(sat) {
    this.#mau -= sat
  }
  get conSong() {
    return this.#mau > 0
  }
}
const a = new NhanVat('Tèo')
a.trungDon(120)
console.log(a.ten, a.conSong)
```

- `constructor` chạy khi gọi `new`
- `#mau` là thuộc tính **riêng tư**, bên ngoài đụng vào là báo lỗi cú pháp
- `get` tạo thuộc tính tính toán, đọc không cần ngoặc: `a.conSong`

Gặp dữ liệu sai thì ném lỗi để người gọi biết: `throw new Error('Lý do')`.
@@task
Viết class `TaiKhoan`:

- `new TaiKhoan(chu)`: lưu `chu`, số dư riêng tư bắt đầu từ `0`
- `nap(tien)`: cộng tiền. Nếu `tien <= 0`, ném lỗi `'Số tiền không hợp lệ'`
- `rut(tien)`: trừ tiền. Nếu không đủ, ném lỗi `'Không đủ số dư'`
- `soDu`: getter, chỉ đọc
@@starter
class TaiKhoan {

}

const tk = new TaiKhoan('An')
console.log(tk)
@@solution
class TaiKhoan {
  #soDu = 0

  constructor(chu) {
    this.chu = chu
  }

  nap(tien) {
    if (tien <= 0) throw new Error('Số tiền không hợp lệ')
    this.#soDu += tien
  }

  rut(tien) {
    if (tien > this.#soDu) throw new Error('Không đủ số dư')
    this.#soDu -= tien
  }

  get soDu() {
    return this.#soDu
  }
}

const tk = new TaiKhoan('An')
console.log(tk)
@@tests
test('Nạp và rút', () => { const t = new TaiKhoan('An'); t.nap(100); t.rut(30); expect(t.soDu).toBe(70); expect(t.chu).toBe('An') })
test('Nạp số âm hoặc 0 thì ném lỗi', () => { const t = new TaiKhoan('An'); expect(() => t.nap(0)).toThrow('Số tiền không hợp lệ'); expect(() => t.nap(-5)).toThrow('Số tiền không hợp lệ') })
test('Rút quá số dư thì ném lỗi và số dư giữ nguyên', () => { const t = new TaiKhoan('An'); t.nap(50); expect(() => t.rut(51)).toThrow('Không đủ số dư'); expect(t.soDu).toBe(50) })
test('Không gán được số dư từ bên ngoài', () => { const t = new TaiKhoan('An'); try { t.soDu = 999 } catch {} expect(t.soDu).toBe(0) })
@@hints
- Khai báo #soDu = 0 ở đầu class, trước constructor.
- Trong phương thức luôn phải có this: this.#soDu, không phải #soDu.

@@lesson js-extends | Kế thừa | medium | 6
@@theory
`extends` tạo class con có mọi thứ của class cha, rồi thêm hoặc thay đổi.

```js run
class Xe {
  constructor(ten) { this.ten = ten }
  moTa() { return `Xe ${this.ten}` }
}
class XeDien extends Xe {
  constructor(ten, pin) {
    super(ten)
    this.pin = pin
  }
  moTa() { return `${super.moTa()}, pin ${this.pin}%` }
}
console.log(new XeDien('VF', 80).moTa())
console.log(new XeDien('VF', 80) instanceof Xe)
```

- `super(...)` gọi constructor của cha, **bắt buộc** trước khi dùng `this`
- `super.moTa()` gọi bản của cha

Ứng dụng thực tế hay gặp nhất là tạo **loại lỗi riêng** bằng `class LoiCuaToi extends Error`.
@@task
Cho sẵn class `NhanVien`. Viết class `QuanLy` kế thừa nó:

- `new QuanLy(ten, luong, soNguoi)`: thêm `soNguoi` là số nhân viên dưới quyền
- `tinhLuong()`: lương của cha cộng `500` cho mỗi người dưới quyền
@@starter
class NhanVien {
  constructor(ten, luong) {
    this.ten = ten
    this.luong = luong
  }
  tinhLuong() {
    return this.luong
  }
}

class QuanLy {

}

console.log(new QuanLy('Hà', 10000, 3).tinhLuong?.())
@@solution
class NhanVien {
  constructor(ten, luong) {
    this.ten = ten
    this.luong = luong
  }
  tinhLuong() {
    return this.luong
  }
}

class QuanLy extends NhanVien {
  constructor(ten, luong, soNguoi) {
    super(ten, luong)
    this.soNguoi = soNguoi
  }
  tinhLuong() {
    return super.tinhLuong() + this.soNguoi * 500
  }
}

console.log(new QuanLy('Hà', 10000, 3).tinhLuong?.())
@@tests
test('Lương quản lý', () => { expect(new QuanLy('Hà', 10000, 3).tinhLuong()).toBe(11500) })
test('Giữ tên từ class cha', () => { expect(new QuanLy('Hà', 1, 0).ten).toBe('Hà') })
test('Là một NhanVien', () => { expect(new QuanLy('Hà', 1, 0)).toBeInstanceOf(NhanVien) })
test('Dùng lại cách tính của cha', () => { expect(/super\.tinhLuong/.test(source), 'có gọi super.tinhLuong()').toBe(true) })
@@hints
- Viết class QuanLy extends NhanVien, và gọi super(ten, luong) ở dòng đầu constructor.
- Trong tinhLuong, gọi super.tinhLuong() rồi cộng thêm phần thưởng.

@@lesson js-this | this bị lạc và bind | hard | 9
@@theory
`this` được quyết định **lúc gọi hàm**:

| Cách gọi | `this` là |
|---|---|
| `obj.ham()` | `obj` |
| `ham()` | `undefined` (chế độ strict) |
| `ham.call(x, a)` | `x` |
| arrow function | `this` của nơi nó được viết ra |

```js run
const dongHo = {
  gio: 9,
  xem() { return this?.gio },
}
const f = dongHo.xem
console.log(dongHo.xem(), f(), f.call({ gio: 5 }))
const g = f.bind(dongHo)
console.log(g())
```

Khi tách phương thức ra khỏi object, ví dụ đưa nó làm callback, `this` bị lạc. `bind` tạo ra hàm mới có `this` cố định. Arrow function `() => dongHo.xem()` cũng giải quyết được.
@@task
Tự viết `bindCuaToi(ham, nguCanh, ...thamSoDau)`, hoạt động như `ham.bind(nguCanh, ...thamSoDau)`:

- Trả về hàm mới, khi gọi thì chạy `ham` với `this` là `nguCanh`
- Các tham số cho trước đứng trước tham số truyền vào lúc gọi

Không dùng `.bind`.
@@starter
function bindCuaToi(ham, nguCanh, ...thamSoDau) {

}

const meo = { ten: 'Mun', keu(a, b) { return `${this.ten}: ${a} ${b}` } }
const keu = bindCuaToi(meo.keu, meo, 'meo')
console.log(keu?.('méo'))
@@solution
function bindCuaToi(ham, nguCanh, ...thamSoDau) {
  return (...thamSoSau) => ham.call(nguCanh, ...thamSoDau, ...thamSoSau)
}

const meo = { ten: 'Mun', keu(a, b) { return `${this.ten}: ${a} ${b}` } }
const keu = bindCuaToi(meo.keu, meo, 'meo')
console.log(keu?.('méo'))
@@tests
const o = { n: 10, cong(a = 0, b = 0) { return this.n + a + b } }
test('Giữ đúng this', () => { const f = bindCuaToi(o.cong, o); expect(f()).toBe(10) })
test('Tham số cho trước', () => { const f = bindCuaToi(o.cong, o, 5); expect(f(1)).toBe(16) })
test('Thứ tự tham số', () => { const f = bindCuaToi((...x) => x, null, 1, 2); expect(f(3, 4)).toEqual([1, 2, 3, 4]) })
test('Không dùng .bind', () => { expect(/\.bind\(/.test(source), 'code có dùng .bind()').toBe(false) })
@@hints
- Trả về một arrow function. Nó nhớ ham, nguCanh, thamSoDau nhờ closure.
- ham.call(nguCanh, ...a, ...b) gọi hàm với this và danh sách tham số.

@@quiz js-9-quiz | Ôn tập: Class và this
? Trong class con, điều gì phải làm trước khi dùng this trong constructor?
- Khai báo thuộc tính
+ Gọi super()
- Gọi new
- Không cần gì
> Class cha phải khởi tạo xong thì this mới tồn tại.
? Đoạn code in ra gì?
```js
const o = { x: 1, f: () => typeof this }
console.log(o.f() === 'object' && this === o)
```
- true
+ false
- 1
- Báo lỗi
> Arrow function không có this riêng. Nó lấy this ở bên ngoài object, nên không phải là o.
? Lỗi phổ biến khi viết setTimeout(user.chao, 1000)?
- setTimeout không nhận hàm
+ this trong chao không còn là user
- chao bị gọi hai lần
- Thời gian phải tính bằng giây
> Ta chỉ truyền hàm, không truyền object đi kèm. Sửa bằng () => user.chao().
