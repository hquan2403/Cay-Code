@@unit ht-3 | he-thong | Trọn vẹn | Từ dòng code tới máy chủ | system
@@summary
Hai đường còn thiếu trên bản đồ: code đi từ laptop lên máy chủ thế nào, và một ứng dụng có AI được nối ra sao. Cuối chương bạn tự dựng cả hệ thống từ một trang trắng.
@@goals
- Nối được đường git push tới máy chạy thật
- Biết khóa API của AI được phép nằm ở đâu
- Tự thiết kế một hệ thống từ yêu cầu bằng lời
@@guide
- Đường deploy và đường của người dùng là hai đường khác nhau trên cùng một bản đồ. Đừng lẫn chúng.
- Bài cuối không có khung sẵn. Viết ra giấy các request cần chạy trước rồi mới kéo thả.
- Mở trang Hệ thống ở thanh trên cùng nếu muốn xem lại các mẫu dựng sẵn.
@@project
Thêm vào README của dự án bạn một sơ đồ hệ thống, vẽ bằng Mermaid. Người mới vào đọc sơ đồ đó trước khi đọc code.
@@docs
- GitHub Actions: Understanding workflows | https://docs.github.com/en/actions/get-started/understand-github-actions
- Docker: What is a registry? | https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-registry/
- The C4 model | https://c4model.com/

@@lesson ht-git-push | Sau khi bạn gõ git push | medium | 13
@@theory
Trên máy chủ không ai mở VS Code. Code đi một đường riêng:

1. `git push`: code lên **kho Git** (GitHub, GitLab)
2. Kho báo cho **máy CI**. Đây là một máy mới tinh, chạy xong thì bị xóa
3. CI làm theo `.github/workflows/deploy.yml`: cài, test, build
4. CI đóng app thành **image** theo `Dockerfile`, đẩy lên **kho image**
5. CI bảo máy app: "có bản mới". Máy app **tự kéo** image về rồi khởi động lại

Vì sao phải đi qua kho image mà không chép thẳng? Vì mọi máy app sẽ chạy đúng **một** bản giống hệt nhau, và muốn quay lại bản cũ thì chỉ việc kéo nhãn cũ.

Test đỏ thì dừng ở bước 3. Bản đang chạy không hề bị đụng tới.

`deploy.yml` và `Dockerfile` nằm trong kho Git cùng code, nên ai sửa, sửa lúc nào đều tra lại được.
@@task
Phần chạy cho người dùng đã xong. Nối nốt phần deploy:

1. `git push` từ máy của bạn dẫn tới bản mới trên app, qua kho image
2. Đặt hai file dặn dò vào đúng chỗ
3. Người dùng vẫn đọc được danh sách sách
4. Laptop của bạn không nối thẳng tới máy app
@@setup
zones:
  vps: { label: 'Máy chủ', at: [290, 260], size: [740, 190], open: true }
stock: [git, ci, registry]
files: [server.js, .env, nginx.conf, deploy.yml, Dockerfile]
requests:
  Đưa bản mới lên: deploy
  Xem danh sách sách: read
@@starter
parts:
  laptop: { type: laptop, at: [20, 60], fixed: true }
  browser: { type: browser, at: [20, 310], fixed: true }
  nginx: { type: nginx, at: [320, 310], zone: vps, files: [nginx.conf], fixed: true }
  node: { type: node, at: [570, 310], zone: vps, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [820, 310], zone: vps, fixed: true }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@solution
parts:
  laptop: { type: laptop, at: [20, 60], fixed: true }
  git: { type: git, at: [320, 60], files: [deploy.yml, Dockerfile] }
  ci: { type: ci, at: [570, 60] }
  registry: { type: registry, at: [820, 60] }
  browser: { type: browser, at: [20, 310], fixed: true }
  nginx: { type: nginx, at: [320, 310], zone: vps, files: [nginx.conf], fixed: true }
  node: { type: node, at: [570, 310], zone: vps, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [820, 310], zone: vps, fixed: true }
links:
  - laptop -> git
  - git -> ci
  - ci -> registry
  - ci -> node
  - node -> registry
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@tests
test('git push dẫn tới bản mới trên máy app', () => {
  const r = so.send('deploy')
  expect(r.why).toMatch(/Bản mới đã chạy/)
  expect(r.ok).toBe(true)
})
test('App kéo image từ kho image', () => {
  expect(so.linked('ci', 'registry')).toBe(true)
  expect(so.linked('node', 'registry')).toBe(true)
})
test('Test đỏ thì máy app không bị đụng tới', () => {
  const r = so.send('deploy', { broken: ['test'] })
  expect(r.ok).toBe(false)
  expect(r.path).toContain('ci')
  expect(r.path).not.toContain('node')
})
test('Người dùng không bị ảnh hưởng', () => {
  expect(so.send('read').ok).toBe(true)
})
test('Laptop chỉ nói chuyện với kho Git', () => {
  expect(so.links.filter(([a]) => a === 'laptop').map(([, b]) => so.part(b).type)).toEqual(['git'])
})
@@hints
- Đi theo năm bước trong bài, mỗi mũi tên một dây.
- Hai file deploy.yml và Dockerfile đều thả vào kho Git.
- Máy app cần dây tới kho image vì chính nó đi kéo image về.

@@lesson ht-khoa-ai | Khóa AI để ở đâu | medium | 12
@@theory
Bạn thêm ô "Hỏi về cuốn sách này" dùng AI. Cách nhanh nhất là gọi API của AI ngay từ React. Và đó là cách mất tiền nhanh nhất: khóa nằm trong file JavaScript, ai mở DevTools cũng lấy được rồi xài thoải mái bằng tiền của bạn.

Quy tắc: **khóa bí mật chỉ nằm trên máy chủ của mình**. Trình duyệt gọi app của bạn, app kiểm tra người dùng rồi mới gọi AI kèm khóa.

Đi qua app còn cho bạn:

- Giới hạn mỗi người bao nhiêu câu mỗi ngày
- Ghi lại câu hỏi và chi phí
- Đổi nhà cung cấp AI mà không phải sửa giao diện
- Nhét thêm dữ liệu từ database vào câu hỏi, để AI trả lời về đúng cuốn sách đó

AI trả lời mất vài giây, nên giao diện thường nhận từng đoạn chữ (streaming) thay vì chờ trọn câu. Và phải tính tới lúc dịch vụ AI chết: chỉ ô hỏi đáp hỏng, phần còn lại của trang vẫn chạy.
@@task
Ai đó đã nối trình duyệt thẳng tới API của AI. Hãy sửa lại:

1. Trình duyệt không gọi thẳng API của AI
2. Hỏi AI, đọc sách và đặt hàng đều chạy
3. Khóa API nằm đúng chỗ
4. API của AI chết thì đọc sách và đặt hàng vẫn bình thường
@@setup
zones:
  ngoai: { label: 'Khu công khai', at: [240, 20], size: [230, 400], open: true }
  rieng: { label: 'Mạng riêng', at: [500, 20], size: [500, 400] }
stock: [redis]
files: [nginx.conf, server.js, .env]
requests:
  Hỏi AI về cuốn sách: ai
  Xem danh sách sách: read
  Đặt đơn hàng: write
@@starter
parts:
  browser: { type: browser, at: [20, 180], fixed: true }
  nginx: { type: nginx, at: [265, 180], zone: ngoai, files: [nginx.conf], fixed: true }
  node: { type: node, at: [530, 180], zone: rieng, files: [server.js], fixed: true }
  postgres: { type: postgres, at: [790, 180], zone: rieng, fixed: true }
  ai: { type: ai, at: [1040, 180], fixed: true }
links:
  - browser -> ai
  - browser -> nginx
  - nginx -> node
  - node -> postgres
@@solution
parts:
  browser: { type: browser, at: [20, 180], fixed: true }
  nginx: { type: nginx, at: [265, 180], zone: ngoai, files: [nginx.conf], fixed: true }
  node: { type: node, at: [530, 180], zone: rieng, files: [server.js, .env], fixed: true }
  postgres: { type: postgres, at: [790, 180], zone: rieng, fixed: true }
  ai: { type: ai, at: [1040, 180], fixed: true }
links:
  - browser -> nginx
  - nginx -> node
  - node -> postgres
  - node -> ai
@@tests
test('Trình duyệt không gọi thẳng API của AI', () => {
  expect(so.linked('browser', 'ai')).toBe(false)
})
test('Hỏi AI chạy qua app', () => {
  const r = so.send('ai')
  expect(r.ok).toBe(true)
  expect(r.path).toEqual(['browser', 'nginx', 'node', 'ai'])
})
test('Đọc và ghi đều chạy', () => {
  expect([so.send('read').ok, so.send('write').ok]).toEqual([true, true])
})
test('AI chết thì chỉ ô hỏi đáp hỏng', () => {
  expect(so.send('ai', { offAll: ['ai'] }).status).toBe(502)
  expect(so.send('read', { offAll: ['ai'] }).ok).toBe(true)
})
@@hints
- Xóa một dây, thêm một dây, thả một file.
- Khóa API và mật khẩu database cùng nằm trong .env của app.
- App ở mạng riêng vẫn gọi ra Internet được, chỉ chiều vào mới bị chặn.

@@lesson ht-tu-dung | Từ trang trắng | hard | 22
@@theory
Yêu cầu tới bằng lời, không ai vẽ sẵn cho bạn. Cách làm có thứ tự:

1. **Liệt kê request**: người dùng làm những gì? Mỗi việc là một đường đi
2. **Dựng đường ngắn nhất** cho từng việc, chưa lo chuyện hỏng
3. **Hỏi "nếu cái này chết thì sao?"** với từng máy, rồi quyết định có đáng thêm máy không
4. **Hỏi "ai được gọi vào đây?"**, đưa mọi thứ không cần đón khách vào mạng riêng

Khi trả lời phỏng vấn thiết kế hệ thống, thứ tự này cũng y như vậy. Người hỏi muốn nghe bạn **chọn** và nói lý do, không muốn nghe bạn kể tên công nghệ.
@@task
Dựng trang bán sách cho một nhà sách đang lớn. Yêu cầu của họ:

1. Trang chủ và ảnh bìa mở nhanh ở mọi nơi, kể cả khi máy app chết hết
2. Xem sách, đặt hàng chạy được khi **một máy app bất kỳ** chết
3. Xem lại danh sách sách không phải hỏi database mỗi lần
4. Xuất báo cáo tháng không bắt người dùng chờ, làm xong có file trong kho tệp
5. Tải ảnh bìa lên được
6. Không máy nào giữ dữ liệu bị hở ra Internet, app cũng vậy
@@setup
zones:
  ngoai: { label: 'Khu công khai', at: [260, 180], size: [230, 260], open: true }
  rieng: { label: 'Mạng riêng', at: [520, 180], size: [760, 480] }
stock: [cdn, storage, lb, node, postgres, redis, queue, worker]
files: [dist/, server.js, .env, schema.sql, worker.js]
requests:
  Mở trang chủ: page
  Xem ảnh bìa: image
  Xem danh sách sách: read
  Đặt đơn hàng: write
  Tải ảnh bìa lên: upload
  Xuất báo cáo tháng: job
@@starter
parts:
  browser: { type: browser, at: [20, 280], fixed: true }
links: []
@@solution
parts:
  browser: { type: browser, at: [20, 280], fixed: true }
  cdn: { type: cdn, at: [285, 40] }
  storage: { type: storage, at: [820, 40], files: [dist/] }
  lb: { type: lb, at: [285, 280], zone: ngoai }
  node: { type: node, at: [560, 220], zone: rieng, files: [server.js, .env] }
  node2: { type: node, at: [560, 380], zone: rieng, files: [server.js, .env] }
  redis: { type: redis, at: [820, 220], zone: rieng }
  postgres: { type: postgres, at: [1070, 300], zone: rieng, files: [schema.sql] }
  queue: { type: queue, at: [820, 540], zone: rieng }
  worker: { type: worker, at: [1070, 540], zone: rieng, files: [worker.js, .env] }
links:
  - browser -> cdn
  - browser -> lb
  - cdn -> storage
  - lb -> node
  - lb -> node2
  - node -> redis
  - node2 -> redis
  - node -> postgres
  - node2 -> postgres
  - node -> storage
  - node2 -> storage
  - node -> queue
  - node2 -> queue
  - worker -> queue
  - worker -> postgres
  - worker -> storage
@@tests
const apps = () => so.all('node').map((p) => p.id)
test('1. Trang chủ và ảnh bìa mở được khi app chết hết', () => {
  expect(so.send('page', { offAll: ['node', 'lb'] }).ok).toBe(true)
  expect(so.send('image', { offAll: ['node', 'lb'] }).ok).toBe(true)
  expect(so.count('cdn')).toBe(1)
})
test('2. Một máy app chết, xem và đặt hàng vẫn chạy', () => {
  expect(apps().length).toBeGreaterThanOrEqual(2)
  for (const id of apps()) {
    expect(so.send('write', { off: [id] }).ok).toBe(true)
    expect(so.send('read', { off: [id] }).ok).toBe(true)
  }
})
test('3. Xem lại thì không hỏi database', () => {
  so.send('read')
  expect(so.send('read').steps.some((s) => so.part(s.to).type === 'postgres')).toBe(false)
})
test('4. Báo cáo làm ở phía sau và được lưu lại', () => {
  for (const id of apps()) {
    const r = so.send('job', { off: apps().filter((x) => x !== id) })
    expect(r.status).toBe(202)
    expect(r.ok).toBe(true)
    expect(r.steps.some((s) => so.part(s.from).type === 'worker' && so.part(s.to).type === 'storage')).toBe(true)
  }
})
test('5. Tải ảnh lên được từ mọi máy app', () => {
  for (const id of apps()) expect(so.send('upload', { off: apps().filter((x) => x !== id) }).ok).toBe(true)
})
test('6. Dữ liệu và app đều ở trong mạng riêng', () => {
  expect(so.exposed()).toEqual([])
  expect(so.all('node').every((p) => p.zone === 'rieng')).toBe(true)
})
@@hints
- Bắt đầu với hai đường: trình duyệt tới CDN tới kho tệp, và trình duyệt tới cân bằng tải tới app tới database.
- Khi hai đường đó chạy rồi mới thêm Redis, sau đó hàng đợi và worker.
- Máy app thứ hai phải có đúng những dây và file như máy thứ nhất. Thiếu một dây là có lúc chạy lúc không.

@@quiz ht-q3 | Kiểm tra nhanh: cả hệ thống
? Bài test trong CI bị đỏ. Người dùng thấy gì?
- Trang lỗi 500
- Trang bảo trì
+ Không thấy gì khác, bản cũ vẫn chạy
- Bản mới nhưng thiếu tính năng
> CI dừng trước khi đụng tới máy chủ. Đó là lý do phải có test trước bước deploy.
? Khóa API của AI nên nằm ở đâu?
- Trong biến VITE_AI_KEY của React
- Trong localStorage
- Trong kho Git
+ Trong biến môi trường của app trên máy chủ
> Mọi biến bắt đầu bằng VITE_ đều được chép vào file JavaScript gửi cho người dùng.
? Vì sao máy app kéo image từ kho image thay vì build ngay trên máy đó?
- Vì build trên máy chủ bị cấm
+ Mọi máy chạy đúng một bản, và quay lại bản cũ chỉ việc kéo nhãn cũ
- Vì image nhỏ hơn mã nguồn
- Vì không cần Dockerfile
> Build tại chỗ còn chiếm CPU của máy đang phục vụ khách.
? Bước đầu tiên khi thiết kế một hệ thống mới là gì?
- Chọn cloud
- Vẽ càng nhiều máy càng tốt
+ Liệt kê những việc người dùng sẽ làm
- Chọn loại database
> Mỗi việc là một đường đi. Biết đường đi rồi mới biết cần những máy nào.
? Một trang mới có 50 người dùng mỗi ngày. Kiến trúc nào hợp lý nhất?
+ Một máy chủ với nginx, app và PostgreSQL, sao lưu mỗi đêm
- Ba máy app, Redis, hàng đợi và CDN
- Kubernetes
- Mỗi tính năng một dịch vụ riêng
> Thêm máy khi có vấn đề thật. Một máy tốt phục vụ được nhiều người hơn bạn tưởng.
