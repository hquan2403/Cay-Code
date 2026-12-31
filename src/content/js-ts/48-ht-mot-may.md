@@unit ht-1 | he-thong | Một máy | Một dự án nằm ở những đâu | system
@@summary
Code trong VS Code thì quen rồi. Nhưng khi chạy thật, file nào nằm ở máy nào, ai gọi ai? Bạn kéo từng mảnh vào đúng chỗ, nối dây, rồi bấm gửi một request để xem nó chạy qua đâu.
@@goals
- Biết mỗi file của dự án nằm trên máy nào và để làm gì
- Đọc mã lỗi 404, 500, 502 rồi chỉ ra chỗ hỏng
- Phân biệt mạng công khai và mạng riêng
@@guide
- Kéo máy và file từ khay phía trên vào sơ đồ. Trên điện thoại thì bấm: bấm máy để thêm, chọn một máy rồi bấm file để đặt file vào đó.
- Nối dây: kéo từ chấm tròn ở mép máy này sang máy kia. Chiều mũi tên là chiều **gọi**.
- Bấm nút gửi request bên dưới để xem từng chặng. Chọn một máy rồi bấm Tắt thử để biết nó quan trọng thế nào.
@@project
Vẽ sơ đồ một dự án bạn đã làm: mỗi máy một ô, ghi cổng và file quan trọng trong từng ô. Chỗ nào không chắc thì đó là chỗ nên tìm hiểu tiếp.
@@docs
- MDN: How the web works | https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works
- The Twelve-Factor App: Config | https://12factor.net/config
- Cloudflare: What is DNS? | https://www.cloudflare.com/learning/dns/what-is-dns/

@@lesson ht-dat-file | Đặt file vào đúng máy | easy | 8
@@theory
Dự án trên laptop là **một** thư mục. Khi chạy thật nó bị chia ra, mỗi phần tới nơi cần nó:

| File | Ở đâu | Vì sao |
| --- | --- | --- |
| `dist/` | nginx | giao diện đã build, chỉ việc gửi đi |
| `nginx.conf` | nginx | luật: `/api` thì chuyển vào app |
| `server.js` | App Node.js | code Express |
| `.env` | App Node.js | mật khẩu database, khóa bí mật |
| `schema.sql` | PostgreSQL | lệnh tạo bảng |

Để ý `src/*.tsx` không có trong bảng. Code React của bạn **không** nằm trên máy chủ, chỉ có bản đã build trong `dist/`.

Cả ba phần mềm ở bài này chạy chung **một** máy chủ. nginx nghe ở cổng 443, app ở 3000, PostgreSQL ở 5432.
@@task
Dây đã nối sẵn. Hãy thả năm file vào đúng chỗ để hai request chạy trọn vòng:

- Mở trang chủ
- Xem danh sách sách, đọc từ database
@@setup
zones:
  vps: { label: 'Máy chủ Ubuntu', at: [300, 20], size: [740, 220], open: true }
files: [dist/, nginx.conf, server.js, .env, schema.sql]
requests:
  Mở trang chủ: page
  Xem danh sách sách: read
@@starter
parts:
  browser: { type: browser, at: [20, 90], fixed: true }
  nginx: { type: nginx, at: [330, 90], zone: vps, fixed: true }
  node: { type: node, at: [580, 90], zone: vps, fixed: true }
  postgres: { type: postgres, at: [830, 90], zone: vps, fixed: true }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@solution
parts:
  browser: { type: browser, at: [20, 90], fixed: true }
  nginx: { type: nginx, at: [330, 90], zone: vps, files: [dist/, nginx.conf], fixed: true }
  node: { type: node, at: [580, 90], zone: vps, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [830, 90], zone: vps, files: [schema.sql], fixed: true }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@tests
test('Trang chủ mở được', () => {
  expect(so.send('page').status).toBe(200)
})
test('Danh sách sách đọc được từ database', () => {
  const r = so.send('read')
  expect(r.status).toBe(200)
  expect(r.path).toContain('postgres')
})
test('Giao diện do nginx trả, không phiền tới app', () => {
  expect(so.send('page').path).toEqual(['browser', 'nginx'])
})
test('.env chỉ nằm ở nơi cần nó', () => {
  expect(so.parts.filter((p) => p.files.includes('.env')).map((p) => p.type)).toEqual(['node'])
})
@@hints
- Gửi thử một request khi chưa đủ file, câu báo lỗi sẽ cho biết còn thiếu gì ở đâu.
- nginx cần hai file: thứ để trả về và luật để chuyển tiếp.
- app cần hai file: code và cấu hình bí mật.

@@lesson ht-noi-day | Ai gọi ai? | easy | 9
@@theory
Mũi tên trên sơ đồ là **chiều gọi**, không phải chiều dữ liệu. App hỏi database, database trả lời. Vì vậy chỉ có mũi tên từ app sang database, không có chiều ngược lại.

Trước khi gọi được nginx, trình duyệt phải biết địa chỉ IP. Nó hỏi **DNS**: "tiemsach.example ở đâu?", nhận về một con số, rồi mới kết nối.

Vậy một lần xem danh sách sách gồm:

1. Trình duyệt hỏi DNS
2. Trình duyệt gọi nginx
3. nginx chuyển cho app
4. App hỏi PostgreSQL
5. Trả lời đi ngược về đúng đường cũ

Câu hỏi hay gặp: sao trình duyệt không hỏi thẳng database cho nhanh? Vì mọi thứ gửi xuống trình duyệt đều bị xem được, kể cả mật khẩu. Database không biết ai là chủ đơn hàng nào, app thì biết.
@@task
Các máy và file đã đúng chỗ nhưng chưa có dây nào. Nối dây sao cho:

1. Trình duyệt hỏi DNS trước
2. Trang chủ và danh sách sách đều chạy
3. Không có dây thừa nào
@@setup
zones:
  vps: { label: 'Máy chủ Ubuntu', at: [300, 160], size: [740, 200], open: true }
files: [dist/, nginx.conf, server.js, .env, schema.sql]
requests:
  Mở trang chủ: page
  Xem danh sách sách: read
@@starter
parts:
  browser: { type: browser, at: [20, 220], fixed: true }
  dns: { type: dns, at: [20, 20], fixed: true }
  nginx: { type: nginx, at: [330, 220], zone: vps, files: [dist/, nginx.conf], fixed: true }
  node: { type: node, at: [580, 220], zone: vps, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [830, 220], zone: vps, files: [schema.sql], fixed: true }
links: []
@@solution
parts:
  browser: { type: browser, at: [20, 220], fixed: true }
  dns: { type: dns, at: [20, 20], fixed: true }
  nginx: { type: nginx, at: [330, 220], zone: vps, files: [dist/, nginx.conf], fixed: true }
  node: { type: node, at: [580, 220], zone: vps, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [830, 220], zone: vps, files: [schema.sql], fixed: true }
links:
  - browser -> dns
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@tests
test('Trình duyệt hỏi DNS trước tiên', () => {
  expect(so.send('page').steps[0]?.to).toBe('dns')
})
test('Trang chủ chạy', () => {
  expect(so.send('page').ok).toBe(true)
})
test('Danh sách sách đi qua đủ các chặng', () => {
  const r = so.send('read')
  expect(r.ok).toBe(true)
  expect(r.path).toEqual(['browser', 'dns', 'nginx', 'node', 'postgres'])
})
test('Vừa đủ bốn dây', () => {
  expect(so.links).toHaveLength(4)
})
@@hints
- Kéo từ máy đi gọi sang máy được gọi.
- DNS chỉ trả lời địa chỉ, nó không chuyển request đi đâu cả. Không có dây từ DNS sang nginx.
- Bấm vào một dây rồi nhấn phím Delete để xóa.

@@lesson ht-bat-benh | Bắt bệnh qua mã lỗi | medium | 13
@@theory
Trang hỏng, người dùng chỉ gửi bạn một con số. Con số đó cho biết chặng nào có vấn đề:

| Mã | Ai trả | Thường là |
| --- | --- | --- |
| `404` | nginx hoặc app | không có file, hoặc nginx không biết chuyển `/api` đi đâu |
| `500` | app | code lỗi, thiếu `.env`, không vào được database |
| `502` | nginx | app chết hoặc chưa được nối |
| `503` | cân bằng tải | không còn máy app nào sống |
| `504` | nginx | app sống nhưng quá lâu không trả lời |
| treo rồi hết giờ | không ai | tường lửa hoặc mạng riêng chặn mất |

Cách tìm: đi dọc theo đường của request, hỏi từng chặng "tới được đây không?". Đừng sửa lung tung nhiều chỗ một lúc, sửa một chỗ rồi gửi lại.
@@task
Đêm qua ai đó dọn lại máy chủ, sáng nay cả trang hỏng. Có **bốn** chỗ sai: file để nhầm, file bị mất, dây nối nhầm. Hãy gửi thử từng request, đọc lỗi và sửa cho tới khi cả ba đều chạy.

Tất cả file cần thiết đều có trong khay. Không để file ở máy không dùng tới nó.
@@setup
zones:
  vps: { label: 'Máy chủ Ubuntu', at: [300, 20], size: [740, 220], open: true }
files: [dist/, nginx.conf, server.js, .env, schema.sql]
requests:
  Mở trang chủ: page
  Xem danh sách sách: read
  Đặt đơn hàng: write
@@starter
parts:
  browser: { type: browser, at: [20, 90], fixed: true }
  nginx: { type: nginx, at: [330, 90], zone: vps, files: [nginx.conf], fixed: true }
  node: { type: node, at: [580, 90], zone: vps, files: [server.js, dist/], fixed: true }
  postgres: { type: postgres, at: [830, 90], zone: vps, files: [], fixed: true }
links:
  - browser -> nginx
  - browser -> node
  - nginx -> node
  - node -> postgres
@@solution
parts:
  browser: { type: browser, at: [20, 90], fixed: true }
  nginx: { type: nginx, at: [330, 90], zone: vps, files: [nginx.conf, dist/], fixed: true }
  node: { type: node, at: [580, 90], zone: vps, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [830, 90], zone: vps, files: [schema.sql], fixed: true }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@tests
test('Trang chủ do nginx trả thẳng', () => {
  const r = so.send('page')
  expect(r.ok).toBe(true)
  expect(r.path).toEqual(['browser', 'nginx'])
})
test('Đọc và ghi đều chạy', () => {
  expect(so.send('read').status).toBe(200)
  expect(so.send('write').status).toBe(201)
})
test('Trình duyệt chỉ vào bằng một cửa là nginx', () => {
  expect(so.linked('browser', 'node')).toBe(false)
  expect(so.linked('browser', 'nginx')).toBe(true)
})
test('Mỗi file nằm đúng một chỗ', () => {
  const o = Object.fromEntries(so.parts.map((p) => [p.type, [...p.files].sort()]))
  expect(o).toEqual({ browser: [], nginx: ['dist/', 'nginx.conf'], node: ['.env', 'server.js'], postgres: ['schema.sql'] })
})
@@hints
- Gửi "Xem danh sách sách" trước. App báo thiếu gì thì thả đúng thứ đó vào.
- Trang chủ đang chạy vòng vì dist/ nằm ở app thay vì nginx.
- Trình duyệt không nên gọi thẳng cổng 3000: như thế là bỏ qua HTTPS và mọi luật của nginx.

@@lesson ht-mang-rieng | Giấu database đi | medium | 13
@@theory
Mọi thứ trên một máy có địa chỉ công khai thì cả thế giới đều gõ cửa được. Robot quét cổng 5432 suốt ngày đêm.

Cách làm chuẩn: chia thành hai khu.

- **Khu công khai**: chỉ chứa thứ phải nhận khách, là nginx hoặc cân bằng tải.
- **Mạng riêng**: app, database, Redis. Các máy này không có địa chỉ công khai, chỉ máy trong mạng mới gọi được.

Đây là hai lớp phòng thủ. Dù database có mật khẩu yếu, kẻ tấn công cũng không có đường để thử.

Trên AWS thứ này gọi là **VPC** với public subnet và private subnet. Trên một VPS đơn giản thì tương đương với việc để PostgreSQL nghe ở `127.0.0.1`.

Người trong mạng riêng vẫn **gọi ra ngoài** được, chẳng hạn để tải thư viện. Chỉ chiều gọi vào mới bị chặn.
@@task
Hệ thống đang chạy nhưng app và database đều phơi ra Internet. Hãy **kéo** các máy vào đúng khu:

1. Chỉ nginx nằm ở khu công khai
2. App và database nằm trong mạng riêng
3. Đọc và ghi vẫn chạy như trước
@@setup
zones:
  ngoai: { label: 'Khu công khai', at: [260, 20], size: [300, 420], open: true }
  rieng: { label: 'Mạng riêng 10.0.0.0/16', at: [600, 20], size: [480, 420] }
files: [dist/, nginx.conf, server.js, .env, schema.sql]
requests:
  Mở trang chủ: page
  Xem danh sách sách: read
  Đặt đơn hàng: write
@@starter
parts:
  browser: { type: browser, at: [20, 180], fixed: true }
  nginx: { type: nginx, at: [310, 60], zone: ngoai, files: [dist/, nginx.conf] }
  node: { type: node, at: [310, 190], zone: ngoai, files: [server.js, .env] }
  postgres: { type: postgres, at: [310, 320], zone: ngoai, files: [schema.sql] }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@solution
parts:
  browser: { type: browser, at: [20, 180], fixed: true }
  nginx: { type: nginx, at: [310, 180], zone: ngoai, files: [dist/, nginx.conf] }
  node: { type: node, at: [630, 180], zone: rieng, files: [server.js, .env] }
  postgres: { type: postgres, at: [870, 180], zone: rieng, files: [schema.sql] }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@tests
test('Không máy nào giữ dữ liệu bị hở ra ngoài', () => {
  expect(so.exposed()).toEqual([])
})
test('App nằm trong mạng riêng, nginx ở ngoài đón khách', () => {
  expect([so.part('node')?.zone, so.part('nginx')?.zone]).toEqual(['rieng', 'ngoai'])
})
test('Trang chủ, đọc và ghi vẫn chạy', () => {
  expect([so.send('page').ok, so.send('read').ok, so.send('write').ok]).toEqual([true, true, true])
})
@@hints
- Kéo cả ô máy sang khung khác, dây sẽ đi theo.
- Nếu cho cả nginx vào mạng riêng thì khách không vào được nữa. Thử xem lỗi trông thế nào.
- Bạn không cần đụng tới dây hay file.

@@quiz ht-q1 | Kiểm tra nhanh: một dự án nằm ở đâu
? Trên máy chủ thật, code React của bạn nằm ở đâu?
- Trong thư mục src, chạy bằng Vite
+ Trong dist/, là file đã build, do nginx hoặc CDN trả về
- Trong database
- Trong .env
> Vite dev server chỉ dùng khi viết code. Người dùng nhận file tĩnh đã build.
? Người dùng thấy lỗi 502. Nơi nên xem đầu tiên là gì?
- Trình duyệt của họ
- DNS
+ Tiến trình Node phía sau nginx
- File index.html
> 502 do nginx trả về khi không nói chuyện được với app.
? Vì sao trình duyệt không nên gọi thẳng database?
- Vì PostgreSQL chậm
+ Vì phải đưa mật khẩu cho trình duyệt, và database không biết ai được xem gì
- Vì trình duyệt không hỗ trợ JSON
- Vì tốn băng thông
> App là nơi kiểm tra đăng nhập và quyền trước khi đụng tới dữ liệu.
? DNS làm gì trong một request?
- Chuyển tiếp request tới nginx
- Mã hóa dữ liệu
+ Đổi tên miền thành địa chỉ IP rồi thôi
- Lưu bản sao trang web
> Sau khi có IP, trình duyệt tự kết nối thẳng tới máy chủ.
? Máy trong mạng riêng thì thế nào?
- Không dùng được Internet theo chiều nào
+ Bên ngoài không gọi vào được, nhưng nó vẫn gọi ra được nếu có đường ra
- Chạy nhanh hơn
- Không cần mật khẩu nữa
> Vẫn phải có mật khẩu. Mạng riêng là thêm một lớp, không thay thế lớp cũ.
