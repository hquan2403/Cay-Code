@@unit sq-4 | sql | Xây dựng database | Thiết kế bảng | sql
@@summary
Code sửa được trong một buổi chiều, còn dữ liệu sai thì ở lại nhiều năm. Chương này dạy bạn đặt luật ngay trong database, để dữ liệu sai không vào được.
@@goals
- Chọn kiểu dữ liệu và ràng buộc cho từng cột
- Nối các bảng bằng khóa ngoại, kể cả quan hệ nhiều với nhiều
- Đổi cấu trúc bảng đang có dữ liệu mà không làm hỏng app
@@guide
- Vẽ các bảng ra giấy trước. Mỗi bảng là một danh từ, mỗi đường nối là một khóa ngoại.
- Với mỗi cột, hỏi hai câu: được để trống không, có được trùng không. Trả lời xong là bạn biết ràng buộc cần viết.
- Bài chấm sẽ cố nhét dữ liệu sai vào bảng của bạn. Database phải từ chối.
@@project
Thiết kế database cho một app bạn hay dùng, như Spotify hoặc Shopee. Vẽ sơ đồ trên dbdiagram.io rồi viết ra lệnh create table.
@@docs
- PostgreSQL: Constraints | https://www.postgresql.org/docs/current/ddl-constraints.html
- PostgreSQL: Don't Do This | https://wiki.postgresql.org/wiki/Don%27t_Do_This
- dbdiagram.io | https://dbdiagram.io/

@@lesson sq-tao-bang | Cái bảng biết tự bảo vệ | easy | 12
@@theory
```sql
create table san_pham (
  id        int generated always as identity primary key,
  ten       text not null,
  ma        text not null unique,
  gia       int not null check (gia >= 0),
  con_ban   boolean not null default true,
  tao_luc   timestamptz not null default now()
);
```

Mỗi ràng buộc chặn một loại dữ liệu sai:

- `primary key`: mỗi dòng có một mã duy nhất. `generated always as identity` để database tự đánh số.
- `not null`: bắt buộc có
- `unique`: không trùng
- `check (...)`: phải thỏa điều kiện
- `default`: không gửi thì lấy giá trị này

**Chọn kiểu:**

- Chữ: `text`. Không cần `varchar(255)`, muốn giới hạn thì dùng `check (length(ten) <= 100)`.
- Tiền: `int` hoặc `bigint` tính theo đồng, hay `numeric`. **Không dùng `float`**, vì nó làm tròn sai.
- Thời điểm: `timestamptz`, có múi giờ. Chỉ ngày: `date`.

Server cũng kiểm tra dữ liệu, sao phải làm hai lần? Vì server có lỗi, có người sửa thẳng database, có hai request tới cùng lúc. Database là **chốt chặn cuối**, và là chỗ duy nhất chặn được cả ba.
@@task
Tạo bảng `nguoi_dung`:

- `id`: khóa chính, tự tăng
- `email`: chữ, bắt buộc, không trùng, phải có ký tự `@`
- `ten`: chữ, bắt buộc, dài từ 2 đến 50 ký tự
- `vai_tro`: chữ, bắt buộc, mặc định `thanh_vien`, chỉ nhận `thanh_vien` hoặc `quan_tri`
- `tao_luc`: thời điểm có múi giờ, bắt buộc, mặc định là lúc thêm
@@starter
create table nguoi_dung (
  id int,
  email text,
  ten text
);
@@solution
create table nguoi_dung (
  id      int generated always as identity primary key,
  email   text not null unique check (email like '%@%'),
  ten     text not null check (length(ten) between 2 and 50),
  vai_tro text not null default 'thanh_vien' check (vai_tro in ('thanh_vien', 'quan_tri')),
  tao_luc timestamptz not null default now()
);
@@tests
const them = (cot, ...v) => sql(`insert into nguoi_dung (${cot}) values (${v.map((_, i) => '$' + (i + 1))}) returning *`, v)
test('Thêm được người dùng, có giá trị mặc định', async () => { const [r] = await them('email, ten', 'an@thu.vn', 'An'); expect(r.vai_tro).toBe('thanh_vien'); expect(r.id > 0, 'id tự tăng').toBe(true); expect(!!r.tao_luc, 'có tao_luc').toBe(true) })
test('id tự tăng, không trùng', async () => { const [a] = await them('email, ten', 'x1@thu.vn', 'Xuân'); const [b] = await them('email, ten', 'x2@thu.vn', 'Xoan'); expect(b.id).toBeGreaterThan(a.id) })
test('Email không trùng', async () => { await them('email, ten', 'trung@thu.vn', 'An'); await expect(them('email, ten', 'trung@thu.vn', 'Bình')).rejects.toThrow() })
test('Email phải có và có @', async () => { await expect(them('ten', 'Không email')).rejects.toThrow(); await expect(them('email, ten', 'khongacong', 'An')).rejects.toThrow() })
test('Tên dài từ 2 đến 50', async () => { await expect(them('email, ten', 'a1@thu.vn', 'A')).rejects.toThrow(); await expect(them('email, ten', 'a2@thu.vn', 'a'.repeat(51))).rejects.toThrow(); await them('email, ten', 'a3@thu.vn', 'a'.repeat(50)) })
test('Vai trò lạ bị từ chối', async () => { await expect(them('email, ten, vai_tro', 'h@thu.vn', 'Hải', 'trum')).rejects.toThrow(); expect((await them('email, ten, vai_tro', 'q@thu.vn', 'Quân', 'quan_tri'))[0].vai_tro).toBe('quan_tri') })
test('tao_luc có múi giờ', async () => expect(await sql("select data_type from information_schema.columns where table_name = 'nguoi_dung' and column_name = 'tao_luc'")).toEqual([{ data_type: 'timestamp with time zone' }]))
@@hints
- Một cột ghi nhiều ràng buộc nối nhau được: text not null unique check (...).
- check (length(ten) between 2 and 50) và check (vai_tro in ('thanh_vien', 'quan_tri'))
- email like '%@%' là có chứa @.

@@lesson sq-khoa-ngoai | Khóa ngoại và chuyện xóa | medium | 12
@@theory
**Khóa ngoại** hứa rằng `don.khach_id` luôn trỏ tới một khách có thật:

```sql
khach_id int not null references khach(id)
```

Thêm đơn cho khách không tồn tại thì bị từ chối. Còn xóa khách đang có đơn? Bạn chọn một trong ba:

- `on delete restrict` (gần giống mặc định): **không cho xóa**. Dùng cho dữ liệu cần giữ, như hóa đơn.
- `on delete cascade`: **xóa theo**. Dùng khi con vô nghĩa nếu thiếu cha, như dòng hàng trong đơn, bình luận của một bài viết.
- `on delete set null`: **giữ con, bỏ liên kết**. Dùng khi con vẫn có ích, như bài viết của người đã xóa tài khoản.

Chọn sai `cascade` rất đau: xóa một nhân viên và mất luôn mọi hóa đơn người đó lập.
@@task
Bảng `nguoi_dung` có sẵn. Tạo hai bảng cho blog:

**`bai_viet`**: `id` tự tăng, `tieu_de` bắt buộc, `tac_gia_id` trỏ tới người dùng. Tác giả xóa tài khoản thì bài **vẫn còn**, `tac_gia_id` thành null.

**`binh_luan`**: `id` tự tăng, `noi_dung` bắt buộc, `bai_id` bắt buộc trỏ tới bài viết, `nguoi_id` bắt buộc trỏ tới người dùng. Xóa bài thì bình luận **mất theo**. Xóa người dùng thì bình luận của người đó cũng mất theo.
@@setup
create table nguoi_dung (id int generated always as identity primary key, ten text not null);
insert into nguoi_dung (ten) values ('An'), ('Bình'), ('Chi');
@@starter
create table bai_viet (
  id int generated always as identity primary key,
  tieu_de text not null,
  tac_gia_id int
);
@@solution
create table bai_viet (
  id         int generated always as identity primary key,
  tieu_de    text not null,
  tac_gia_id int references nguoi_dung(id) on delete set null
);

create table binh_luan (
  id       int generated always as identity primary key,
  noi_dung text not null,
  bai_id   int not null references bai_viet(id) on delete cascade,
  nguoi_id int not null references nguoi_dung(id) on delete cascade
);
@@tests
const bai = async (t, tg) => (await sql('insert into bai_viet (tieu_de, tac_gia_id) values ($1, $2) returning id', [t, tg]))[0].id
const bl = (b, n, t = 'hay') => sql('insert into binh_luan (noi_dung, bai_id, nguoi_id) values ($1, $2, $3)', [t, b, n])
const dem = async (bang) => Number((await sql('select count(*) n from ' + bang))[0].n)
test('Không trỏ tới người không có thật', async () => { await expect(bai('Ma', 999)).rejects.toThrow(); const b = await bai('Thật', 1); await expect(bl(b, 999)).rejects.toThrow(); await expect(bl(999, 1)).rejects.toThrow() })
test('Bình luận bắt buộc có bài và có người', async () => { const b = await bai('X', 1); await expect(bl(b, null)).rejects.toThrow(); await expect(bl(null, 1)).rejects.toThrow() })
test('Xóa bài thì bình luận mất theo', async () => { const b = await bai('Sắp xóa', 1); await bl(b, 2); await bl(b, 3); const truoc = await dem('binh_luan'); await sql('delete from bai_viet where id = $1', [b]); expect(await dem('binh_luan')).toBe(truoc - 2) })
test('Xóa người: bài còn, bình luận mất', async () => { const b = await bai('Bài của Bình', 2); await bl(b, 2); await bl(b, 1); await sql('delete from nguoi_dung where id = 2'); expect(await sql('select tac_gia_id from bai_viet where id = $1', [b])).toEqual([{ tac_gia_id: null }]); expect(await sql('select nguoi_id from binh_luan where bai_id = $1', [b])).toEqual([{ nguoi_id: 1 }]) })
@@hints
- Ghi luật xóa ngay sau references: references nguoi_dung(id) on delete set null.
- on delete set null thì cột đó không được có not null.
- Bảng được trỏ tới phải tạo trước.

@@lesson sq-nhieu-nhieu | Nhiều với nhiều | medium | 12
@@theory
Một bài viết có nhiều thẻ, một thẻ gắn cho nhiều bài. Lưu ở đâu?

- Cột `the_1, the_2, the_3`: bài thứ tư thì sao?
- Cột `the = 'js,css,react'`: tìm chậm, đổi tên thẻ phải sửa từng dòng, không chặn được gõ sai.

Cách đúng là **bảng nối**: mỗi dòng là một cặp.

```sql
create table bai_the (
  bai_id int references bai(id) on delete cascade,
  the_id int references the(id) on delete cascade,
  primary key (bai_id, the_id)
);
```

**Khóa chính ghép hai cột** nghĩa là mỗi cặp chỉ có một lần: không gắn trùng thẻ được.

Bảng nối còn chứa được thông tin **của chính mối quan hệ**: học sinh đăng ký lớp thì có ngày đăng ký, điểm. Những thứ đó không thuộc riêng về học sinh hay lớp.

Lưu danh sách trong một cột khiến mỗi câu hỏi đều khó. Tách ra đúng bảng, mỗi thông tin nằm một chỗ, gọi là **chuẩn hóa**.
@@task
Trung tâm tiếng Anh có sẵn bảng `hoc_vien` và `lop`. Bạn hãy:

1. Tạo bảng nối `dang_ky`: `hoc_vien_id`, `lop_id`, `ngay` (kiểu date, mặc định hôm nay), `diem` (số nguyên từ 0 đến 100, được để trống). Mỗi học viên đăng ký một lớp **một lần**. Xóa học viên hoặc lớp thì đăng ký mất theo.
2. Chuyển dữ liệu từ cột `lop.danh_sach` cũ sang. Cột này ghi mã học viên cách nhau bằng dấu phẩy, ví dụ `1,2,3`.
3. Xóa cột `danh_sach`.

`string_to_table('1,2,3', ',')` biến một chuỗi thành nhiều dòng:

```sql run
with lop(id, danh_sach) as (values (1, '1,2'), (2, '3'))
select id, string_to_table(danh_sach, ',')::int as hoc_vien from lop;
```
@@setup
create table hoc_vien (id int generated always as identity primary key, ten text not null);
create table lop (id int generated always as identity primary key, ten text not null, danh_sach text);
insert into hoc_vien (ten) values ('An'), ('Bình'), ('Chi'), ('Dũng');
insert into lop (ten, danh_sach) values ('IELTS tối', '1,2,3'), ('Giao tiếp sáng', '2,4'), ('Lớp mới mở', null);
@@starter
create table dang_ky (
  hoc_vien_id int,
  lop_id int
);
@@solution
create table dang_ky (
  hoc_vien_id int references hoc_vien(id) on delete cascade,
  lop_id      int references lop(id) on delete cascade,
  ngay        date not null default current_date,
  diem        int check (diem between 0 and 100),
  primary key (hoc_vien_id, lop_id)
);

insert into dang_ky (hoc_vien_id, lop_id)
select string_to_table(danh_sach, ',')::int, id
from lop;

alter table lop drop column danh_sach;
@@tests
test('Đã chuyển đủ dữ liệu cũ', async () => expect(await sql('select hoc_vien_id h, lop_id l from dang_ky order by l, h')).toEqual([{ h: 1, l: 1 }, { h: 2, l: 1 }, { h: 3, l: 1 }, { h: 2, l: 2 }, { h: 4, l: 2 }]))
test('Cột cũ đã bỏ', async () => expect((await sql("select column_name from information_schema.columns where table_name = 'lop'")).map((r) => r.column_name).sort()).toEqual(['id', 'ten']))
test('Không đăng ký trùng', async () => { await expect(sql('insert into dang_ky (hoc_vien_id, lop_id) values (1, 1)')).rejects.toThrow(); await sql('insert into dang_ky (hoc_vien_id, lop_id) values (1, 3)') })
test('Có ngày mặc định, điểm trong khoảng 0 đến 100', async () => { const [r] = await sql('insert into dang_ky (hoc_vien_id, lop_id) values (4, 1) returning ngay, diem'); expect(r.ngay !== null).toBe(true); expect(r.diem).toBe(null); await expect(sql('update dang_ky set diem = 101')).rejects.toThrow(); await expect(sql('update dang_ky set diem = -1')).rejects.toThrow() })
test('Không đăng ký cho người không có thật', async () => expect(sql('insert into dang_ky (hoc_vien_id, lop_id) values (99, 1)')).rejects.toThrow())
test('Xóa học viên thì đăng ký mất theo', async () => { await sql('delete from hoc_vien where id = 2'); expect(await sql('select * from dang_ky where hoc_vien_id = 2')).toEqual([]) })
@@hints
- primary key (hoc_vien_id, lop_id) viết ở dòng riêng, sau các cột.
- insert into ... select ...: chép thẳng kết quả của một câu select vào bảng.
- alter table lop drop column danh_sach;

@@lesson sq-doi-bang | Đổi bảng khi app đang chạy | hard | 14
@@theory
App chạy rồi thì không thể xóa bảng tạo lại. Mỗi thay đổi là một file **migration**, đánh số thứ tự, chạy đúng một lần trên mỗi database.

Cái khó là lúc đổi, **bản app cũ vẫn đang chạy**. Đổi tên cột một phát là bản cũ lỗi ngay. Nên người ta chia thành các bước mà bước nào cũng an toàn:

1. **Thêm** cột mới, cho phép null
2. **Điền** dữ liệu cho các dòng cũ
3. App mới ghi vào cột mới
4. **Siết** lại: `not null`, `unique`
5. Cột cũ không ai dùng nữa mới xóa

Thêm cột `not null` mà không có `default` vào bảng đang có dòng thì lỗi ngay, vì các dòng cũ chưa có giá trị.

```sql run
create table t (ten text);
insert into t values ('An'), ('Bình');
alter table t add column cap int;
update t set cap = 1 where cap is null;
alter table t alter column cap set not null, alter column cap set default 1;
select * from t;
```

`split_part('a b c', ' ', 1)` lấy phần đầu. `row_number()` đánh số được trong lúc `update ... from (...)`.
@@task
Bảng `khach` đang có dữ liệu. Viết migration thêm cột `ma`:

- Các dòng cũ nhận mã `KH-0001`, `KH-0002`... theo thứ tự `id`. Id có thể bị thủng lỗ, nhưng mã thì liền nhau.
- Sau đó `ma` là bắt buộc và không trùng
- Chuẩn hóa `email` về chữ thường, bỏ khoảng trắng hai đầu, rồi thêm ràng buộc không trùng. Nếu sau khi chuẩn hóa mà trùng thì giữ email cho khách có `id` **nhỏ nhất**, các khách kia để null.

`lpad('7', 4, '0')` ra `0007`. `trim(...)` bỏ khoảng trắng.
@@setup
create table khach (id int primary key, ten text not null, email text);
insert into khach values (1, 'An', 'an@thu.vn'), (3, 'Bình', ' Binh@Thu.vn '), (4, 'Chi', null), (9, 'An nữa', 'AN@thu.vn'), (12, 'Dũng', 'dung@thu.vn');
@@starter
alter table khach add column ma text not null unique;
@@solution
alter table khach add column ma text;

update khach k
set ma = 'KH-' || lpad(x.so::text, 4, '0')
from (select id, row_number() over (order by id) as so from khach) x
where x.id = k.id;

alter table khach alter column ma set not null;
alter table khach add constraint khach_ma_key unique (ma);

update khach set email = lower(trim(email));

update khach k
set email = null
where exists (select 1 from khach t where t.email = k.email and t.id < k.id);

alter table khach add constraint khach_email_key unique (email);
@@tests
test('Mã liền nhau theo id', async () => expect((await sql('select id, ma from khach order by id')).map((r) => r.id + ' ' + r.ma)).toEqual(['1 KH-0001', '3 KH-0002', '4 KH-0003', '9 KH-0004', '12 KH-0005']))
test('Email đã chuẩn hóa, trùng thì giữ của người đầu', async () => expect((await sql('select email from khach order by id')).map((r) => r.email)).toEqual(['an@thu.vn', 'binh@thu.vn', null, null, 'dung@thu.vn']))
test('Từ giờ mã bắt buộc và không trùng', async () => { await expect(sql("insert into khach (id, ten) values (20, 'Thiếu mã')")).rejects.toThrow(); await expect(sql("insert into khach (id, ten, ma) values (21, 'Trùng', 'KH-0001')")).rejects.toThrow() })
test('Email không trùng nữa', async () => { await sql("insert into khach (id, ten, ma, email) values (30, 'Mới', 'KH-0030', 'moi@thu.vn')"); await expect(sql("insert into khach (id, ten, ma, email) values (31, 'Mới 2', 'KH-0031', 'moi@thu.vn')")).rejects.toThrow() })
@@hints
- Bước 1 thêm cột không có ràng buộc gì. Điền xong mới set not null và add constraint ... unique.
- update khach k set ma = ... from (select id, row_number() over (order by id) as so from khach) x where x.id = k.id
- Tìm email trùng: tồn tại một khách khác cùng email có id nhỏ hơn.

@@quiz sq-4-quiz | Thiết kế
? Lưu giá tiền bằng kiểu nào?
- float
+ int theo đồng, hoặc numeric
- text
> float lưu gần đúng, 0.1 + 0.2 ra 0.30000000000000004. Cộng nhiều hóa đơn là lệch sổ.
? Xóa một đơn hàng thì các dòng hàng bên trong nên thế nào?
+ on delete cascade, vì dòng hàng không có nghĩa khi thiếu đơn
- on delete set null
- Để mặc định rồi tự xóa trong code
> Với hóa đơn đã xuất thì khác: thường không cho xóa hẳn, chỉ đánh dấu đã hủy.
? Người dùng thích nhiều bài hát, bài hát được nhiều người thích. Thiết kế thế nào?
- Cột danh sách id bài hát trong bảng người dùng
+ Bảng nối với khóa chính gồm hai cột id
- Thêm cột nguoi_dung_id vào bảng bài hát
> Bảng nối còn chứa được ngày thích, và khóa chính ghép chặn được việc thích hai lần.
? Vì sao kiểm tra email trùng bằng select trước rồi insert vẫn có thể lọt?
- select không thấy dòng mới thêm
+ Hai request có thể cùng select khi chưa ai insert
- insert chạy trước select
> Chỉ ràng buộc unique trong database mới chặn được. Server bắt lỗi 23505 rồi trả về 409.
? Thêm cột bắt buộc vào bảng 5 triệu dòng đang chạy, bước đầu tiên là gì?
- alter table ... add column ... not null
+ Thêm cột cho phép null
- Tạo bảng mới rồi đổi tên
> Sau đó điền dần dữ liệu theo từng lô, cuối cùng mới set not null.
