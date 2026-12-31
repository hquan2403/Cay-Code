@@unit da-dat-lich | sql | Dự án thực tế | Đặt lịch cắt tóc | express
@@summary
API đặt lịch cho một tiệm tóc, chạy trên PostgreSQL thật. Bài toán nghe nhỏ mà đủ mọi thứ khó: tính giờ trống, hai người bấm cùng một giây, hủy hẹn và báo cáo cho chủ tiệm.
@@brief
- Dịch vụ, thợ và giờ làm lưu trong PostgreSQL
- Tính giờ còn trống theo từng thợ và từng dịch vụ
- Không bao giờ đặt trùng, kể cả khi hai người bấm cùng lúc
- Khách tự tra và hủy bằng mã, chủ tiệm xem báo cáo
@@goals
- Đẩy phần tính toán vào SQL thay vì kéo hết dữ liệu về Node
- Để database giữ luật quan trọng nhất
- Tổ chức lỗi cho một API nhiều đường dẫn
@@guide
- Dùng lại cách nối pg của chương Database trong server.
- Các bảng đã tạo sẵn. Mở thẻ Dữ liệu ở khung dưới bên phải để xem trước khi viết.
- Mỗi bước viết thêm đường dẫn mới, nhớ để middleware lỗi ở dưới cùng.
@@project
Thêm nhắc hẹn trước một ngày bằng hàng đợi, và viết giao diện React chọn ngày, chọn giờ cho API này.
@@docs
- PostgreSQL: Range Types | https://www.postgresql.org/docs/current/rangetypes.html
- PostgreSQL: Exclusion Constraints | https://www.postgresql.org/docs/current/ddl-constraints.html
- Express: Error handling | https://expressjs.com/en/guide/error-handling.html
@@setup
create table dich_vu (id int generated always as identity primary key, ten text not null, phut int not null check (phut > 0 and phut % 30 = 0), gia int not null);
create table tho (id int generated always as identity primary key, ten text not null);
create table tho_dich_vu (tho_id int not null references tho(id), dich_vu_id int not null references dich_vu(id), primary key (tho_id, dich_vu_id));
create table gio_lam (tho_id int not null references tho(id), thu int not null check (thu between 1 and 7), tu time not null, den time not null, check (tu < den));
create table lich (
  id int generated always as identity primary key,
  ma uuid not null unique default gen_random_uuid(),
  tho_id int not null references tho(id),
  dich_vu_id int not null references dich_vu(id),
  ten text not null,
  sdt text not null,
  bat_dau timestamp not null,
  ket_thuc timestamp not null,
  trang_thai text not null default 'dat' check (trang_thai in ('dat', 'huy')),
  exclude using gist (int4range(tho_id, tho_id, '[]') with &&, tsrange(bat_dau, ket_thuc) with &&) where (trang_thai = 'dat')
);
insert into dich_vu (ten, phut, gia) values ('Cắt tóc', 30, 80000), ('Nhuộm', 90, 350000), ('Gội đầu', 30, 50000);
insert into tho (ten) values ('An'), ('Bình');
insert into tho_dich_vu values (1, 1), (1, 2), (1, 3), (2, 1);
insert into gio_lam (tho_id, thu, tu, den) select 1, t, '09:00', '12:00' from generate_series(1, 5) t;
insert into gio_lam (tho_id, thu, tu, den) select 1, t, '13:00', '17:00' from generate_series(1, 5) t;
insert into gio_lam (tho_id, thu, tu, den) select 2, t, '10:00', '14:00' from generate_series(1, 6) t;

@@lesson da-dat-lich-1 | Bước 1: Dịch vụ và thợ | easy | 14
@@theory
Trước khi viết đường dẫn đầu tiên, hãy quyết định **lỗi đi về đâu**. Nếu mỗi chỗ tự `res.status(400).json(...)` thì chẳng mấy chốc có năm kiểu trả lỗi khác nhau.

Một lớp lỗi riêng giải quyết gọn: ở đâu cũng `throw`, còn một middleware ở cuối lo việc trả lời.

```js
class Loi extends Error {
  constructor(ma, loi) {
    super(loi)
    this.ma = ma
  }
}
```

Express 5 tự bắt lỗi của hàm `async`, nên `throw` trong đó là đủ, không cần `try...catch`.

Lỗi không phải `Loi` là lỗi **không lường trước**: ghi log đầy đủ, nhưng chỉ trả cho khách câu chung chung.

Mọi thứ trong `req.query` đều là chuỗi. `?dich_vu=abc` mà đưa thẳng vào SQL thì PostgreSQL báo lỗi và khách nhận `500`, trong khi đúng ra phải là `400`.
@@task
1. `GET /api/dich-vu`: mọi dịch vụ gồm `id`, `ten`, `phut`, `gia`, xếp theo `id`
2. `GET /api/tho?dich_vu=1`: các thợ (`id`, `ten`) làm được dịch vụ đó, theo bảng `tho_dich_vu`
3. `dich_vu` thiếu hoặc không phải số nguyên dương: `400` kèm `{ loi: 'Dịch vụ không hợp lệ' }`
4. Lỗi bất ngờ: `500` kèm `{ loi: 'Lỗi máy chủ' }`
@@starter
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

class Loi extends Error {
  constructor(ma, loi) {
    super(loi)
    this.ma = ma
  }
}
const so = (x, ten) => {
  const n = Number(x)
  if (!Number.isInteger(n) || n < 1) throw new Loi(400, `${ten} không hợp lệ`)
  return n
}

app.get('/api/dich-vu', async (req, res) => {
  res.json([])
})

// Middleware lỗi luôn nằm cuối cùng

app.listen(3000)
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

class Loi extends Error {
  constructor(ma, loi) {
    super(loi)
    this.ma = ma
  }
}
const so = (x, ten) => {
  const n = Number(x)
  if (!Number.isInteger(n) || n < 1) throw new Loi(400, `${ten} không hợp lệ`)
  return n
}

app.get('/api/dich-vu', async (req, res) => {
  const { rows } = await pool.query('select id, ten, phut, gia from dich_vu order by id')
  res.json(rows)
})

app.get('/api/tho', async (req, res) => {
  const dichVu = so(req.query.dich_vu, 'Dịch vụ')
  const { rows } = await pool.query(
    'select t.id, t.ten from tho t join tho_dich_vu d on d.tho_id = t.id where d.dich_vu_id = $1 order by t.id',
    [dichVu],
  )
  res.json(rows)
})

app.use((err, req, res, next) => {
  if (err instanceof Loi) return res.status(err.ma).json({ loi: err.message })
  console.error(err)
  res.status(500).json({ loi: 'Lỗi máy chủ' })
})

app.listen(3000)
@@tests
const lay = (duong) => request(app).get(duong)
test('Danh sách dịch vụ', async () => { const r = await lay('/api/dich-vu'); expect(r.status).toBe(200); expect(r.body[0]).toEqual({ id: 1, ten: 'Cắt tóc', phut: 30, gia: 80000 }); expect(r.body).toHaveLength(3) })
test('Thợ theo dịch vụ', async () => { expect((await lay('/api/tho?dich_vu=1')).body).toEqual([{ id: 1, ten: 'An' }, { id: 2, ten: 'Bình' }]); expect((await lay('/api/tho?dich_vu=2')).body).toEqual([{ id: 1, ten: 'An' }]); expect((await lay('/api/tho?dich_vu=99')).body).toEqual([]) })
test('Tham số sai thì 400, không phải 500', async () => { for (const q of ['', '?dich_vu=abc', '?dich_vu=0', '?dich_vu=1.5']) { const r = await lay('/api/tho' + q); expect(r.status, q || 'thiếu tham số').toBe(400); expect(r.body).toEqual({ loi: 'Dịch vụ không hợp lệ' }) } })
@@hints
- Hàm so đã có sẵn: so(req.query.dich_vu, 'Dịch vụ') tự ném lỗi 400.
- Middleware lỗi có đúng bốn tham số (err, req, res, next). Thiếu một là Express không nhận ra.
- Nối tho với tho_dich_vu bằng join, lọc theo dich_vu_id.

@@lesson da-dat-lich-2 | Bước 2: Giờ nào còn trống? | hard | 25
@@theory
Thợ Bình làm từ 10:00 tới 14:00. Khách muốn dịch vụ 30 phút. Các giờ có thể bắt đầu là 10:00, 10:30, ..., 13:30, trừ những giờ đã có người.

PostgreSQL tạo được dãy thời gian ngay trong câu lệnh:

```sql run
select to_char(g, 'HH24:MI') as gio
from generate_series(timestamp '2099-01-05 10:00', timestamp '2099-01-05 12:00', interval '30 minutes') g;
```

Giờ bắt đầu muộn nhất là giờ nghỉ **trừ đi** thời lượng dịch vụ, nếu không thợ phải làm quá giờ.

Hai khoảng thời gian có chồng nhau không? Đừng tự viết bốn trường hợp. Kiểu **khoảng** có sẵn toán tử `&&`:

```sql run
select tsrange('2099-01-05 10:00', '2099-01-05 11:00') && tsrange('2099-01-05 10:30', '2099-01-05 11:30') as chong,
       tsrange('2099-01-05 10:00', '2099-01-05 11:00') && tsrange('2099-01-05 11:00', '2099-01-05 12:00') as noi_tiep;
```

Mặc định khoảng tính đầu trái mà không tính đầu phải, nên lịch 10:00 đến 11:00 và 11:00 đến 12:00 không đụng nhau. Đúng thứ ta cần.

Vài mảnh ghép khác: `date + time` ra `timestamp`, `extract(isodow from ngay)` cho thứ trong tuần (thứ hai là 1, chủ nhật là 7).

Vì sao làm trong SQL mà không kéo hết về Node? Vì bước 3 sẽ dùng lại đúng câu này để kiểm tra lúc đặt. Một luật chỉ nên có ở một chỗ.
@@task
`GET /api/gio-trong?tho=2&dich_vu=1&ngay=2099-01-05` trả về mảng giờ bắt đầu, dạng `["10:00", "10:30"]`, xếp tăng dần:

1. Mỗi giờ cách nhau 30 phút, bắt đầu từ đầu ca. Một ngày có thể có nhiều ca (An nghỉ trưa)
2. Dịch vụ phải làm xong trước khi hết ca
3. Bỏ những giờ chồng lên lịch hẹn có `trang_thai = 'dat'` của thợ đó, và những giờ đã qua
4. Thợ không làm dịch vụ đó hoặc không làm ngày đó: mảng rỗng
5. Tham số sai: `400` với `Thợ không hợp lệ`, `Dịch vụ không hợp lệ` hoặc `Ngày không hợp lệ`. Ngày không có thật như `2099-02-31` cũng là sai
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

class Loi extends Error {
  constructor(ma, loi) {
    super(loi)
    this.ma = ma
  }
}
const so = (x, ten) => {
  const n = Number(x)
  if (!Number.isInteger(n) || n < 1) throw new Loi(400, `${ten} không hợp lệ`)
  return n
}

app.get('/api/dich-vu', async (req, res) => {
  const { rows } = await pool.query('select id, ten, phut, gia from dich_vu order by id')
  res.json(rows)
})

app.get('/api/tho', async (req, res) => {
  const dichVu = so(req.query.dich_vu, 'Dịch vụ')
  const { rows } = await pool.query(
    'select t.id, t.ten from tho t join tho_dich_vu d on d.tho_id = t.id where d.dich_vu_id = $1 order by t.id',
    [dichVu],
  )
  res.json(rows)
})

const NGAY = /^\d{4}-\d{2}-\d{2}$/
const ngayDung = (x) => {
  // 2099-02-31 đúng dạng nhưng không có thật
  if (!NGAY.test(x) || new Date(x + 'T00:00:00Z').toJSON()?.slice(0, 10) !== x) throw new Loi(400, 'Ngày không hợp lệ')
  return x
}

async function gioTrong(db, tho, dichVu, ngay) {
  const { rows } = await db.query(`
    select to_char(g, 'HH24:MI') as gio
    from gio_lam l
    join tho_dich_vu td on td.tho_id = l.tho_id and td.dich_vu_id = $2
    join dich_vu d on d.id = td.dich_vu_id
    cross join lateral generate_series(
      $3::date + l.tu,
      $3::date + l.den - d.phut * interval '1 minute',
      interval '30 minutes'
    ) g
    where l.tho_id = $1
      and l.thu = extract(isodow from $3::date)
      and g > localtimestamp
      and not exists (
        select 1 from lich x
        where x.tho_id = l.tho_id and x.trang_thai = 'dat'
          and tsrange(x.bat_dau, x.ket_thuc) && tsrange(g, g + d.phut * interval '1 minute')
      )
    order by g`, [tho, dichVu, ngay])
  return rows.map((r) => r.gio)
}

app.get('/api/gio-trong', async (req, res) => {
  const { tho, dich_vu, ngay } = req.query
  res.json(await gioTrong(pool, so(tho, 'Thợ'), so(dich_vu, 'Dịch vụ'), ngayDung(ngay)))
})

app.use((err, req, res, next) => {
  if (err instanceof Loi) return res.status(err.ma).json({ loi: err.message })
  console.error(err)
  res.status(500).json({ loi: 'Lỗi máy chủ' })
})

app.listen(3000)
@@tests
const trong = async (tho, dv, ngay) => (await lay(`/api/gio-trong?tho=${tho}&dich_vu=${dv}&ngay=${ngay}`)).body
const chen = (tho, tu, den, tt = 'dat') => sql(`insert into lich (tho_id, dich_vu_id, ten, sdt, bat_dau, ket_thuc, trang_thai) values (${tho}, 1, 'Khách', '0900000000', '${tu}', '${den}', '${tt}')`)
test('Giờ trống của một ca', async () => { expect(await trong(2, 1, '2099-01-05')).toEqual(['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30']) })
test('Dịch vụ dài phải xong trong ca, không vắt qua giờ nghỉ trưa', async () => { expect(await trong(1, 2, '2099-01-05')).toEqual(['09:00', '09:30', '10:00', '10:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30']) })
test('Ngày nghỉ và dịch vụ không làm', async () => { expect(await trong(1, 1, '2099-01-04')).toEqual([]); expect(await trong(2, 2, '2099-01-05')).toEqual([]) })
test('Bỏ giờ đã có người, giữ giờ liền kề', async () => { await chen(2, '2099-01-06 11:00', '2099-01-06 12:00'); expect(await trong(2, 1, '2099-01-06')).toEqual(['10:00', '10:30', '12:00', '12:30', '13:00', '13:30']) })
test('Lịch đã hủy và lịch của thợ khác không ảnh hưởng', async () => { await chen(2, '2099-01-07 10:00', '2099-01-07 14:00', 'huy'); await chen(1, '2099-01-07 10:00', '2099-01-07 11:00'); expect(await trong(2, 1, '2099-01-07')).toHaveLength(8) })
test('Dịch vụ dài tránh cả lịch ngắn nằm giữa', async () => { await chen(1, '2099-01-08 10:00', '2099-01-08 10:30'); expect((await trong(1, 2, '2099-01-08')).slice(0, 3)).toEqual(['10:30', '13:00', '13:30']) })
test('Ngày đã qua', async () => { expect(await trong(2, 1, '2020-01-06')).toEqual([]) })
test('Tham số giờ trống sai', async () => { for (const [q, loi] of [['tho=x&dich_vu=1&ngay=2099-01-05', 'Thợ không hợp lệ'], ['tho=1&dich_vu=&ngay=2099-01-05', 'Dịch vụ không hợp lệ'], ['tho=1&dich_vu=1&ngay=mai', 'Ngày không hợp lệ'], ['tho=1&dich_vu=1&ngay=2099-02-31', 'Ngày không hợp lệ'], ['tho=1&dich_vu=1', 'Ngày không hợp lệ']]) { const r = await lay('/api/gio-trong?' + q); expect([r.status, r.body.loi], q).toEqual([400, loi]) } })
@@hints
- generate_series($3::date + l.tu, $3::date + l.den - d.phut * interval '1 minute', interval '30 minutes') cho mọi giờ có thể bắt đầu của một ca.
- Dùng cross join lateral để mỗi ca trong gio_lam sinh ra dãy giờ riêng của nó.
- Loại giờ bận bằng not exists và toán tử &&.
- Kiểm tra ngày có thật: tạo Date từ chuỗi rồi so 10 ký tự đầu của toJSON() với chuỗi gốc.

@@lesson da-dat-lich-3 | Bước 3: Hai người, một giờ | hard | 22
@@theory
Lan và Minh cùng thấy 10:00 còn trống và cùng bấm Đặt. Server kiểm tra cho Lan: trống. Kiểm tra cho Minh: trống. Ghi cả hai. Giờ thợ có hai khách.

Kiểm tra trước rồi mới ghi luôn có kẽ hở ở **giữa**. Chỗ duy nhất bịt được là database. Bảng `lich` đã có sẵn một **ràng buộc loại trừ**:

```sql
exclude using gist (
  int4range(tho_id, tho_id, '[]') with &&,
  tsrange(bat_dau, ket_thuc) with &&
) where (trang_thai = 'dat')
```

Đọc là: không cho phép hai dòng còn hiệu lực mà **vừa** cùng thợ **vừa** chồng giờ. Nó giống `unique`, nhưng so bằng toán tử tùy chọn thay cho dấu bằng.

Vi phạm thì PostgreSQL ném lỗi mã `23P01`. Việc của app là dịch mã đó thành câu dễ hiểu với mã `409 Conflict`.

Vậy có cần kiểm tra trước nữa không? Có, nhưng vì lý do khác: để chặn giờ ngoài ca, giờ lẻ như 10:07, thợ không làm dịch vụ đó. Dùng lại hàm của bước 2.
@@task
`POST /api/lich` với body `{ tho_id, dich_vu_id, ngay, gio, ten, sdt }`:

1. Đặt được: `201` kèm `{ id, ma }`. `ket_thuc` tính từ thời lượng của dịch vụ
2. Giờ không nằm trong danh sách giờ trống, hoặc bị người khác giành mất: `409` kèm `{ loi: 'Giờ này không còn trống' }`
3. Dữ liệu sai: `400`. Thông báo như bước 2, thêm `Tên không hợp lệ` (trống) và `Số điện thoại không hợp lệ` (phải là 10 chữ số, bắt đầu bằng 0)
4. Hai request cùng lúc cho một giờ: đúng một cái được `201`
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

class Loi extends Error {
  constructor(ma, loi) {
    super(loi)
    this.ma = ma
  }
}
const so = (x, ten) => {
  const n = Number(x)
  if (!Number.isInteger(n) || n < 1) throw new Loi(400, `${ten} không hợp lệ`)
  return n
}

app.get('/api/dich-vu', async (req, res) => {
  const { rows } = await pool.query('select id, ten, phut, gia from dich_vu order by id')
  res.json(rows)
})

app.get('/api/tho', async (req, res) => {
  const dichVu = so(req.query.dich_vu, 'Dịch vụ')
  const { rows } = await pool.query(
    'select t.id, t.ten from tho t join tho_dich_vu d on d.tho_id = t.id where d.dich_vu_id = $1 order by t.id',
    [dichVu],
  )
  res.json(rows)
})

const NGAY = /^\d{4}-\d{2}-\d{2}$/
const ngayDung = (x) => {
  // 2099-02-31 đúng dạng nhưng không có thật
  if (!NGAY.test(x) || new Date(x + 'T00:00:00Z').toJSON()?.slice(0, 10) !== x) throw new Loi(400, 'Ngày không hợp lệ')
  return x
}

async function gioTrong(db, tho, dichVu, ngay) {
  const { rows } = await db.query(`
    select to_char(g, 'HH24:MI') as gio
    from gio_lam l
    join tho_dich_vu td on td.tho_id = l.tho_id and td.dich_vu_id = $2
    join dich_vu d on d.id = td.dich_vu_id
    cross join lateral generate_series(
      $3::date + l.tu,
      $3::date + l.den - d.phut * interval '1 minute',
      interval '30 minutes'
    ) g
    where l.tho_id = $1
      and l.thu = extract(isodow from $3::date)
      and g > localtimestamp
      and not exists (
        select 1 from lich x
        where x.tho_id = l.tho_id and x.trang_thai = 'dat'
          and tsrange(x.bat_dau, x.ket_thuc) && tsrange(g, g + d.phut * interval '1 minute')
      )
    order by g`, [tho, dichVu, ngay])
  return rows.map((r) => r.gio)
}

app.get('/api/gio-trong', async (req, res) => {
  const { tho, dich_vu, ngay } = req.query
  res.json(await gioTrong(pool, so(tho, 'Thợ'), so(dich_vu, 'Dịch vụ'), ngayDung(ngay)))
})

app.post('/api/lich', async (req, res) => {
  const { tho_id, dich_vu_id, ngay, gio, ten, sdt } = req.body ?? {}
  const tho = so(tho_id, 'Thợ')
  const dichVu = so(dich_vu_id, 'Dịch vụ')
  ngayDung(ngay)
  if (typeof ten !== 'string' || !ten.trim()) throw new Loi(400, 'Tên không hợp lệ')
  if (!/^0\d{9}$/.test(sdt)) throw new Loi(400, 'Số điện thoại không hợp lệ')

  if (!(await gioTrong(pool, tho, dichVu, ngay)).includes(gio)) throw new Loi(409, 'Giờ này không còn trống')
  try {
    const { rows } = await pool.query(`
      insert into lich (tho_id, dich_vu_id, ten, sdt, bat_dau, ket_thuc)
      select $1, d.id, $3, $4, $5::date + $6::time, $5::date + $6::time + d.phut * interval '1 minute'
      from dich_vu d where d.id = $2
      returning id, ma`, [tho, dichVu, ten.trim(), sdt, ngay, gio])
    res.status(201).json(rows[0])
  } catch (e) {
    // 23P01: hai người bấm cùng lúc, database chặn người đến sau
    if (e.code === '23P01') throw new Loi(409, 'Giờ này không còn trống')
    throw e
  }
})

app.use((err, req, res, next) => {
  if (err instanceof Loi) return res.status(err.ma).json({ loi: err.message })
  console.error(err)
  res.status(500).json({ loi: 'Lỗi máy chủ' })
})

app.listen(3000)
@@tests
const dat = (x = {}) => request(app).post('/api/lich').send({ tho_id: 2, dich_vu_id: 1, ngay: '2099-01-12', gio: '10:00', ten: 'Lan', sdt: '0912345678', ...x })
test('Đặt được, giờ đó biến mất khỏi danh sách', async () => { const r = await dat(); expect(r.status).toBe(201); expect(r.body.ma).toMatch(/^[0-9a-f-]{36}$/); expect(await trong(2, 1, '2099-01-12')).not.toContain('10:00') })
test('Giờ kết thúc tính theo dịch vụ', async () => { const r = await dat({ tho_id: 1, dich_vu_id: 2, gio: '13:30' }); expect(r.status).toBe(201); expect(await sql(`select to_char(ket_thuc, 'HH24:MI') as den from lich where id = ${r.body.id}`)).toEqual([{ den: '15:00' }]) })
test('Giờ đã có người, giờ lẻ, ngoài ca, sai dịch vụ', async () => { for (const x of [{}, { gio: '10:07' }, { gio: '14:00' }, { gio: '25:99' }, { gio: undefined }, { dich_vu_id: 2, gio: '11:00' }]) { const r = await dat(x); expect([r.status, r.body.loi], JSON.stringify(x)).toEqual([409, 'Giờ này không còn trống']) } })
test('Dữ liệu khách sai', async () => { for (const [x, loi] of [[{ ten: '  ' }, 'Tên không hợp lệ'], [{ ten: undefined }, 'Tên không hợp lệ'], [{ sdt: '123' }, 'Số điện thoại không hợp lệ'], [{ tho_id: 'a' }, 'Thợ không hợp lệ'], [{ ngay: '2099-13-01' }, 'Ngày không hợp lệ']]) { const r = await dat({ gio: '12:00', ...x }); expect([r.status, r.body.loi]).toEqual([400, loi]) } expect((await request(app).post('/api/lich')).status, 'không có body').toBe(400) })
test('Hai người bấm cùng lúc', async () => { const kq = await Promise.all(Array.from({ length: 5 }, (_, i) => dat({ gio: '13:00', ten: 'Khách ' + i }))); expect(kq.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]) })
test('Ký tự lạ trong tên không phá được câu lệnh', async () => { const ten = "Robert'); drop table lich;--"; const r = await dat({ gio: '12:30', ten }); expect(r.status).toBe(201); expect(await sql(`select ten from lich where id = ${r.body.id}`)).toEqual([{ ten }]) })
@@hints
- Gọi lại hàm giờ trống của bước 2 rồi kiểm tra includes(gio).
- insert ... select từ dich_vu để tính giờ kết thúc ngay trong câu lệnh.
- Bọc riêng câu insert trong try...catch: e.code === '23P01' thì ném Loi(409, ...), lỗi khác thì ném lại.

@@lesson da-dat-lich-4 | Bước 4: Tra và hủy bằng mã | medium | 16
@@theory
Khách không có tài khoản. Họ nhận một đường link chứa **mã**, ai có mã thì xem và hủy được. Vì vậy mã phải không đoán nổi: UUID ngẫu nhiên thì được, còn `id` tăng dần thì không, vì sửa số trên thanh địa chỉ là xem được lịch của người khác.

Đưa một chuỗi không phải UUID vào cột `uuid`, PostgreSQL sẽ báo lỗi. Với khách, mã sai dạng hay mã không tồn tại đều cùng một nghĩa: `404`.

**Hủy** không phải là xóa. Đổi `trang_thai` thành `'huy'` thì còn số liệu để biết ai hay hủy. Ràng buộc loại trừ chỉ tính lịch đang `'dat'`, nên giờ đó trống lại ngay.

Đưa mọi điều kiện vào **một** câu `update`, rồi xem `rowCount`. Bằng 0 thì mới hỏi thêm một câu để biết lý do. Nếu kiểm tra trước rồi mới update thì lại có kẽ hở như bước 3.
@@task
1. `GET /api/lich/:ma`: trả `{ ngay, gio, tho, dich_vu, gia, trang_thai }`, trong đó `tho` và `dich_vu` là tên. **Không** trả về tên và số điện thoại của khách
2. `DELETE /api/lich/:ma`: hủy được thì trả `204` không có nội dung
3. Không có mã đó, hoặc mã sai dạng: `404` kèm `Không tìm thấy lịch hẹn`
4. Đã hủy rồi: `409` kèm `Lịch này đã hủy rồi`. Còn chưa tới 2 tiếng là tới giờ hẹn: `409` kèm `Chỉ hủy được trước giờ hẹn 2 tiếng`
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

class Loi extends Error {
  constructor(ma, loi) {
    super(loi)
    this.ma = ma
  }
}
const so = (x, ten) => {
  const n = Number(x)
  if (!Number.isInteger(n) || n < 1) throw new Loi(400, `${ten} không hợp lệ`)
  return n
}

app.get('/api/dich-vu', async (req, res) => {
  const { rows } = await pool.query('select id, ten, phut, gia from dich_vu order by id')
  res.json(rows)
})

app.get('/api/tho', async (req, res) => {
  const dichVu = so(req.query.dich_vu, 'Dịch vụ')
  const { rows } = await pool.query(
    'select t.id, t.ten from tho t join tho_dich_vu d on d.tho_id = t.id where d.dich_vu_id = $1 order by t.id',
    [dichVu],
  )
  res.json(rows)
})

const NGAY = /^\d{4}-\d{2}-\d{2}$/
const ngayDung = (x) => {
  // 2099-02-31 đúng dạng nhưng không có thật
  if (!NGAY.test(x) || new Date(x + 'T00:00:00Z').toJSON()?.slice(0, 10) !== x) throw new Loi(400, 'Ngày không hợp lệ')
  return x
}

async function gioTrong(db, tho, dichVu, ngay) {
  const { rows } = await db.query(`
    select to_char(g, 'HH24:MI') as gio
    from gio_lam l
    join tho_dich_vu td on td.tho_id = l.tho_id and td.dich_vu_id = $2
    join dich_vu d on d.id = td.dich_vu_id
    cross join lateral generate_series(
      $3::date + l.tu,
      $3::date + l.den - d.phut * interval '1 minute',
      interval '30 minutes'
    ) g
    where l.tho_id = $1
      and l.thu = extract(isodow from $3::date)
      and g > localtimestamp
      and not exists (
        select 1 from lich x
        where x.tho_id = l.tho_id and x.trang_thai = 'dat'
          and tsrange(x.bat_dau, x.ket_thuc) && tsrange(g, g + d.phut * interval '1 minute')
      )
    order by g`, [tho, dichVu, ngay])
  return rows.map((r) => r.gio)
}

app.get('/api/gio-trong', async (req, res) => {
  const { tho, dich_vu, ngay } = req.query
  res.json(await gioTrong(pool, so(tho, 'Thợ'), so(dich_vu, 'Dịch vụ'), ngayDung(ngay)))
})

app.post('/api/lich', async (req, res) => {
  const { tho_id, dich_vu_id, ngay, gio, ten, sdt } = req.body ?? {}
  const tho = so(tho_id, 'Thợ')
  const dichVu = so(dich_vu_id, 'Dịch vụ')
  ngayDung(ngay)
  if (typeof ten !== 'string' || !ten.trim()) throw new Loi(400, 'Tên không hợp lệ')
  if (!/^0\d{9}$/.test(sdt)) throw new Loi(400, 'Số điện thoại không hợp lệ')

  if (!(await gioTrong(pool, tho, dichVu, ngay)).includes(gio)) throw new Loi(409, 'Giờ này không còn trống')
  try {
    const { rows } = await pool.query(`
      insert into lich (tho_id, dich_vu_id, ten, sdt, bat_dau, ket_thuc)
      select $1, d.id, $3, $4, $5::date + $6::time, $5::date + $6::time + d.phut * interval '1 minute'
      from dich_vu d where d.id = $2
      returning id, ma`, [tho, dichVu, ten.trim(), sdt, ngay, gio])
    res.status(201).json(rows[0])
  } catch (e) {
    // 23P01: hai người bấm cùng lúc, database chặn người đến sau
    if (e.code === '23P01') throw new Loi(409, 'Giờ này không còn trống')
    throw e
  }
})

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const maDung = (x) => {
  if (!UUID.test(x)) throw new Loi(404, 'Không tìm thấy lịch hẹn')
  return x
}

app.get('/api/lich/:ma', async (req, res) => {
  const { rows } = await pool.query(`
    select to_char(l.bat_dau, 'YYYY-MM-DD') as ngay, to_char(l.bat_dau, 'HH24:MI') as gio,
           t.ten as tho, d.ten as dich_vu, d.gia, l.trang_thai
    from lich l join tho t on t.id = l.tho_id join dich_vu d on d.id = l.dich_vu_id
    where l.ma = $1`, [maDung(req.params.ma)])
  if (!rows[0]) throw new Loi(404, 'Không tìm thấy lịch hẹn')
  res.json(rows[0])
})

app.delete('/api/lich/:ma', async (req, res) => {
  const ma = maDung(req.params.ma)
  const { rowCount } = await pool.query(`
    update lich set trang_thai = 'huy'
    where ma = $1 and trang_thai = 'dat' and bat_dau >= localtimestamp + interval '2 hours'`, [ma])
  if (rowCount) return res.sendStatus(204)

  const { rows } = await pool.query('select trang_thai from lich where ma = $1', [ma])
  if (!rows[0]) throw new Loi(404, 'Không tìm thấy lịch hẹn')
  throw new Loi(409, rows[0].trang_thai === 'huy' ? 'Lịch này đã hủy rồi' : 'Chỉ hủy được trước giờ hẹn 2 tiếng')
})

app.use((err, req, res, next) => {
  if (err instanceof Loi) return res.status(err.ma).json({ loi: err.message })
  console.error(err)
  res.status(500).json({ loi: 'Lỗi máy chủ' })
})

app.listen(3000)
@@tests
const huy = (ma) => request(app).delete('/api/lich/' + ma)
const LA = '00000000-0000-4000-8000-000000000000'
test('Tra lịch, không lộ thông tin khách', async () => { const { ma } = (await dat({ ngay: '2099-01-13' })).body; const r = await lay('/api/lich/' + ma); expect(r.status).toBe(200); expect(r.body).toEqual({ ngay: '2099-01-13', gio: '10:00', tho: 'Bình', dich_vu: 'Cắt tóc', gia: 80000, trang_thai: 'dat' }) })
test('Hủy xong thì giờ trống lại, dữ liệu vẫn còn', async () => { const { ma } = (await dat({ ngay: '2099-01-13', gio: '11:00' })).body; expect((await huy(ma)).status).toBe(204); expect(await trong(2, 1, '2099-01-13')).toContain('11:00'); expect((await lay('/api/lich/' + ma)).body.trang_thai).toBe('huy'); expect((await dat({ ngay: '2099-01-13', gio: '11:00' })).status, 'người khác đặt lại').toBe(201) })
test('Hủy hai lần', async () => { const { ma } = (await dat({ ngay: '2099-01-13', gio: '12:00' })).body; await huy(ma); const r = await huy(ma); expect([r.status, r.body.loi]).toEqual([409, 'Lịch này đã hủy rồi']) })
test('Mã không có hoặc sai dạng', async () => { for (const ma of [LA, 'abc', '1']) { for (const r of [await lay('/api/lich/' + ma), await huy(ma)]) expect([r.status, r.body.loi], ma).toEqual([404, 'Không tìm thấy lịch hẹn']) } })
test('Sát giờ thì không hủy được', async () => { const [{ ma }] = await sql(`insert into lich (tho_id, dich_vu_id, ten, sdt, bat_dau, ket_thuc) values (1, 1, 'Vội', '0900000001', localtimestamp + interval '1 hour', localtimestamp + interval '90 minutes') returning ma`); const r = await huy(ma); expect([r.status, r.body.loi]).toEqual([409, 'Chỉ hủy được trước giờ hẹn 2 tiếng']) })
@@hints
- Kiểm tra dạng UUID bằng biểu thức chính quy trước khi hỏi database.
- to_char(bat_dau, 'YYYY-MM-DD') và to_char(bat_dau, 'HH24:MI') tách ngày và giờ, khỏi lo múi giờ của Node.
- update ... where ma = $1 and trang_thai = 'dat' and bat_dau >= localtimestamp + interval '2 hours'

@@lesson da-dat-lich-5 | Bước 5: Báo cáo cho chủ tiệm | hard | 22
@@theory
Chủ tiệm muốn biết mỗi thợ: bao nhiêu lịch, doanh thu, và **kín** bao nhiêu phần trăm giờ làm.

Hai con số lấy từ hai bảng khác nhau: tổng giờ làm từ `gio_lam`, tổng giờ bận từ `lich`. Nối thẳng hai bảng rồi `sum` là sai, vì mỗi ca làm bị **nhân lên** theo số lịch. Hãy tính tổng riêng trong từng phần `with`, rồi mới nối lại.

`gio_lam` chỉ ghi theo thứ trong tuần. Muốn có tổng giờ làm của một khoảng ngày thì phải trải ra từng ngày bằng `generate_series`.

Thợ không có lịch nào vẫn phải hiện với số 0: `left join` và `coalesce`.

Trong PostgreSQL, `count` và `sum` của số nguyên trả về `bigint`, mà `pg` đưa về Node dưới dạng **chuỗi** để không mất chính xác. Thêm `::int` khi biết chắc số nhỏ.

Đường dẫn này chỉ dành cho chủ tiệm. Để đơn giản, dùng một khóa bí mật trong biến môi trường, gửi kèm trong header `Authorization: Bearer <khóa>`.
@@task
`GET /api/bao-cao?tu=2099-02-02&den=2099-02-08`, tính cả hai đầu:

1. Header `Authorization` phải đúng bằng `Bearer ` cộng với `process.env.JWT_SECRET`. Sai hoặc thiếu: `401` kèm `Cần khóa quản lý`
2. Trả về mảng, mỗi thợ một dòng `{ tho, so_lich, doanh_thu, kin }`, xếp theo `id` của thợ. `kin` là phần trăm số phút đã đặt trên số phút làm việc, làm tròn
3. Chỉ tính lịch chưa hủy. Thợ không có lịch thì các số là `0`
4. Ngày sai: `400` kèm `Ngày không hợp lệ`. `tu` sau `den`: `400` kèm `Khoảng ngày bị ngược`
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

class Loi extends Error {
  constructor(ma, loi) {
    super(loi)
    this.ma = ma
  }
}
const so = (x, ten) => {
  const n = Number(x)
  if (!Number.isInteger(n) || n < 1) throw new Loi(400, `${ten} không hợp lệ`)
  return n
}

app.get('/api/dich-vu', async (req, res) => {
  const { rows } = await pool.query('select id, ten, phut, gia from dich_vu order by id')
  res.json(rows)
})

app.get('/api/tho', async (req, res) => {
  const dichVu = so(req.query.dich_vu, 'Dịch vụ')
  const { rows } = await pool.query(
    'select t.id, t.ten from tho t join tho_dich_vu d on d.tho_id = t.id where d.dich_vu_id = $1 order by t.id',
    [dichVu],
  )
  res.json(rows)
})

const NGAY = /^\d{4}-\d{2}-\d{2}$/
const ngayDung = (x) => {
  // 2099-02-31 đúng dạng nhưng không có thật
  if (!NGAY.test(x) || new Date(x + 'T00:00:00Z').toJSON()?.slice(0, 10) !== x) throw new Loi(400, 'Ngày không hợp lệ')
  return x
}

async function gioTrong(db, tho, dichVu, ngay) {
  const { rows } = await db.query(`
    select to_char(g, 'HH24:MI') as gio
    from gio_lam l
    join tho_dich_vu td on td.tho_id = l.tho_id and td.dich_vu_id = $2
    join dich_vu d on d.id = td.dich_vu_id
    cross join lateral generate_series(
      $3::date + l.tu,
      $3::date + l.den - d.phut * interval '1 minute',
      interval '30 minutes'
    ) g
    where l.tho_id = $1
      and l.thu = extract(isodow from $3::date)
      and g > localtimestamp
      and not exists (
        select 1 from lich x
        where x.tho_id = l.tho_id and x.trang_thai = 'dat'
          and tsrange(x.bat_dau, x.ket_thuc) && tsrange(g, g + d.phut * interval '1 minute')
      )
    order by g`, [tho, dichVu, ngay])
  return rows.map((r) => r.gio)
}

app.get('/api/gio-trong', async (req, res) => {
  const { tho, dich_vu, ngay } = req.query
  res.json(await gioTrong(pool, so(tho, 'Thợ'), so(dich_vu, 'Dịch vụ'), ngayDung(ngay)))
})

app.post('/api/lich', async (req, res) => {
  const { tho_id, dich_vu_id, ngay, gio, ten, sdt } = req.body ?? {}
  const tho = so(tho_id, 'Thợ')
  const dichVu = so(dich_vu_id, 'Dịch vụ')
  ngayDung(ngay)
  if (typeof ten !== 'string' || !ten.trim()) throw new Loi(400, 'Tên không hợp lệ')
  if (!/^0\d{9}$/.test(sdt)) throw new Loi(400, 'Số điện thoại không hợp lệ')

  if (!(await gioTrong(pool, tho, dichVu, ngay)).includes(gio)) throw new Loi(409, 'Giờ này không còn trống')
  try {
    const { rows } = await pool.query(`
      insert into lich (tho_id, dich_vu_id, ten, sdt, bat_dau, ket_thuc)
      select $1, d.id, $3, $4, $5::date + $6::time, $5::date + $6::time + d.phut * interval '1 minute'
      from dich_vu d where d.id = $2
      returning id, ma`, [tho, dichVu, ten.trim(), sdt, ngay, gio])
    res.status(201).json(rows[0])
  } catch (e) {
    // 23P01: hai người bấm cùng lúc, database chặn người đến sau
    if (e.code === '23P01') throw new Loi(409, 'Giờ này không còn trống')
    throw e
  }
})

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const maDung = (x) => {
  if (!UUID.test(x)) throw new Loi(404, 'Không tìm thấy lịch hẹn')
  return x
}

app.get('/api/lich/:ma', async (req, res) => {
  const { rows } = await pool.query(`
    select to_char(l.bat_dau, 'YYYY-MM-DD') as ngay, to_char(l.bat_dau, 'HH24:MI') as gio,
           t.ten as tho, d.ten as dich_vu, d.gia, l.trang_thai
    from lich l join tho t on t.id = l.tho_id join dich_vu d on d.id = l.dich_vu_id
    where l.ma = $1`, [maDung(req.params.ma)])
  if (!rows[0]) throw new Loi(404, 'Không tìm thấy lịch hẹn')
  res.json(rows[0])
})

app.delete('/api/lich/:ma', async (req, res) => {
  const ma = maDung(req.params.ma)
  const { rowCount } = await pool.query(`
    update lich set trang_thai = 'huy'
    where ma = $1 and trang_thai = 'dat' and bat_dau >= localtimestamp + interval '2 hours'`, [ma])
  if (rowCount) return res.sendStatus(204)

  const { rows } = await pool.query('select trang_thai from lich where ma = $1', [ma])
  if (!rows[0]) throw new Loi(404, 'Không tìm thấy lịch hẹn')
  throw new Loi(409, rows[0].trang_thai === 'huy' ? 'Lịch này đã hủy rồi' : 'Chỉ hủy được trước giờ hẹn 2 tiếng')
})

const quanLy = (req, res, next) => {
  if (req.get('authorization') !== `Bearer ${process.env.JWT_SECRET}`) throw new Loi(401, 'Cần khóa quản lý')
  next()
}

app.get('/api/bao-cao', quanLy, async (req, res) => {
  const { tu, den } = req.query
  if (ngayDung(tu) > ngayDung(den)) throw new Loi(400, 'Khoảng ngày bị ngược')
  const { rows } = await pool.query(`
    with ngay as (
      select g::date as n from generate_series($1::date, $2::date, interval '1 day') g
    ), lam as (
      select l.tho_id, sum(extract(epoch from l.den - l.tu) / 60)::int as phut
      from ngay join gio_lam l on l.thu = extract(isodow from ngay.n)
      group by l.tho_id
    ), lam_that as (
      select x.tho_id, count(*)::int as so_lich, sum(d.gia)::int as doanh_thu, sum(d.phut)::int as phut
      from lich x join dich_vu d on d.id = x.dich_vu_id
      where x.trang_thai = 'dat' and x.bat_dau >= $1::date and x.bat_dau < $2::date + 1
      group by x.tho_id
    )
    select t.ten as tho, coalesce(lt.so_lich, 0) as so_lich, coalesce(lt.doanh_thu, 0) as doanh_thu,
           coalesce(round(100.0 * lt.phut / lam.phut), 0)::int as kin
    from tho t
    left join lam on lam.tho_id = t.id
    left join lam_that lt on lt.tho_id = t.id
    order by t.id`, [tu, den])
  res.json(rows)
})

app.use((err, req, res, next) => {
  if (err instanceof Loi) return res.status(err.ma).json({ loi: err.message })
  console.error(err)
  res.status(500).json({ loi: 'Lỗi máy chủ' })
})

app.listen(3000)
@@tests
const baoCao = (tu, den, khoa = 'Bearer ' + process.env.JWT_SECRET) => { const r = lay(`/api/bao-cao?tu=${tu}&den=${den}`); return khoa ? r.set('Authorization', khoa) : r }
test('Phải có khóa', async () => { for (const k of ['', 'Bearer sai', process.env.JWT_SECRET]) { const r = await baoCao('2099-02-02', '2099-02-02', k); expect([r.status, r.body.loi]).toEqual([401, 'Cần khóa quản lý']) } })
test('Chưa có lịch nào', async () => { expect((await baoCao('2099-02-02', '2099-02-08')).body).toEqual([{ tho: 'An', so_lich: 0, doanh_thu: 0, kin: 0 }, { tho: 'Bình', so_lich: 0, doanh_thu: 0, kin: 0 }]) })
test('Số lịch, doanh thu và độ kín', async () => { await dat({ tho_id: 1, dich_vu_id: 2, ngay: '2099-02-02', gio: '09:00' }); await dat({ tho_id: 1, ngay: '2099-02-02', gio: '13:00' }); await dat({ ngay: '2099-02-03' }); const { ma } = (await dat({ ngay: '2099-02-02' })).body; await huy(ma); expect((await baoCao('2099-02-02', '2099-02-02')).body).toEqual([{ tho: 'An', so_lich: 2, doanh_thu: 430000, kin: 29 }, { tho: 'Bình', so_lich: 0, doanh_thu: 0, kin: 0 }]) })
test('Tính cả ngày cuối, giờ làm cộng theo từng ngày', async () => { expect((await baoCao('2099-02-02', '2099-02-03')).body).toEqual([{ tho: 'An', so_lich: 2, doanh_thu: 430000, kin: 14 }, { tho: 'Bình', so_lich: 1, doanh_thu: 80000, kin: 6 }]) })
test('Khoảng ngày sai', async () => { const a = await baoCao('mai', '2099-02-03'); expect([a.status, a.body.loi]).toEqual([400, 'Ngày không hợp lệ']); const b = await baoCao('2099-02-09', '2099-02-03'); expect([b.status, b.body.loi]).toEqual([400, 'Khoảng ngày bị ngược']) })
@@hints
- Viết middleware quanLy rồi đặt giữa đường dẫn và hàm xử lý: app.get('/api/bao-cao', quanLy, ...).
- Dùng ba phần with: các ngày, tổng phút làm theo thợ, tổng phút bận theo thợ.
- Ngày cuối tính trọn ngày: bat_dau < $2::date + 1
