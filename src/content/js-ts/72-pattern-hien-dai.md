@@unit dp-5 | pattern | Pattern trong dự án | Pattern của React và Node | jsx
@@summary
Sách gốc viết năm 1994. Ở đây là những pattern bạn sẽ gặp trong codebase React và Node bây giờ, và cách chọn đúng cái cần dùng.
@@goals
- Viết compound component và headless hook như Radix, Headless UI
- Tách dữ liệu khỏi nghiệp vụ bằng repository
- Tự viết một DI container nhỏ như của NestJS
@@guide
- Hai bài đầu là React, hai bài sau là TypeScript thuần.
- Đọc mã nguồn một component của Radix UI hoặc shadcn/ui sau khi làm xong bài đầu. Bạn sẽ thấy quen.
- Khi phỏng vấn, đừng liệt kê tên pattern. Kể vấn đề trước, pattern sau.
@@project
Viết bộ component `Menu`, `Menu.Button`, `Menu.Item` có đóng khi bấm ra ngoài và khi bấm Esc.
@@docs
- Patterns.dev: Compound Pattern | https://www.patterns.dev/react/compound-pattern/
- React: Reusing Logic with Custom Hooks | https://react.dev/learn/reusing-logic-with-custom-hooks

@@lesson dp-compound | Compound component | medium | 14
@@theory
Component có quá nhiều prop thì khó dùng và khó mở rộng:

```jsx
<HoiDap cauHoi="..." traLoi="..." icon={<X />} iconViTri="trai" anIcon={false} />
```

**Compound component** chia thành các mảnh, người dùng tự lắp. Các mảnh nói chuyện ngầm qua **context**:

```jsx
<HoiDap>
  <HoiDap.Muc id="ship">
    <HoiDap.Nut>Bao lâu nhận hàng?</HoiDap.Nut>
    <HoiDap.NoiDung>2 đến 3 ngày.</HoiDap.NoiDung>
  </HoiDap.Muc>
</HoiDap>
```

Đây là cách Radix, Headless UI và shadcn/ui thiết kế API. Muốn thêm icon thì đặt icon vào giữa, không cần xin thêm prop.

Ở đây có hai context: `HoiDap` giữ **mục nào đang mở**, còn `Muc` cho các mảnh con biết **mình thuộc mục nào**.
@@task
Viết `HoiDap` với ba mảnh `Muc`, `Nut`, `NoiDung`:

- Bấm `Nut` thì mở nội dung của mục đó và đóng mục đang mở. Bấm lần nữa thì đóng
- `Nut` là `<button>` có `aria-expanded` đúng trạng thái
- `NoiDung` chỉ render khi mục đang mở
- Dùng mảnh con ở ngoài `HoiDap.Muc` thì ném lỗi `Phải nằm trong HoiDap.Muc`

Phần `App` cho sẵn, giữ nguyên.
@@starter
import { createContext, useContext, useState } from 'react'

function HoiDap({ children }) {
  return <div>{children}</div>
}
HoiDap.Muc = function Muc({ id, children }) {
  return <section>{children}</section>
}
HoiDap.Nut = function Nut({ children }) {
  return <button>{children}</button>
}
HoiDap.NoiDung = function NoiDung({ children }) {
  return <p>{children}</p>
}

export default function App() {
  return (
    <HoiDap>
      <HoiDap.Muc id="ship">
        <HoiDap.Nut>Bao lâu nhận hàng?</HoiDap.Nut>
        <HoiDap.NoiDung>2 đến 3 ngày.</HoiDap.NoiDung>
      </HoiDap.Muc>
      <HoiDap.Muc id="doi">
        <HoiDap.Nut>Đổi trả thế nào?</HoiDap.Nut>
        <HoiDap.NoiDung>Trong 7 ngày.</HoiDap.NoiDung>
      </HoiDap.Muc>
    </HoiDap>
  )
}
@@solution
import { createContext, useContext, useState } from 'react'

const MoContext = createContext(null)
const MucContext = createContext(null)

function useMuc() {
  const muc = useContext(MucContext)
  if (!muc) throw new Error('Phải nằm trong HoiDap.Muc')
  return muc
}

function HoiDap({ children }) {
  const [dangMo, setDangMo] = useState(null)
  const bam = (id) => setDangMo((cu) => (cu === id ? null : id))
  return <MoContext value={{ dangMo, bam }}><div>{children}</div></MoContext>
}
HoiDap.Muc = function Muc({ id, children }) {
  const { dangMo, bam } = useContext(MoContext)
  return <MucContext value={{ mo: dangMo === id, bam: () => bam(id) }}><section>{children}</section></MucContext>
}
HoiDap.Nut = function Nut({ children }) {
  const { mo, bam } = useMuc()
  return <button aria-expanded={mo} onClick={bam}>{children}</button>
}
HoiDap.NoiDung = function NoiDung({ children }) {
  return useMuc().mo ? <p>{children}</p> : null
}

export default function App() {
  return (
    <HoiDap>
      <HoiDap.Muc id="ship">
        <HoiDap.Nut>Bao lâu nhận hàng?</HoiDap.Nut>
        <HoiDap.NoiDung>2 đến 3 ngày.</HoiDap.NoiDung>
      </HoiDap.Muc>
      <HoiDap.Muc id="doi">
        <HoiDap.Nut>Đổi trả thế nào?</HoiDap.Nut>
        <HoiDap.NoiDung>Trong 7 ngày.</HoiDap.NoiDung>
      </HoiDap.Muc>
    </HoiDap>
  )
}
@@tests
const nut = (t) => screen.getByRole('button', { name: t })
test('Ban đầu đóng hết', () => { render(<App />); expect(screen.queryByText('2 đến 3 ngày.')).toBeNull(); expect(nut(/nhận hàng/).getAttribute('aria-expanded')).toBe('false') })
test('Bấm thì mở', async () => { render(<App />); await user.click(nut(/nhận hàng/)); expect(screen.queryByText('2 đến 3 ngày.')).toBeInTheDocument(); expect(nut(/nhận hàng/).getAttribute('aria-expanded')).toBe('true') })
test('Mở mục khác thì mục cũ đóng', async () => { render(<App />); await user.click(nut(/nhận hàng/)); await user.click(nut(/Đổi trả/)); expect(screen.queryByText('2 đến 3 ngày.')).toBeNull(); expect(screen.queryByText('Trong 7 ngày.')).toBeInTheDocument() })
test('Bấm lần nữa thì đóng', async () => { render(<App />); await user.click(nut(/Đổi trả/)); await user.click(nut(/Đổi trả/)); expect(screen.queryByText('Trong 7 ngày.')).toBeNull() })
test('Dùng sai chỗ thì báo rõ', () => {
  class Bat extends React.Component { state = { loi: '' }; static getDerivedStateFromError = (e) => ({ loi: e.message }); render() { return this.state.loi || this.props.children } }
  const { container } = render(<Bat><HoiDap><HoiDap.Nut>x</HoiDap.Nut></HoiDap></Bat>)
  expect(container.textContent).toBe('Phải nằm trong HoiDap.Muc')
})
@@hints
- Tạo hai context. HoiDap cung cấp { dangMo, bam }, Muc cung cấp { mo, bam } của riêng nó.
- React 19 cho viết <MoContext value={...}> thay cho <MoContext.Provider value={...}>.
- Viết hook useMuc đọc MucContext, là null thì ném lỗi. Cả Nut và NoiDung dùng hook này.

@@lesson dp-headless | Headless hook và prop getter | hard | 15
@@theory
Hai trang cần cùng **hành vi** (chọn nhiều, chọn tất cả) nhưng **giao diện** khác hẳn: một bên là bảng, một bên là lưới ảnh. **Headless** nghĩa là hook lo logic và trợ năng, còn bạn tự vẽ. TanStack Table, Downshift và React Aria đi theo hướng này.

Thay vì bắt người dùng nhớ gắn đủ `checked`, `onChange`, `aria-label`, hook trả về **prop getter**:

```jsx
const { getMucProps } = useChonNhieu(ds)
<input type="checkbox" {...getMucProps(anh.id)} />
```

Khi người dùng muốn thêm `onChange` riêng, getter phải **gọi cả hai**, không được ghi đè:

```jsx
<input {...getMucProps(id, { onChange: () => ghiLog(id) })} />
```

Ô "chọn tất cả" có trạng thái thứ ba là `indeterminate` khi mới chọn một phần. HTML không có thuộc tính này, phải gán qua `ref`.
@@task
Viết hook `useChonNhieu(ids)` trả về:

- `daChon`: mảng id đã chọn, theo thứ tự của `ids`
- `getMucProps(id, them)`: props cho checkbox từng mục, gồm `type`, `checked`, `onChange`. Nếu `them.onChange` có thì gọi cả hai, các prop khác trong `them` giữ lại
- `getTatCaProps()`: props cho ô chọn tất cả. Bấm khi chưa chọn đủ thì chọn hết, đủ rồi thì bỏ hết. `ref` đặt `indeterminate` khi chọn một phần

`App` cho sẵn để thử.
@@starter
import { useState } from 'react'

export function useChonNhieu(ids) {
  return {
    daChon: [],
    getMucProps: (id, them = {}) => ({ type: 'checkbox', ...them }),
    getTatCaProps: () => ({ type: 'checkbox' }),
  }
}

const ANH = ['bien', 'nui', 'pho']
export default function App() {
  const { daChon, getMucProps, getTatCaProps } = useChonNhieu(ANH)
  return (
    <div className="card">
      <label><input {...getTatCaProps()} /> Tất cả</label>
      {ANH.map((a) => <p key={a}><label><input {...getMucProps(a)} /> {a}</label></p>)}
      <p>Đã chọn: {daChon.join(', ')}</p>
    </div>
  )
}
@@solution
import { useState } from 'react'

export function useChonNhieu(ids) {
  const [tap, setTap] = useState(() => new Set())
  const daChon = ids.filter((id) => tap.has(id))
  const du = ids.length > 0 && daChon.length === ids.length

  const doi = (id) =>
    setTap((cu) => {
      const moi = new Set(cu)
      if (!moi.delete(id)) moi.add(id)
      return moi
    })

  return {
    daChon,
    getMucProps: (id, them = {}) => ({
      ...them,
      type: 'checkbox',
      checked: tap.has(id),
      onChange: (e) => {
        them.onChange?.(e)
        doi(id)
      },
    }),
    getTatCaProps: () => ({
      type: 'checkbox',
      checked: du,
      onChange: () => setTap(new Set(du ? [] : ids)),
      ref: (el) => {
        if (el) el.indeterminate = daChon.length > 0 && !du
      },
    }),
  }
}

const ANH = ['bien', 'nui', 'pho']
export default function App() {
  const { daChon, getMucProps, getTatCaProps } = useChonNhieu(ANH)
  return (
    <div className="card">
      <label><input {...getTatCaProps()} /> Tất cả</label>
      {ANH.map((a) => <p key={a}><label><input {...getMucProps(a)} /> {a}</label></p>)}
      <p>Đã chọn: {daChon.join(', ')}</p>
    </div>
  )
}
@@tests
const o = (t) => screen.getByLabelText(t)
const dong = () => screen.getByText(/Đã chọn:/).textContent
test('Chọn từng mục, giữ thứ tự danh sách', async () => { render(<App />); await user.click(o('pho')); await user.click(o('bien')); expect(dong()).toBe('Đã chọn: bien, pho'); await user.click(o('pho')); expect(dong()).toBe('Đã chọn: bien') })
test('Chọn một phần thì ô tất cả ở trạng thái thứ ba', async () => { render(<App />); await user.click(o('nui')); expect(o('Tất cả').indeterminate).toBe(true); expect(o('Tất cả').checked).toBe(false) })
test('Chọn tất cả rồi bỏ tất cả', async () => { render(<App />); await user.click(o('nui')); await user.click(o('Tất cả')); expect(dong()).toBe('Đã chọn: bien, nui, pho'); expect(o('Tất cả').indeterminate).toBe(false); await user.click(o('Tất cả')); expect(dong().trim()).toBe('Đã chọn:') })
test('onChange riêng không bị ghi đè', async () => {
  const rieng = fn()
  function T() { const { getMucProps, daChon } = useChonNhieu(['a']); return <label><input {...getMucProps('a', { onChange: rieng, 'data-x': '1' })} />a {daChon.length}</label> }
  render(<T />); const el = screen.getByRole('checkbox'); await user.click(el)
  expect(rieng).toHaveBeenCalledTimes(1); expect(el.checked).toBe(true); expect(el.dataset.x).toBe('1')
})
@@hints
- State là một Set các id. Mỗi lần đổi phải tạo Set mới.
- daChon tính ra từ ids.filter((id) => tap.has(id)), không cần state riêng.
- getMucProps: rải ...them trước, rồi mới đặt onChange của bạn, trong đó gọi them.onChange?.(e).
- ref nhận hàm (el) => { if (el) el.indeterminate = ... }.

@@lesson dp-repository | Repository: kho dữ liệu đổi được | medium | 13 | ts
@@theory
Nếu câu SQL nằm rải trong các route, đổi từ MongoDB sang PostgreSQL nghĩa là viết lại cả ứng dụng, và test nào cũng cần database thật.

**Repository** là một lớp nói bằng ngôn ngữ nghiệp vụ (`timTheoEmail`, `luu`), giấu cách lưu trữ. Nghiệp vụ chỉ biết interface:

```ts
interface KhoTaiKhoan {
  timTheoEmail(email: string): Promise<TaiKhoan | null>
  luu(tk: TaiKhoan): Promise<void>
}
```

Test thì dùng bản lưu trong bộ nhớ, chạy trong vài mili giây. Production dùng bản PostgreSQL.

Hai điều bản trong bộ nhớ hay làm sai:

- Trả về **chính object** đang giữ. Nơi gọi sửa nó là dữ liệu trong kho đổi theo, điều database thật không bao giờ làm
- Quên ràng buộc như email không trùng

**Đừng** viết repository chung kiểu `Repo<T>` có `find(query)` nhận câu lệnh của MongoDB: như vậy là lộ hết ra ngoài rồi.
@@task
Viết:

- `khoTrongBoNho()`: cài đặt `KhoTaiKhoan`. `luu` là thêm mới hoặc ghi đè theo `id`. Email so không phân biệt hoa thường. Lưu email đã thuộc về `id` khác thì ném `Email đã được dùng`. Dữ liệu vào và ra đều là **bản sao**
- `doiEmail(kho, id, emailMoi)`: không tìm thấy thì ném `Không có tài khoản`, tìm thấy thì đổi, lưu, và trả về tài khoản mới
@@starter
interface TaiKhoan {
  id: string
  email: string
  ten: string
}
interface KhoTaiKhoan {
  tim(id: string): Promise<TaiKhoan | null>
  timTheoEmail(email: string): Promise<TaiKhoan | null>
  luu(tk: TaiKhoan): Promise<void>
}

function khoTrongBoNho(): KhoTaiKhoan {
  const ds: TaiKhoan[] = []
  return {
    tim: async (id) => ds.find((t) => t.id === id) ?? null,
    timTheoEmail: async (email) => ds.find((t) => t.email === email) ?? null,
    luu: async (tk) => { ds.push(tk) },
  }
}

async function doiEmail(kho: KhoTaiKhoan, id: string, emailMoi: string): Promise<TaiKhoan> {
  throw new Error('chưa làm')
}
@@solution
interface TaiKhoan {
  id: string
  email: string
  ten: string
}
interface KhoTaiKhoan {
  tim(id: string): Promise<TaiKhoan | null>
  timTheoEmail(email: string): Promise<TaiKhoan | null>
  luu(tk: TaiKhoan): Promise<void>
}

function khoTrongBoNho(): KhoTaiKhoan {
  const theoId = new Map<string, TaiKhoan>()
  const cung = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  const sao = (tk: TaiKhoan | undefined) => (tk ? { ...tk } : null)
  const theoEmail = (email: string) => [...theoId.values()].find((t) => cung(t.email, email))
  return {
    tim: async (id) => sao(theoId.get(id)),
    timTheoEmail: async (email) => sao(theoEmail(email)),
    async luu(tk) {
      const trung = theoEmail(tk.email)
      if (trung && trung.id !== tk.id) throw new Error('Email đã được dùng')
      theoId.set(tk.id, { ...tk })
    },
  }
}

async function doiEmail(kho: KhoTaiKhoan, id: string, emailMoi: string): Promise<TaiKhoan> {
  const tk = await kho.tim(id)
  if (!tk) throw new Error('Không có tài khoản')
  const moi = { ...tk, email: emailMoi }
  await kho.luu(moi)
  return moi
}
@@tests
const an = { id: '1', email: 'an@vd.vn', ten: 'An' }
const binh = { id: '2', email: 'binh@vd.vn', ten: 'Bình' }
const co = async () => { const k = khoTrongBoNho(); await k.luu(an); await k.luu(binh); return k }
test('Tìm theo id và email', async () => { const k = await co(); expect(await k.tim('2')).toEqual(binh); expect(await k.timTheoEmail('AN@vd.vn')).toEqual(an); expect(await k.tim('9')).toBeNull() })
test('Lưu lại cùng id là ghi đè', async () => { const k = await co(); await k.luu({ ...an, ten: 'An mới' }); expect((await k.tim('1')).ten).toBe('An mới') })
test('Email không trùng người khác', async () => { const k = await co(); await expect(k.luu({ id: '3', email: 'An@vd.vn', ten: 'X' })).rejects.toThrow('Email đã được dùng') })
test('Sửa object bên ngoài không đổi kho', async () => { const k = khoTrongBoNho(); const t = { ...an }; await k.luu(t); t.ten = 'hỏng'; (await k.tim('1')).ten = 'hỏng'; expect((await k.tim('1')).ten).toBe('An') })
test('doiEmail', async () => { const k = await co(); expect(await doiEmail(k, '1', 'moi@vd.vn')).toEqual({ ...an, email: 'moi@vd.vn' }); expect(await k.timTheoEmail('an@vd.vn')).toBeNull() })
test('doiEmail báo lỗi đúng', async () => { const k = await co(); await expect(doiEmail(k, '9', 'x')).rejects.toThrow('Không có tài khoản'); await expect(doiEmail(k, '1', 'binh@vd.vn')).rejects.toThrow('Email đã được dùng') })
@@hints
- Dùng Map theo id thì "thêm hoặc ghi đè" chỉ là một lệnh set.
- Sao chép ở cả hai chiều: { ...tk } khi set và khi trả ra.
- Tìm thấy email trùng nhưng cùng id thì không phải lỗi: đó là chính người đó.

@@lesson dp-di | DI container: bên trong NestJS | hard | 18 | ts
@@theory
Tiêm phụ thuộc bằng tay thì rõ ràng, nhưng 40 service thì file khởi tạo rất dài và phải đúng thứ tự. **DI container** nhận danh sách "cách tạo từng thứ", rồi tự tạo khi cần. NestJS và Angular đều có một cái.

```ts
const c = taoContainer({
  cauHinh: () => ({ url: 'postgres://...' }),
  db: (c) => new Db(c.cauHinh.url),
  khoSach: (c) => new KhoSach(c.db),
})
c.khoSach // tự tạo db, db tự lấy cauHinh
```

Mỗi thứ tạo **một lần, khi được dùng tới**. Thứ tự khai báo không quan trọng.

Cần phát hiện **phụ thuộc vòng**: `a` cần `b`, `b` lại cần `a`. Không kiểm tra thì tràn ngăn xếp với một thông báo khó hiểu.

Với TypeScript, bạn nhận bảng hàm tạo dạng `{ [K in keyof T]: (c: T) => T[K] }`. Vì `T` xuất hiện ở cả đầu vào và đầu ra nên trình biên dịch khó tự suy ra, ta khai báo nó: `taoContainer<DichVu>({...})`.
@@task
Viết `taoContainer<T>(tao)` trả về object kiểu `T`:

- Đọc `c.ten` thì gọi hàm tạo tương ứng, đưa vào chính `c`. Lần sau trả bản đã có
- Không đọc thì không tạo
- Phụ thuộc vòng thì ném `Phụ thuộc vòng: a -> b -> a`
- Tên không có thì ném `Chưa đăng ký "<ten>"`
@@starter
type BangTao<T> = { [K in keyof T]: (c: T) => T[K] }

function taoContainer<T extends object>(tao: BangTao<T>): T {
  const c = {} as T
  for (const k in tao) c[k] = tao[k](c)
  return c
}
@@solution
type BangTao<T> = { [K in keyof T]: (c: T) => T[K] }

function taoContainer<T extends object>(tao: BangTao<T>): T {
  const daCo = new Map<PropertyKey, unknown>()
  const dangTao: PropertyKey[] = []
  const c = new Proxy({} as T, {
    get(_, ten) {
      if (daCo.has(ten)) return daCo.get(ten)
      if (!Object.hasOwn(tao, ten)) throw new Error(`Chưa đăng ký "${String(ten)}"`)
      if (dangTao.includes(ten)) {
        const vong = [...dangTao.slice(dangTao.indexOf(ten)), ten]
        throw new Error(`Phụ thuộc vòng: ${vong.map(String).join(' -> ')}`)
      }
      dangTao.push(ten)
      try {
        const ban = tao[ten as keyof T](c)
        daCo.set(ten, ban)
        return ban
      } finally {
        dangTao.pop()
      }
    },
  })
  return c
}
@@tests
test('Tự tạo phụ thuộc, bất kể thứ tự khai báo', () => { const c = taoContainer({ kho: (c) => ({ noi: c.db.url }), db: (c) => ({ url: c.cauHinh + '/x' }), cauHinh: () => 'pg:/' }); expect(c.kho.noi).toBe('pg://x') })
test('Chỉ tạo khi cần và chỉ một lần', () => { const db = fn(() => ({})); const c = taoContainer({ db, a: (c) => ({ db: c.db }), b: (c) => ({ db: c.db }) }); expect(db).toHaveBeenCalledTimes(0); expect(c.a.db === c.b.db).toBe(true); expect(db).toHaveBeenCalledTimes(1) })
test('Báo phụ thuộc vòng', () => { const c = taoContainer({ a: (c) => c.b, b: (c) => c.d, d: (c) => c.b }); expect(() => c.a).toThrow('Phụ thuộc vòng: b -> d -> b') })
test('Báo tên chưa đăng ký', () => { expect(() => taoContainer({}).email).toThrow('Chưa đăng ký "email"') })
test('Tạo lỗi thì lần sau thử lại được', () => { let n = 0; const c = taoContainer({ x: () => { if (!n++) throw new Error('hỏng'); return 5 } }); expect(() => c.x).toThrow('hỏng'); expect(c.x).toBe(5) })
@@types
// Mỗi dịch vụ giữ đúng kiểu đã khai báo
const thu = taoContainer<{ cong: number; ten: string }>({ cong: () => 3000, ten: (c) => 'web:' + c.cong })
type A = Expect<Equal<typeof thu.cong, number>>
type B = Expect<Equal<typeof thu.ten, string>>
@@hints
- new Proxy({}, { get(_, ten) {...} }) cho phép chạy code mỗi khi ai đó đọc c.ten.
- Cất bản đã tạo trong một Map. Có rồi thì trả về luôn.
- Giữ mảng dangTao: thêm tên vào trước khi gọi hàm tạo, bỏ ra trong finally.
- Tên đang nằm trong dangTao mà bị hỏi lại thì là vòng. Cắt mảng từ chỗ tên đó xuất hiện để in ra.

@@quiz dp-5-quiz | Chọn pattern nào?
? Ứng dụng đổi từ Stripe sang VNPay. Bạn muốn ngày đó chỉ sửa một file. Chuẩn bị gì từ bây giờ?
+ Adapter sau một interface do mình đặt ra
- Singleton cho Stripe
- Gọi SDK trực tiếp cho nhanh
> Nghiệp vụ chỉ biết interface của bạn, không biết Stripe.
? Trình soạn thảo cần Ctrl+Z cho hàng trăm loại thao tác trên file rất nặng.
- Lưu bản sao toàn bộ file sau mỗi thao tác
+ Command, mỗi thao tác biết tự hoàn tác
- Observer
> Lưu thao tác nhẹ hơn nhiều so với lưu trạng thái.
? Bảng giá có 12 cách tính tùy theo loại khách, và sẽ còn thêm.
- Một hàm với 12 nhánh if
+ Strategy trong một bảng tra
- 12 component khác nhau
> Thêm loại khách là thêm một dòng vào bảng.
? Component `Modal` đã có 17 prop và vẫn có người xin thêm. Hướng nào hợp lý?
- Thêm prop thứ 18
- Tạo Modal2
+ Chia thành compound component để người dùng tự lắp
> Các mảnh nhỏ cho phép những bố cục bạn chưa nghĩ tới.
? Trong React hiện nay, higher-order component thường được thay bằng gì?
+ Custom hook
- Class component
- Biến toàn cục
> Hook chia sẻ logic mà không thêm tầng component và không đụng tên prop.
? Người phỏng vấn hỏi "Em hay dùng pattern nào?". Câu trả lời nào thuyết phục nhất?
- Kể tên cả 23 pattern
- "Em dùng singleton ở mọi nơi cho tiết kiệm"
+ Kể một vấn đề thật, vì sao chọn pattern đó, và nó có nhược điểm gì
> Người hỏi muốn nghe cách bạn cân nhắc, không phải trí nhớ.
