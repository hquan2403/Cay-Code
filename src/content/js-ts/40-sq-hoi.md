@@unit sq-1 | sql | Hỏi dữ liệu | Câu hỏi đầu tiên | sql
@@summary
Dữ liệu của mọi trang web nằm trong các bảng, và SQL là cách bạn hỏi chúng. Bạn tả kết quả mình muốn, database tự lo cách tìm.
@@goals
- Lấy đúng cột, lọc đúng dòng, sắp đúng thứ tự
- Không bị null đánh lừa
- Thêm, sửa, xóa dữ liệu mà không lỡ tay sửa cả bảng
@@guide
- Mở thẻ Dữ liệu trước khi viết. Biết bảng có cột gì rồi mới hỏi được.
- Viết từng mảnh rồi bấm Chạy: select và from trước, thêm where, cuối cùng mới tới order by.
- PostgreSQL ở đây là bản thật. Câu lệnh chạy được trong bài thì mang ra ngoài cũng chạy được.
@@project
Cài PostgreSQL hoặc mở một database miễn phí trên Neon, tạo bảng ghi lại phim bạn đã xem, rồi hỏi: phim nào điểm cao nhất, năm nào xem nhiều nhất.
@@docs
- PostgreSQL: Tutorial | https://www.postgresql.org/docs/current/tutorial-sql.html
- PostgreSQL Exercises | https://pgexercises.com/
- SQLBolt | https://sqlbolt.com/
@@setup
create table tac_gia (id int generated always as identity primary key, ten text not null, que text);
create table sach (
  id int generated always as identity primary key,
  ten text not null,
  tac_gia_id int references tac_gia(id),
  the_loai text not null,
  gia int not null,
  ton int not null default 0,
  ngay_ban date
);
create table khach (id int generated always as identity primary key, ten text not null, email text unique, thanh_pho text);
create table don (id int generated always as identity primary key, khach_id int not null references khach(id), trang_thai text not null, ngay date not null);
create table don_sach (don_id int references don(id), sach_id int references sach(id), so_luong int not null, gia int not null, primary key (don_id, sach_id));

insert into tac_gia (ten, que) values ('Tô Hoài', 'Hà Nội'), ('Nam Cao', 'Hà Nam'), ('Nguyễn Nhật Ánh', 'Quảng Nam'), ('Vũ Trọng Phụng', 'Hưng Yên'), ('Xuân Quỳnh', 'Hà Nội');
insert into sach (ten, tac_gia_id, the_loai, gia, ton, ngay_ban) values
  ('Dế Mèn phiêu lưu ký', 1, 'thiếu nhi', 50000, 40, '2024-01-10'),
  ('Chí Phèo', 2, 'truyện ngắn', 65000, 12, '2024-02-01'),
  ('Mắt biếc', 3, 'tiểu thuyết', 110000, 0, '2024-02-20'),
  ('Kính vạn hoa', 3, 'thiếu nhi', 90000, 25, '2024-05-05'),
  ('Số đỏ', 4, 'tiểu thuyết', 80000, 7, '2024-06-15'),
  ('Lão Hạc', 2, 'truyện ngắn', 45000, 30, '2025-01-03'),
  ('Cho tôi xin một vé đi tuổi thơ', 3, 'thiếu nhi', 85000, 18, '2025-03-09'),
  ('Ca dao Việt Nam', null, 'thơ', 70000, 5, null);
insert into khach (ten, email, thanh_pho) values
  ('An', 'an@thu.vn', 'Hà Nội'), ('Bình', 'binh@thu.vn', 'Đà Nẵng'), ('Chi', null, 'Hà Nội'), ('Dũng', 'dung@thu.vn', null), ('Giang', 'giang@thu.vn', 'Huế');
insert into don (khach_id, trang_thai, ngay) values
  (1, 'đã giao', '2026-01-05'), (1, 'đã giao', '2026-02-11'), (2, 'đã giao', '2026-02-14'), (3, 'đã hủy', '2026-02-20'), (2, 'đang giao', '2026-03-02'), (1, 'đang giao', '2026-03-08'), (4, 'đã giao', '2026-03-15');
insert into don_sach values
  (1, 1, 2, 50000), (1, 2, 1, 65000), (2, 4, 1, 90000), (3, 3, 1, 100000), (3, 5, 2, 80000), (4, 3, 1, 110000), (5, 7, 3, 85000), (6, 1, 1, 50000), (6, 6, 2, 45000), (7, 5, 1, 80000);

@@lesson sq-chon | Lấy cột, lọc dòng | easy | 8
@@theory
Một câu hỏi SQL đọc gần như tiếng Anh:

```sql run
with meo(ten, tuoi, can_nang) as (values ('Mun', 3, 4.2), ('Vàng', 5, 5.1), ('Mướp', 1, 2.8))
select ten, tuoi        -- lấy cột nào
from meo                -- ở bảng nào
where tuoi >= 3         -- giữ dòng nào
order by tuoi desc      -- xếp theo gì, desc là giảm dần
limit 10;               -- lấy tối đa bao nhiêu dòng
```

(Dòng `with` đầu tiên chỉ để tạo bảng tạm cho ví dụ.)

Vài điều cần nhớ:

- `select *` lấy mọi cột. Tiện khi thử, nhưng trong app hãy ghi rõ cột cần lấy.
- **Chuỗi dùng nháy đơn**: `'thiếu nhi'`. Nháy kép là tên cột, nên `"thiếu nhi"` sẽ báo lỗi không có cột đó.
- So sánh bằng chỉ một dấu `=`. Khác là `<>`.
- Không có `order by` thì thứ tự các dòng là **không hẹn trước**. Hôm nay đúng, mai có thể khác.
@@task
Tiệm sách cần danh sách sách thiếu nhi. Viết câu lệnh:

- Lấy ba cột `ten`, `gia`, `ton` của bảng `sach`
- Chỉ những cuốn có `the_loai` là `thiếu nhi`
- Đắt nhất đứng đầu
- Chỉ lấy 2 cuốn
@@starter
-- Xem các bảng ở thẻ Dữ liệu
select *
from sach;
@@solution
select ten, gia, ton
from sach
where the_loai = 'thiếu nhi'
order by gia desc
limit 2;
@@tests
test('Đúng ba cột', () => expect(cols).toEqual(['ten', 'gia', 'ton']))
test('Đúng sách, đúng thứ tự', () => expect(rows).toEqual([{ ten: 'Kính vạn hoa', gia: 90000, ton: 25 }, { ten: 'Cho tôi xin một vé đi tuổi thơ', gia: 85000, ton: 18 }]))
@@hints
- Thứ tự các phần luôn là select, from, where, order by, limit.
- where the_loai = 'thiếu nhi', dùng nháy đơn.
- order by gia desc rồi tới limit 2.

@@lesson sq-loc | Ghép điều kiện và cái bẫy null | easy | 10
@@theory
Ghép nhiều điều kiện bằng `and`, `or`, `not`. Trộn `and` với `or` thì **luôn thêm ngoặc**, vì `and` được tính trước.

```sql
where gia between 50000 and 90000        -- gồm cả hai đầu
where the_loai in ('thơ', 'thiếu nhi')   -- là một trong các giá trị
where ten ilike '%mèn%'                  -- có chứa, không phân biệt hoa thường
```

Trong `like` và `ilike`, dấu `%` thay cho một đoạn chữ bất kỳ.

**null nghĩa là không biết.** Nó không phải số 0 hay chuỗi rỗng. So sánh gì với null cũng ra "không biết", mà `where` chỉ giữ những dòng **chắc chắn đúng**:

```sql run
with khach(ten, que) as (values ('An', 'Huế'), ('Bình', null))
select ten, que = null as so_sai, que is null as so_dung, que <> 'Hà Nội' as khac_ha_noi
from khach;
```

Bình không có quê, nên `que <> 'Hà Nội'` ra null và Bình **biến mất** khỏi kết quả dù bạn không cố ý loại. Muốn giữ thì dùng `que is distinct from 'Hà Nội'`, nghĩa là "khác, tính cả null".
@@task
Lấy `ten` và `thanh_pho` của những khách **không ở Hà Nội** và **có email**. Khách chưa khai thành phố vẫn phải có mặt. Xếp theo `ten` tăng dần.
@@starter
select ten, thanh_pho
from khach
where thanh_pho <> 'Hà Nội'
order by ten;
@@solution
select ten, thanh_pho
from khach
where thanh_pho is distinct from 'Hà Nội'
  and email is not null
order by ten;
@@tests
test('Dũng chưa khai thành phố nhưng vẫn có mặt', () => expect(rows.map((r) => r.ten)).toContain('Dũng'))
test('Không có khách Hà Nội, không có khách thiếu email', () => { const t = rows.map((r) => r.ten); expect(t.includes('An')).toBe(false); expect(t.includes('Chi')).toBe(false) })
test('Đủ và đúng thứ tự', () => expect(rows).toEqual([{ ten: 'Bình', thanh_pho: 'Đà Nẵng' }, { ten: 'Dũng', thanh_pho: null }, { ten: 'Giang', thanh_pho: 'Huế' }]))
@@hints
- Dòng nào có thanh_pho là null thì thanh_pho <> 'Hà Nội' không đúng cũng không sai, nên bị bỏ.
- Dùng is distinct from, hoặc viết (thanh_pho <> 'Hà Nội' or thanh_pho is null) có ngoặc.
- Có email là email is not null, không phải email <> null.

@@lesson sq-tinh | Tính toán ngay trong câu hỏi | medium | 10
@@theory
Sau `select` không chỉ có tên cột, mà là **biểu thức** bất kỳ. Đặt tên cho nó bằng `as`:

```sql run
with hang(ten, gia, ton) as (values ('Bút', 5000, 10), ('Vở', 12000, 0), ('Tẩy', null, 3))
select ten,
       gia * ton as gia_tri,
       coalesce(gia, 0) as gia_hoac_0,          -- null thì lấy giá trị sau
       case when ton = 0 then 'hết hàng'
            when ton < 5 then 'sắp hết'
            else 'còn hàng' end as tinh_trang   -- if, else if, else
from hang;
```

- `ten || ' - ' || gia` nối chuỗi. Có một vế null thì cả kết quả là null.
- **Chia hai số nguyên ra số nguyên**: `7 / 2` là 3. Muốn 3,5 thì viết `7 / 2.0` hoặc `7::numeric / 2`.
- `round(x)`, `lower(x)`, `length(x)`, `extract(year from ngay)` là những hàm hay dùng.

Tên đặt bằng `as` dùng được ở `order by`, nhưng **không dùng được ở `where`**. Lý do: `where` chạy trước `select`, lúc đó cột mới chưa có.
@@task
Lập bảng tồn kho, mỗi dòng một cuốn sách, ba cột:

- `ten`
- `gia_tri`: giá nhân số tồn
- `tinh_trang`: `hết hàng` nếu tồn 0, `sắp hết` nếu tồn từ 1 tới 10, còn lại là `còn hàng`

Chỉ giữ những cuốn có giá trị tồn **dưới 1.000.000**. Xếp theo `gia_tri` tăng dần.
@@starter
select ten, gia * ton as gia_tri
from sach
where gia_tri < 1000000;
@@solution
select ten,
       gia * ton as gia_tri,
       case when ton = 0 then 'hết hàng'
            when ton <= 10 then 'sắp hết'
            else 'còn hàng' end as tinh_trang
from sach
where gia * ton < 1000000
order by gia_tri;
@@tests
test('Đúng tên cột', () => expect(cols).toEqual(['ten', 'gia_tri', 'tinh_trang']))
test('Đúng các dòng và thứ tự', () => expect(rows).toEqual([{ ten: 'Mắt biếc', gia_tri: 0, tinh_trang: 'hết hàng' }, { ten: 'Ca dao Việt Nam', gia_tri: 350000, tinh_trang: 'sắp hết' }, { ten: 'Số đỏ', gia_tri: 560000, tinh_trang: 'sắp hết' }, { ten: 'Chí Phèo', gia_tri: 780000, tinh_trang: 'còn hàng' }]))
@@hints
- where chạy trước select nên chưa biết gia_tri là gì. Viết lại phép nhân ở where.
- case when ton = 0 then 'hết hàng' when ton <= 10 then 'sắp hết' else 'còn hàng' end as tinh_trang

@@lesson sq-sua | Thêm, sửa, xóa | medium | 10
@@theory
```sql
insert into sach (ten, the_loai, gia) values ('Tắt đèn', 'tiểu thuyết', 60000);
update sach set gia = gia + 5000 where id = 3;
delete from sach where id = 8;
```

**Quên `where` là sửa hoặc xóa cả bảng.** Không có hộp thoại nào hỏi lại, cũng không có Ctrl+Z. Thói quen giúp bạn ngủ ngon:

1. Viết `select` với đúng `where` đó trước, xem có đúng những dòng cần đụng tới không
2. Rồi mới đổi `select ...` thành `update` hoặc `delete`

Cột không nhắc tới trong `insert` sẽ nhận giá trị mặc định, thường là null. Cột `id` ở đây tự tăng nên không cần ghi.

PostgreSQL có `returning`: vừa sửa vừa trả về các dòng đã đụng tới. Nhờ nó, server thêm một dòng xong biết ngay `id` mới, khỏi hỏi lại:

```sql run
create table viec (id int generated always as identity, ten text, xong boolean default false);
insert into viec (ten) values ('Học SQL'), ('Tập thể dục') returning id, ten;
```
@@task
Làm ba việc, theo đúng thứ tự:

1. Thêm sách `Tắt đèn`, thể loại `tiểu thuyết`, giá `60000`, tồn `20`
2. Giảm giá **10%** cho mọi cuốn `thiếu nhi`
3. Xóa những cuốn **hết hàng**, trừ những cuốn đã có trong một đơn nào đó (bảng `don_sach`)

Lệnh cuối cùng phải trả về `id` và `ten` của những cuốn đã xóa.

Có một cuốn hết hàng là `Mắt biếc`, nhưng nó đã từng được bán, nên không được đụng tới. Bài chấm có thêm sẵn một cuốn hết hàng khác.
@@setup
create table tac_gia (id int generated always as identity primary key, ten text not null, que text);
create table sach (
  id int generated always as identity primary key,
  ten text not null,
  tac_gia_id int references tac_gia(id),
  the_loai text not null,
  gia int not null,
  ton int not null default 0,
  ngay_ban date
);
create table khach (id int generated always as identity primary key, ten text not null, email text unique, thanh_pho text);
create table don (id int generated always as identity primary key, khach_id int not null references khach(id), trang_thai text not null, ngay date not null);
create table don_sach (don_id int references don(id), sach_id int references sach(id), so_luong int not null, gia int not null, primary key (don_id, sach_id));

insert into tac_gia (ten, que) values ('Tô Hoài', 'Hà Nội'), ('Nam Cao', 'Hà Nam'), ('Nguyễn Nhật Ánh', 'Quảng Nam'), ('Vũ Trọng Phụng', 'Hưng Yên'), ('Xuân Quỳnh', 'Hà Nội');
insert into sach (ten, tac_gia_id, the_loai, gia, ton, ngay_ban) values
  ('Dế Mèn phiêu lưu ký', 1, 'thiếu nhi', 50000, 40, '2024-01-10'),
  ('Chí Phèo', 2, 'truyện ngắn', 65000, 12, '2024-02-01'),
  ('Mắt biếc', 3, 'tiểu thuyết', 110000, 0, '2024-02-20'),
  ('Kính vạn hoa', 3, 'thiếu nhi', 90000, 25, '2024-05-05'),
  ('Số đỏ', 4, 'tiểu thuyết', 80000, 7, '2024-06-15'),
  ('Lão Hạc', 2, 'truyện ngắn', 45000, 30, '2025-01-03'),
  ('Cho tôi xin một vé đi tuổi thơ', 3, 'thiếu nhi', 85000, 18, '2025-03-09'),
  ('Ca dao Việt Nam', null, 'thơ', 70000, 5, null);
insert into khach (ten, email, thanh_pho) values
  ('An', 'an@thu.vn', 'Hà Nội'), ('Bình', 'binh@thu.vn', 'Đà Nẵng'), ('Chi', null, 'Hà Nội'), ('Dũng', 'dung@thu.vn', null), ('Giang', 'giang@thu.vn', 'Huế');
insert into don (khach_id, trang_thai, ngay) values
  (1, 'đã giao', '2026-01-05'), (1, 'đã giao', '2026-02-11'), (2, 'đã giao', '2026-02-14'), (3, 'đã hủy', '2026-02-20'), (2, 'đang giao', '2026-03-02'), (1, 'đang giao', '2026-03-08'), (4, 'đã giao', '2026-03-15');
insert into don_sach values
  (1, 1, 2, 50000), (1, 2, 1, 65000), (2, 4, 1, 90000), (3, 3, 1, 100000), (3, 5, 2, 80000), (4, 3, 1, 110000), (5, 7, 3, 85000), (6, 1, 1, 50000), (6, 6, 2, 45000), (7, 5, 1, 80000);
insert into sach (ten, the_loai, gia, ton) values ('Truyện cũ ngừng in', 'thơ', 20000, 0);
@@starter
-- 1. Thêm Tắt đèn

-- 2. Giảm giá sách thiếu nhi
update sach set gia = gia * 0.9;

-- 3. Xóa sách hết hàng chưa từng bán

@@solution
-- 1. Thêm Tắt đèn
insert into sach (ten, the_loai, gia, ton) values ('Tắt đèn', 'tiểu thuyết', 60000, 20);

-- 2. Giảm giá sách thiếu nhi
update sach set gia = gia * 0.9 where the_loai = 'thiếu nhi';

-- 3. Xóa sách hết hàng chưa từng bán
delete from sach
where ton = 0
  and id not in (select sach_id from don_sach)
returning id, ten;
@@tests
const gia = async (ten) => (await sql('select gia from sach where ten = $1', [ten]))[0]?.gia
test('Đã thêm Tắt đèn', async () => expect(await sql("select the_loai, gia, ton from sach where ten = 'Tắt đèn'")).toEqual([{ the_loai: 'tiểu thuyết', gia: 60000, ton: 20 }]))
test('Sách thiếu nhi giảm 10%', async () => { expect(await gia('Dế Mèn phiêu lưu ký')).toBe(45000); expect(await gia('Kính vạn hoa')).toBe(81000) })
test('Sách khác giữ nguyên giá', async () => { expect(await gia('Chí Phèo')).toBe(65000); expect(await gia('Số đỏ')).toBe(80000) })
test('Mắt biếc còn nguyên', async () => expect(await gia('Mắt biếc')).toBe(110000))
test('Lệnh cuối trả về cuốn đã xóa', async () => { expect(rows).toEqual([{ id: 9, ten: 'Truyện cũ ngừng in' }]); expect(await gia('Truyện cũ ngừng in')).toBe(undefined) })
@@hints
- update ... set gia = gia * 0.9 where the_loai = 'thiếu nhi'
- Kết quả của một câu select dùng được trong in: id not in (select sach_id from don_sach).
- Thêm returning id, ten vào cuối lệnh delete.

@@quiz sq-1-quiz | Hỏi cho đúng
? Bảng có 10 khách, 3 người có `tuoi` là null. `select * from khach where tuoi <> 20` có thể trả về nhiều nhất mấy dòng?
- 10
+ 7
- 3
> So sánh null với gì cũng ra null, mà where chỉ giữ dòng đúng. Ba người không có tuổi luôn bị bỏ.
? `select 5 / 2` trong PostgreSQL ra gì?
- 2.5
+ 2
- Lỗi
> Hai số nguyên chia nhau ra số nguyên. Muốn có phần lẻ thì đổi một vế: 5 / 2.0.
? Vì sao `where gia_tri > 100` báo lỗi dù ở trên đã có `gia * ton as gia_tri`?
- Tên cột mới phải để trong nháy kép
+ where được tính trước select nên chưa có tên đó
- Phải đặt where trước from
> Thứ tự database làm: from, where, group by, having, select, order by, limit. Vì vậy order by thì dùng được tên mới.
? Không ghi `order by` thì các dòng trả về theo thứ tự nào?
- Theo id tăng dần
- Theo thứ tự thêm vào
+ Không có gì đảm bảo
> Thường thì trông giống thứ tự thêm vào, cho tới ngày có người sửa một dòng hoặc database đổi cách tìm.
? Trước khi chạy một lệnh delete quan trọng, việc nên làm nhất là gì?
+ Chạy select với đúng điều kiện where đó để xem sẽ đụng tới những dòng nào
- Thêm limit 1
- Đổi tên bảng
> Ngoài ra có thể bọc trong transaction: begin, delete, xem lại, rồi mới commit hoặc rollback.
