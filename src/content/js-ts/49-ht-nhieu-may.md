@@unit ht-2 | he-thong | Nhiều máy | Khi một máy không còn đủ | system
@@summary
Khách đông dần. Mỗi bài là một vấn đề mà một máy đơn không giải được: máy chết là cả trang chết, database quá tải, việc nặng làm người dùng phải chờ, khách ở xa thấy chậm. Bạn thêm đúng mảnh còn thiếu.
@@goals
- Biết khi nào cần cân bằng tải, bộ nhớ đệm, hàng đợi, CDN
- Thiết kế để một máy chết thì hệ thống vẫn sống
- Hiểu vì sao app phải không giữ gì trong mình
@@guide
- Đọc triệu chứng trước, đoán xem cần thêm gì, rồi mới kéo thả.
- Dùng nút Tắt thử. Hệ thống tốt là hệ thống mà tắt một máy bất kỳ vẫn chạy được phần quan trọng.
- Thêm máy là thêm tiền và thêm thứ để hỏng. Bài nào cũng có cách giải với ít máy nhất.
@@project
Chọn một ứng dụng bạn dùng mỗi ngày, vẽ xem nó có thể gồm những máy nào. Sau đó tìm bài viết kỹ thuật của chính công ty đó để so.
@@docs
- AWS: Reliability Pillar | https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html
- Redis: Query caching | https://redis.io/tutorials/howtos/solutions/microservices/caching/
- web.dev: Content delivery networks | https://web.dev/articles/content-delivery-networks

@@lesson ht-hai-app | Một máy chết, trang vẫn sống | medium | 14
@@theory
Chỉ có một máy app thì mỗi lần nó hỏng, hoặc mỗi lần bạn deploy, là trang ngừng. Giải pháp: chạy **ít nhất hai** máy giống hệt nhau, đặt **cân bằng tải** phía trước.

Cân bằng tải liên tục gọi `/api/health` của từng máy. Máy nào không trả lời thì bị gạt ra, khi khỏe lại thì được thêm vào.

Điều kiện để làm được vậy: app **không giữ gì trong mình**. Hai lần bấm liên tiếp của một người có thể rơi vào hai máy khác nhau.

| Nếu để trong máy app | Chuyện xảy ra | Đưa ra đâu |
| --- | --- | --- |
| phiên đăng nhập trong biến | lúc đăng nhập, lúc bị đá ra | Redis hoặc database |
| ảnh tải lên trong thư mục | có máy thấy ảnh, có máy 404 | kho tệp (S3, R2) |

Database vẫn chỉ một. Nhân đôi database khó hơn nhiều, thường dùng dịch vụ có sẵn chế độ dự phòng.
@@task
Hiện trình duyệt đi qua cân bằng tải vào đúng một máy app. Hãy:

1. Thêm máy app để **tắt bất kỳ máy app nào**, đọc và ghi vẫn chạy
2. Thêm kho tệp để tải ảnh lên không phụ thuộc vào máy app nào
3. App và database nằm trong mạng riêng
4. Mọi máy app phải có đủ file như nhau
@@setup
zones:
  ngoai: { label: 'Khu công khai', at: [240, 20], size: [230, 440], open: true }
  rieng: { label: 'Mạng riêng', at: [500, 20], size: [500, 440] }
stock: [node, storage]
files: [server.js, .env]
requests:
  Xem danh sách sách: read
  Đặt đơn hàng: write
  Tải ảnh bìa lên: upload
@@starter
parts:
  browser: { type: browser, at: [20, 200], fixed: true }
  lb: { type: lb, at: [265, 200], zone: ngoai, fixed: true }
  node: { type: node, at: [530, 80], zone: rieng, files: [server.js, .env] }
  postgres: { type: postgres, at: [790, 200], zone: rieng, fixed: true }
links:
  - browser -> lb
  - lb -> node
  - node -> postgres
@@solution
parts:
  browser: { type: browser, at: [20, 200], fixed: true }
  lb: { type: lb, at: [265, 200], zone: ngoai, fixed: true }
  node: { type: node, at: [530, 80], zone: rieng, files: [server.js, .env] }
  node2: { type: node, at: [530, 320], zone: rieng, files: [server.js, .env] }
  postgres: { type: postgres, at: [790, 200], zone: rieng, fixed: true }
  storage: { type: storage, at: [1040, 200] }
links:
  - browser -> lb
  - lb -> node
  - lb -> node2
  - node -> postgres
  - node2 -> postgres
  - node -> storage
  - node2 -> storage
@@tests
const apps = () => so.all('node').map((p) => p.id)
test('Có ít nhất hai máy app', () => {
  expect(apps().length).toBeGreaterThanOrEqual(2)
})
test('Tắt máy app nào thì đọc và ghi vẫn chạy', () => {
  for (const id of apps()) {
    expect(so.send('read', { off: [id] }).ok).toBe(true)
    expect(so.send('write', { off: [id] }).ok).toBe(true)
  }
})
test('Tải ảnh lên được từ mọi máy app', () => {
  for (const id of apps()) expect(so.send('upload', { off: apps().filter((x) => x !== id) }).ok).toBe(true)
})
test('Request được chia đều', () => {
  const dung = new Set(Array.from({ length: 6 }, () => so.send('read').path.find((id) => apps().includes(id))))
  expect(dung.size).toBe(apps().length)
})
test('App và database đều ở trong mạng riêng', () => {
  expect(so.all('node').concat(so.all('postgres')).every((p) => p.zone === 'rieng')).toBe(true)
})
@@hints
- Máy app thứ hai cần đủ bốn thứ: dây từ cân bằng tải, dây tới database, dây tới kho tệp, và hai file.
- Kho tệp là dịch vụ có sẵn trên Internet, để ngoài mạng riêng cũng được.
- Tắt thử từng máy app rồi gửi lại cả ba request.

@@lesson ht-bo-nho | Database thở không nổi | medium | 12
@@theory
Trang chủ hiện mười cuốn sách mới. Mỗi giây có 2.000 người xem, và cả 2.000 lần app đều hỏi database đúng một câu, nhận đúng một câu trả lời.

Đặt **Redis** cạnh app để nhớ tạm. Kiểu hay dùng nhất là **cache-aside**:

1. App hỏi Redis trước
2. Có thì trả luôn, khoảng 1 ms
3. Không có thì hỏi database, rồi ghi lại vào Redis kèm hạn, ví dụ 60 giây

Khi dữ liệu đổi (có người đặt hàng), app **xóa** khóa trong Redis. Lần đọc sau sẽ lấy bản mới.

Một nguyên tắc đáng nhớ: bộ nhớ đệm là để **nhanh hơn**, không phải để **đúng**. Redis chết thì trang chậm đi chứ không được sập. Mọi thứ trong đó đều phải dựng lại được từ database.
@@task
Thêm bộ nhớ đệm sao cho:

1. Lần đọc **đầu** hỏi database, lần đọc **sau** thì không
2. Sau khi có đơn hàng mới, lần đọc kế tiếp phải lấy lại từ database
3. Tắt Redis thì trang vẫn chạy
4. Redis không bị hở ra Internet
@@setup
zones:
  ngoai: { label: 'Khu công khai', at: [240, 20], size: [230, 400], open: true }
  rieng: { label: 'Mạng riêng', at: [500, 20], size: [520, 400] }
stock: [redis, node]
files: [nginx.conf, server.js, .env]
requests:
  Xem danh sách sách: read
  Xem lại lần nữa: read
  Đặt đơn hàng: write
@@starter
parts:
  browser: { type: browser, at: [20, 180], fixed: true }
  nginx: { type: nginx, at: [265, 180], zone: ngoai, files: [nginx.conf], fixed: true }
  node: { type: node, at: [530, 180], zone: rieng, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [800, 280], zone: rieng, fixed: true }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@solution
parts:
  browser: { type: browser, at: [20, 180], fixed: true }
  nginx: { type: nginx, at: [265, 180], zone: ngoai, files: [nginx.conf], fixed: true }
  node: { type: node, at: [530, 180], zone: rieng, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [800, 280], zone: rieng, fixed: true }
  redis: { type: redis, at: [800, 80], zone: rieng }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
  - node -> redis
@@tests
test('Lần đọc thứ hai không đụng tới database và nhanh hơn', () => {
  const dau = so.send('read')
  const sau = so.send('read')
  expect(dau.path).toContain('postgres')
  expect(sau.path).not.toContain('postgres')
  expect(sau.ms).toBeLessThan(dau.ms)
})
test('Có đơn mới thì lần đọc sau lấy dữ liệu mới', () => {
  so.send('read')
  expect(so.send('write').ok).toBe(true)
  expect(so.send('read').path).toContain('postgres')
})
test('Redis chết, trang vẫn chạy', () => {
  expect(so.send('read', { offAll: ['redis'] }).ok).toBe(true)
  expect(so.send('write', { offAll: ['redis'] }).ok).toBe(true)
})
test('Redis nằm trong mạng riêng', () => {
  expect(so.count('redis')).toBe(1)
  expect(so.exposed()).toEqual([])
})
@@hints
- Chỉ cần thêm một máy và một dây.
- Dây đi từ app tới Redis. nginx và database không cần biết tới Redis.
- Thả Redis vào bên trong khung mạng riêng.

@@lesson ht-viec-nen | Đừng bắt khách đứng chờ | medium | 13
@@theory
Người bán bấm "Xuất báo cáo tháng". App tính toán 30 giây, trình duyệt quay tròn, rồi nginx cắt với lỗi `504`. Người bán bấm lại, giờ app phải làm hai lần.

Việc nặng nên làm **phía sau**:

1. App nhận yêu cầu, ghi một phiếu việc vào **hàng đợi**, trả lời ngay `202 Accepted`: "đã nhận"
2. Một chương trình riêng tên là **worker** lấy phiếu ra làm
3. Xong thì lưu kết quả vào kho tệp rồi báo cho người dùng

Chiều mũi tên: worker **tự đi lấy** việc, nên dây đi từ worker tới hàng đợi. Hàng đợi không gọi ai cả.

Cái hay: worker chết thì việc vẫn nằm trong hàng, bật lại là làm tiếp. Bận quá thì thêm worker, không cần thêm app.

Đừng cho mọi thứ vào hàng đợi. Việc xong dưới nửa giây và người dùng cần thấy kết quả ngay thì cứ làm luôn.
@@task
Dựng phần xuất báo cáo:

1. Người dùng nhận trả lời ngay, không chờ báo cáo làm xong
2. Worker đọc số liệu từ database rồi lưu file báo cáo vào kho tệp
3. Hàng đợi và database không hở ra Internet
4. Worker tắt thì người dùng **vẫn** gửi được yêu cầu
@@setup
zones:
  ngoai: { label: 'Khu công khai', at: [240, 20], size: [230, 440], open: true }
  rieng: { label: 'Mạng riêng', at: [500, 20], size: [520, 440] }
stock: [queue, worker, storage]
files: [nginx.conf, server.js, .env, worker.js]
requests:
  Xem danh sách sách: read
  Xuất báo cáo tháng: job
@@starter
parts:
  browser: { type: browser, at: [20, 80], fixed: true }
  nginx: { type: nginx, at: [265, 80], zone: ngoai, files: [nginx.conf], fixed: true }
  node: { type: node, at: [530, 80], zone: rieng, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [810, 80], zone: rieng, fixed: true }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@solution
parts:
  browser: { type: browser, at: [20, 80], fixed: true }
  nginx: { type: nginx, at: [265, 80], zone: ngoai, files: [nginx.conf], fixed: true }
  node: { type: node, at: [530, 80], zone: rieng, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [810, 80], zone: rieng, fixed: true }
  queue: { type: queue, at: [530, 320], zone: rieng }
  worker: { type: worker, at: [810, 320], zone: rieng, files: [worker.js, .env] }
  storage: { type: storage, at: [1060, 320] }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
  - node -> queue
  - worker -> queue
  - worker -> postgres
  - worker -> storage
@@tests
test('Người dùng nhận trả lời ngay', () => {
  const r = so.send('job')
  expect(r.status).toBe(202)
  expect(r.ms).toBeLessThan(200)
})
test('Worker làm xong việc: đọc database, lưu vào kho tệp', () => {
  const r = so.send('job')
  expect(r.ok).toBe(true)
  const di = r.steps.filter((s) => !s.back && so.part(s.from)?.type === 'worker').map((s) => so.part(s.to).type)
  expect(di).toEqual(['queue', 'postgres', 'storage'])
})
test('Worker tắt thì việc nằm chờ, người dùng không thấy lỗi', () => {
  const r = so.send('job', { offAll: ['worker'] })
  expect(r.status).toBe(202)
  expect(r.why).toMatch(/không mất/)
})
test('Không gì giữ dữ liệu bị hở, worker cũng ở trong mạng riêng', () => {
  expect(so.exposed()).toEqual([])
  expect(so.part('worker')?.zone).toBe('rieng')
})
@@hints
- Cần ba máy mới: hàng đợi, worker, kho tệp.
- Worker có hai file: code của nó, và cấu hình để biết mật khẩu database.
- Nếu báo "không có worker nào nối tới hàng đợi", kiểm tra lại chiều của dây.

@@lesson ht-gan-khach | Đưa file tới gần khách | medium | 11
@@theory
Máy chủ ở Singapore, khách ở Paris. Ánh sáng trong cáp quang cũng cần khoảng 200 ms cho một vòng đi về, bạn viết code giỏi mấy cũng không nhanh hơn được.

**CDN** giữ bản sao file ở vài trăm nơi trên thế giới. Khách ở Paris lấy file từ Paris.

- Lần đầu CDN chưa có file thì nó hỏi **máy gốc**, rồi giữ lại
- Từ lần sau nó trả ngay
- `Cache-Control` do bạn đặt quyết định giữ bao lâu

CDN hợp với những thứ **giống nhau cho mọi người**: JavaScript, CSS, ảnh bìa sách. Danh sách đơn hàng của từng người thì không để CDN giữ, nếu không người này sẽ thấy đơn của người kia.

Để kho tệp làm máy gốc còn có thêm lợi ích: file tĩnh không đi qua máy app nào. App chết hết thì trang vẫn mở lên và còn hiện được câu xin lỗi.
@@task
Hiện mọi thứ đều đổ vào nginx. Hãy đưa file tĩnh ra ngoài:

1. Trang chủ và ảnh bìa đi qua CDN, máy gốc của CDN là kho tệp
2. API vẫn vào nginx như cũ, **không** đi qua CDN
3. Lần thứ hai mở trang chủ, CDN tự trả lời
4. App và nginx tắt hết thì trang chủ vẫn mở được
@@setup
zones:
  vps: { label: 'Máy chủ', at: [300, 230], size: [740, 200], open: true }
stock: [cdn, storage]
files: [dist/, nginx.conf, server.js, .env]
requests:
  Mở trang chủ: page
  Mở lại lần nữa: page
  Xem ảnh bìa: image
  Xem danh sách sách: read
@@starter
parts:
  browser: { type: browser, at: [20, 180], fixed: true }
  nginx: { type: nginx, at: [330, 290], zone: vps, files: [nginx.conf, dist/], fixed: true }
  node: { type: node, at: [580, 290], zone: vps, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [830, 290], zone: vps, fixed: true }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@solution
parts:
  browser: { type: browser, at: [20, 180], fixed: true }
  cdn: { type: cdn, at: [330, 60] }
  storage: { type: storage, at: [580, 60], files: [dist/] }
  nginx: { type: nginx, at: [330, 290], zone: vps, files: [nginx.conf], fixed: true }
  node: { type: node, at: [580, 290], zone: vps, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [830, 290], zone: vps, fixed: true }
links:
  - browser -> cdn
  - browser -> nginx
  - cdn -> storage
  - nginx -> node
  - node -> postgres
@@tests
test('Trang chủ và ảnh lấy từ kho tệp, qua CDN', () => {
  expect(so.send('page').path).toEqual(['browser', 'cdn', 'storage'])
  expect(so.send('image').ok).toBe(true)
})
test('Lần sau CDN tự trả lời', () => {
  so.send('page')
  const r = so.send('page')
  expect(r.path).toEqual(['browser', 'cdn'])
  expect(r.ms).toBeLessThan(20)
})
test('API không đi qua CDN', () => {
  const r = so.send('read')
  expect(r.ok).toBe(true)
  expect(r.path).not.toContain('cdn')
})
test('Máy chủ chết, trang chủ vẫn mở được', () => {
  expect(so.send('page', { offAll: ['nginx', 'node', 'postgres'] }).ok).toBe(true)
})
@@hints
- dist/ phải được chép sang kho tệp.
- Trình duyệt có hai dây: một tới CDN, một tới nginx.
- CDN cần dây tới kho tệp thì mới biết lấy bản gốc ở đâu.

@@quiz ht-q2 | Kiểm tra nhanh: nhiều máy
? Vì sao không nên giữ phiên đăng nhập trong biến của app khi có hai máy app?
- Vì tốn RAM
+ Vì request sau có thể rơi vào máy kia, nơi không có phiên đó
- Vì biến không lưu được chuỗi
- Vì cân bằng tải sẽ xóa nó
> Đưa phiên ra Redis hoặc database thì máy app nào cũng đọc được.
? Redis dùng làm bộ nhớ đệm bị tắt. Hệ thống thiết kế đúng sẽ thế nào?
- Trả lỗi 500 cho mọi người
- Mất đơn hàng
+ Chậm hơn nhưng vẫn chạy
- Tự chuyển sang CDN
> Mọi thứ trong bộ nhớ đệm phải lấy lại được từ database.
? Việc nào nên đưa vào hàng đợi?
- Kiểm tra mật khẩu khi đăng nhập
+ Gửi email xác nhận sau khi đặt hàng
- Đọc giỏ hàng
- Lấy danh sách sách
> Người dùng không cần chờ email gửi xong. Ba việc còn lại cần kết quả ngay.
? Thứ nào không nên để CDN giữ chung cho mọi người?
- Logo
- File JavaScript đã build
- Ảnh bìa sách
+ Trang "Đơn hàng của tôi"
> CDN trả cùng một bản cho mọi người, nên dữ liệu riêng tư phải đặt Cache-Control: private hoặc no-store.
? Có hai máy app và một database. Điểm nào chết là cả hệ thống ngừng ghi được?
- Máy app thứ nhất
- Máy app thứ hai
+ Database
- Không điểm nào
> Đây gọi là điểm chết duy nhất. Dịch vụ database có sẵn thường cho thêm một bản dự phòng tự lên thay.
