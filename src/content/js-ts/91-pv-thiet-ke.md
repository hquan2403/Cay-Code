@@unit pv-6 | phong-van | Vòng thiết kế | Thiết kế hệ thống, DevOps, cloud | js
@@summary
Không có đáp án đúng duy nhất. Người hỏi xem bạn có hỏi đủ, có ước lượng, và có nói được cái giá của từng lựa chọn. Phần này gom lại những gì đã học ở ba chặng Pattern, DevOps và Cloud thành câu trả lời.
@@goals
- Dẫn dắt được một buổi thiết kế 45 phút theo khung rõ ràng
- Ước lượng nhanh số request, dung lượng, chi phí
- Trả lời các câu DevOps và cloud ở mức một lập trình viên web cần biết
@@guide
- Vẽ khi nói. Hộp và mũi tên trên giấy là đủ.
- Bắt đầu bằng thiết kế đơn giản nhất chạy được, rồi mới mở rộng ở chỗ nghẽn. Đừng mở đầu bằng Kafka và Kubernetes.
- Mỗi lựa chọn nói kèm một câu "đổi lại thì...".
@@project
Chọn một trang bạn dùng hằng ngày, tự thiết kế một tính năng của nó trong 45 phút, ghi âm lại rồi tự chấm theo khung ở thẻ đầu tiên.
@@docs
- GreatFrontEnd: Front End System Design | https://www.greatfrontend.com/front-end-system-design-playbook/introduction
- System Design Primer | https://github.com/donnemartin/system-design-primer
- web.dev: Core Web Vitals | https://web.dev/articles/vitals

@@cards pv-thiet-ke-the | Thiết kế hệ thống
? Em bắt đầu một câu thiết kế hệ thống thế nào?
= Chia 45 phút thành năm phần:

1. **Hỏi** (5 phút): tính năng nào bắt buộc, bao nhiêu người dùng, đọc hay ghi nhiều hơn, chấp nhận dữ liệu trễ không
2. **Ước lượng** (3 phút): request mỗi giây, dung lượng
3. **Phác thảo** (10 phút): các khối chính, API, dữ liệu
4. **Đi sâu** (20 phút): một hai chỗ khó nhất, hỏi người phỏng vấn muốn vào đâu
5. **Chốt** (5 phút): điểm nghẽn, giám sát, nếu có thêm thời gian thì làm gì

Lỗi lớn nhất là nhảy thẳng vào vẽ mà chưa biết đang thiết kế cho 100 hay 100 triệu người.
> Người phỏng vấn không trả lời câu hỏi của em mà nói "em tự quyết đi" thì sao?
? Thiết kế ô tìm kiếm có gợi ý (phía frontend).
= Khung hay dùng cho frontend: yêu cầu, kiến trúc, dữ liệu, API, tối ưu.

- **Mạng**: debounce khoảng 200 ms, hủy request cũ, và bỏ kết quả về muộn
- **Cache**: `Map` theo từ khóa, có giới hạn và thời hạn
- **Trạng thái**: đang tải, rỗng, lỗi, mất mạng
- **Tiếp cận**: `role="combobox"`, mũi tên, Enter, Escape, `aria-activedescendant`
- **Hiển thị**: tô đậm phần khớp mà không dùng `innerHTML`
- **Đo**: thời gian tới gợi ý đầu tiên, tỉ lệ chọn gợi ý

Phía server thì trie hoặc chỉ mục tìm kiếm, kèm cache cho từ khóa phổ biến.
> Trên mạng 3G thì em đổi gì?
? Thiết kế giao diện chat với AI.
= Câu này nay rất hay gặp. Các ý chính:

- **Truyền dữ liệu**: SSE qua `fetch`, đơn giản hơn WebSocket vì chỉ cần một chiều
- **Đọc luồng**: khúc dữ liệu có thể cắt giữa chừng một dòng, phải gom lại
- **Hiển thị**: gộp cập nhật theo khung hình, đừng `setState` mỗi token. Markdown chưa hoàn chỉnh phải hiện được
- **Hủy**: nút Dừng gọi `AbortController`, server cũng phải ngừng gọi model để khỏi tốn tiền
- **Lỗi giữa chừng**: giữ phần đã nhận, cho thử lại
- **Cuộn**: chỉ tự cuộn khi người dùng đang ở cuối
- **An toàn**: coi câu trả lời của AI là dữ liệu không đáng tin, lọc HTML

Nói thêm về trình đọc màn hình: thông báo theo đoạn, đừng đọc từng chữ.
> Người dùng mở hai tab cùng một cuộc trò chuyện thì sao?
? Thiết kế bảng tin như Facebook.
= Quyết định trung tâm là **đẩy hay kéo**:

- **Đẩy khi ghi** (*fan-out on write*): đăng bài thì chép vào bảng tin của từng người theo dõi. Đọc rất nhanh, nhưng người có 10 triệu theo dõi sẽ gây ra 10 triệu lần ghi
- **Kéo khi đọc**: lúc mở mới gom bài. Ghi rẻ, đọc đắt
- **Lai**: đẩy với người thường, kéo với người nổi tiếng

Xung quanh nó: phân trang bằng con trỏ, ảnh qua CDN, số lượt thích chấp nhận trễ vài giây, việc đẩy chạy qua hàng đợi.

Frontend: danh sách ảo hóa, giữ vị trí cuộn, cập nhật lạc quan cho nút thích.
> Số lượt thích hiển thị sai vài giây có chấp nhận được không? Số dư ví thì sao?
? Có những cách cache nào? Khó nhất là gì?
= Các tầng từ gần người dùng tới xa: trình duyệt, CDN, Redis, bộ nhớ trong process.

Mẫu phổ biến là **cache-aside**: đọc cache, không có thì đọc database rồi ghi vào cache. Khi cập nhật thì **xóa** khóa thay vì ghi đè.

Các bẫy nên tự nhắc tới:

- **Dữ liệu cũ**: đặt thời hạn, và biết trang nào chịu được dữ liệu cũ bao lâu
- **Giẫm đạp**: khóa nóng hết hạn, 1.000 request cùng xuống database. Gộp request, cộng thêm thời hạn ngẫu nhiên
- **Rò dữ liệu**: cache trang có thông tin cá nhân lên CDN chung
> Redis sập thì hệ thống của em ra sao?
? Khi nào nên tách microservice?
= Khi vấn đề là **con người và tổ chức**: nhiều nhóm cản nhau lúc deploy, hoặc một phần cần mở rộng, công nghệ rất khác phần còn lại.

Cái giá: mạng có thể hỏng, không còn transaction chung, phải có trace, version API, nhiều thứ để vận hành.

Với nhóm nhỏ, **monolith chia module rõ** là lựa chọn tốt. Tách sau dễ hơn gộp lại.

Phần thường tách đầu tiên một cách hợp lý là **việc chạy nền**: gửi mail, xử lý ảnh, qua hàng đợi.
> Hai service cần cùng thay đổi dữ liệu thì làm sao? (saga, outbox)

@@cards pv-devops-the | DevOps và cloud
? Container khác máy ảo thế nào?
= Máy ảo có **hệ điều hành riêng**, nặng hàng GB, khởi động tính bằng phút. Container **dùng chung nhân** với máy chủ, chỉ đóng gói ứng dụng và thư viện, khởi động trong giây.

Đổi lại, cách ly của container yếu hơn, nên vẫn cần chạy bằng user thường, không cấp quyền thừa.

*Image* là khuôn chỉ đọc, *container* là một lần chạy của nó.
> Image Node của em 1,2 GB, làm sao giảm?
> Dữ liệu trong container mất khi nào?
? Kể quy trình từ lúc em push code tới lúc lên production.
= Kể quy trình **thật** của bạn, theo dạng này:

1. Mở pull request. CI chạy lint, kiểm tra kiểu, test, build
2. Đồng đội review, gộp vào `main`
3. CI build image, gắn thẻ theo **mã commit**, quét lỗ hổng
4. Lên staging, chạy vài test đầu cuối
5. Lên production theo kiểu rolling hoặc canary, theo dõi tỉ lệ lỗi
6. Hỏng thì **lùi về image trước**

Điểm cộng: tính năng dở dang nằm sau feature flag, nên *deploy* tách khỏi *phát hành*.
> Database migration nằm ở bước nào, lùi bản thì sao?
? Khi nào cần Kubernetes, khi nào không?
= Cần khi có **nhiều dịch vụ**, cần tự co giãn, tự thay bản hỏng, và có **người** lo vận hành nó.

Không cần khi có một web, một API. Dịch vụ chạy container có sẵn như Cloud Run, Fly.io, ECS Fargate hoặc một máy chủ với Docker Compose là đủ.

Bốn khái niệm phải nói trôi: **Pod** (nhóm container chạy cùng), **Deployment** (giữ đủ số bản, cập nhật dần), **Service** (địa chỉ cố định), và **Ingress** hoặc **Gateway API** (cổng vào từ ngoài).
> liveness và readiness probe khác nhau thế nào?
? API production đột nhiên chậm. Em làm gì?
= 1. **Khoanh vùng**: chậm toàn bộ hay một route, từ lúc nào, có deploy nào vừa xong không
2. **Giảm đau trước**: vừa deploy thì **lùi bản**, chưa cần biết nguyên nhân
3. **Tìm**: xem số đo (tỉ lệ lỗi, độ trễ p95, CPU, connection pool), rồi trace một request chậm, rồi log của nó
4. **Báo** cho nhóm và người dùng nếu kéo dài
5. **Sau đó**: viết lại sự cố không đổ lỗi, thêm cảnh báo để lần sau biết sớm

Trả lời tệ nhất là "em xem lại code". Phục hồi dịch vụ đi trước tìm nguyên nhân.
> p95 là gì, vì sao không dùng trung bình?
? Serverless là gì? Khi nào không nên dùng?
= Nhà cung cấp lo máy chủ, tự co giãn, trả tiền theo lần chạy, không ai dùng thì gần như bằng 0.

Không hợp khi:

- Tải cao và **đều**: thuê máy rẻ hơn
- Cần kết nối giữ lâu như WebSocket, hoặc việc chạy hàng giờ
- Không chịu được **khởi động nguội**

Bẫy hay gặp với Node: mỗi thể hiện mở kết nối riêng làm **cạn kết nối** database, nên cần pooler như PgBouncer hoặc RDS Proxy.
> Hàm bị gọi hai lần cho cùng một message thì sao?
? Em quản lý secret thế nào?
= - Không để trong git, không để trong image, không để trong biến `VITE_...` hay `NEXT_PUBLIC_...` vì những biến đó **xuống trình duyệt**
- Máy mình: file `.env` nằm trong `.gitignore`, có `.env.example`
- Production: Secrets Manager, Vault, hoặc kho secret của nền tảng
- CI lên cloud: dùng **OIDC** để lấy quyền tạm thời, không lưu khóa dài hạn

Lỡ đẩy lên git: **thu hồi và tạo khóa mới ngay**. Xóa commit là không đủ.
> Ai trong nhóm được xem secret production?
? Hóa đơn cloud tháng này gấp ba. Em xem gì?
= Mở báo cáo chi phí, nhóm theo **dịch vụ**, rồi theo **thẻ** dự án, tìm ngày bắt đầu tăng và đối chiếu với lần deploy.

Thủ phạm hay gặp: dữ liệu **ra ngoài** và NAT gateway, log quá nhiều, môi trường thử không tắt, ổ đĩa và snapshot bỏ quên, vòng lặp tự gọi nhau của hàm serverless, gọi model AI không giới hạn.

Phòng: đặt **ngân sách có cảnh báo** từ ngày đầu, giới hạn số bản tối đa, gắn thẻ mọi tài nguyên.
> Tính năng AI thì kiểm soát chi phí thế nào?

@@lesson pv-chat | Trạng thái của một cuộc chat AI | hard | 20 | ts
@@theory
Sau khi vẽ xong thiết kế chat AI, bạn thường được bảo "viết phần xử lý sự kiện đi". Đây là một **reducer thuần**: dễ test, không dính mạng hay React.

Những chuyện có thật khi truyền theo luồng:

- Kết nối lại nên khúc dữ liệu **đến hai lần**, hoặc **sai thứ tự**
- Người dùng bấm **Dừng**, nhưng vài khúc vẫn đang trên đường tới
- Lỗi giữa chừng, phần đã nhận phải giữ lại

Cách xử lý: mỗi khúc có số thứ tự `stt` từ 0. Đến đúng số đang chờ thì nối vào. Đến sớm thì cất tạm. Đến lại số cũ thì bỏ.

Trạng thái kết thúc là **chốt**: đã dừng, đã xong hay đã lỗi thì không nhận gì nữa.
@@task
Viết `xuLy(s, e)` thuần, trả về state mới. Kiểu đã có sẵn.

- `gui`: thêm tin của người dùng và một tin AI rỗng `dang-viet`. Nếu đang có tin AI `dang-viet` thì trả về **chính** `s`
- `khuc`: nối `chu` theo đúng `stt`, khúc đến sớm cất vào `cho`, khúc trùng bỏ qua
- `xong` có `tong` là tổng số khúc: đủ khúc thì thành `xong`, chưa đủ thì **đợi** cho đủ
- `dung`, `loi`: đổi trạng thái, giữ phần chữ đã nối
- Sự kiện cho tin không tồn tại hoặc đã kết thúc: trả về chính `s`

Khi đã kết thúc, `cho` phải rỗng.
@@starter
type TrangThai = 'dang-viet' | 'xong' | 'da-dung' | 'loi'

interface Tin {
  id: string
  vai: 'nguoi' | 'ai'
  chu: string
  tt: TrangThai
  tiep: number
  cho: Record<number, string>
  tong?: number
}

type SuKien =
  | { loai: 'gui'; id: string; chu: string }
  | { loai: 'khuc'; id: string; stt: number; chu: string }
  | { loai: 'xong'; id: string; tong: number }
  | { loai: 'dung' | 'loi'; id: string }

type State = readonly Tin[]

// gui với id 'a' tạo ra hai tin: 'a-hoi' của người dùng và 'a' của AI
function xuLy(s: State, e: SuKien): State {
  if (e.loai === 'gui') {
    return [
      ...s,
      { id: e.id + '-hoi', vai: 'nguoi', chu: e.chu, tt: 'xong', tiep: 0, cho: {} },
      { id: e.id, vai: 'ai', chu: '', tt: 'dang-viet', tiep: 0, cho: {} },
    ]
  }
  if (e.loai === 'khuc') return s.map((t) => (t.id === e.id ? { ...t, chu: t.chu + e.chu } : t))
  return s
}
@@solution
type TrangThai = 'dang-viet' | 'xong' | 'da-dung' | 'loi'

interface Tin {
  id: string
  vai: 'nguoi' | 'ai'
  chu: string
  tt: TrangThai
  tiep: number
  cho: Record<number, string>
  tong?: number
}

type SuKien =
  | { loai: 'gui'; id: string; chu: string }
  | { loai: 'khuc'; id: string; stt: number; chu: string }
  | { loai: 'xong'; id: string; tong: number }
  | { loai: 'dung' | 'loi'; id: string }

type State = readonly Tin[]

function noi(t: Tin): Tin {
  const cho = { ...t.cho }
  let { chu, tiep } = t
  while (tiep in cho) {
    chu += cho[tiep]
    delete cho[tiep++]
  }
  const du = t.tong !== undefined && tiep >= t.tong
  return { ...t, chu, tiep, cho: du ? {} : cho, tt: du ? 'xong' : t.tt }
}

// gui với id 'a' tạo ra hai tin: 'a-hoi' của người dùng và 'a' của AI
function xuLy(s: State, e: SuKien): State {
  if (e.loai === 'gui') {
    if (s.some((t) => t.tt === 'dang-viet')) return s
    return [
      ...s,
      { id: e.id + '-hoi', vai: 'nguoi', chu: e.chu, tt: 'xong', tiep: 0, cho: {} },
      { id: e.id, vai: 'ai', chu: '', tt: 'dang-viet', tiep: 0, cho: {} },
    ]
  }

  const cu = s.find((t) => t.id === e.id)
  if (!cu || cu.tt !== 'dang-viet') return s

  let moi: Tin
  switch (e.loai) {
    case 'khuc':
      if (e.stt < cu.tiep || e.stt in cu.cho) return s
      moi = noi({ ...cu, cho: { ...cu.cho, [e.stt]: e.chu } })
      break
    case 'xong':
      moi = noi({ ...cu, tong: e.tong })
      break
    default:
      moi = { ...cu, tt: e.loai === 'dung' ? 'da-dung' : 'loi', cho: {} }
  }
  return s.map((t) => (t === cu ? moi : t))
}
@@tests
const chay = (...es: SuKien[]) => es.reduce(xuLy, [] as State)
const gui: SuKien = { loai: 'gui', id: 'a', chu: 'chào' }
const k = (stt: number, chu: string): SuKien => ({ loai: 'khuc', id: 'a', stt, chu })
const ai = (s: State) => { const t = s.find((x) => x.id === 'a')!; return [t.chu, t.tt] }
test('Luồng bình thường', () => { const s = chay(gui, k(0, 'Xin '), k(1, 'chào'), { loai: 'xong', id: 'a', tong: 2 }); expect(ai(s)).toEqual(['Xin chào', 'xong']); expect(s.map((t) => t.vai)).toEqual(['nguoi', 'ai']) })
test('Sai thứ tự và trùng', () => { expect(ai(chay(gui, k(1, 'B'), k(2, 'C')))).toEqual(['', 'dang-viet']); expect(ai(chay(gui, k(2, 'C'), k(1, 'B'), k(0, 'A'), k(1, 'B'), k(0, 'A')))).toEqual(['ABC', 'dang-viet']) })
test('xong đến trước khúc cuối', () => { const s = chay(gui, k(0, 'A'), { loai: 'xong', id: 'a', tong: 2 }); expect(ai(s)).toEqual(['A', 'dang-viet']); expect(ai(xuLy(s, k(1, 'B')))).toEqual(['AB', 'xong']) })
test('Dừng rồi thì bỏ khúc đến muộn', () => { const s = chay(gui, k(0, 'A'), k(2, 'C'), { loai: 'dung', id: 'a' }); expect(ai(s)).toEqual(['A', 'da-dung']); expect(s[1].cho).toEqual({}); expect(xuLy(s, k(1, 'B')) === s, 'trả về chính s').toBe(true) })
test('Lỗi giữ phần đã nhận', () => { expect(ai(chay(gui, k(0, 'A'), { loai: 'loi', id: 'a' }))).toEqual(['A', 'loi']) })
test('Đang viết thì không gửi thêm', () => { const s = chay(gui); expect(xuLy(s, { loai: 'gui', id: 'b', chu: 'x' }) === s).toBe(true); const x = xuLy(s, { loai: 'dung', id: 'a' }); expect(xuLy(x, { loai: 'gui', id: 'b', chu: 'x' }).length).toBe(4) })
test('Tin lạ, khúc trùng: trả về chính s', () => { const s = chay(gui, k(0, 'A'), k(3, 'D')); expect(xuLy(s, { loai: 'dung', id: 'zz' }) === s).toBe(true); expect(xuLy(s, k(0, 'A')) === s && xuLy(s, k(3, 'D')) === s).toBe(true) })
test('Không sửa state cũ', () => { const s = chay(gui, k(1, 'B')); const g = JSON.stringify(s); xuLy(s, k(0, 'A')); expect(JSON.stringify(s)).toBe(g) })
@@types
// Reducer đúng kiểu
type T = Expect<Equal<typeof xuLy, (s: State, e: SuKien) => State>>
@@hints
- Tách hàm noi(tin): trong khi cho có số đang đợi thì nối vào chu và tăng tiep. Cuối cùng kiểm tra đã đủ tong chưa.
- Cả khuc lẫn xong đều kết thúc bằng noi, nên trường hợp xong tới sớm tự đúng.
- Kiểm tra sớm: không tìm thấy tin hoặc tt khác dang-viet thì trả về s.

@@lesson pv-xep-hang | Bảng xếp hạng | hard | 20
@@theory
"Thiết kế bảng xếp hạng cho một game" là câu thiết kế quen thuộc. Sau phần vẽ hộp và mũi tên, người hỏi thường bảo: *viết thử phần lõi đi*.

Ba thao tác: ghi điểm mới, lấy top `k`, và hỏi "tôi đứng thứ mấy". Cách đầu tiên là để hết trong `Map` rồi sắp xếp mỗi lần hỏi. Một triệu người chơi thì mỗi lần hỏi là một lần sắp xếp cả triệu dòng.

Giữ danh sách **luôn có thứ tự** thì hỏi rất rẻ, vì tìm được bằng **tìm kiếm nhị phân**:

| | Sắp xếp khi hỏi | Luôn có thứ tự |
| --- | --- | --- |
| Hỏi hạng | O(n log n) | O(log n) |
| Top k | O(n log n) | O(k) |

Ghi điểm thì phải gỡ người đó khỏi chỗ cũ và chèn vào chỗ mới. Với mảng, việc dời phần tử vẫn là O(n) nhưng máy làm rất nhanh.

Khi trả lời, hãy nói thêm bước tiếp theo: nhiều server thì để bảng này trong **sorted set** của Redis. `ZADD` ghi điểm, `ZREVRANK` hỏi hạng, đều là O(log n), nhờ một cấu trúc tên là skip list.
@@task
Viết class `XepHang`:

- `ghi(nguoi, diem)`: đặt điểm hiện tại của người đó. Gọi lại thì **thay** điểm cũ, kể cả khi thấp hơn
- `top(k)`: mảng `{ nguoi, diem, hang }` của `k` người đầu. Điểm cao đứng trước, bằng điểm thì xếp tên theo thứ tự `<` của chuỗi
- `hang(nguoi)`: hạng của người đó, hoặc `null` nếu chưa có điểm. Hạng bằng số người có điểm **cao hơn hẳn** cộng 1, nên hai người bằng điểm thì cùng hạng, và hạng kế tiếp bị nhảy: 1, 2, 2, 4
- 6.000 người, 6.000 lần ghi xen kẽ hỏi hạng phải xong trong 0,5 giây
@@starter
class XepHang {
  constructor() {
    this.diem = new Map()
  }

  ghi(nguoi, diem) {
    this.diem.set(nguoi, diem)
  }

  top(k) {
    return [...this.diem]
      .map(([nguoi, diem]) => ({ nguoi, diem }))
      .sort((a, b) => b.diem - a.diem)
      .slice(0, k)
      .map((x, i) => ({ ...x, hang: i + 1 }))
  }

  hang(nguoi) {
    // Sắp xếp lại tất cả chỉ để hỏi một người
    return this.top(Infinity).find((x) => x.nguoi === nguoi)?.hang ?? null
  }
}
@@solution
const dungTruoc = (a, b) => a.diem > b.diem || (a.diem === b.diem && a.nguoi < b.nguoi)

class XepHang {
  constructor() {
    this.diem = new Map()
    this.ds = []
  }

  // Vị trí đầu tiên mà điều kiện không còn đúng
  #tim(dieuKien) {
    let trai = 0
    let phai = this.ds.length
    while (trai < phai) {
      const giua = (trai + phai) >> 1
      if (dieuKien(this.ds[giua])) trai = giua + 1
      else phai = giua
    }
    return trai
  }

  ghi(nguoi, diem) {
    if (this.diem.has(nguoi)) {
      const cu = { nguoi, diem: this.diem.get(nguoi) }
      this.ds.splice(this.#tim((x) => dungTruoc(x, cu)), 1)
    }
    const moi = { nguoi, diem }
    this.ds.splice(this.#tim((x) => dungTruoc(x, moi)), 0, moi)
    this.diem.set(nguoi, diem)
  }

  top(k) {
    return this.ds.slice(0, k).map((x) => ({ ...x, hang: this.hang(x.nguoi) }))
  }

  hang(nguoi) {
    if (!this.diem.has(nguoi)) return null
    const diem = this.diem.get(nguoi)
    return this.#tim((x) => x.diem > diem) + 1
  }
}
@@tests
const tao = (o) => { const b = new XepHang(); for (const [n, d] of Object.entries(o)) b.ghi(n, d); return b }
test('Top k', () => { expect(tao({ an: 50, binh: 90, chi: 70 }).top(2)).toEqual([{ nguoi: 'binh', diem: 90, hang: 1 }, { nguoi: 'chi', diem: 70, hang: 2 }]) })
test('Bằng điểm thì cùng hạng, hạng sau bị nhảy', () => { const b = tao({ d: 60, c: 80, b: 80, a: 100 }); expect(b.top(9).map((x) => [x.nguoi, x.hang])).toEqual([['a', 1], ['b', 2], ['c', 2], ['d', 4]]); expect(b.hang('c')).toBe(2); expect(b.hang('d')).toBe(4) })
test('Ghi lại thì thay điểm cũ', () => { const b = tao({ an: 50, binh: 90 }); b.ghi('an', 95); expect(b.hang('an')).toBe(1); b.ghi('an', 10); expect(b.hang('an')).toBe(2); expect(b.top(9)).toHaveLength(2) })
test('Bảng trống và người lạ', () => { const b = new XepHang(); expect(b.top(3)).toEqual([]); expect(b.hang('ai')).toBe(null); b.ghi('x', 0); expect(b.hang('x')).toBe(1) })
test('Sửa kết quả của top không làm hỏng bảng', () => { const b = tao({ an: 50, binh: 90 }); b.top(1)[0].diem = -1; expect(b.top(1)[0].diem).toBe(90) })
test('Khớp với cách sắp xếp thường trên dữ liệu ngẫu nhiên', () => { let h = 7; const ngau = (n) => (h = (h * 48271) % 2147483647) % n; const b = new XepHang(); const m = {}; for (let i = 0; i < 600; i++) { const n = 'u' + ngau(80); const d = ngau(30); b.ghi(n, d); m[n] = d } const dung = Object.entries(m).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).map(([nguoi, diem]) => ({ nguoi, diem, hang: Object.values(m).filter((v) => v > diem).length + 1 })); expect(b.top(999)).toEqual(dung) })
test('Đủ nhanh khi đông người', () => { const b = new XepHang(); for (let i = 0; i < 6000; i++) b.ghi('u' + i, (i * 7919) % 100003); const t = performance.now(); let lau = 0; for (let i = 0; i < 6000 && lau < 1500; i++) { b.ghi('u' + i, (i * 104729) % 100003); b.hang('u' + ((i * 31) % 6000)); lau = performance.now() - t } expect(Math.round(lau), 'số mili giây').toBeLessThan(500) })
@@hints
- Giữ thêm một mảng luôn có thứ tự bên cạnh Map. Map cho biết điểm cũ để tìm ra chỗ cần gỡ.
- Viết một hàm tìm nhị phân dùng chung: vị trí đầu tiên mà điều kiện không còn đúng.
- Hạng là số người có diem lớn hơn, cộng 1. Đó cũng là một lần tìm nhị phân.

@@quiz pv-6-quiz | Ước lượng và lựa chọn
? 1 triệu người dùng mỗi ngày, mỗi người 20 request. Trung bình khoảng bao nhiêu request mỗi giây?
- 20
+ 230
- 2.300
- 20.000
> 20 triệu chia cho khoảng 86.400 giây là chừng 230. Giờ cao điểm thường nhân thêm 3 đến 5 lần.
? Mỗi ngày 100.000 ảnh, mỗi ảnh 2 MB. Một năm cần bao nhiêu dung lượng?
- 7 TB
+ 73 TB
- 730 TB
> 200 GB mỗi ngày, nhân 365 là 73 TB, chưa tính bản sao và ảnh thu nhỏ.
? Hệ thống cam kết 99,9% thời gian hoạt động. Mỗi tháng được phép hỏng khoảng bao lâu?
- 4 phút
+ 43 phút
- 7 giờ
> 0,1% của 30 ngày là 43 phút. Thêm một số 9 nữa thì chỉ còn hơn 4 phút.
? Bảng giá thay đổi mỗi giờ một lần, đọc 5.000 lần mỗi giây. Nên làm gì đầu tiên?
- Thêm bản sao đọc cho database
+ Cache ở CDN hoặc Redis với thời hạn ngắn
- Tách thành microservice
> Đọc nhiều, đổi ít là trường hợp lý tưởng cho cache. Gần như mọi request không xuống tới database.
? Đăng ký xong phải gửi mail, mà dịch vụ mail thỉnh thoảng chậm 10 giây. Làm sao?
- Tăng thời gian chờ của request lên 30 giây
+ Đẩy việc gửi mail vào hàng đợi, trả lời người dùng ngay
- Bỏ gửi mail
> Người dùng không cần chờ mail. Hàng đợi còn cho phép thử lại khi dịch vụ mail hỏng.
? Hiện tiến trình xử lý một file cho người dùng, server gửi xuống một chiều. Chọn gì?
- WebSocket
+ SSE
- Gọi lại API mỗi 100 ms
> Một chiều từ server xuống thì SSE là đủ, chạy trên HTTP thường và tự kết nối lại.
