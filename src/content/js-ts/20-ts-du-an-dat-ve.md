@@unit da-dat-ve | ts | Dự án thực tế | Hệ thống đặt vé xem phim | ts
@@summary
Phần lõi của một ứng dụng đặt vé: sơ đồ ghế, bảng giá, đặt và hủy vé, báo cáo doanh thu. Bạn dùng kiểu dữ liệu để những trạng thái vô lý không thể viết ra được.
@@brief
- Tạo sơ đồ phòng chiếu với ghế thường và VIP
- Tính tiền theo hạng ghế, đối tượng và ngày
- Đặt vé trọn gói: được tất cả hoặc không ghế nào
- Hủy vé, báo lỗi rõ ràng bằng tiếng Việt
- Báo cáo doanh thu
@@goals
- Mô hình hóa một nghiệp vụ bằng union, interface và generic
- Trả lỗi như một giá trị bình thường thay vì ném ra
- Để TypeScript nhắc khi bạn quên một trường hợp
@@guide
- Viết kiểu trước, viết hàm sau. Kiểu tốt sẽ gợi ý luôn cách viết hàm.
- Bài được chấm cả kết quả chạy lẫn kiểu, nên đừng dùng any để cho qua.
@@project
Bọc hệ thống này trong một API Express: xem ghế trống, đặt vé, hủy vé. Lõi nghiệp vụ không cần sửa dòng nào.
@@docs
- TypeScript: Narrowing | https://www.typescriptlang.org/docs/handbook/2/narrowing.html
- TypeScript: satisfies | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html

@@lesson dv-phong | Bước 1: Sơ đồ phòng chiếu | medium | 12
@@theory
Trước khi viết hàm, hãy đặt tên cho các khái niệm trong nghiệp vụ. Ở đây có **ghế**, và ghế thuộc một **hạng**.

Hạng ghế chỉ có vài giá trị cố định, nên dùng union thay cho `string`:

```ts
type HangGhe = 'thuong' | 'vip'
```

Nhờ vậy gõ nhầm `'víp'` là báo đỏ ngay, và trình soạn thảo gợi ý sẵn các lựa chọn.

Mã ghế trong rạp gồm chữ cái chỉ hàng và số chỉ cột: `A1`, `A2`, `B1`. Đổi số sang chữ: `String.fromCharCode(65 + i)` cho `A` khi `i` bằng 0.
@@task
1. Khai báo type `HangGhe` gồm `'thuong'` và `'vip'`
2. Khai báo interface `Ghe` có `ma: string` và `hang: HangGhe`
3. Viết hàm `taoPhong(soHang: number, soCot: number, hangVip: string[]): Ghe[]`. Ghế xếp theo thứ tự `A1, A2, ..., B1, ...`. Hàng có chữ cái nằm trong `hangVip` là ghế VIP
@@starter
type HangGhe = string

interface Ghe {
  ma: string
}

function taoPhong(soHang: number, soCot: number, hangVip: string[]): Ghe[] {
  return []
}

console.log(taoPhong(2, 3, ['B']))
@@solution
type HangGhe = 'thuong' | 'vip'

interface Ghe {
  ma: string
  hang: HangGhe
}

function taoPhong(soHang: number, soCot: number, hangVip: string[]): Ghe[] {
  return Array.from({ length: soHang * soCot }, (_, i): Ghe => {
    const chu = String.fromCharCode(65 + Math.floor(i / soCot))
    return { ma: `${chu}${(i % soCot) + 1}`, hang: hangVip.includes(chu) ? 'vip' : 'thuong' }
  })
}

console.log(taoPhong(2, 3, ['B']))
@@tests
const phong = () => taoPhong(3, 4, ['C'])
test('Đủ số ghế', () => { expect(phong()).toHaveLength(12) })
test('Mã ghế theo hàng rồi cột', () => { expect(taoPhong(2, 2, []).map((g) => g.ma)).toEqual(['A1', 'A2', 'B1', 'B2']) })
test('Hàng VIP', () => { expect(phong()[0]).toEqual({ ma: 'A1', hang: 'thuong' }); expect(phong()[8]).toEqual({ ma: 'C1', hang: 'vip' }) })
@@types
// HangGhe chỉ gồm hai giá trị
type _phong1 = Expect<Equal<HangGhe, 'thuong' | 'vip'>>
// Ghe
type _phong2 = Expect<Equal<Ghe, { ma: string; hang: HangGhe }>>
@@hints
- Hai vòng for lồng nhau: ngoài là hàng, trong là cột. Đẩy từng ghế vào một mảng Ghe[].
- Chữ của hàng: String.fromCharCode(65 + h). Mã: `${chu}${c + 1}`.

@@lesson dv-gia | Bước 2: Bảng giá | medium | 15
@@theory
Bảng giá là một object có **đủ** mọi hạng ghế:

```ts
const GIA = { thuong: 75_000, vip: 110_000 } satisfies Record<HangGhe, number>
```

`satisfies` kiểm tra object có khớp kiểu không mà vẫn giữ kiểu cụ thể của từng giá trị. Ngày mai rạp thêm hạng `'doi'` vào `HangGhe`, dòng này báo đỏ ngay vì thiếu giá. Đó là điều ta muốn: **trình biên dịch nhắc việc thay cho trí nhớ**.

Tiền nên tính bằng số nguyên đồng. Phép chia phần trăm có thể ra số lẻ, nên làm tròn ở từng vé bằng `Math.round`.
@@task
1. Khai báo `DoiTuong` gồm `'nguoiLon'`, `'sinhVien'`, `'treEm'`
2. Khai báo `GIA`: ghế thường 75.000, VIP 110.000. Khai báo `HE_SO`: người lớn 1, sinh viên 0.8, trẻ em 0.5
3. Viết hàm `tinhTien(ghe: Ghe[], doiTuong: DoiTuong, cuoiTuan: boolean): number`. Giá mỗi ghế = giá hạng, cộng 15.000 nếu là cuối tuần, rồi nhân hệ số và làm tròn
@@solution
type HangGhe = 'thuong' | 'vip'

interface Ghe {
  ma: string
  hang: HangGhe
}

function taoPhong(soHang: number, soCot: number, hangVip: string[]): Ghe[] {
  return Array.from({ length: soHang * soCot }, (_, i): Ghe => {
    const chu = String.fromCharCode(65 + Math.floor(i / soCot))
    return { ma: `${chu}${(i % soCot) + 1}`, hang: hangVip.includes(chu) ? 'vip' : 'thuong' }
  })
}

type DoiTuong = 'nguoiLon' | 'sinhVien' | 'treEm'

const GIA = { thuong: 75_000, vip: 110_000 } satisfies Record<HangGhe, number>
const HE_SO = { nguoiLon: 1, sinhVien: 0.8, treEm: 0.5 } satisfies Record<DoiTuong, number>
const PHU_THU_CUOI_TUAN = 15_000

function tinhTien(ghe: Ghe[], doiTuong: DoiTuong, cuoiTuan: boolean): number {
  const phuThu = cuoiTuan ? PHU_THU_CUOI_TUAN : 0
  return ghe.reduce((t, g) => t + Math.round((GIA[g.hang] + phuThu) * HE_SO[doiTuong]), 0)
}

console.log(tinhTien(taoPhong(1, 2, []), 'sinhVien', false))
@@tests
const hai = (): Ghe[] => [{ ma: 'A1', hang: 'thuong' }, { ma: 'C1', hang: 'vip' }]
test('Người lớn ngày thường', () => { expect(tinhTien(hai(), 'nguoiLon', false)).toBe(185000) })
test('Cuối tuần cộng 15.000 mỗi ghế', () => { expect(tinhTien(hai(), 'nguoiLon', true)).toBe(215000) })
test('Giảm giá tính sau phụ thu', () => { expect(tinhTien(hai(), 'sinhVien', true)).toBe(172000); expect(tinhTien(hai(), 'treEm', false)).toBe(92500) })
test('Không có ghế nào', () => { expect(tinhTien([], 'nguoiLon', true)).toBe(0) })
@@types
// DoiTuong
type _gia1 = Expect<Equal<DoiTuong, 'nguoiLon' | 'sinhVien' | 'treEm'>>
// Bảng giá có đủ mọi hạng
type _gia2 = Expect<Equal<keyof typeof GIA, HangGhe>>
type _gia3 = Expect<Equal<keyof typeof HE_SO, DoiTuong>>
@@hints
- GIA[g.hang] tra được giá vì g.hang có kiểu HangGhe, đúng bằng các khóa của GIA.
- reduce với giá trị đầu là 0, mỗi bước cộng Math.round((giá + phụ thu) * hệ số).

@@lesson dv-dat | Bước 3: Đặt vé, được hết hoặc không gì cả | hard | 25
@@theory
Đặt vé có thể thất bại theo nhiều cách, và đó là chuyện **bình thường**, không phải sự cố. Ném lỗi khiến người gọi dễ quên xử lý. Thay vào đó, trả về một kết quả có hai khả năng:

```ts
type KetQua<T, L> = { ok: true; giaTri: T } | { ok: false; loi: L }
```

Muốn lấy `giaTri`, người gọi **buộc** phải kiểm tra `ok` trước, nếu không TypeScript báo đỏ.

Mỗi loại lỗi mang theo thông tin riêng:

```ts
type LoiDat =
  | { loai: 'ghe-khong-co'; ma: string }
  | { loai: 'da-co-nguoi'; ma: string }
```

**Trọn gói.** Khách đặt A1, A2 mà A2 đã có người thì A1 cũng không được giữ. Vì vậy phải kiểm tra xong **tất cả** rồi mới bắt đầu ghi. Ngân hàng, giỏ hàng, kho hàng đều cần quy tắc này.
@@task
1. Khai báo `KetQua<T, L>` như trên
2. Khai báo `LoiDat` gồm ba loại: `'ghe-khong-co'` và `'da-co-nguoi'` (có `ma: string`), `'qua-nhieu'` (có `toiDa: number`)
3. Khai báo interface `Ve` có `id: number`, `khach: string`, `ghe: Ghe[]`
4. Viết class `SuatChieu`, nhận `Ghe[]` khi tạo:
   - `dat(maGhe: string[], khach: string): KetQua<Ve, LoiDat>`. Tối đa 6 ghế một lần. Lỗi báo theo ghế đầu tiên có vấn đề. `id` tăng từ 1
   - `conTrong(): string[]` trả về mã các ghế chưa ai đặt, theo thứ tự ban đầu
@@solution
type HangGhe = 'thuong' | 'vip'

interface Ghe {
  ma: string
  hang: HangGhe
}

function taoPhong(soHang: number, soCot: number, hangVip: string[]): Ghe[] {
  return Array.from({ length: soHang * soCot }, (_, i): Ghe => {
    const chu = String.fromCharCode(65 + Math.floor(i / soCot))
    return { ma: `${chu}${(i % soCot) + 1}`, hang: hangVip.includes(chu) ? 'vip' : 'thuong' }
  })
}

type DoiTuong = 'nguoiLon' | 'sinhVien' | 'treEm'

const GIA = { thuong: 75_000, vip: 110_000 } satisfies Record<HangGhe, number>
const HE_SO = { nguoiLon: 1, sinhVien: 0.8, treEm: 0.5 } satisfies Record<DoiTuong, number>
const PHU_THU_CUOI_TUAN = 15_000

function tinhTien(ghe: Ghe[], doiTuong: DoiTuong, cuoiTuan: boolean): number {
  const phuThu = cuoiTuan ? PHU_THU_CUOI_TUAN : 0
  return ghe.reduce((t, g) => t + Math.round((GIA[g.hang] + phuThu) * HE_SO[doiTuong]), 0)
}

type KetQua<T, L> = { ok: true; giaTri: T } | { ok: false; loi: L }

type LoiDat =
  | { loai: 'ghe-khong-co'; ma: string }
  | { loai: 'da-co-nguoi'; ma: string }
  | { loai: 'qua-nhieu'; toiDa: number }

interface Ve {
  id: number
  khach: string
  ghe: Ghe[]
}

const TOI_DA = 6

class SuatChieu {
  private ve = new Map<number, Ve>()
  private idKe = 1

  constructor(private ghe: Ghe[]) {}

  private daDat() {
    return new Set([...this.ve.values()].flatMap((v) => v.ghe.map((g) => g.ma)))
  }

  dat(maGhe: string[], khach: string): KetQua<Ve, LoiDat> {
    if (maGhe.length > TOI_DA) return { ok: false, loi: { loai: 'qua-nhieu', toiDa: TOI_DA } }
    const daDat = this.daDat()
    const chon: Ghe[] = []
    for (const ma of maGhe) {
      const ghe = this.ghe.find((g) => g.ma === ma)
      if (!ghe) return { ok: false, loi: { loai: 'ghe-khong-co', ma } }
      if (daDat.has(ma)) return { ok: false, loi: { loai: 'da-co-nguoi', ma } }
      chon.push(ghe)
    }
    const ve: Ve = { id: this.idKe++, khach, ghe: chon }
    this.ve.set(ve.id, ve)
    return { ok: true, giaTri: ve }
  }

  conTrong(): string[] {
    const daDat = this.daDat()
    return this.ghe.map((g) => g.ma).filter((ma) => !daDat.has(ma))
  }
}

const suat = new SuatChieu(taoPhong(2, 3, ['B']))
console.log(suat.dat(['A1', 'B2'], 'Lan'))
console.log(suat.conTrong())
@@tests
const moSuat = () => new SuatChieu(taoPhong(3, 4, ['C']))
test('Đặt thành công', () => { const r = moSuat().dat(['A1', 'C2'], 'Lan'); expect(r).toEqual({ ok: true, giaTri: { id: 1, khach: 'Lan', ghe: [{ ma: 'A1', hang: 'thuong' }, { ma: 'C2', hang: 'vip' }] } }) })
test('Ghế trống giảm đi', () => { const s = moSuat(); s.dat(['A1', 'A3'], 'Lan'); expect(s.conTrong().slice(0, 3), 'ba ghế trống đầu').toEqual(['A2', 'A4', 'B1']); expect(s.conTrong(), 'các ghế trống').toHaveLength(10) })
test('Ghế không tồn tại', () => { expect(moSuat().dat(['Z9'], 'Lan')).toEqual({ ok: false, loi: { loai: 'ghe-khong-co', ma: 'Z9' } }) })
test('Trọn gói: một ghế kẹt thì không giữ ghế nào', () => { const s = moSuat(); s.dat(['A2'], 'Lan'); expect(s.dat(['A1', 'A2'], 'Minh'), 'kết quả của Minh').toEqual({ ok: false, loi: { loai: 'da-co-nguoi', ma: 'A2' } }); expect(s.conTrong(), 'ghế trống').toContain('A1') })
test('Quá 6 ghế', () => { expect(moSuat().dat(['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3'], 'Lan')).toEqual({ ok: false, loi: { loai: 'qua-nhieu', toiDa: 6 } }) })
test('Id tăng dần, lần đặt hỏng không tốn id', () => { const s = moSuat(); s.dat(['A1'], 'a'); s.dat(['A1'], 'b'); const r = s.dat(['A2'], 'c'); expect(r.ok && r.giaTri.id, 'id của vé thứ hai').toBe(2) })
@@types
// KetQua là union hai nhánh
type _dat1 = Expect<Equal<KetQua<number, string>, { ok: true; giaTri: number } | { ok: false; loi: string }>>
// LoiDat đủ ba loại
type _dat2 = Expect<Equal<LoiDat['loai'], 'ghe-khong-co' | 'da-co-nguoi' | 'qua-nhieu'>>
type _dat3 = Expect<Equal<Extract<LoiDat, { loai: 'qua-nhieu' }>, { loai: 'qua-nhieu'; toiDa: number }>>
// Kiểu trả về của dat
type _dat4 = Expect<Equal<ReturnType<SuatChieu['dat']>, KetQua<Ve, LoiDat>>>
@@hints
- Lưu vé trong Map<number, Ve>. Ghế đã đặt có thể tính ra từ các vé, không cần lưu riêng.
- Trong dat: vòng lặp chỉ kiểm tra và gom ghế vào mảng chon. Tạo vé và ghi vào Map nằm sau vòng lặp.
- Chỉ tăng id sau khi mọi kiểm tra đã qua.

@@lesson dv-huy | Bước 4: Hủy vé và thông báo lỗi | medium | 15
@@theory
Phần lõi trả lỗi dưới dạng dữ liệu, còn giao diện cần câu chữ cho người dùng. Một hàm `moTaLoi` làm cầu nối, và nó phải xử lý **mọi** loại lỗi.

Mẹo để không bao giờ quên: ở nhánh `default`, gán giá trị cho một biến kiểu `never`.

```ts
default: {
  const sot: never = loi
  return sot
}
```

Nếu còn loại lỗi nào chưa xử lý, `loi` không phải `never` và TypeScript báo đỏ đúng chỗ. Tháng sau thêm loại lỗi mới, trình biên dịch sẽ dẫn bạn tới từng nơi cần sửa.
@@task
1. Khai báo `LoiHuy` là `{ loai: 'khong-co-ve'; id: number }`
2. Thêm `huy(id: number): KetQua<Ve, LoiHuy>` vào `SuatChieu`: trả về vé vừa hủy, và các ghế trống trở lại
3. Viết `moTaLoi(loi: LoiDat | LoiHuy): string`:
   - `Không có ghế Z9`
   - `Ghế A2 đã có người đặt`
   - `Chỉ được đặt tối đa 6 ghế một lần`
   - `Không tìm thấy vé số 7`
@@solution
type HangGhe = 'thuong' | 'vip'

interface Ghe {
  ma: string
  hang: HangGhe
}

function taoPhong(soHang: number, soCot: number, hangVip: string[]): Ghe[] {
  return Array.from({ length: soHang * soCot }, (_, i): Ghe => {
    const chu = String.fromCharCode(65 + Math.floor(i / soCot))
    return { ma: `${chu}${(i % soCot) + 1}`, hang: hangVip.includes(chu) ? 'vip' : 'thuong' }
  })
}

type DoiTuong = 'nguoiLon' | 'sinhVien' | 'treEm'

const GIA = { thuong: 75_000, vip: 110_000 } satisfies Record<HangGhe, number>
const HE_SO = { nguoiLon: 1, sinhVien: 0.8, treEm: 0.5 } satisfies Record<DoiTuong, number>
const PHU_THU_CUOI_TUAN = 15_000

function tinhTien(ghe: Ghe[], doiTuong: DoiTuong, cuoiTuan: boolean): number {
  const phuThu = cuoiTuan ? PHU_THU_CUOI_TUAN : 0
  return ghe.reduce((t, g) => t + Math.round((GIA[g.hang] + phuThu) * HE_SO[doiTuong]), 0)
}

type KetQua<T, L> = { ok: true; giaTri: T } | { ok: false; loi: L }

type LoiDat =
  | { loai: 'ghe-khong-co'; ma: string }
  | { loai: 'da-co-nguoi'; ma: string }
  | { loai: 'qua-nhieu'; toiDa: number }

type LoiHuy = { loai: 'khong-co-ve'; id: number }

interface Ve {
  id: number
  khach: string
  ghe: Ghe[]
}

const TOI_DA = 6

class SuatChieu {
  private ve = new Map<number, Ve>()
  private idKe = 1

  constructor(private ghe: Ghe[]) {}

  private daDat() {
    return new Set([...this.ve.values()].flatMap((v) => v.ghe.map((g) => g.ma)))
  }

  dat(maGhe: string[], khach: string): KetQua<Ve, LoiDat> {
    if (maGhe.length > TOI_DA) return { ok: false, loi: { loai: 'qua-nhieu', toiDa: TOI_DA } }
    const daDat = this.daDat()
    const chon: Ghe[] = []
    for (const ma of maGhe) {
      const ghe = this.ghe.find((g) => g.ma === ma)
      if (!ghe) return { ok: false, loi: { loai: 'ghe-khong-co', ma } }
      if (daDat.has(ma)) return { ok: false, loi: { loai: 'da-co-nguoi', ma } }
      chon.push(ghe)
    }
    const ve: Ve = { id: this.idKe++, khach, ghe: chon }
    this.ve.set(ve.id, ve)
    return { ok: true, giaTri: ve }
  }

  huy(id: number): KetQua<Ve, LoiHuy> {
    const ve = this.ve.get(id)
    if (!ve) return { ok: false, loi: { loai: 'khong-co-ve', id } }
    this.ve.delete(id)
    return { ok: true, giaTri: ve }
  }

  conTrong(): string[] {
    const daDat = this.daDat()
    return this.ghe.map((g) => g.ma).filter((ma) => !daDat.has(ma))
  }
}

function moTaLoi(loi: LoiDat | LoiHuy): string {
  switch (loi.loai) {
    case 'ghe-khong-co':
      return `Không có ghế ${loi.ma}`
    case 'da-co-nguoi':
      return `Ghế ${loi.ma} đã có người đặt`
    case 'qua-nhieu':
      return `Chỉ được đặt tối đa ${loi.toiDa} ghế một lần`
    case 'khong-co-ve':
      return `Không tìm thấy vé số ${loi.id}`
    default: {
      const sot: never = loi
      return sot
    }
  }
}

const suat = new SuatChieu(taoPhong(2, 3, ['B']))
console.log(suat.dat(['A1', 'B2'], 'Lan'))
console.log(suat.conTrong())
@@tests
test('Hủy vé trả lại ghế', () => { const s = moSuat(); s.dat(['A1', 'A2'], 'Lan'); const r = s.huy(1); expect(r.ok && r.giaTri.khach, 'khách của vé vừa hủy').toBe('Lan'); expect(s.conTrong(), 'các ghế trống').toHaveLength(12); expect(s.dat(['A1'], 'Minh').ok, 'đặt lại ghế vừa hủy').toBe(true) })
test('Hủy vé không tồn tại', () => { const s = moSuat(); s.dat(['A1'], 'Lan'); s.huy(1); expect(s.huy(1), 'hủy lần hai').toEqual({ ok: false, loi: { loai: 'khong-co-ve', id: 1 } }) })
test('Mô tả từng loại lỗi', () => { expect(moTaLoi({ loai: 'ghe-khong-co', ma: 'Z9' })).toBe('Không có ghế Z9'); expect(moTaLoi({ loai: 'da-co-nguoi', ma: 'A2' })).toBe('Ghế A2 đã có người đặt'); expect(moTaLoi({ loai: 'qua-nhieu', toiDa: 6 })).toBe('Chỉ được đặt tối đa 6 ghế một lần'); expect(moTaLoi({ loai: 'khong-co-ve', id: 7 })).toBe('Không tìm thấy vé số 7') })
@@types
// Kiểu của huy và moTaLoi
type _huy1 = Expect<Equal<ReturnType<SuatChieu['huy']>, KetQua<Ve, LoiHuy>>>
type _huy2 = Expect<Equal<Parameters<typeof moTaLoi>[0], LoiDat | LoiHuy>>
@@hints
- huy: lấy vé từ Map, không có thì trả lỗi, có thì xóa khỏi Map. Ghế tự trống lại vì conTrong tính từ các vé còn trong Map.
- Dùng switch (loi.loai). Trong mỗi case, TypeScript biết loi có những trường nào.

@@lesson dv-bao-cao | Bước 5: Báo cáo doanh thu | hard | 18
@@theory
Báo cáo thường bắt đầu bằng việc **gom nhóm**. Viết một hàm generic thì dùng được cho mọi loại dữ liệu:

```ts
function nhomTheo<T, K extends string>(ds: T[], khoa: (x: T) => K): Partial<Record<K, T[]>>
```

- `T` là kiểu phần tử, `K` là kiểu của khóa, đều được TypeScript tự suy ra từ lời gọi.
- `K extends string` giữ lại giá trị cụ thể: gom ghế theo hạng cho ra khóa `'thuong' | 'vip'`, không phải `string` chung chung.
- `Partial` vì nhóm nào không có phần tử thì không có khóa. Nhờ nó, TypeScript nhắc bạn xử lý trường hợp `undefined`.
@@task
1. Viết hàm `nhomTheo` theo chữ ký trên
2. Thêm getter `cacVe: Ve[]` vào `SuatChieu`, trả về các vé đang có theo thứ tự đặt
3. Viết `baoCao(ve: Ve[])` trả về `{ soVe, soGhe, doanhThu, theoHang }`. `doanhThu` tính theo giá người lớn ngày thường. `theoHang` có kiểu `Record<HangGhe, number>`, là số ghế mỗi hạng, hạng không có ghế nào thì là 0
@@solution
type HangGhe = 'thuong' | 'vip'

interface Ghe {
  ma: string
  hang: HangGhe
}

function taoPhong(soHang: number, soCot: number, hangVip: string[]): Ghe[] {
  return Array.from({ length: soHang * soCot }, (_, i): Ghe => {
    const chu = String.fromCharCode(65 + Math.floor(i / soCot))
    return { ma: `${chu}${(i % soCot) + 1}`, hang: hangVip.includes(chu) ? 'vip' : 'thuong' }
  })
}

type DoiTuong = 'nguoiLon' | 'sinhVien' | 'treEm'

const GIA = { thuong: 75_000, vip: 110_000 } satisfies Record<HangGhe, number>
const HE_SO = { nguoiLon: 1, sinhVien: 0.8, treEm: 0.5 } satisfies Record<DoiTuong, number>
const PHU_THU_CUOI_TUAN = 15_000

function tinhTien(ghe: Ghe[], doiTuong: DoiTuong, cuoiTuan: boolean): number {
  const phuThu = cuoiTuan ? PHU_THU_CUOI_TUAN : 0
  return ghe.reduce((t, g) => t + Math.round((GIA[g.hang] + phuThu) * HE_SO[doiTuong]), 0)
}

type KetQua<T, L> = { ok: true; giaTri: T } | { ok: false; loi: L }

type LoiDat =
  | { loai: 'ghe-khong-co'; ma: string }
  | { loai: 'da-co-nguoi'; ma: string }
  | { loai: 'qua-nhieu'; toiDa: number }

type LoiHuy = { loai: 'khong-co-ve'; id: number }

interface Ve {
  id: number
  khach: string
  ghe: Ghe[]
}

const TOI_DA = 6

class SuatChieu {
  private ve = new Map<number, Ve>()
  private idKe = 1

  constructor(private ghe: Ghe[]) {}

  private daDat() {
    return new Set([...this.ve.values()].flatMap((v) => v.ghe.map((g) => g.ma)))
  }

  dat(maGhe: string[], khach: string): KetQua<Ve, LoiDat> {
    if (maGhe.length > TOI_DA) return { ok: false, loi: { loai: 'qua-nhieu', toiDa: TOI_DA } }
    const daDat = this.daDat()
    const chon: Ghe[] = []
    for (const ma of maGhe) {
      const ghe = this.ghe.find((g) => g.ma === ma)
      if (!ghe) return { ok: false, loi: { loai: 'ghe-khong-co', ma } }
      if (daDat.has(ma)) return { ok: false, loi: { loai: 'da-co-nguoi', ma } }
      chon.push(ghe)
    }
    const ve: Ve = { id: this.idKe++, khach, ghe: chon }
    this.ve.set(ve.id, ve)
    return { ok: true, giaTri: ve }
  }

  get cacVe(): Ve[] {
    return [...this.ve.values()]
  }

  huy(id: number): KetQua<Ve, LoiHuy> {
    const ve = this.ve.get(id)
    if (!ve) return { ok: false, loi: { loai: 'khong-co-ve', id } }
    this.ve.delete(id)
    return { ok: true, giaTri: ve }
  }

  conTrong(): string[] {
    const daDat = this.daDat()
    return this.ghe.map((g) => g.ma).filter((ma) => !daDat.has(ma))
  }
}

function moTaLoi(loi: LoiDat | LoiHuy): string {
  switch (loi.loai) {
    case 'ghe-khong-co':
      return `Không có ghế ${loi.ma}`
    case 'da-co-nguoi':
      return `Ghế ${loi.ma} đã có người đặt`
    case 'qua-nhieu':
      return `Chỉ được đặt tối đa ${loi.toiDa} ghế một lần`
    case 'khong-co-ve':
      return `Không tìm thấy vé số ${loi.id}`
    default: {
      const sot: never = loi
      return sot
    }
  }
}

function nhomTheo<T, K extends string>(ds: T[], khoa: (x: T) => K): Partial<Record<K, T[]>> {
  const nhom: Partial<Record<K, T[]>> = {}
  for (const x of ds) {
    const k = khoa(x)
    const cu = nhom[k]
    if (cu) cu.push(x)
    else nhom[k] = [x]
  }
  return nhom
}

function baoCao(ve: Ve[]) {
  const ghe = ve.flatMap((v) => v.ghe)
  const nhom = nhomTheo(ghe, (g) => g.hang)
  const theoHang: Record<HangGhe, number> = {
    thuong: nhom.thuong?.length ?? 0,
    vip: nhom.vip?.length ?? 0,
  }
  return { soVe: ve.length, soGhe: ghe.length, doanhThu: tinhTien(ghe, 'nguoiLon', false), theoHang }
}

const suat = new SuatChieu(taoPhong(2, 3, ['B']))
console.log(suat.dat(['A1', 'B2'], 'Lan'))
console.log(suat.conTrong())
console.log(baoCao(suat.cacVe))
@@tests
test('nhomTheo gom đúng nhóm', () => { expect(nhomTheo([1, 2, 3, 4], (n) => (n % 2 ? 'le' : 'chan'))).toEqual({ le: [1, 3], chan: [2, 4] }) })
test('cacVe theo thứ tự đặt', () => { const s = moSuat(); s.dat(['A1'], 'Lan'); s.dat(['A2'], 'Minh'); s.dat(['A3'], 'Hoa'); s.huy(2); expect(s.cacVe.map((v) => v.khach), 'khách của các vé').toEqual(['Lan', 'Hoa']) })
test('Báo cáo', () => { const s = moSuat(); s.dat(['A1', 'A2'], 'Lan'); s.dat(['C1'], 'Minh'); expect(baoCao(s.cacVe)).toEqual({ soVe: 2, soGhe: 3, doanhThu: 260000, theoHang: { thuong: 2, vip: 1 } }) })
test('Chưa bán được vé nào', () => { expect(baoCao([])).toEqual({ soVe: 0, soGhe: 0, doanhThu: 0, theoHang: { thuong: 0, vip: 0 } }) })
@@types
// nhomTheo giữ kiểu cụ thể của khóa
const _nhom = nhomTheo([{ ma: 'A1', hang: 'vip' }] as Ghe[], (g) => g.hang)
type _bc1 = Expect<Equal<typeof _nhom, Partial<Record<HangGhe, Ghe[]>>>>
// Kiểu của baoCao
type _bc2 = Expect<Equal<ReturnType<typeof baoCao>['theoHang'], Record<HangGhe, number>>>
type _bc3 = Expect<Equal<SuatChieu['cacVe'], Ve[]>>
@@hints
- Trong nhomTheo, lấy nhom[k] ra một biến rồi mới kiểm tra. TypeScript thu hẹp kiểu của biến dễ hơn của nhom[k].
- ve.flatMap((v) => v.ghe) gom mọi ghế của mọi vé vào một mảng.
- theoHang.vip = nhom.vip?.length ?? 0
