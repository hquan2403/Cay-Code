@@unit sq-5 | sql | Xây dựng database | Nhanh và không sai | sql
@@summary
Một câu lệnh chạy 2 giây có thể xuống còn 2 mili giây nhờ một dòng create index. Còn chuyển tiền nửa chừng mà mất điện thì chỉ có transaction cứu được.
@@goals
- Đọc kế hoạch chạy để biết database đang làm gì
- Tạo đúng index, đúng thứ tự cột
- Dùng transaction, khóa dòng và upsert để dữ liệu không sai khi nhiều người cùng ghi
@@guide
- Các bảng trong chương này có hàng chục nghìn dòng, đủ để thấy khác biệt.
- Thêm explain vào trước câu lệnh của bạn rồi bấm Chạy. Seq Scan là đọc cả bảng, Index Scan là tra mục lục.
- Index không miễn phí: mỗi lần ghi phải cập nhật mọi index. Chỉ tạo cho câu hỏi có thật.
@@project
Tạo một bảng 1 triệu dòng bằng generate_series trên máy bạn, đo một câu lệnh bằng explain analyze trước và sau khi thêm index.
@@docs
- Use The Index, Luke | https://use-the-index-luke.com/
- PostgreSQL: Using EXPLAIN | https://www.postgresql.org/docs/current/using-explain.html
- PostgreSQL: Transactions | https://www.postgresql.org/docs/current/tutorial-transactions.html
@@setup
create table don (id int generated always as identity primary key, khach_id int not null, trang_thai text not null, tong int not null, tao_luc timestamp not null);
insert into don (khach_id, trang_thai, tong, tao_luc)
select 1 + (i * 7919) % 100, case when i % 100 = 0 then 'chờ' else 'xong' end, 10000 + (i * 37) % 900000, timestamp '2026-01-01' + i * interval '9 minutes'
from generate_series(1, 40000) i;

@@lesson sq-index | Mục lục của bảng | medium | 12
@@theory
Tìm một từ trong cuốn sách 800 trang không có mục lục thì phải lật từng trang. Database cũng vậy. **Index** là mục lục: các giá trị được xếp sẵn, tra vài bước là tới.

`explain` cho xem kế hoạch mà không chạy thật:

```sql run
create table t as select i as id, i % 1000 as nhom from generate_series(1, 20000) i;
analyze t;
explain select * from t where nhom = 7;
create index on t (nhom);
explain select * from t where nhom = 7;
```

- **Seq Scan**: đọc cả bảng
- **Index Scan**, **Bitmap Index Scan**: dùng index
- `cost=0.00..339.00`: số ước lượng, nhỏ là nhanh

Khóa chính và cột `unique` **có sẵn index**. Khóa ngoại thì **không**, nên gần như lúc nào bạn cũng phải tự tạo.

Index bị bỏ qua khi bạn **bọc cột trong hàm**: `where lower(email) = 'an@thu.vn'` không dùng được index của `email`. Phải tạo index trên chính biểu thức đó: `create index on khach (lower(email))`.

Database cũng cố ý bỏ qua index khi phần lớn bảng đều khớp, vì lúc đó đọc thẳng còn nhanh hơn.
@@task
Bảng `don` có 40.000 đơn. Hai câu lệnh sau chạy ở mỗi lần mở trang, và cả hai đang đọc cả bảng:

```sql
select * from don where khach_id = 42;
select * from don where date(tao_luc) = '2026-03-05';
```

Tạo index để **cả hai** dùng được index. Câu thứ hai không được sửa, vì nó nằm trong một app khác.
@@starter
explain select * from don where khach_id = 42;
@@solution
create index don_khach_idx on don (khach_id);
create index don_ngay_idx on don (date(tao_luc));

explain select * from don where khach_id = 42;
@@tests
test('Tìm theo khách dùng index', async () => expect(await plan('select * from don where khach_id = 42')).toContain('Index'))
test('Tìm theo ngày dùng index', async () => expect(await plan("select * from don where date(tao_luc) = '2026-03-05'")).toContain('Index'))
test('Dữ liệu còn nguyên', async () => expect(Number((await sql('select count(*) n from don'))[0].n)).toBe(40000))
test('Không tạo index thừa', async () => expect((await sql("select indexname from pg_indexes where tablename = 'don'")).length, 'số index, kể cả khóa chính').toBe(3))
@@hints
- create index ten_index on don (khach_id);
- Cột tao_luc bị bọc trong hàm date(...), nên index phải nằm trên chính biểu thức đó.
- create index on don (date(tao_luc));

@@lesson sq-index-ghep | Thứ tự cột trong index | hard | 14
@@theory
Danh bạ xếp theo **họ rồi tới tên**. Tìm "Nguyễn" thì nhanh, tìm "Nguyễn An" còn nhanh hơn. Nhưng tìm mọi người tên "An" thì danh bạ vô dụng.

Index nhiều cột cũng vậy. `(khach_id, tao_luc)` giúp được:

- `where khach_id = 5`
- `where khach_id = 5 and tao_luc > '2026-06-01'`
- `where khach_id = 5 order by tao_luc desc limit 10`: các dòng đã xếp sẵn, chỉ việc lấy 10 dòng đầu, **khỏi sắp xếp**

Nhưng gần như không giúp gì cho `where tao_luc > ...` một mình.

**Quy tắc**: cột so sánh bằng `=` đứng trước, cột so sánh khoảng hoặc sắp xếp đứng sau.

**Index một phần** chỉ chứa những dòng cần tìm, nên rất nhỏ:

```sql
create index on don (tao_luc) where trang_thai = 'chờ';
```

Hợp khi 1% số dòng được hỏi suốt ngày, như đơn đang chờ xử lý.
@@task
Tạo đúng **hai index** cho hai màn hình:

1. **Đơn của tôi**: 10 đơn mới nhất của một khách. Kế hoạch không được có bước `Sort`.
```sql
select * from don where khach_id = 42 order by tao_luc desc limit 10;
```
2. **Đơn cần xử lý**: các đơn chờ, cũ nhất trước. Chỉ 1% số đơn ở trạng thái này, nên dùng **index một phần**.
```sql
select * from don where trang_thai = 'chờ' order by tao_luc limit 20;
```
@@starter
create index don_khach_idx on don (khach_id);
create index don_thoi_gian_idx on don (tao_luc);
@@solution
create index don_cua_khach_idx on don (khach_id, tao_luc desc);
create index don_cho_idx on don (tao_luc) where trang_thai = 'chờ';
@@tests
test('Đơn của tôi: dùng index và khỏi sắp xếp', async () => { const p = await plan('select * from don where khach_id = 42 order by tao_luc desc limit 10'); expect(p).toContain('Index Scan'); expect(p.includes('Sort'), 'có bước Sort').toBe(false); expect(p.includes('Filter'), 'phải lọc lại từng dòng').toBe(false) })
test('Đơn cần xử lý: dùng index, khỏi sắp xếp và khỏi lọc', async () => { const p = await plan("select * from don where trang_thai = 'chờ' order by tao_luc limit 20"); expect(p).toContain('Index'); expect(p.includes('Sort'), 'có bước Sort').toBe(false); expect(p.includes('Filter'), 'phải lọc lại từng dòng').toBe(false) })
test('Có một index một phần', async () => expect((await sql("select indexdef from pg_indexes where tablename = 'don'")).some((r) => / WHERE /.test(r.indexdef))).toBe(true))
test('Đúng hai index mới', async () => expect((await sql("select indexname from pg_indexes where tablename = 'don'")).length, 'số index, kể cả khóa chính').toBe(3))
@@hints
- Màn hình 1: khach_id so sánh bằng nên đứng trước, tao_luc để sắp xếp nên đứng sau.
- Màn hình 2: create index on don (tao_luc) where trang_thai = 'chờ'
- Bỏ hai index có sẵn trong bài đi, chúng không giúp đủ.

@@lesson sq-upsert | Có rồi thì sửa, chưa có thì thêm | medium | 10
@@theory
Đếm lượt xem mỗi ngày: hôm nay chưa có dòng thì thêm, có rồi thì cộng một. Viết `select` rồi `if` trong server thì hai request cùng lúc sẽ cùng thấy "chưa có" và cùng thêm.

`on conflict` gộp cả hai thành **một câu lệnh**, database lo chuyện tranh nhau:

```sql run
create table luot (trang text, ngay date, so int, primary key (trang, ngay));
insert into luot values ('/', '2026-05-01', 1)
on conflict (trang, ngay) do update set so = luot.so + 1;
insert into luot values ('/', '2026-05-01', 1)
on conflict (trang, ngay) do update set so = luot.so + excluded.so;
select * from luot;
```

- Trong ngoặc là cột bị trùng, phải có `unique` hoặc `primary key`
- `luot.so` là giá trị **đang có** trong bảng
- `excluded.so` là giá trị **bạn định thêm**
- `do nothing`: trùng thì thôi, không báo lỗi
@@task
Kho nhận một chuyến hàng trong bảng `hang_ve` (`ma`, `ten`, `so_luong`, `gia`). Nhập vào bảng `kho` bằng **một câu lệnh**:

- Mã chưa có trong kho thì thêm mới
- Mã đã có thì **cộng** số lượng, và cập nhật `gia` theo giá mới
- Tên trong kho giữ nguyên, không lấy tên từ chuyến hàng

Một mã có thể xuất hiện **nhiều lần** trong chuyến hàng. Hãy gộp chúng lại trước: cộng số lượng, lấy giá cao nhất và tên bất kỳ (`max(ten)`). Nếu không, PostgreSQL sẽ báo lỗi vì một câu lệnh không sửa một dòng hai lần được.
@@setup
create table kho (ma text primary key, ten text not null, so_luong int not null, gia int not null);
create table hang_ve (ma text, ten text, so_luong int, gia int);
insert into kho values ('BUT', 'Bút bi', 100, 5000), ('VO', 'Vở kẻ ngang', 40, 12000);
insert into hang_ve values ('BUT', 'But bi xanh', 50, 5500), ('TAY', 'Tẩy', 30, 4000), ('TAY', 'Tẩy', 20, 4500);
@@starter
insert into kho (ma, ten, so_luong, gia)
select ma, ten, so_luong, gia from hang_ve;
@@solution
insert into kho (ma, ten, so_luong, gia)
select ma, max(ten), sum(so_luong), max(gia)
from hang_ve
group by ma
on conflict (ma) do update
set so_luong = kho.so_luong + excluded.so_luong,
    gia = excluded.gia;
@@tests
const kho = () => sql('select * from kho order by ma')
test('Hàng có sẵn được cộng thêm, giữ tên cũ', async () => expect((await kho())[0]).toEqual({ ma: 'BUT', ten: 'Bút bi', so_luong: 150, gia: 5500 }))
test('Hàng mới được thêm, đã gộp hai dòng', async () => expect((await kho())[1]).toEqual({ ma: 'TAY', ten: 'Tẩy', so_luong: 50, gia: 4500 }))
test('Hàng không về thì giữ nguyên', async () => expect((await kho())[2]).toEqual({ ma: 'VO', ten: 'Vở kẻ ngang', so_luong: 40, gia: 12000 }))
@@hints
- Gộp trước: select ma, max(ten), sum(so_luong), max(gia) from hang_ve group by ma
- on conflict (ma) do update set so_luong = kho.so_luong + excluded.so_luong
- Không nhắc tới ten trong phần set thì tên cũ được giữ.

@@lesson sq-giao-dich | Tất cả hoặc không gì cả | hard | 15
@@theory
Chuyển tiền gồm hai lệnh: trừ người gửi, cộng người nhận. Server chết ở giữa là tiền biến mất. **Transaction** gói nhiều lệnh thành một khối:

```sql
begin;
update vi set so_du = so_du - 100 where id = 1;
update vi set so_du = so_du + 100 where id = 2;
commit;      -- cả hai cùng có hiệu lực. rollback thì cả hai cùng bị hủy.
```

Trước `commit`, không ai khác thấy thay đổi của bạn.

**Hai người cùng rút một lúc** thì sao? Cả hai cùng đọc thấy số dư 100, cùng trừ 100, và ví âm. Hai cách chặn:

- **Đặt điều kiện vào chính lệnh update**: `update vi set so_du = so_du - 100 where id = 1 and so_du >= 100`. Không dòng nào bị sửa nghĩa là không đủ tiền.
- **Khóa dòng khi đọc**: `select ... for update`. Người thứ hai phải chờ người thứ nhất xong.

Và luôn có `check (so_du >= 0)` làm chốt chặn cuối.

Đóng gói cả việc này thành một **hàm** trong database cũng được. Thân hàm chạy trọn trong một transaction, và `raise exception` sẽ hủy hết:

```sql run
create function chia(a int, b int) returns int language plpgsql as $$
begin
  if b = 0 then raise exception 'Không chia cho 0'; end if;
  return a / b;
end $$;
select chia(10, 2);
```

Sau một lệnh `update`, biến `found` cho biết có dòng nào được sửa không.
@@task
Viết hàm `chuyen_tien(tu int, den int, so int) returns void`:

- `so` phải lớn hơn 0, nếu không thì báo lỗi `Số tiền không hợp lệ`
- Người gửi không đủ tiền hoặc không tồn tại: báo lỗi `Không đủ tiền`
- Người nhận không tồn tại: báo lỗi `Không có người nhận`
- Thành công thì ghi thêm một dòng vào `lich_su (tu, den, so)`

Báo lỗi ở bất kỳ bước nào thì **không có gì thay đổi**.
@@setup
create table vi (id int primary key, ten text not null, so_du int not null);
create table lich_su (id int generated always as identity primary key, tu int not null, den int not null, so int not null);
insert into vi values (1, 'An', 500), (2, 'Bình', 100), (3, 'Chi', 0);
@@starter
create function chuyen_tien(tu int, den int, so int) returns void language plpgsql as $$
begin
  update vi set so_du = so_du - so where id = tu;
  update vi set so_du = so_du + so where id = den;
end $$;
@@solution
create function chuyen_tien(tu int, den int, so int) returns void language plpgsql as $$
begin
  if so <= 0 then
    raise exception 'Số tiền không hợp lệ';
  end if;

  update vi set so_du = so_du - so where id = tu and so_du >= so;
  if not found then
    raise exception 'Không đủ tiền';
  end if;

  update vi set so_du = so_du + so where id = den;
  if not found then
    raise exception 'Không có người nhận';
  end if;

  insert into lich_su (tu, den, so) values (tu, den, so);
end $$;
@@tests
const du = async () => (await sql('select so_du from vi order by id')).map((r) => r.so_du)
const chuyen = (a, b, n) => sql('select chuyen_tien($1, $2, $3)', [a, b, n])
test('Chuyển thành công và có ghi lịch sử', async () => { await chuyen(1, 2, 200); expect(await du()).toEqual([300, 300, 0]); expect(await sql('select tu, den, so from lich_su')).toEqual([{ tu: 1, den: 2, so: 200 }]) })
test('Không đủ tiền thì không đổi gì', async () => { const truoc = await du(); await expect(chuyen(3, 1, 50)).rejects.toThrow('Không đủ tiền'); expect(await du()).toEqual(truoc) })
test('Vừa đủ tiền thì được', async () => { await chuyen(1, 3, 300); expect(await du()).toEqual([0, 300, 300]) })
test('Người nhận không có: tiền người gửi còn nguyên', async () => { const truoc = await du(); await expect(chuyen(2, 99, 100)).rejects.toThrow('Không có người nhận'); expect(await du()).toEqual(truoc) })
test('Số tiền âm hoặc bằng 0', async () => { await expect(chuyen(2, 1, -50)).rejects.toThrow('Số tiền không hợp lệ'); await expect(chuyen(2, 1, 0)).rejects.toThrow('Số tiền không hợp lệ') })
test('Lần lỗi không ghi lịch sử', async () => expect((await sql('select * from lich_su')).length).toBe(2))
@@hints
- Đặt so_du >= so vào where của lệnh trừ tiền, rồi kiểm tra not found.
- raise exception ở giữa hàm sẽ hủy luôn lệnh trừ tiền đã chạy trước đó.
- Kiểm tra found sau từng lệnh update, vì nó chỉ nhớ lệnh gần nhất.

@@quiz sq-5-quiz | Nhanh và đúng
? Có index trên `(quan, gia)`. Câu nào **không** được nhờ?
- where quan = 'Ba Đình'
- where quan = 'Ba Đình' and gia < 5000000
+ where gia < 5000000
> Index xếp theo quận trước. Tìm riêng theo giá giống như tìm theo tên trong danh bạ xếp theo họ.
? Vì sao không tạo index cho mọi cột?
- PostgreSQL giới hạn 5 index
+ Mỗi lần thêm hoặc sửa dòng phải cập nhật mọi index, và chúng tốn dung lượng
- Index làm select chậm đi
> Tạo theo câu hỏi có thật, và xóa những index không ai dùng.
? Có index trên `email` nhưng `where lower(email) = 'an@thu.vn'` vẫn đọc cả bảng. Vì sao?
+ Index chứa email gốc, không chứa kết quả của lower
- lower chỉ chạy trong select
- Chuỗi không dùng index được
> Tạo index trên biểu thức lower(email), hoặc lưu email đã chuẩn hóa từ đầu.
? Hai người cùng mua món cuối cùng. Cách nào chắc nhất?
- Đọc tồn kho, thấy lớn hơn 0 thì trừ
+ update hang set ton = ton - 1 where id = 1 and ton > 0, rồi xem có dòng nào được sửa không
- Chờ 100 ms trước khi trừ
> Kiểm tra và trừ nằm trong một câu lệnh, nên không có khe hở ở giữa cho người thứ hai chen vào.
? Trong transaction có một lệnh lỗi. Các lệnh sau đó thì sao?
- Vẫn chạy bình thường
+ Đều bị từ chối cho tới khi rollback
- Transaction tự commit phần đã xong
> PostgreSQL báo current transaction is aborted. Cứ rollback rồi làm lại từ đầu.
