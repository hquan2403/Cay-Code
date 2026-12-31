@@unit sq-6 | sql | Nối với Express | Database trong server | express
@@summary
Nối Express với PostgreSQL thật. Đây là chỗ sinh ra những lỗi nổi tiếng nhất: lộ dữ liệu vì ghép chuỗi SQL, chậm vì hỏi database một trăm lần, mất tiền vì quên transaction.
@@goals
- Hỏi database từ Express bằng pool và tham số
- Chặn SQL injection từ gốc
- Dùng transaction đúng cách và tránh N+1
@@guide
- Bấm Chạy rồi mở thẻ API để tự gửi request. Server của bạn nói chuyện với PostgreSQL thật.
- Đọc câu lệnh SQL trong code trước, tự hỏi nếu người dùng gửi chuỗi kỳ quặc thì câu đó thành gì.
- Bài chấm đếm cả số câu SQL bạn gửi đi, nên cách làm chậm sẽ không qua.
@@project
Lấy một API bạn đã viết ở chặng Express, thay mảng trong bộ nhớ bằng PostgreSQL chạy trên máy hoặc trên Neon.
@@docs
- node-postgres: Queries | https://node-postgres.com/features/queries
- node-postgres: Transactions | https://node-postgres.com/features/transactions
- OWASP: SQL Injection Prevention | https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
@@setup
create table sach (id int generated always as identity primary key, ten text not null, the_loai text not null, gia int not null check (gia >= 0), ton int not null default 0 check (ton >= 0));
insert into sach (ten, the_loai, gia, ton) values
  ('Dế Mèn phiêu lưu ký', 'thiếu nhi', 50000, 40), ('Chí Phèo', 'truyện ngắn', 65000, 12), ('Mắt biếc', 'tiểu thuyết', 110000, 3), ('Kính vạn hoa', 'thiếu nhi', 90000, 25), ('Số đỏ', 'tiểu thuyết', 80000, 1);

@@lesson sq-pool | API đọc từ database thật | easy | 12
@@theory
Thư viện `pg` là cầu nối giữa Node và PostgreSQL:

```js
import pg from 'pg'
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

const { rows } = await pool.query('select * from sach where id = $1', [id])
```

- **Pool** giữ sẵn vài kết nối và cho mượn lần lượt. Mở kết nối mới mất cả chục mili giây, nên đừng mở mỗi request một cái. Cả app chỉ tạo **một** pool.
- `$1`, `$2` là chỗ trống, giá trị gửi kèm trong mảng. Bài sau bạn sẽ thấy vì sao không được ghép chuỗi.
- `rows` luôn là mảng. Tìm một dòng mà không có thì `rows[0]` là `undefined`.
- `rowCount` cho biết bao nhiêu dòng bị sửa hoặc xóa.

Trong bài, `pg` đã nối sẵn tới database nên không cần `connectionString`.
@@task
Viết ba đường dẫn:

- `GET /api/sach`: mọi cuốn sách, xếp theo `id`
- `GET /api/sach/:id`: một cuốn. Không có thì trả `404` kèm `{ loi: 'Không tìm thấy sách' }`
- `POST /api/sach` với body `{ ten, the_loai, gia }`: thêm sách, trả `201` kèm dòng vừa thêm, có cả `id`
@@starter
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

app.get('/api/sach', async (req, res) => {
  const { rows } = await pool.query('select 1 as thu')
  res.json(rows)
})

app.listen(3000)
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

app.get('/api/sach', async (req, res) => {
  const { rows } = await pool.query('select * from sach order by id')
  res.json(rows)
})

app.get('/api/sach/:id', async (req, res) => {
  const { rows } = await pool.query('select * from sach where id = $1', [req.params.id])
  if (!rows[0]) return res.status(404).json({ loi: 'Không tìm thấy sách' })
  res.json(rows[0])
})

app.post('/api/sach', async (req, res) => {
  const { ten, the_loai, gia } = req.body
  const { rows } = await pool.query(
    'insert into sach (ten, the_loai, gia) values ($1, $2, $3) returning *',
    [ten, the_loai, gia],
  )
  res.status(201).json(rows[0])
})

app.listen(3000)
@@tests
test('Danh sách', async () => { const r = await request(app).get('/api/sach'); expect(r.status).toBe(200); expect(r.body.length).toBe(5); expect(r.body[0]).toEqual({ id: 1, ten: 'Dế Mèn phiêu lưu ký', the_loai: 'thiếu nhi', gia: 50000, ton: 40 }) })
test('Một cuốn', async () => { const r = await request(app).get('/api/sach/3'); expect(r.body.ten).toBe('Mắt biếc') })
test('Không có thì 404', async () => { const r = await request(app).get('/api/sach/99'); expect(r.status).toBe(404); expect(r.body).toEqual({ loi: 'Không tìm thấy sách' }) })
test('Thêm sách, dữ liệu nằm trong database', async () => { const r = await request(app).post('/api/sach').send({ ten: 'Lão Hạc', the_loai: 'truyện ngắn', gia: 45000 }); expect(r.status).toBe(201); expect(r.body).toEqual({ id: 6, ten: 'Lão Hạc', the_loai: 'truyện ngắn', gia: 45000, ton: 0 }); expect(await sql('select ten from sach where id = 6')).toEqual([{ ten: 'Lão Hạc' }]) })
test('Tên có dấu nháy vẫn thêm được', async () => { const r = await request(app).post('/api/sach').send({ ten: "Let's go", the_loai: 'tiếng Anh', gia: 1 }); expect(r.status).toBe(201); expect(r.body.ten).toBe("Let's go") })
@@hints
- Sao chép dạng: const { rows } = await pool.query('...', [giá trị]).
- Lấy một dòng: rows[0], không có thì trả 404.
- insert ... returning * trả về dòng vừa thêm, gồm cả id và giá trị mặc định.

@@lesson sq-injection | Ô tìm kiếm mở toang cửa | medium | 14
@@theory
Đoạn này trông vô hại:

```js
pool.query(`select * from sach where ten ilike '%${tu}%'`)
```

Nhưng `tu` là chữ người dùng gõ. Nếu họ gõ `' union select id, email, mat_khau, 0, 0 from nguoi_dung --` thì câu lệnh trở thành:

```sql
select * from sach where ten ilike '%' union select id, email, mat_khau, 0, 0 from nguoi_dung --%'
```

Dấu nháy đóng chuỗi lại, phần sau thành lệnh, `--` bỏ qua đoạn thừa. Toàn bộ mật khẩu hiện ra trong kết quả tìm kiếm. Đây là **SQL injection**.

Cách chữa duy nhất đáng tin: **giá trị luôn đi riêng**, qua `$1`. Database nhận câu lệnh và dữ liệu ở hai chỗ khác nhau nên dữ liệu không bao giờ thành lệnh được. Tự thay dấu nháy bằng tay thì sớm muộn cũng sót.

```js
pool.query("select ... where ten ilike '%' || $1 || '%'", [tu])
```

**Tên cột và chiều sắp xếp thì không dùng `$1` được**, vì chúng là một phần của câu lệnh. Với chúng, dùng **danh sách cho phép**:

```js
const COT = { gia: 'gia', ten: 'ten' }
const cot = COT[req.query.xep] ?? 'id'
```
@@task
Sửa `GET /api/sach/tim`, giữ nguyên cách hoạt động:

- `tu`: tìm sách có tên chứa từ này, không phân biệt hoa thường
- `xep`: `ten` hoặc `gia`. Giá trị khác thì xếp theo `id`.
- `chieu`: `giam` thì giảm dần, còn lại tăng dần
- Chỉ trả về `id`, `ten`, `gia`

Không giá trị nào của người dùng được chui thẳng vào câu lệnh. Bài chấm sẽ thử tấn công cả ba tham số.
@@setup
create table sach (id int generated always as identity primary key, ten text not null, the_loai text not null, gia int not null);
insert into sach (ten, the_loai, gia) values ('Dế Mèn phiêu lưu ký', 'thiếu nhi', 50000), ('Chí Phèo', 'truyện ngắn', 65000), ('Mắt biếc', 'tiểu thuyết', 110000), ('Kính vạn hoa', 'thiếu nhi', 90000);
create table nguoi_dung (id int primary key, email text, mat_khau text);
insert into nguoi_dung values (1, 'sep@tiemsach.vn', 'matkhau-cua-sep');
@@starter
import express from 'express'
import pg from 'pg'

const app = express()
const pool = new pg.Pool()

app.get('/api/sach/tim', async (req, res) => {
  const { tu = '', xep = 'id', chieu = 'tang' } = req.query
  const { rows } = await pool.query(`
    select id, ten, gia from sach
    where ten ilike '%${tu}%'
    order by ${xep} ${chieu === 'giam' ? 'desc' : 'asc'}`)
  res.json(rows)
})

app.listen(3000)
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
const pool = new pg.Pool()
const COT = { ten: 'ten', gia: 'gia' }

app.get('/api/sach/tim', async (req, res) => {
  const { tu = '', xep, chieu } = req.query
  const cot = Object.hasOwn(COT, xep) ? COT[xep] : 'id'
  const { rows } = await pool.query(
    `select id, ten, gia from sach
     where ten ilike '%' || $1 || '%'
     order by ${cot} ${chieu === 'giam' ? 'desc' : 'asc'}`,
    [tu],
  )
  res.json(rows)
})

app.listen(3000)
@@tests
const tim = (q) => request(app).get('/api/sach/tim?' + new URLSearchParams(q))
test('Tìm thường vẫn đúng', async () => { const r = await tim({ tu: 'mèn' }); expect(r.body).toEqual([{ id: 1, ten: 'Dế Mèn phiêu lưu ký', gia: 50000 }]) })
test('Sắp xếp vẫn đúng', async () => { const r = await tim({ xep: 'gia', chieu: 'giam' }); expect(r.body.map((s) => s.gia)).toEqual([110000, 90000, 65000, 50000]) })
test('Không lấy trộm được mật khẩu qua tu', async () => { const r = await tim({ tu: "' union select id, mat_khau, 0 from nguoi_dung --" }); expect(r.status).toBe(200); expect(r.body, 'phải là không tìm thấy gì').toEqual([]) })
test('Không xóa được bảng', async () => { await tim({ tu: "'; drop table nguoi_dung; --" }); expect((await sql('select * from nguoi_dung')).length).toBe(1) })
test('xep lạ thì xếp theo id', async () => { const r = await tim({ xep: '(select mat_khau from nguoi_dung)' }); expect(r.status).toBe(200); expect(r.body.map((s) => s.id)).toEqual([1, 2, 3, 4]); expect(queries.some((q) => q.includes('mat_khau')), 'chữ của người dùng lọt vào câu lệnh').toBe(false) })
test('xep là tên có sẵn trong object', async () => { const r = await tim({ xep: 'constructor' }); expect(r.status).toBe(200) })
test('chieu lạ không gây lỗi', async () => { const r = await tim({ chieu: 'desc; drop table sach' }); expect(r.status).toBe(200); expect(r.body.length).toBe(4) })
@@hints
- where ten ilike '%' || $1 || '%' rồi truyền [tu]. Đừng đặt $1 bên trong dấu nháy.
- Tên cột không truyền bằng $1 được. Tra nó trong một object cố định.
- COT['constructor'] không phải undefined. Dùng Object.hasOwn(COT, xep), hoặc Map.

@@lesson sq-mua | Mua hàng trong một transaction | hard | 18
@@theory
Đặt mua gồm: trừ kho từng cuốn, tạo đơn, ghi các dòng hàng. Lỗi ở giữa thì phải hủy hết. Transaction gắn với **một kết nối**, nên không dùng `pool.query` được, vì mỗi lần gọi nó có thể mượn một kết nối khác. Phải mượn hẳn một cái:

```js
const client = await pool.connect()
try {
  await client.query('begin')
  // ... mọi câu lệnh đều qua client
  await client.query('commit')
} catch (e) {
  await client.query('rollback')
  throw e
} finally {
  client.release()     // trả lại, dù thành công hay lỗi
}
```

**Quên `release()`** ở một nhánh lỗi thì kết nối đó mất luôn. Vài chục lỗi sau, pool cạn và cả trang web đứng im. Đó là lý do nó phải nằm trong `finally`. Trong bài này pool chỉ có **một** kết nối, nên quên là thấy ngay.

Kiểm tra và trừ kho trong cùng một câu lệnh, như bài transaction ở chương trước:

```sql
update sach set ton = ton - $1 where id = $2 and ton >= $1 returning gia
```
@@task
Viết `POST /api/don` với body `{ hang: [{ sach_id, so_luong }] }`:

- Trừ kho từng cuốn. Cuốn nào không đủ thì hủy cả đơn, trả `409` kèm `{ loi: 'Không đủ hàng', sach_id }`
- Tạo một dòng trong `don` với `tong` là tổng tiền, và các dòng trong `don_sach` (có `gia` lúc mua)
- Thành công trả `201` kèm `{ id, tong }`
- `hang` trống hoặc không phải mảng thì trả `400`
- Dù kết quả ra sao, kết nối phải được trả lại cho pool

`don.tong` bắt buộc có, nên hãy trừ kho trước để biết tổng tiền rồi mới tạo đơn.
@@setup
create table sach (id int generated always as identity primary key, ten text not null, gia int not null, ton int not null check (ton >= 0));
insert into sach (ten, gia, ton) values ('Dế Mèn', 50000, 10), ('Chí Phèo', 65000, 5), ('Mắt biếc', 110000, 1);
create table don (id int generated always as identity primary key, tong int not null, tao_luc timestamptz not null default now());
create table don_sach (don_id int not null references don(id), sach_id int not null references sach(id), so_luong int not null check (so_luong > 0), gia int not null, primary key (don_id, sach_id));
@@starter
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

app.post('/api/don', async (req, res) => {
  const { hang } = req.body
  let tong = 0
  for (const h of hang) {
    const { rows } = await pool.query('update sach set ton = ton - $1 where id = $2 returning gia', [h.so_luong, h.sach_id])
    tong += rows[0].gia * h.so_luong
  }
  const { rows } = await pool.query('insert into don (tong) values ($1) returning id', [tong])
  res.status(201).json({ id: rows[0].id, tong })
})

app.listen(3000)
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
app.use(express.json())
const pool = new pg.Pool()

app.post('/api/don', async (req, res) => {
  const hang = req.body?.hang
  if (!Array.isArray(hang) || !hang.length) return res.status(400).json({ loi: 'Giỏ hàng trống' })

  const client = await pool.connect()
  try {
    await client.query('begin')
    let tong = 0
    const dong = []
    for (const { sach_id, so_luong } of hang) {
      const { rows } = await client.query(
        'update sach set ton = ton - $1 where id = $2 and ton >= $1 returning gia',
        [so_luong, sach_id],
      )
      if (!rows[0]) {
        await client.query('rollback')
        return res.status(409).json({ loi: 'Không đủ hàng', sach_id })
      }
      tong += rows[0].gia * so_luong
      dong.push([sach_id, so_luong, rows[0].gia])
    }
    const { rows: [don] } = await client.query('insert into don (tong) values ($1) returning id', [tong])
    for (const d of dong) {
      await client.query('insert into don_sach (don_id, sach_id, so_luong, gia) values ($1, $2, $3, $4)', [don.id, ...d])
    }
    await client.query('commit')
    res.status(201).json({ id: don.id, tong })
  } catch (e) {
    await client.query('rollback')
    throw e
  } finally {
    client.release()
  }
})

app.use((err, req, res, next) => res.status(500).json({ loi: 'Lỗi máy chủ' }))

app.listen(3000)
@@tests
const mua = (hang) => request(app).post('/api/don').send({ hang })
const ton = async () => (await sql('select ton from sach order by id')).map((r) => r.ton)
test('Mua thành công', async () => { const r = await mua([{ sach_id: 1, so_luong: 2 }, { sach_id: 2, so_luong: 1 }]); expect(r.status).toBe(201); expect(r.body).toEqual({ id: 1, tong: 165000 }); expect(await ton()).toEqual([8, 4, 1]); expect(await sql('select sach_id, so_luong, gia from don_sach order by sach_id')).toEqual([{ sach_id: 1, so_luong: 2, gia: 50000 }, { sach_id: 2, so_luong: 1, gia: 65000 }]) })
test('Thiếu hàng ở cuốn thứ hai thì cuốn đầu không bị trừ', async () => { const r = await mua([{ sach_id: 1, so_luong: 3 }, { sach_id: 3, so_luong: 2 }]); expect(r.status).toBe(409); expect(r.body).toEqual({ loi: 'Không đủ hàng', sach_id: 3 }); expect(await ton()).toEqual([8, 4, 1]); expect((await sql('select * from don')).length).toBe(1) })
test('Sau khi lỗi, server vẫn phục vụ tiếp', async () => { const r = await mua([{ sach_id: 3, so_luong: 1 }]); expect(r.status, 'kết nối phải được release').toBe(201); expect(await ton()).toEqual([8, 4, 0]) })
test('Lỗi bất ngờ của database cũng hủy hết và trả kết nối', async () => { const r = await mua([{ sach_id: 1, so_luong: 1 }, { sach_id: 1, so_luong: 1 }]); expect(r.status).toBe(500); expect(await ton()).toEqual([8, 4, 0]); expect((await mua([{ sach_id: 2, so_luong: 1 }])).status).toBe(201) })
test('Giỏ trống', async () => { expect((await mua([])).status).toBe(400); expect((await request(app).post('/api/don').send({})).status).toBe(400) })
@@hints
- Kiểm tra 400 trước khi connect. Sau khi connect thì mọi thứ nằm trong try.
- Trong transaction chỉ dùng client.query. Gọi pool.query ở đây sẽ kẹt, vì pool không còn kết nối nào.
- return trong try vẫn chạy finally, nên chỉ cần rollback rồi return 409.
- Trong catch: rollback rồi throw e, để middleware lỗi trả 500.

@@lesson sq-n1 | Một trăm lẻ một câu hỏi | hard | 16
@@theory
Trang chủ hiện 50 bài viết, mỗi bài kèm tên tác giả và các thẻ:

```js
const { rows: bai } = await pool.query('select * from bai limit 50')
for (const b of bai) {
  b.the = (await pool.query('select ten from the where bai_id = $1', [b.id])).rows
}
```

1 câu lấy danh sách, rồi **mỗi bài thêm một câu**: 51 câu. Mỗi câu chỉ 1 ms nhưng còn thời gian đi về giữa hai máy, cộng lại thành cả trăm ms. Đây là lỗi **N+1**, và ORM che nó rất kỹ.

Hai cách sửa:

**Hỏi gộp**: lấy hết id rồi hỏi một lần, sau đó ghép lại trong code.

```js
pool.query('select * from the where bai_id = any($1)', [bai.map((b) => b.id)])
```

**Để database ghép luôn** thành JSON:

```sql run
with bai(id, ten) as (values (1, 'Bài A'), (2, 'Bài B')),
     the(bai_id, ten) as (values (1, 'js'), (1, 'css'))
select b.id, b.ten,
       coalesce(json_agg(t.ten order by t.ten) filter (where t.ten is not null), '[]') as the
from bai b left join the t on t.bai_id = b.id
group by b.id, b.ten order by b.id;
```

`filter (where ...)` bỏ dòng null mà left join tạo ra cho bài không có thẻ.
@@task
`GET /api/bai` trả về mọi bài, mới nhất trước:

```json
[{ "id": 3, "tieu_de": "...", "tac_gia": "An", "the": ["css", "js"], "so_binh_luan": 2 }]
```

`the` xếp theo tên, không có thẻ thì là mảng trống. `so_binh_luan` là **số**, không phải chuỗi.

Code hiện tại đúng nhưng gửi hàng chục câu SQL. Viết lại để dùng **nhiều nhất 3 câu**, dù có bao nhiêu bài.

Coi chừng: nối cùng lúc cả thẻ lẫn bình luận vào bài thì các dòng nhân với nhau và đếm sai. `count(*)` của `pg` trả về chuỗi vì nó là số 64 bit, nên đổi bằng `::int`.
@@setup
create table nguoi (id int primary key, ten text);
create table bai (id int primary key, tieu_de text, nguoi_id int references nguoi(id));
create table the (bai_id int references bai(id), ten text);
create table binh_luan (id int generated always as identity primary key, bai_id int references bai(id), noi_dung text);
insert into nguoi values (1, 'An'), (2, 'Bình');
insert into bai select i, 'Bài số ' || i, 1 + i % 2 from generate_series(1, 20) i;
insert into the values (20, 'js'), (20, 'css'), (19, 'react'), (3, 'sql');
insert into binh_luan (bai_id, noi_dung) values (20, 'hay'), (20, 'quá hay'), (20, 'cảm ơn'), (18, 'ok');
@@starter
import express from 'express'
import pg from 'pg'

const app = express()
const pool = new pg.Pool()

app.get('/api/bai', async (req, res) => {
  const { rows: bai } = await pool.query('select * from bai order by id desc')
  const kq = []
  for (const b of bai) {
    const tacGia = await pool.query('select ten from nguoi where id = $1', [b.nguoi_id])
    const the = await pool.query('select ten from the where bai_id = $1 order by ten', [b.id])
    const bl = await pool.query('select id from binh_luan where bai_id = $1', [b.id])
    kq.push({ id: b.id, tieu_de: b.tieu_de, tac_gia: tacGia.rows[0].ten, the: the.rows.map((t) => t.ten), so_binh_luan: bl.rows.length })
  }
  res.json(kq)
})

app.listen(3000)
@@solution
import express from 'express'
import pg from 'pg'

const app = express()
const pool = new pg.Pool()

app.get('/api/bai', async (req, res) => {
  const { rows } = await pool.query(`
    select b.id, b.tieu_de, n.ten as tac_gia,
      coalesce((select json_agg(t.ten order by t.ten) from the t where t.bai_id = b.id), '[]') as the,
      (select count(*)::int from binh_luan bl where bl.bai_id = b.id) as so_binh_luan
    from bai b
    join nguoi n on n.id = b.nguoi_id
    order by b.id desc`)
  res.json(rows)
})

app.listen(3000)
@@tests
test('Đúng nội dung bài có thẻ và bình luận', async () => { const r = await request(app).get('/api/bai'); expect(r.status).toBe(200); expect(r.body.length).toBe(20); expect(r.body[0]).toEqual({ id: 20, tieu_de: 'Bài số 20', tac_gia: 'An', the: ['css', 'js'], so_binh_luan: 3 }) })
test('Bài không có thẻ, không có bình luận', async () => { const r = await request(app).get('/api/bai'); expect(r.body.find((b) => b.id === 7)).toEqual({ id: 7, tieu_de: 'Bài số 7', tac_gia: 'Bình', the: [], so_binh_luan: 0 }) })
test('Nhiều nhất 3 câu SQL', async () => { const truoc = queries.length; await request(app).get('/api/bai'); expect(queries.length - truoc, 'số câu SQL').toBeLessThan(4) })
@@hints
- Nối bảng nguoi thẳng vào câu đầu là bớt được 20 câu.
- Cách 1: hỏi thẻ và số bình luận bằng where bai_id = any($1), rồi gom vào Map theo bai_id.
- Cách 2: đặt câu hỏi con ngay trong select, dùng json_agg cho thẻ và count(*)::int cho bình luận.

@@quiz sq-6-quiz | SQL trong server
? Chỗ nào **không** dùng được tham số `$1`?
- Giá trị trong where
- Giá trị trong insert
+ Tên cột trong order by
> Tham số chỉ thay cho giá trị. Tên cột phải lấy từ danh sách cho phép do bạn viết sẵn.
? Transaction viết bằng nhiều lần `pool.query('begin')`, `pool.query('update ...')` sai ở đâu?
- begin không gửi qua pool được
+ Mỗi lần gọi có thể rơi vào một kết nối khác, nên các lệnh không nằm chung transaction
- Chậm hơn
> Mượn một client bằng pool.connect() rồi dùng nó cho cả khối.
? App chạy vài giờ rồi treo, mọi request chờ mãi, database vẫn khỏe. Nghi gì?
+ Có nhánh code mượn kết nối mà không release
- Bảng thiếu index
- Hết ổ cứng
> Pool mặc định có 10 kết nối. Rò rỉ 10 lần là không ai mượn được nữa.
? Bắt lỗi email trùng khi đăng ký, cách nào đúng nhất?
- select kiểm tra trước rồi insert
+ insert luôn, bắt lỗi có code 23505 rồi trả 409
- Tắt ràng buộc unique
> Có thể select trước để báo sớm cho đẹp, nhưng vẫn phải bắt lỗi 23505 vì hai request có thể tới cùng lúc.
? Dấu hiệu của N+1 là gì?
- Một câu SQL chạy quá lâu
+ Số câu SQL tăng theo số dòng hiện trên trang
- Database hết bộ nhớ
> Bật log SQL ở máy mình khi viết code. Thấy cùng một câu lặp lại hàng chục lần là biết ngay.
