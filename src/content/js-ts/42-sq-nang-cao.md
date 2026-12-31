@@unit sq-3 | sql | Hỏi dữ liệu | Câu hỏi nhiều tầng | sql
@@summary
Top 3 của mỗi nhóm, tổng cộng dồn, cây danh mục nhiều cấp. Đây là những câu mà người mới thường kéo hết dữ liệu về rồi viết vòng lặp.
@@goals
- Chia câu hỏi khó thành từng bước có tên bằng with
- Dùng hàm cửa sổ để xếp hạng và so với dòng trước
- Đi hết một cây bằng with recursive
@@guide
- Chạy riêng từng khối with để xem kết quả trung gian. Cách này gỡ lỗi nhanh nhất.
- Hàm cửa sổ không gom dòng. Đó là khác biệt lớn nhất so với group by.
- Phần đệ quy hơi lạ lúc đầu. Hãy đọc nó như một vòng lặp: bắt đầu từ đâu, mỗi vòng thêm gì, khi nào dừng.
@@project
Viết báo cáo cho database của bạn: mỗi thể loại lấy hai phim điểm cao nhất, và số phim xem mỗi tháng so với tháng trước.
@@docs
- PostgreSQL: WITH Queries | https://www.postgresql.org/docs/current/queries-with.html
- PostgreSQL: Window Functions | https://www.postgresql.org/docs/current/tutorial-window.html
- Modern SQL | https://modern-sql.com/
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

@@lesson sq-cte | Đặt tên cho từng bước | medium | 10
@@theory
`with` cho bạn đặt tên cho một kết quả trung gian rồi dùng nó như một bảng. Giống như tách một hàm dài thành các biến có tên:

```sql run
with diem(ten, mon, d) as (values ('An', 'Toán', 8), ('An', 'Văn', 6), ('Bình', 'Toán', 9), ('Bình', 'Văn', 9)),
tb as (
  select ten, avg(d) as trung_binh from diem group by ten
),
ca_lop as (
  select avg(trung_binh) as chung from tb
)
select ten, round(trung_binh, 1) as trung_binh
from tb, ca_lop
where trung_binh > chung;
```

Mỗi khối đọc được những khối ở trên nó. Các khối cách nhau bằng dấu phẩy, và chỉ viết chữ `with` **một lần**.

Câu hỏi con đặt ngay trong `where` cũng được, khi nó chỉ trả về một giá trị:

```sql
where gia > (select avg(gia) from sach)
```
@@task
Tìm những **đơn hàng lớn**: đơn không bị hủy và có tổng tiền **cao hơn mức trung bình** của các đơn không bị hủy.

Trả về `don_id`, `khach` (tên) và `tong`, đơn lớn nhất đứng trước.

Gợi ý chia bước: `tien_don` tính tổng từng đơn, rồi so với trung bình của chính `tien_don`.
@@starter
with tien_don as (
  select ds.don_id, sum(ds.so_luong * ds.gia) as tong
  from don_sach ds
  group by ds.don_id
)
select * from tien_don;
@@solution
with tien_don as (
  select d.id as don_id, d.khach_id, sum(ds.so_luong * ds.gia) as tong
  from don d
  join don_sach ds on ds.don_id = d.id
  where d.trang_thai <> 'đã hủy'
  group by d.id
)
select t.don_id, k.ten as khach, t.tong
from tien_don t
join khach k on k.id = t.khach_id
where t.tong > (select avg(tong) from tien_don)
order by t.tong desc;
@@tests
test('Đúng tên cột', () => expect(cols).toEqual(['don_id', 'khach', 'tong']))
test('Đơn trên trung bình', () => expect(rows).toEqual([{ don_id: 3, khach: 'Bình', tong: 260000 }, { don_id: 5, khach: 'Bình', tong: 255000 }]))
@@hints
- Nối don ngay trong tien_don để bỏ đơn hủy trước khi tính trung bình.
- where tong > (select avg(tong) from tien_don)
- Nối khach ở câu select cuối để lấy tên.

@@lesson sq-top-nhom | Hai cuốn đắt nhất mỗi thể loại | hard | 14
@@theory
`group by` gom nhiều dòng thành một nên mất chi tiết. **Hàm cửa sổ** thì tính trên cả nhóm mà vẫn giữ nguyên từng dòng:

```sql run
with sach(ten, loai, gia) as (values ('A', 'thơ', 50), ('B', 'thơ', 70), ('C', 'truyện', 90), ('D', 'truyện', 90), ('E', 'truyện', 40))
select ten, loai, gia,
       row_number() over (partition by loai order by gia desc) as so,
       rank()       over (partition by loai order by gia desc) as hang,
       dense_rank() over (partition by loai order by gia desc) as hang_lien,
       round(avg(gia) over (partition by loai)) as tb_loai
from sach;
```

Đọc `over (partition by loai order by gia desc)` là: "chia theo loại, trong mỗi loại xếp giá giảm dần, rồi đánh số".

- `row_number`: 1, 2, 3, không bao giờ trùng
- `rank`: hai người cùng hạng 1 thì người sau hạng 3
- `dense_rank`: hai người cùng hạng 1 thì người sau hạng 2

Hàm cửa sổ tính **sau** `where`, nên không lọc trực tiếp được. Bọc nó vào `with` rồi lọc ở ngoài.
@@task
Với **mỗi thể loại**, lấy **2 cuốn đắt nhất**. Trả về `the_loai`, `ten`, `gia`, `hang` (1 hoặc 2).

Cùng giá thì cuốn có `id` nhỏ hơn đứng trước. Xếp kết quả theo thể loại rồi tới hạng.
@@starter
select the_loai, ten, gia,
       row_number() over (order by gia desc) as hang
from sach;
@@solution
with xep as (
  select the_loai, ten, gia,
         row_number() over (partition by the_loai order by gia desc, id) as hang
  from sach
)
select the_loai, ten, gia, hang
from xep
where hang <= 2
order by the_loai, hang;
@@tests
const nhom = (l) => rows.filter((r) => r.the_loai === l).map((r) => [r.ten, r.hang])
test('Mỗi nhóm nhiều nhất hai cuốn', () => { expect(rows.length).toBe(7); expect(rows.every((r) => r.hang === 1 || r.hang === 2)).toBe(true) })
test('Thiếu nhi', () => expect(nhom('thiếu nhi')).toEqual([['Kính vạn hoa', 1], ['Cho tôi xin một vé đi tuổi thơ', 2]]))
test('Nhóm chỉ có một cuốn', () => expect(nhom('thơ')).toEqual([['Ca dao Việt Nam', 1]]))
test('Thứ tự theo thể loại rồi tới hạng', () => { const g = rows.map((r) => r.the_loai + r.hang); expect(new Set(g).size).toBe(7); expect(rows.findIndex((r) => r.the_loai === 'tiểu thuyết' && r.hang === 2) - rows.findIndex((r) => r.the_loai === 'tiểu thuyết')).toBe(1) })
@@hints
- partition by the_loai để đánh số lại từ 1 trong mỗi thể loại.
- order by gia desc, id trong over giúp thứ tự luôn cố định khi trùng giá.
- where hang <= 2 phải ở bên ngoài, sau khi đã bọc vào with.

@@lesson sq-cong-don | Cộng dồn và so với lần trước | hard | 14
@@theory
Thêm `order by` vào trong `over` thì `sum` trở thành **tổng cộng dồn** tới dòng hiện tại. `lag` lấy giá trị của dòng ngay trước:

```sql run
with thang(t, tien) as (values (1, 100), (2, 140), (3, 90))
select t, tien,
       sum(tien) over (order by t) as cong_don,
       lag(tien) over (order by t) as thang_truoc,
       tien - lag(tien) over (order by t) as chenh
from thang;
```

Dòng đầu tiên không có dòng nào trước nó nên `lag` trả về null.

Gom theo tháng thì dùng `date_trunc('month', ngay)`, hoặc `to_char(ngay, 'YYYY-MM')` để ra chữ như `2026-01`.

Hàm cửa sổ chạy sau `group by`, nên viết thẳng `sum(sum(tien)) over (...)` được, nhưng tách ra `with` thì dễ đọc hơn nhiều.
@@task
Báo cáo doanh thu theo tháng của các đơn **không bị hủy**:

- `thang`: dạng `2026-01`
- `doanh_thu`: tổng `so_luong * gia` trong tháng
- `cong_don`: tổng từ đầu tới hết tháng đó
- `tang`: chênh lệch so với tháng trước, tháng đầu là `null`

Xếp theo tháng tăng dần.
@@starter
select to_char(d.ngay, 'YYYY-MM') as thang,
       sum(ds.so_luong * ds.gia) as doanh_thu
from don d
join don_sach ds on ds.don_id = d.id
group by thang
order by thang;
@@solution
with theo_thang as (
  select to_char(d.ngay, 'YYYY-MM') as thang,
         sum(ds.so_luong * ds.gia) as doanh_thu
  from don d
  join don_sach ds on ds.don_id = d.id
  where d.trang_thai <> 'đã hủy'
  group by thang
)
select thang,
       doanh_thu,
       sum(doanh_thu) over (order by thang) as cong_don,
       doanh_thu - lag(doanh_thu) over (order by thang) as tang
from theo_thang
order by thang;
@@tests
test('Đúng tên cột', () => expect(cols).toEqual(['thang', 'doanh_thu', 'cong_don', 'tang']))
test('Doanh thu từng tháng, không tính đơn hủy', () => expect(rows.map((r) => [r.thang, r.doanh_thu])).toEqual([['2026-01', 165000], ['2026-02', 350000], ['2026-03', 475000]]))
test('Cộng dồn', () => expect(rows.map((r) => r.cong_don)).toEqual([165000, 515000, 990000]))
test('So với tháng trước', () => expect(rows.map((r) => r.tang)).toEqual([null, 185000, 125000]))
@@hints
- Đưa câu gom theo tháng vào một khối with rồi tính tiếp trên nó.
- sum(doanh_thu) over (order by thang) cho tổng cộng dồn.
- doanh_thu - lag(doanh_thu) over (order by thang)

@@lesson sq-de-quy | Đi hết một cây | hard | 15
@@theory
Danh mục có danh mục con, bình luận có câu trả lời, nhân viên có quản lý. Cách lưu gọn nhất là mỗi dòng ghi `cha_id`. Nhưng cây sâu mấy tầng thì không biết trước, nên không thể viết sẵn số lần `join`.

`with recursive` lặp tới khi hết dòng mới:

```sql run
with recursive dem as (
  select 1 as n                       -- 1. bắt đầu từ đâu
  union all
  select n + 1 from dem where n < 5   -- 2. từ những dòng vừa có, thêm gì
)
select * from dem;
```

Vòng 1 có số 1. Vòng 2 lấy các dòng **vừa thêm ở vòng trước** để tạo dòng mới. Vòng nào không ra thêm dòng nào thì dừng.

Với cây thì bước 2 là: tìm con của những nút vừa tìm được.

```sql
select c.* from danh_muc c join cay on c.cha_id = cay.id
```

Mang thêm một cột đếm tầng (`tang + 1`) hoặc nối đường dẫn (`duong || ' > ' || c.ten`) đi theo cũng được.
@@task
Bảng `danh_muc` có `id`, `ten`, `cha_id`. Lấy **toàn bộ cây con** của danh mục `Điện tử`, gồm cả chính nó:

- `ten`
- `tang`: `Điện tử` là 0, con là 1, cháu là 2
- `duong`: đường dẫn từ gốc, ví dụ `Điện tử > Máy tính > Laptop`

Xếp theo `duong`.
@@setup
create table danh_muc (id int primary key, ten text not null, cha_id int references danh_muc(id));
insert into danh_muc values
  (1, 'Điện tử', null), (2, 'Gia dụng', null), (3, 'Máy tính', 1), (4, 'Điện thoại', 1),
  (5, 'Laptop', 3), (6, 'Linh kiện', 3), (7, 'Nồi chiên', 2), (8, 'Laptop chơi game', 5), (9, 'Ốp lưng', 4);
@@starter
select ten, 0 as tang, ten as duong
from danh_muc
where ten = 'Điện tử';
@@solution
with recursive cay as (
  select id, ten, 0 as tang, ten as duong
  from danh_muc
  where ten = 'Điện tử'
  union all
  select c.id, c.ten, cay.tang + 1, cay.duong || ' > ' || c.ten
  from danh_muc c
  join cay on c.cha_id = cay.id
)
select ten, tang, duong
from cay
order by duong;
@@tests
test('Đủ 7 danh mục, không lẫn Gia dụng', () => { expect(rows.length).toBe(7); expect(rows.some((r) => r.ten === 'Nồi chiên')).toBe(false) })
test('Đúng tầng', () => expect(Object.fromEntries(rows.map((r) => [r.ten, r.tang]))).toEqual({ 'Điện tử': 0, 'Máy tính': 1, 'Điện thoại': 1, Laptop: 2, 'Linh kiện': 2, 'Ốp lưng': 2, 'Laptop chơi game': 3 }))
test('Đúng đường dẫn', () => expect(rows.find((r) => r.ten === 'Laptop chơi game').duong).toBe('Điện tử > Máy tính > Laptop > Laptop chơi game'))
test('Xếp theo đường dẫn: cha đứng ngay trước con', () => expect(rows[0].ten).toBe('Điện tử'))
@@hints
- Phần đầu chọn danh mục gốc với tang là 0 và duong là chính tên nó.
- Phần sau: from danh_muc c join cay on c.cha_id = cay.id
- tang mới là cay.tang + 1, duong mới là cay.duong || ' > ' || c.ten.

@@quiz sq-3-quiz | Nhiều tầng
? Điểm 9, 9, 8. `rank()` theo điểm giảm dần cho ra gì?
- 1, 2, 3
+ 1, 1, 3
- 1, 1, 2
> row_number cho 1, 2, 3 còn dense_rank cho 1, 1, 2.
? Vì sao không viết được `where row_number() over (...) <= 3`?
- row_number chỉ dùng trong order by
+ Hàm cửa sổ được tính sau where
- Phải dùng having
> Bọc vào with hoặc câu hỏi con rồi lọc ở tầng ngoài.
? group by khác hàm cửa sổ thế nào?
+ group by gom mỗi nhóm thành một dòng, hàm cửa sổ giữ nguyên số dòng
- group by nhanh hơn
- Hàm cửa sổ không tính tổng được
> Vì vậy hàm cửa sổ hợp với những câu như mỗi dòng so với trung bình của nhóm nó.
? with recursive chạy mãi không dừng thường do đâu?
- Thiếu order by
+ Dữ liệu có vòng, ví dụ A là cha của B mà B lại là cha của A
- Bảng quá nhỏ
> Thêm điều kiện chặn theo số tầng, hoặc dùng union thay cho union all để bỏ dòng trùng.
? Lợi ích lớn nhất của with là gì?
- Luôn chạy nhanh hơn
+ Chia câu hỏi thành từng bước có tên, đọc và kiểm tra được từng bước
- Lưu kết quả lại cho lần sau
> Kết quả của with chỉ sống trong một câu lệnh. Muốn lưu lại thì cần view hoặc bảng.
