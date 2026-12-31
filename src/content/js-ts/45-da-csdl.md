@@unit da-csdl | sql | Dự án thực tế | Database cho mạng xã hội | sql
@@summary
Dựng trọn phần dữ liệu của một mạng xã hội nhỏ: người dùng, bài viết, theo dõi, thích, bảng tin và thông báo. Mọi luật nằm trong database, nên app nào cắm vào cũng không làm sai được.
@@brief
- Năm bảng có ràng buộc đầy đủ
- Bảng tin chỉ hiện bài của người mình theo dõi, tải tiếp theo trang
- Đếm lượt thích luôn đúng, kể cả khi nhiều người bấm cùng lúc
- Thông báo tự sinh khi có người thích hoặc theo dõi
- Index cho mọi câu hỏi chạy thường xuyên
@@goals
- Đi từ yêu cầu bằng lời tới lược đồ bảng
- Viết hàm và trigger bằng PL/pgSQL
- Phân trang bằng mốc thay cho offset
@@guide
- Mỗi bước viết thêm vào cuối file, đừng xóa phần trước.
- Bấm Chạy rồi mở thẻ Dữ liệu để xem các bảng vừa tạo. Có thể thêm vài câu insert để thử, nhớ xóa đi trước khi nộp.
- Bài chấm đóng vai app: nó thêm người, thêm bài, bấm thích, rồi xem database phản ứng ra sao.
@@project
Thêm tin nhắn riêng giữa hai người, danh sách chặn, và làm cho bảng tin bỏ qua bài của người bị chặn.
@@docs
- PostgreSQL: PL/pgSQL Trigger Functions | https://www.postgresql.org/docs/current/plpgsql-trigger.html
- PostgreSQL: CREATE FUNCTION | https://www.postgresql.org/docs/current/sql-createfunction.html
- Use The Index, Luke: No Offset | https://use-the-index-luke.com/no-offset

@@lesson da-csdl-1 | Bước 1: Người dùng và bài viết | easy | 12
@@theory
Bắt đầu từ hai danh từ quan trọng nhất. Trước khi gõ, trả lời cho từng cột: để trống được không, trùng được không, giá trị nào là vô lý?

`~` so khớp với biểu thức chính quy ngay trong `check`:

```sql run
select 'an_nguyen' ~ '^[a-z0-9_]{3,20}$' as hop_le, 'An Nguyễn' ~ '^[a-z0-9_]{3,20}$' as khong;
```
@@task
Tạo hai bảng:

**`nguoi`**
- `id` khóa chính tự tăng
- `ten_dn`: tên đăng nhập, bắt buộc, không trùng, chỉ gồm chữ thường, số và `_`, dài 3 đến 20
- `ten_hien`: tên hiển thị, bắt buộc
- `tao_luc`: thời điểm có múi giờ, bắt buộc, mặc định hiện tại

**`bai`**
- `id` khóa chính tự tăng
- `nguoi_id`: bắt buộc, trỏ tới `nguoi`, xóa người thì bài mất theo
- `noi_dung`: bắt buộc, dài 1 đến 280 ký tự
- `tao_luc`: như trên
@@starter
-- Bảng người dùng
create table nguoi (
  id int
);

-- Bảng bài viết
@@solution
-- Bảng người dùng
create table nguoi (
  id       int generated always as identity primary key,
  ten_dn   text not null unique check (ten_dn ~ '^[a-z0-9_]{3,20}$'),
  ten_hien text not null,
  tao_luc  timestamptz not null default now()
);

-- Bảng bài viết
create table bai (
  id       int generated always as identity primary key,
  nguoi_id int not null references nguoi(id) on delete cascade,
  noi_dung text not null check (length(noi_dung) between 1 and 280),
  tao_luc  timestamptz not null default now()
);
@@tests
let stt = 0
const nguoiMoi = async () => (await sql('insert into nguoi (ten_dn, ten_hien) values ($1, $2) returning id', ['nguoi_' + ++stt, 'Người ' + stt]))[0].id
const baiMoi = async (n, t = 'xin chào') => (await sql('insert into bai (nguoi_id, noi_dung) values ($1, $2) returning id', [n, t]))[0].id
const mot = async (q, p) => Object.values((await sql(q, p))[0])[0]
test('Tên đăng nhập có luật rõ ràng', async () => { for (const t of ['an', 'An Nguyen', 'a'.repeat(21), 'có_dấu']) await expect(sql("insert into nguoi (ten_dn, ten_hien) values ($1, 'x')", [t])).rejects.toThrow(); await sql("insert into nguoi (ten_dn, ten_hien) values ('an_99', 'An')"); await expect(sql("insert into nguoi (ten_dn, ten_hien) values ('an_99', 'Khác')")).rejects.toThrow() })
test('Bài dài 1 đến 280 ký tự', async () => { const n = await nguoiMoi(); await expect(baiMoi(n, '')).rejects.toThrow(); await expect(baiMoi(n, 'a'.repeat(281))).rejects.toThrow(); await baiMoi(n, 'ấ'.repeat(280)) })
test('Bài phải có chủ, xóa người thì bài mất theo', async () => { await expect(baiMoi(9999)).rejects.toThrow(); const n = await nguoiMoi(); const b = await baiMoi(n); await sql('delete from nguoi where id = $1', [n]); expect(await sql('select id from bai where id = $1', [b])).toEqual([]) })
test('Có thời điểm tạo', async () => { const n = await nguoiMoi(); expect(await mot('select tao_luc is not null from nguoi where id = $1', [n])).toBe(true) })
@@hints
- check (ten_dn ~ '^[a-z0-9_]{3,20}$')
- check (length(noi_dung) between 1 and 280)
- references nguoi(id) on delete cascade

@@lesson da-csdl-2 | Bước 2: Theo dõi và thích | medium | 12
@@theory
Cả hai đều là quan hệ nhiều với nhiều, nên mỗi cái một bảng nối.

`theo_doi` đặc biệt ở chỗ hai cột **cùng trỏ tới một bảng**: ai theo dõi, và theo dõi ai. Đặt tên cột sao cho đọc lên không nhầm chiều.

Ràng buộc có thể so sánh hai cột trong cùng một dòng:

```sql
check (nguoi_id <> theo_id)
```
@@task
Thêm hai bảng:

**`theo_doi`**: `nguoi_id` (người bấm theo dõi), `theo_id` (người được theo dõi), `tao_luc`
- Mỗi cặp chỉ có một lần, và không tự theo dõi chính mình

**`thich`**: `nguoi_id`, `bai_id`, `tao_luc`
- Mỗi người thích một bài một lần

Xóa người hoặc bài thì các dòng liên quan mất theo.
@@solution
-- Bảng người dùng
create table nguoi (
  id       int generated always as identity primary key,
  ten_dn   text not null unique check (ten_dn ~ '^[a-z0-9_]{3,20}$'),
  ten_hien text not null,
  tao_luc  timestamptz not null default now()
);

-- Bảng bài viết
create table bai (
  id       int generated always as identity primary key,
  nguoi_id int not null references nguoi(id) on delete cascade,
  noi_dung text not null check (length(noi_dung) between 1 and 280),
  tao_luc  timestamptz not null default now()
);

-- Ai theo dõi ai
create table theo_doi (
  nguoi_id int references nguoi(id) on delete cascade,
  theo_id  int references nguoi(id) on delete cascade,
  tao_luc  timestamptz not null default now(),
  primary key (nguoi_id, theo_id),
  check (nguoi_id <> theo_id)
);

-- Ai thích bài nào
create table thich (
  nguoi_id int references nguoi(id) on delete cascade,
  bai_id   int references bai(id) on delete cascade,
  tao_luc  timestamptz not null default now(),
  primary key (nguoi_id, bai_id)
);
@@tests
const theo = (a, b) => sql('insert into theo_doi (nguoi_id, theo_id) values ($1, $2)', [a, b])
const thich = (n, b) => sql('insert into thich (nguoi_id, bai_id) values ($1, $2)', [n, b])
test('Theo dõi một lần, không tự theo dõi mình', async () => { const [a, b] = [await nguoiMoi(), await nguoiMoi()]; await theo(a, b); await theo(b, a); await expect(theo(a, b)).rejects.toThrow(); await expect(theo(a, a)).rejects.toThrow() })
test('Thích một lần', async () => { const a = await nguoiMoi(); const b = await baiMoi(a); await thich(a, b); await expect(thich(a, b)).rejects.toThrow() })
test('Xóa người thì lượt thích và theo dõi mất theo', async () => { const [a, b] = [await nguoiMoi(), await nguoiMoi()]; const p = await baiMoi(b); await theo(a, b); await thich(a, p); await sql('delete from nguoi where id = $1', [a]); expect(Number(await mot('select count(*) from thich where bai_id = $1', [p]))).toBe(0); expect(Number(await mot('select count(*) from theo_doi where theo_id = $1', [b]))).toBe(0) })
@@hints
- primary key (nguoi_id, theo_id) vừa là khóa vừa chặn trùng.
- check (nguoi_id <> theo_id) viết ở dòng riêng trong create table.

@@lesson da-csdl-3 | Bước 3: Bảng tin | hard | 16
@@theory
Bảng tin của An gồm bài của những người An theo dõi và bài của chính An, mới nhất trước, mỗi lần 20 bài.

Tải trang tiếp theo bằng `offset 20` có hai vấn đề: càng xuống sâu càng chậm, vì database vẫn đọc các dòng bị bỏ. Và có bài mới đăng xen vào thì trang sau bị **lặp bài**.

Cách tốt hơn là nhớ **mốc**: "cho tôi 20 bài có id nhỏ hơn bài cuối tôi vừa thấy". Vì `id` tăng dần theo thời gian nên dùng luôn nó làm mốc.

Hàm SQL có thể trả về cả một bảng:

```sql run
create function dem_tu(n int, so_luong int default 3)
returns table (x int) language sql stable as $$
  select g from generate_series(n, n + so_luong - 1) g
$$;
select * from dem_tu(10);
```

Tham số truyền vào có thể là null. `where (truoc is null or b.id < truoc)` nghĩa là không gửi mốc thì lấy từ đầu.
@@task
Viết hàm `bang_tin(cho int, truoc int default null, so_luong int default 20)` trả về bảng gồm:

- `id`, `ten_dn`, `noi_dung`, `tao_luc` của bài
- `so_thich`: số lượt thích, kiểu `int`
- `da_thich`: người xem (`cho`) đã thích bài này chưa, kiểu `boolean`

Bài mới (id lớn) đứng trước. Có `truoc` thì chỉ lấy bài có id **nhỏ hơn** mốc đó.
@@solution
-- Bảng người dùng
create table nguoi (
  id       int generated always as identity primary key,
  ten_dn   text not null unique check (ten_dn ~ '^[a-z0-9_]{3,20}$'),
  ten_hien text not null,
  tao_luc  timestamptz not null default now()
);

-- Bảng bài viết
create table bai (
  id       int generated always as identity primary key,
  nguoi_id int not null references nguoi(id) on delete cascade,
  noi_dung text not null check (length(noi_dung) between 1 and 280),
  tao_luc  timestamptz not null default now()
);

-- Ai theo dõi ai
create table theo_doi (
  nguoi_id int references nguoi(id) on delete cascade,
  theo_id  int references nguoi(id) on delete cascade,
  tao_luc  timestamptz not null default now(),
  primary key (nguoi_id, theo_id),
  check (nguoi_id <> theo_id)
);

-- Ai thích bài nào
create table thich (
  nguoi_id int references nguoi(id) on delete cascade,
  bai_id   int references bai(id) on delete cascade,
  tao_luc  timestamptz not null default now(),
  primary key (nguoi_id, bai_id)
);

-- Bảng tin của một người
create function bang_tin(cho int, truoc int default null, so_luong int default 20)
returns table (id int, ten_dn text, noi_dung text, tao_luc timestamptz, so_thich int, da_thich boolean)
language sql stable as $$
  select b.id, n.ten_dn, b.noi_dung, b.tao_luc,
         (select count(*)::int from thich t where t.bai_id = b.id),
         exists (select 1 from thich t where t.bai_id = b.id and t.nguoi_id = cho)
  from bai b
  join nguoi n on n.id = b.nguoi_id
  where (b.nguoi_id = cho or b.nguoi_id in (select theo_id from theo_doi where nguoi_id = cho))
    and (truoc is null or b.id < truoc)
  order by b.id desc
  limit so_luong
$$;
@@tests
const tin = (...a) => sql(`select * from bang_tin(${a.map((_, i) => '$' + (i + 1))})`, a)
test('Bảng tin: bài của mình và người mình theo dõi', async () => { const [a, b, c] = [await nguoiMoi(), await nguoiMoi(), await nguoiMoi()]; await theo(a, b); const b1 = await baiMoi(b, 'của b'); await baiMoi(c, 'của c'); const a1 = await baiMoi(a, 'của a'); const r = await tin(a); expect(r.map((x) => x.id)).toEqual([a1, b1]); expect(r[1].noi_dung).toBe('của b'); expect(typeof r[1].ten_dn).toBe('string') })
test('Số thích và đã thích', async () => { const [a, b] = [await nguoiMoi(), await nguoiMoi()]; await theo(a, b); const p = await baiMoi(b); const q = await baiMoi(b); await thich(a, p); await thich(b, p); await thich(b, q); const r = await tin(a); expect(r.map((x) => [x.id, x.so_thich, x.da_thich])).toEqual([[q, 1, false], [p, 2, true]]) })
test('Tải tiếp bằng mốc, có bài mới xen vào cũng không lặp', async () => { const a = await nguoiMoi(); const ids = []; for (let i = 0; i < 5; i++) ids.unshift(await baiMoi(a)); const t1 = await tin(a, null, 2); expect(t1.map((x) => x.id)).toEqual(ids.slice(0, 2)); await baiMoi(a, 'bài xen vào'); const t2 = await tin(a, t1[1].id, 2); expect(t2.map((x) => x.id)).toEqual(ids.slice(2, 4)) })
test('Chưa có gì thì trống', async () => expect(await tin(await nguoiMoi())).toEqual([]))
@@hints
- Lọc bài: nguoi_id = cho or nguoi_id in (select theo_id from theo_doi where nguoi_id = cho). Nhớ bọc ngoặc vì phía sau còn and.
- Số thích là câu hỏi con count(*)::int, đã thích là exists (select 1 ...).
- Trong hàm, tên cột trả về trùng tên cột bảng thì luôn viết kèm tên bảng: b.id, t.nguoi_id.

@@lesson da-csdl-4 | Bước 4: Bộ đếm và thông báo tự động | hard | 18
@@theory
Đếm lượt thích bằng `count(*)` mỗi lần mở bảng tin thì ổn khi bài có 10 lượt, không ổn khi có 2 triệu. Mạng xã hội thật lưu sẵn con số trong `bai.so_thich`. Nhưng con số đó phải **luôn khớp** với bảng `thich`, dù ai ghi vào bằng cách nào.

**Trigger** là hàm tự chạy khi bảng thay đổi:

```sql run
create table kho (ten text, so int);
create table nhat_ky (ghi text);
create function ghi_lai() returns trigger language plpgsql as $$
begin
  insert into nhat_ky values (tg_op || ' ' || coalesce(new.ten, old.ten));
  return null;
end $$;
create trigger t after insert or delete on kho for each row execute function ghi_lai();
insert into kho values ('Bút', 5);
delete from kho;
select * from nhat_ky;
```

- `new` là dòng sau khi đổi, `old` là dòng trước khi đổi. Insert không có `old`, delete không có `new`.
- `tg_op` là `INSERT`, `UPDATE` hoặc `DELETE`
- Trigger `after` thì giá trị trả về không quan trọng, `return null` là được

Trigger chạy trong cùng transaction với lệnh gây ra nó, nên hoặc cả hai cùng thành công, hoặc cả hai cùng hủy. Mặt trái: nó **vô hình** với người đọc code app, nên chỉ dùng cho những luật thật sự thuộc về dữ liệu.
@@task
Viết thêm vào cuối file:

1. Thêm cột `bai.so_thich int not null default 0`. Trigger tăng khi có lượt thích mới, giảm khi bỏ thích.
2. Bảng `thong_bao`: `id` tự tăng, `nguoi_id` (người nhận), `tu_id` (người gây ra), `loai` là `thich` hoặc `theo_doi`, `bai_id` (chỉ có khi `loai` là `thich`), `da_xem boolean` mặc định `false`, `tao_luc`. Xóa người hoặc bài thì thông báo mất theo.
3. Tự thêm thông báo khi có người thích bài hoặc theo dõi. **Tự thích bài của mình thì không báo.**

Dùng `alter table` ở cuối thay vì sửa bảng cũ, để quen tay với migration.
@@solution
-- Bảng người dùng
create table nguoi (
  id       int generated always as identity primary key,
  ten_dn   text not null unique check (ten_dn ~ '^[a-z0-9_]{3,20}$'),
  ten_hien text not null,
  tao_luc  timestamptz not null default now()
);

-- Bảng bài viết
create table bai (
  id       int generated always as identity primary key,
  nguoi_id int not null references nguoi(id) on delete cascade,
  noi_dung text not null check (length(noi_dung) between 1 and 280),
  tao_luc  timestamptz not null default now()
);

-- Ai theo dõi ai
create table theo_doi (
  nguoi_id int references nguoi(id) on delete cascade,
  theo_id  int references nguoi(id) on delete cascade,
  tao_luc  timestamptz not null default now(),
  primary key (nguoi_id, theo_id),
  check (nguoi_id <> theo_id)
);

-- Ai thích bài nào
create table thich (
  nguoi_id int references nguoi(id) on delete cascade,
  bai_id   int references bai(id) on delete cascade,
  tao_luc  timestamptz not null default now(),
  primary key (nguoi_id, bai_id)
);

-- Bảng tin của một người
create function bang_tin(cho int, truoc int default null, so_luong int default 20)
returns table (id int, ten_dn text, noi_dung text, tao_luc timestamptz, so_thich int, da_thich boolean)
language sql stable as $$
  select b.id, n.ten_dn, b.noi_dung, b.tao_luc,
         (select count(*)::int from thich t where t.bai_id = b.id),
         exists (select 1 from thich t where t.bai_id = b.id and t.nguoi_id = cho)
  from bai b
  join nguoi n on n.id = b.nguoi_id
  where (b.nguoi_id = cho or b.nguoi_id in (select theo_id from theo_doi where nguoi_id = cho))
    and (truoc is null or b.id < truoc)
  order by b.id desc
  limit so_luong
$$;

-- Bộ đếm lượt thích
alter table bai add column so_thich int not null default 0;

create table thong_bao (
  id       int generated always as identity primary key,
  nguoi_id int not null references nguoi(id) on delete cascade,
  tu_id    int not null references nguoi(id) on delete cascade,
  loai     text not null check (loai in ('thich', 'theo_doi')),
  bai_id   int references bai(id) on delete cascade,
  da_xem   boolean not null default false,
  tao_luc  timestamptz not null default now()
);

create function khi_thich() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    update bai set so_thich = so_thich - 1 where id = old.bai_id;
    return null;
  end if;
  update bai set so_thich = so_thich + 1 where id = new.bai_id;
  insert into thong_bao (nguoi_id, tu_id, loai, bai_id)
  select nguoi_id, new.nguoi_id, 'thich', id
  from bai
  where id = new.bai_id and nguoi_id <> new.nguoi_id;
  return null;
end $$;
create trigger sau_thich after insert or delete on thich for each row execute function khi_thich();

create function khi_theo_doi() returns trigger language plpgsql as $$
begin
  insert into thong_bao (nguoi_id, tu_id, loai) values (new.theo_id, new.nguoi_id, 'theo_doi');
  return null;
end $$;
create trigger sau_theo_doi after insert on theo_doi for each row execute function khi_theo_doi();
@@tests
const soThich = (b) => mot('select so_thich from bai where id = $1', [b])
const bao = (n) => sql('select tu_id, loai, bai_id, da_xem from thong_bao where nguoi_id = $1 order by id', [n])
test('Bộ đếm tăng giảm theo lượt thích', async () => { const [a, b] = [await nguoiMoi(), await nguoiMoi()]; const p = await baiMoi(a); expect(await soThich(p)).toBe(0); await thich(a, p); await thich(b, p); expect(await soThich(p)).toBe(2); await sql('delete from thich where nguoi_id = $1', [b]); expect(await soThich(p)).toBe(1) })
test('Xóa người thì lượt thích của họ cũng được trừ', async () => { const [a, b] = [await nguoiMoi(), await nguoiMoi()]; const p = await baiMoi(a); await thich(b, p); await sql('delete from nguoi where id = $1', [b]); expect(await soThich(p)).toBe(0) })
test('Thích trùng bị từ chối thì bộ đếm không nhảy', async () => { const a = await nguoiMoi(); const p = await baiMoi(a); await thich(a, p); await expect(thich(a, p)).rejects.toThrow(); expect(await soThich(p)).toBe(1) })
test('Có thông báo khi được thích và được theo dõi', async () => { const [a, b] = [await nguoiMoi(), await nguoiMoi()]; const p = await baiMoi(a); await thich(b, p); await theo(b, a); expect(await bao(a)).toEqual([{ tu_id: b, loai: 'thich', bai_id: p, da_xem: false }, { tu_id: b, loai: 'theo_doi', bai_id: null, da_xem: false }]) })
test('Tự thích thì không báo', async () => { const a = await nguoiMoi(); await thich(a, await baiMoi(a)); expect(await bao(a)).toEqual([]) })
test('Xóa bài đang có lượt thích không gây lỗi', async () => { const [a, b] = [await nguoiMoi(), await nguoiMoi()]; const p = await baiMoi(a); await thich(b, p); await sql('delete from bai where id = $1', [p]); expect(await bao(a)).toEqual([]) })
@@hints
- Một hàm trigger dùng cho cả insert lẫn delete, phân biệt bằng if tg_op = 'DELETE'.
- update bai set so_thich = so_thich + 1 where id = new.bai_id
- Thông báo: insert ... select từ bai với điều kiện nguoi_id <> new.nguoi_id, nên tự thích thì không ra dòng nào.
- Trigger theo dõi: người nhận là new.theo_id, người gây ra là new.nguoi_id.

@@lesson da-csdl-5 | Bước 5: Chịu được một triệu bài | hard | 16
@@theory
Đến lúc dọn dẹp cho nhanh. Đi qua từng câu hỏi app sẽ chạy hằng ngày và hỏi: có index nào giúp nó chưa?

- Bảng tin tìm bài theo `nguoi_id`, xếp theo `id` giảm dần
- Ai theo dõi tôi: tìm theo `theo_id`. Khóa chính `(nguoi_id, theo_id)` xếp theo `nguoi_id` trước nên **không giúp** được chiều ngược lại.
- Ai thích bài này: tìm theo `bai_id` trong `thich`, cũng là cột thứ hai của khóa chính
- Số thông báo chưa xem: hiện ở mọi trang, mà phần lớn thông báo đã xem rồi, nên rất hợp với index một phần

Và `bang_tin` vẫn đang đếm bằng `count(*)`, trong khi đã có sẵn `bai.so_thich`. Sửa một hàm bằng `create or replace function`, miễn là kiểu trả về không đổi.
@@task
1. Tạo index cho bốn câu hỏi ở trên
2. Viết lại `bang_tin` bằng `create or replace function`, lấy `so_thich` từ cột có sẵn
3. Viết hàm `xem_het(cho int) returns int`: đánh dấu mọi thông báo của người đó là đã xem, trả về **số thông báo vừa đổi**

Trong PL/pgSQL, `get diagnostics bien = row_count;` lấy số dòng vừa bị sửa.
@@solution
-- Bảng người dùng
create table nguoi (
  id       int generated always as identity primary key,
  ten_dn   text not null unique check (ten_dn ~ '^[a-z0-9_]{3,20}$'),
  ten_hien text not null,
  tao_luc  timestamptz not null default now()
);

-- Bảng bài viết
create table bai (
  id       int generated always as identity primary key,
  nguoi_id int not null references nguoi(id) on delete cascade,
  noi_dung text not null check (length(noi_dung) between 1 and 280),
  tao_luc  timestamptz not null default now()
);

-- Ai theo dõi ai
create table theo_doi (
  nguoi_id int references nguoi(id) on delete cascade,
  theo_id  int references nguoi(id) on delete cascade,
  tao_luc  timestamptz not null default now(),
  primary key (nguoi_id, theo_id),
  check (nguoi_id <> theo_id)
);

-- Ai thích bài nào
create table thich (
  nguoi_id int references nguoi(id) on delete cascade,
  bai_id   int references bai(id) on delete cascade,
  tao_luc  timestamptz not null default now(),
  primary key (nguoi_id, bai_id)
);

-- Bộ đếm lượt thích
alter table bai add column so_thich int not null default 0;

create table thong_bao (
  id       int generated always as identity primary key,
  nguoi_id int not null references nguoi(id) on delete cascade,
  tu_id    int not null references nguoi(id) on delete cascade,
  loai     text not null check (loai in ('thich', 'theo_doi')),
  bai_id   int references bai(id) on delete cascade,
  da_xem   boolean not null default false,
  tao_luc  timestamptz not null default now()
);

create function khi_thich() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    update bai set so_thich = so_thich - 1 where id = old.bai_id;
    return null;
  end if;
  update bai set so_thich = so_thich + 1 where id = new.bai_id;
  insert into thong_bao (nguoi_id, tu_id, loai, bai_id)
  select nguoi_id, new.nguoi_id, 'thich', id
  from bai
  where id = new.bai_id and nguoi_id <> new.nguoi_id;
  return null;
end $$;
create trigger sau_thich after insert or delete on thich for each row execute function khi_thich();

create function khi_theo_doi() returns trigger language plpgsql as $$
begin
  insert into thong_bao (nguoi_id, tu_id, loai) values (new.theo_id, new.nguoi_id, 'theo_doi');
  return null;
end $$;
create trigger sau_theo_doi after insert on theo_doi for each row execute function khi_theo_doi();

-- Index cho những câu hỏi chạy hằng ngày
create index bai_nguoi_idx on bai (nguoi_id, id desc);
create index theo_doi_nguoc_idx on theo_doi (theo_id);
create index thich_bai_idx on thich (bai_id);
create index thong_bao_moi_idx on thong_bao (nguoi_id) where not da_xem;

-- Bảng tin, dùng bộ đếm có sẵn
create or replace function bang_tin(cho int, truoc int default null, so_luong int default 20)
returns table (id int, ten_dn text, noi_dung text, tao_luc timestamptz, so_thich int, da_thich boolean)
language sql stable as $$
  select b.id, n.ten_dn, b.noi_dung, b.tao_luc, b.so_thich,
         exists (select 1 from thich t where t.bai_id = b.id and t.nguoi_id = cho)
  from bai b
  join nguoi n on n.id = b.nguoi_id
  where (b.nguoi_id = cho or b.nguoi_id in (select theo_id from theo_doi where nguoi_id = cho))
    and (truoc is null or b.id < truoc)
  order by b.id desc
  limit so_luong
$$;

-- Đánh dấu đã xem hết thông báo
create function xem_het(cho int) returns int language plpgsql as $$
declare so int;
begin
  update thong_bao set da_xem = true where nguoi_id = cho and not da_xem;
  get diagnostics so = row_count;
  return so;
end $$;
@@tests
test('xem_het trả về số thông báo vừa đổi', async () => { const [a, b] = [await nguoiMoi(), await nguoiMoi()]; await theo(b, a); await thich(b, await baiMoi(a)); expect(await mot('select xem_het($1)', [a])).toBe(2); expect(await mot('select xem_het($1)', [a])).toBe(0); expect((await bao(a)).every((x) => x.da_xem)).toBe(true) })
test('bang_tin dùng cột so_thich', async () => { const a = await nguoiMoi(); const p = await baiMoi(a); await sql('update bai set so_thich = 77 where id = $1', [p]); expect((await tin(a))[0].so_thich).toBe(77) })
test('Mọi câu hỏi hằng ngày đều có index', async () => {
  await sql("insert into nguoi (ten_dn, ten_hien) select 'dong_' || i, 'x' from generate_series(1, 2000) i")
  const [{ a }] = await sql("select min(id) a from nguoi where ten_dn like 'dong%'")
  await sql('insert into bai (nguoi_id, noi_dung) select $1::int + i % 2000, $2 from generate_series(1, 20000) i', [a, 'bài'])
  await sql('insert into theo_doi (nguoi_id, theo_id) select $1::int + i % 2000, $1::int + (i % 2000 + 1 + i / 2000) % 2000 from generate_series(0, 19999) i', [a])
  await sql('insert into thich (nguoi_id, bai_id) select $1::int + i % 2000, b.id from (select id, row_number() over () i from bai where nguoi_id >= $1) b', [a])
  await sql('update thong_bao set da_xem = true where id % 50 <> 0')
  expect(await plan(`select * from bai where nguoi_id = ${a + 5} order by id desc limit 20`), 'bài của một người').toContain('Index')
  expect(await plan(`select * from theo_doi where theo_id = ${a + 5}`), 'ai theo dõi tôi').toContain('Index')
  expect(await plan(`select * from thich where bai_id = 500`), 'ai thích bài này').toContain('Index')
  expect(await plan(`select count(*) from thong_bao where nguoi_id = ${a + 5} and not da_xem`), 'thông báo chưa xem').toContain('Index')
})
test('Index thông báo là index một phần', async () => expect((await sql("select indexdef from pg_indexes where tablename = 'thong_bao'")).some((r) => / WHERE /.test(r.indexdef))).toBe(true))
@@hints
- create index on bai (nguoi_id, id desc); create index on theo_doi (theo_id); create index on thich (bai_id);
- create index on thong_bao (nguoi_id) where not da_xem;
- create or replace function bang_tin(...) phải nằm sau lệnh thêm cột so_thich, vì hàm SQL được kiểm tra ngay lúc tạo.
- update ... rồi get diagnostics so = row_count; return so;
