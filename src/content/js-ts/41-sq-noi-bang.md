@@unit sq-2 | sql | Hỏi dữ liệu | Nối bảng và gom nhóm | sql
@@summary
Dữ liệu thật nằm rải ở nhiều bảng. Nối chúng lại và gom thành con số là hai việc bạn sẽ làm mỗi ngày.
@@goals
- Nối hai, ba bảng qua khóa ngoại
- Biết khi nào dùng join, khi nào dùng left join
- Đếm, cộng, tính trung bình theo nhóm mà không đếm trùng
@@guide
- Trước khi viết join, nói thành câu: mỗi dòng kết quả là một cái gì? Một đơn? Một khách? Một cuốn sách?
- Số ra to bất thường thường là do join làm nhân bản dòng. Bỏ group by đi và nhìn các dòng thô.
- Đặt tên ngắn cho bảng: from sach s join tac_gia t on t.id = s.tac_gia_id.
@@project
Với database phim của bạn, thêm bảng diễn viên rồi hỏi: ai đóng nhiều phim nhất, thể loại nào điểm trung bình cao nhất.
@@docs
- PostgreSQL: Joins Between Tables | https://www.postgresql.org/docs/current/tutorial-join.html
- PostgreSQL: Aggregate Functions | https://www.postgresql.org/docs/current/tutorial-agg.html
- A Visual Explanation of SQL Joins | https://blog.codinghorror.com/a-visual-explanation-of-sql-joins/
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

@@lesson sq-join | Nối hai bảng | easy | 10
@@theory
Bảng `sach` không ghi tên tác giả mà chỉ ghi `tac_gia_id`. Nhờ vậy đổi tên tác giả chỉ phải sửa một chỗ. Khi cần xem cả hai, bạn **nối** chúng:

```sql run
with tac_gia(id, ten) as (values (1, 'Tô Hoài'), (2, 'Nam Cao')),
     sach(ten, tac_gia_id) as (values ('Dế Mèn', 1), ('Chí Phèo', 2), ('Lão Hạc', 2), ('Ca dao', null))
select s.ten as sach, t.ten as tac_gia
from sach s
join tac_gia t on t.id = s.tac_gia_id;
```

`on` là điều kiện ghép cặp. Với mỗi cuốn sách, database tìm dòng tác giả khớp rồi ghép hai dòng thành một.

- `s` và `t` là tên tắt của bảng. Hai bảng cùng có cột `ten` nên phải viết `s.ten`, `t.ten`.
- `Ca dao` không có tác giả nên **không khớp với ai và biến mất**. Bài sau sẽ giữ nó lại.
- Nam Cao có hai cuốn nên xuất hiện hai lần. Join một với nhiều luôn làm bên "một" bị lặp.

Nối ba bảng thì viết thêm một `join` nữa, cứ thế nối tiếp.
@@task
Liệt kê những gì khách đã mua trong các đơn **đã giao**. Mỗi dòng là một cuốn trong một đơn, gồm:

- `khach`: tên khách
- `sach`: tên sách
- `so_luong`

Xếp theo tên khách, rồi tới tên sách. Bạn cần nối bốn bảng: `don`, `khach`, `don_sach`, `sach`.
@@starter
select k.ten as khach
from don d
join khach k on k.id = d.khach_id;
@@solution
select k.ten as khach, s.ten as sach, ds.so_luong
from don d
join khach k on k.id = d.khach_id
join don_sach ds on ds.don_id = d.id
join sach s on s.id = ds.sach_id
where d.trang_thai = 'đã giao'
order by k.ten, s.ten;
@@tests
test('Đúng tên cột', () => expect(cols).toEqual(['khach', 'sach', 'so_luong']))
test('Chỉ đơn đã giao', () => { expect(rows.length).toBe(6); expect(rows.some((r) => r.khach === 'Chi')).toBe(false) })
test('Đúng nội dung và thứ tự', () => expect(rows.map((r) => [r.khach, r.sach, r.so_luong])).toEqual([['An', 'Chí Phèo', 1], ['An', 'Dế Mèn phiêu lưu ký', 2], ['An', 'Kính vạn hoa', 1], ['Bình', 'Mắt biếc', 1], ['Bình', 'Số đỏ', 2], ['Dũng', 'Số đỏ', 1]]))
@@hints
- don_sach là cầu nối: nó có don_id trỏ tới đơn và sach_id trỏ tới sách.
- join don_sach ds on ds.don_id = d.id rồi join sach s on s.id = ds.sach_id
- where d.trang_thai = 'đã giao' đặt sau tất cả các join.

@@lesson sq-left | Giữ cả những dòng không khớp | medium | 10
@@theory
`join` chỉ giữ cặp khớp. **`left join` giữ mọi dòng của bảng bên trái**, bên phải không có ai khớp thì điền null:

```sql run
with khach(id, ten) as (values (1, 'An'), (2, 'Bình')),
     don(khach_id, ngay) as (values (1, '05/01'), (1, '11/02'))
select k.ten, d.ngay
from khach k
left join don d on d.khach_id = k.id;
```

Nhờ đó tìm được những gì **thiếu**: khách chưa mua gì, sách chưa ai mua. Giữ mọi dòng rồi lọc những dòng mà bên phải trống:

```sql
where d.id is null
```

**Bẫy hay gặp**: đặt điều kiện của bảng bên phải vào `where`.

```sql
left join don d on d.khach_id = k.id
where d.trang_thai = 'đã giao'      -- dòng null bị loại, left join thành join
```

Muốn "nối với đơn đã giao, nhưng vẫn giữ mọi khách" thì điều kiện phải nằm trong `on`:

```sql
left join don d on d.khach_id = k.id and d.trang_thai = 'đã giao'
```
@@task
Cửa hàng muốn gửi thư mời quay lại cho khách **chưa có đơn nào được giao thành công**. Khách chỉ có đơn đã hủy cũng tính.

Trả về cột `ten`, xếp theo tên.
@@starter
select k.ten
from khach k
left join don d on d.khach_id = k.id
where d.trang_thai = 'đã giao'
  and d.id is null
order by k.ten;
@@solution
select k.ten
from khach k
left join don d on d.khach_id = k.id and d.trang_thai = 'đã giao'
where d.id is null
order by k.ten;
@@tests
test('Chi (đơn bị hủy) và Giang (chưa mua gì)', () => expect(rows).toEqual([{ ten: 'Chi' }, { ten: 'Giang' }]))
@@hints
- Điều kiện d.trang_thai = 'đã giao' ở where mâu thuẫn với d.id is null, nên không dòng nào qua được.
- Chuyển điều kiện trạng thái lên on. where chỉ còn d.id is null.

@@lesson sq-nhom | Đếm và cộng theo nhóm | medium | 12
@@theory
`count`, `sum`, `avg`, `min`, `max` gom nhiều dòng thành một con số. Thêm `group by` thì ra **một con số cho mỗi nhóm**:

```sql run
with sach(ten, loai, gia) as (values ('A', 'thơ', 50), ('B', 'thơ', 70), ('C', 'truyện', 90))
select loai, count(*) as so_cuon, sum(gia) as tong, round(avg(gia)) as trung_binh
from sach
group by loai
order by tong desc;
```

Quy tắc duy nhất phải nhớ: mỗi cột sau `select` hoặc **nằm trong `group by`**, hoặc **nằm trong hàm gom**. Database không biết chọn `ten` nào trong hai cuốn thơ, nên nó báo lỗi.

Lọc nhóm thì dùng `having`, vì `where` chạy trước khi có nhóm:

```sql
where trang_thai = 'đã giao'   -- bỏ dòng trước khi gom
group by khach_id
having sum(tien) > 200000      -- bỏ nhóm sau khi gom
```

- `count(*)` đếm dòng. `count(cot)` đếm những dòng mà cột đó **khác null**. `count(distinct cot)` đếm giá trị khác nhau.
@@task
Tính doanh thu theo thể loại, **không tính đơn đã hủy**. Mỗi dòng gồm:

- `the_loai`
- `so_ban`: tổng số cuốn bán được
- `doanh_thu`: tổng `so_luong * gia`, lấy giá trong `don_sach` (giá lúc bán), không phải giá hiện tại của sách

Chỉ giữ thể loại có doanh thu từ **200.000** trở lên. Doanh thu cao đứng trước.
@@starter
select s.the_loai
from don_sach ds
join sach s on s.id = ds.sach_id
@@solution
select s.the_loai,
       sum(ds.so_luong) as so_ban,
       sum(ds.so_luong * ds.gia) as doanh_thu
from don_sach ds
join sach s on s.id = ds.sach_id
join don d on d.id = ds.don_id
where d.trang_thai <> 'đã hủy'
group by s.the_loai
having sum(ds.so_luong * ds.gia) >= 200000
order by doanh_thu desc;
@@tests
test('Đúng tên cột', () => expect(cols).toEqual(['the_loai', 'so_ban', 'doanh_thu']))
test('Tiểu thuyết: dùng giá lúc bán, bỏ đơn hủy', () => expect(rows.find((r) => r.the_loai === 'tiểu thuyết')).toEqual({ the_loai: 'tiểu thuyết', so_ban: 4, doanh_thu: 340000 }))
test('Đúng các nhóm và thứ tự', () => expect(rows).toEqual([{ the_loai: 'thiếu nhi', so_ban: 7, doanh_thu: 495000 }, { the_loai: 'tiểu thuyết', so_ban: 4, doanh_thu: 340000 }]))
@@hints
- Nối thêm bảng don để biết trạng thái của đơn.
- Hai hàm gom: sum(ds.so_luong) và sum(ds.so_luong * ds.gia).
- Lọc nhóm bằng having, viết lại nguyên biểu thức sum. having không dùng được tên mới.

@@lesson sq-dem-khong | Đếm cả những nhóm bằng 0 | hard | 12
@@theory
Báo cáo "mỗi khách mua bao nhiêu" thường bỏ sót khách chưa mua. Kết hợp `left join` với `group by`, nhưng coi chừng `count(*)`:

```sql run
with khach(id, ten) as (values (1, 'An'), (2, 'Bình')),
     don(id, khach_id) as (values (10, 1), (11, 1))
select k.ten, count(*) as sai, count(d.id) as dung
from khach k left join don d on d.khach_id = k.id
group by k.id, k.ten;
```

Bình có một dòng toàn null do left join tạo ra. `count(*)` đếm dòng đó thành 1, còn `count(d.id)` bỏ qua null nên ra 0.

`sum` của một nhóm toàn null là **null** chứ không phải 0, nên bọc lại: `coalesce(sum(...), 0)`.

**Đếm trùng**: nối đơn với các dòng sách trong đơn thì mỗi đơn hiện ra nhiều lần. Đếm số đơn phải dùng `count(distinct d.id)`.
@@task
Lập bảng tổng kết khách hàng, **mỗi khách một dòng**, kể cả khách chưa mua gì:

- `ten`
- `so_don`: số đơn không bị hủy
- `tong_tien`: tổng tiền các đơn đó, chưa mua thì là `0`

Tiền nhiều đứng trước, bằng nhau thì xếp theo tên.
@@starter
select k.ten, count(*) as so_don, sum(ds.so_luong * ds.gia) as tong_tien
from khach k
join don d on d.khach_id = k.id
join don_sach ds on ds.don_id = d.id
group by k.id, k.ten
order by tong_tien desc, k.ten;
@@solution
select k.ten,
       count(distinct d.id) as so_don,
       coalesce(sum(ds.so_luong * ds.gia), 0) as tong_tien
from khach k
left join don d on d.khach_id = k.id and d.trang_thai <> 'đã hủy'
left join don_sach ds on ds.don_id = d.id
group by k.id, k.ten
order by tong_tien desc, k.ten;
@@tests
test('Đủ năm khách', () => expect(rows.length).toBe(5))
test('An có 3 đơn chứ không phải 5', () => expect(rows.find((r) => r.ten === 'An')).toEqual({ ten: 'An', so_don: 3, tong_tien: 395000 }))
test('Khách chưa mua có số 0, không phải null', () => expect(rows.find((r) => r.ten === 'Giang')).toEqual({ ten: 'Giang', so_don: 0, tong_tien: 0 }))
test('Đúng thứ tự', () => expect(rows.map((r) => [r.ten, r.so_don, r.tong_tien])).toEqual([['Bình', 2, 515000], ['An', 3, 395000], ['Dũng', 1, 80000], ['Chi', 0, 0], ['Giang', 0, 0]]))
@@hints
- Cả hai join đều phải là left join. Một join thường ở sau sẽ loại mất dòng null.
- Điều kiện chưa hủy nằm trong on của bảng don.
- count(distinct d.id) và coalesce(sum(...), 0).

@@quiz sq-2-quiz | Nối và gom
? Bảng A có 3 dòng, bảng B có 4 dòng. `A join B on true` ra bao nhiêu dòng?
- 3
- 7
+ 12
> Điều kiện luôn đúng thì mỗi dòng của A ghép với mọi dòng của B. Quên hoặc viết sai on thường gây ra cảnh này.
? Muốn danh sách sản phẩm chưa ai mua, dùng gì?
- join rồi where so_luong = 0
+ left join bảng mua rồi where cột bên phải is null
- group by rồi having count(*) = 0
> join thường đã bỏ mất sản phẩm không khớp. having count(*) = 0 cũng không bao giờ đúng vì nhóm nào cũng có ít nhất một dòng.
? Khác nhau giữa where và having?
+ where lọc dòng trước khi gom, having lọc nhóm sau khi gom
- having nhanh hơn
- where chỉ dùng cho số
> Điều kiện không dính tới hàm gom thì để ở where, vì bỏ dòng sớm thì đỡ việc hơn.
? `count(email)` khác `count(*)` ở chỗ nào?
- count(email) đếm số email khác nhau
+ count(email) bỏ qua dòng có email là null
- Không khác gì
> Muốn đếm giá trị khác nhau thì phải viết count(distinct email).
? Doanh thu tháng ra gấp ba lần thực tế. Nghi điều gì đầu tiên?
- Database bị hỏng
- Kiểu số không đủ lớn
+ Một phép join đã lặp mỗi đơn thành nhiều dòng rồi mới cộng
> Ví dụ nối đơn với cả bảng sách lẫn bảng ghi chú. Gom một bên trước trong câu hỏi con rồi hãy nối.
