import type { Board, Graph, Part, Zone } from './engine.ts'

/** Một file nằm trong máy: nội dung rút gọn và vì sao nó ở đó */
export interface Inside { path: string; lang: string; text: string; why: string }
export interface Detail { role: string; inside: Inside[]; setup: string; down: string }
export interface Wire { how: string; carries: string; config: { where: string; line: string }[]; breaks: string }
export interface System {
  id: string
  name: string
  fits: string
  about: string
  cost: string
  graph: Graph
  board: Board
  parts: Record<string, Detail>
  wires: Record<string, Wire>
}

const f = (path: string, lang: string, text: string, why: string): Inside => ({ path, lang, text, why })

// ───────── Chi tiết từng loại máy, các hệ thống dùng chung rồi sửa phần riêng ─────────

const browser: Detail = {
  role: 'Máy của người dùng. Bạn không cài gì ở đây được, chỉ gửi file sang cho nó chạy. Mọi thứ nằm ở phía này người dùng đều đọc và sửa được, nên đừng để bí mật trong code React.',
  inside: [
    f('index.html', 'html', '<div id="root"></div>\n<script type="module" src="/assets/index-a1b2.js"></script>', 'File đầu tiên được tải. Nó chỉ tới các file JavaScript và CSS còn lại.'),
    f('assets/index-a1b2.js', 'js', "const r = await fetch('/api/sach')\nconst sach = await r.json()", 'Code React đã build. Từ đây mới có request gọi API.'),
    f('Cookie: phien', 'bash', 'phien=9f2c...; HttpOnly; Secure; SameSite=Lax', 'Trình duyệt tự gửi kèm mỗi request. HttpOnly nên JavaScript không đọc được.'),
  ],
  setup: '# Không cài gì. Muốn xem nó gửi gì thì mở F12, thẻ Network.',
  down: 'Một người dùng mất mạng không ảnh hưởng tới ai khác.',
}
const dns: Detail = {
  role: 'Danh bạ của Internet: hỏi tên miền, trả về địa chỉ IP. Bạn khai báo ở nơi mua tên miền.',
  inside: [f('Bản ghi DNS', 'bash', 'tiemsach.example.      A      203.0.113.10\nwww.tiemsach.example.  CNAME  tiemsach.example.', 'A trỏ thẳng tới một IP. CNAME nói rằng tên này giống tên kia.')],
  setup: '# Kiểm tra bản ghi đã đúng chưa\ndig +short tiemsach.example\n# 203.0.113.10',
  down: 'Trình duyệt không biết phải gọi tới đâu, dù máy chủ vẫn khỏe. Ai mới mở gần đây thì còn dùng được nhờ kết quả đã nhớ.',
}
const nginx: Detail = {
  role: 'Người gác cửa. Chỉ nó mở cổng ra Internet. Nó giữ chứng chỉ HTTPS, tự trả các file giao diện, và chuyển những gì bắt đầu bằng /api vào app ở phía sau.',
  inside: [
    f('/etc/nginx/sites-available/tiem-sach', 'nginx', 'server {\n  listen 443 ssl;\n  server_name tiemsach.example;\n  ssl_certificate     /etc/letsencrypt/live/tiemsach.example/fullchain.pem;\n  ssl_certificate_key /etc/letsencrypt/live/tiemsach.example/privkey.pem;\n\n  root /var/www/tiem-sach;\n  location / {\n    try_files $uri $uri/ /index.html;\n  }\n  location /api/ {\n    proxy_pass http://127.0.0.1:3000;\n    proxy_set_header Host $host;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n    proxy_set_header X-Forwarded-Proto $scheme;\n  }\n}', 'File quan trọng nhất của máy này: đường nào trả file, đường nào chuyển vào app.'),
    f('/var/www/tiem-sach/', 'bash', 'index.html\nassets/index-a1b2.js\nassets/index-c3d4.css', 'Kết quả của npm run build, chép từ dist/ sang.'),
    f('/etc/letsencrypt/live/', 'bash', 'fullchain.pem   # chứng chỉ, ai xem cũng được\nprivkey.pem     # khóa riêng, chỉ root đọc', 'Do certbot tạo ra và tự gia hạn trước khi hết 90 ngày.'),
  ],
  setup: 'sudo apt install nginx\nsudo cp -r dist/. /var/www/tiem-sach\nsudo ln -s /etc/nginx/sites-available/tiem-sach /etc/nginx/sites-enabled/\nsudo nginx -t && sudo systemctl reload nginx\nsudo certbot --nginx -d tiemsach.example',
  down: 'Cả trang web không mở được, kể cả giao diện, dù app và database vẫn chạy.',
}
const node: Detail = {
  role: 'Nơi code của bạn chạy. Nó nhận request từ nginx, kiểm tra người dùng là ai, được làm gì, rồi hỏi database và trả JSON.',
  inside: [
    f('server.js', 'js', "const app = express()\napp.set('trust proxy', 1)\napp.get('/api/sach', async (req, res) => {\n  const { rows } = await pool.query('select * from sach')\n  res.json(rows)\n})\napp.listen(3000, '127.0.0.1')", 'Chỉ nghe ở 127.0.0.1, nên ngoài Internet không gọi thẳng vào được mà phải qua nginx.'),
    f('package.json', 'json', '{\n  "scripts": { "build": "vite build", "start": "node server.js" },\n  "engines": { "node": ">=22" }\n}', 'Nói cho máy chủ biết cần Node mấy và chạy bằng lệnh gì.'),
    f('.env', 'bash', 'DATABASE_URL=postgres://sach:mat-khau@localhost:5432/sach\nSESSION_SECRET=chuoi-ngau-nhien-dai', 'Cấu hình riêng của máy này. Không bao giờ vào Git.'),
    f('/etc/systemd/system/tiem-sach.service', 'ini', '[Service]\nUser=deploy\nWorkingDirectory=/srv/tiem-sach\nEnvironmentFile=/srv/tiem-sach/.env\nExecStart=/usr/bin/node server.js\nRestart=always\n\n[Install]\nWantedBy=multi-user.target', 'Nhờ file này mà app tự bật lại khi chết và khi máy khởi động lại.'),
  ],
  setup: 'git clone https://git.example/ban/tiem-sach.git /srv/tiem-sach\ncd /srv/tiem-sach\nnpm ci\nnano .env\nsudo systemctl enable --now tiem-sach',
  down: 'Giao diện vẫn mở được vì nginx tự trả file, nhưng mọi lời gọi API nhận 502 Bad Gateway.',
}
const postgres: Detail = {
  role: 'Nơi duy nhất giữ dữ liệu thật. App chết thì bật lại, còn máy này mất dữ liệu thì không lấy lại được, nên phải sao lưu và không mở ra Internet.',
  inside: [
    f('Bảng sach', 'sql', 'create table sach (\n  id  int generated always as identity primary key,\n  ten text not null,\n  gia int not null check (gia >= 0)\n);\ncreate index on sach (ten);', 'Lược đồ bảng, tạo bằng các file migration trong kho code.'),
    f('postgresql.conf', 'ini', "listen_addresses = 'localhost'\nport = 5432\nmax_connections = 100", 'Chỉ nghe trong máy. App ở máy khác thì đổi thành địa chỉ mạng riêng.'),
    f('/var/backups/sach-2026-12-31.sql.gz', 'bash', '# crontab -e\n0 3 * * * pg_dump sach | gzip > /var/backups/sach-$(date +\\%F).sql.gz', 'Bản sao lưu mỗi đêm. Phải chép thêm sang nơi khác, vì ổ cứng hỏng là mất cả hai.'),
  ],
  setup: "sudo apt install postgresql\nsudo -u postgres psql -c \"create user sach password 'mat-khau'\" -c \"create database sach owner sach\"\npsql \"$DATABASE_URL\" -f db/schema.sql",
  down: 'App vẫn sống nhưng gần như request nào cũng trả 500. Những gì đã nằm trong Redis hoặc CDN thì còn xem được.',
}
const redis: Detail = {
  role: 'Bộ nhớ tạm trong RAM. Kết quả hay hỏi được giữ ở đây vài chục giây để khỏi hỏi lại PostgreSQL. Phiên đăng nhập cũng để đây, nên máy app nào cũng đọc được.',
  inside: [
    f('Các khóa đang có', 'bash', 'sach:moi          "[{...}]"     còn 41 giây\nphien:9f2c...     "{ id: 7 }"   còn 6 ngày\ngioi-han:1.2.3.4  "12"          còn 8 giây', 'Khóa nào cũng nên có hạn. Hết hạn thì tự biến mất.'),
    f('redis.conf', 'bash', 'bind 127.0.0.1\nmaxmemory 256mb\nmaxmemory-policy allkeys-lru', 'Đầy bộ nhớ thì bỏ những khóa lâu không ai đụng tới.'),
  ],
  setup: 'sudo apt install redis-server\nredis-cli ping\n# PONG',
  down: 'App viết tốt thì chỉ chậm đi, vì nó hỏi thẳng database. App viết ẩu thì lỗi hết. Nếu phiên để ở đây, mọi người bị đăng xuất.',
}
const git: Detail = {
  role: 'Nơi code gốc nằm. Máy chủ hỏng thì dựng lại được từ đây trong vài phút. Những thứ không có ở đây là .env, dữ liệu và file người dùng tải lên.',
  inside: [
    f('.github/workflows/deploy.yml', 'yaml', 'on:\n  push: { branches: [main] }\njobs:\n  deploy:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v6\n      - run: npm ci\n      - run: npm test\n      - run: npm run build\n      - run: ./scripts/deploy.sh', 'Danh sách việc CI làm mỗi khi có commit mới trên main.'),
    f('.gitignore', 'bash', 'node_modules\ndist\n.env', 'Những thứ không được đưa lên: tải lại được, build lại được, hoặc bí mật.'),
  ],
  setup: 'git remote add origin git@github.com:ban/tiem-sach.git\ngit push -u origin main',
  down: 'Trang web vẫn chạy bình thường. Chỉ là không deploy bản mới được.',
}
const ci: Detail = {
  role: 'Một máy mới tinh được tạo ra cho mỗi lần chạy rồi xóa đi. Nó làm lại đúng những gì bạn làm trên máy mình, nên không còn chuyện máy em chạy được mà máy anh không.',
  inside: [
    f('Nhật ký lần chạy', 'bash', '✓ npm ci          21s\n✓ npm test        14s\n✓ npm run build   9s\n✓ deploy          12s', 'Bước nào đỏ thì dừng ngay ở đó, bản đang chạy không bị đụng tới.'),
    f('Secrets', 'bash', 'SSH_KEY       ********\nSERVER_HOST   ********', 'Khóa để vào máy chủ. Lưu trong phần cài đặt của kho code, không nằm trong file.'),
  ],
  setup: '# Không cài máy nào. GitHub đọc .github/workflows rồi tự tạo máy.\n# Khóa SSH: Settings, Secrets and variables, Actions',
  down: 'Trang web không sao. Cần gấp thì vẫn deploy tay bằng SSH được.',
}
const laptop: Detail = {
  role: 'Nơi bạn viết code. Ở đây chạy bản dành cho người viết: npm run dev, database thử, dữ liệu giả.',
  inside: [
    f('src/', 'bash', 'src/App.tsx\nsrc/pages/\nserver.js\ndb/schema.sql', 'Code nguồn, thứ bạn thật sự viết.'),
    f('~/.ssh/id_ed25519', 'bash', '-----BEGIN OPENSSH PRIVATE KEY-----\n...', 'Khóa riêng để vào máy chủ. Không gửi cho ai, không chép lên máy chủ.'),
  ],
  setup: 'npm run dev\ngit add .\ngit commit -m "Thêm trang tìm kiếm"\ngit push',
  down: 'Máy bạn tắt, trang web vẫn chạy. Đó chính là lý do cần máy chủ.',
}
const cdn: Detail = {
  role: 'Hàng trăm máy đặt khắp thế giới, giữ bản sao những file ít đổi. Người ở Hà Nội lấy từ Hà Nội, không phải vòng sang Singapore.',
  inside: [
    f('dist/', 'bash', 'index.html              cache: no-cache\nassets/index-a1b2.js    cache: 1 năm', 'Tên file có mã băm nên giữ được cả năm. Riêng index.html phải hỏi lại mỗi lần để nhận bản mới.'),
    f('Luật định tuyến', 'bash', '/api/*   → máy gốc, không giữ lại\n/anh/*   → kho tệp, giữ 30 ngày\n/*       → dist, giữ theo header', 'Đường nào được giữ lại, đường nào phải đi tiếp vào trong.'),
  ],
  setup: '# Cloudflare, CloudFront, Bunny...\n# 1. Trỏ tên miền về CDN\n# 2. Khai báo máy gốc\n# 3. Đặt luật cho từng đường dẫn',
  down: 'Trang không mở được nếu tên miền trỏ về CDN. Rất hiếm khi xảy ra, nhưng khi xảy ra thì nửa Internet cùng hỏng.',
}
const lb: Detail = {
  role: 'Nhận mọi request rồi chia đều cho các máy app. Cứ vài giây nó hỏi /api/health của từng máy, máy nào không trả lời thì ngừng gửi tới.',
  inside: [
    f('Nhóm máy đích', 'bash', 'app-1   10.0.1.11:3000   khỏe\napp-2   10.0.1.12:3000   khỏe', 'Thêm máy vào đây là chịu được thêm tải.'),
    f('Kiểm tra sức khỏe', 'yaml', 'path: /api/health\ninterval: 10s\nunhealthy_after: 3', 'Ba lần liền không trả lời thì loại máy đó ra.'),
  ],
  setup: '# AWS: Application Load Balancer\n# Tự dựng: nginx với khối upstream, hoặc HAProxy\nupstream app {\n  server 10.0.1.11:3000;\n  server 10.0.1.12:3000;\n}',
  down: 'Mọi API ngừng, dù các máy app đều khỏe. Vì thế dịch vụ cloud luôn chạy nó thành nhiều bản.',
}
const queue: Detail = {
  role: 'Danh sách việc cần làm. App bỏ việc vào rồi trả lời người dùng ngay. Worker lấy ra làm khi rảnh. Lúc đông khách, hàng dài ra nhưng không việc nào mất.',
  inside: [f('Các việc đang chờ', 'json', '{ "viec": "gui-mail", "don": 1042, "lan": 1 }\n{ "viec": "xuat-bao-cao", "thang": "2026-12", "lan": 1 }', 'Mỗi việc ghi đủ thông tin để làm, và đã thử mấy lần.')],
  setup: '// BullMQ chạy trên Redis\nconst hang = new Queue(\'viec\')\nawait hang.add(\'gui-mail\', { don: 1042 }, { attempts: 5, backoff: { type: \'exponential\', delay: 1000 } })',
  down: 'Những việc cần xếp hàng thì lỗi. Phần còn lại của trang vẫn chạy.',
}
const worker: Detail = {
  role: 'Cùng kho code với app nhưng không nghe cổng nào. Nó chỉ lấy việc ra làm, làm hỏng thì trả lại hàng để thử lại.',
  inside: [f('worker.js', 'js', "new Worker('viec', async (job) => {\n  if (job.name === 'gui-mail') await guiMail(job.data.don)\n  if (job.name === 'xuat-bao-cao') await xuatBaoCao(job.data.thang)\n}, { concurrency: 5 })", 'Một việc có thể bị chạy hai lần, nên code phải chịu được điều đó.')],
  setup: 'node worker.js\n# Đông việc thì chạy thêm vài worker, không cần sửa app',
  down: 'Người dùng chưa thấy gì ngay. Email và báo cáo đến trễ, bật lại là làm tiếp.',
}
const storage: Detail = {
  role: 'Kho chứa file, gần như không bao giờ đầy. File tải lên phải nằm ở đây chứ không nằm trên máy app, vì có nhiều máy app và máy nào cũng có thể bị thay.',
  inside: [
    f('anh/bia/', 'bash', 'anh/bia/1042.webp   84 KB\nanh/bia/1043.webp   91 KB', 'Database chỉ lưu tên file, còn nội dung nằm ở đây.'),
    f('Quyền truy cập', 'json', '{ "anh/*": "ai cũng đọc được", "hoa-don/*": "chỉ qua link có hạn" }', 'File riêng tư thì app ký một đường link sống 5 phút.'),
  ],
  setup: '# AWS S3, Cloudflare R2, MinIO\naws s3 cp dist/ s3://tiem-sach --recursive',
  down: 'Ảnh không hiện và không tải lên được. Những ảnh CDN đã giữ thì vẫn hiện.',
}
const registry: Detail = {
  role: 'Kho chứa các image đã đóng gói. Máy chủ chỉ kéo image về chạy, không phải build, nên không cần code nguồn.',
  inside: [f('tiem-sach', 'bash', 'tiem-sach:a1b2c3   hôm nay     142 MB\ntiem-sach:9e8d7c   hôm qua     141 MB\ntiem-sach:5f4e3d   tuần trước  141 MB', 'Nhãn là mã commit. Muốn lùi bản thì chạy lại nhãn cũ.')],
  setup: 'docker build -t ghcr.io/ban/tiem-sach:a1b2c3 .\ndocker push ghcr.io/ban/tiem-sach:a1b2c3',
  down: 'Bản đang chạy không sao, nhưng không deploy và không dựng thêm máy mới được.',
}
const ai: Detail = {
  role: 'Mô hình ngôn ngữ của bên khác, gọi qua HTTPS. Trả lời mất vài giây, tính tiền theo token, thỉnh thoảng quá tải.',
  inside: [f('Request gửi đi', 'json', '{\n  "model": "...",\n  "max_tokens": 1024,\n  "stream": true,\n  "messages": [{ "role": "user", "content": "Gợi ý sách cho bé 6 tuổi" }]\n}', 'Bật stream thì chữ hiện dần, người dùng không phải nhìn màn hình trống 5 giây.')],
  setup: '# Khóa API để trong .env của máy chủ\nAI_API_KEY=...\n# Đặt hạn mức chi tiêu trên trang quản trị của họ',
  down: 'Chỉ phần hỏi đáp hỏng. App nên có thời gian chờ tối đa và một câu xin lỗi tử tế.',
}
const fn: Detail = {
  role: 'Code của bạn, nhưng không có máy nào để trông. Có request thì nhà cung cấp bật hàm lên, hết request thì tắt. Lần đầu sau khi ngủ sẽ chậm hơn một chút.',
  inside: [
    f('api/sach.js', 'js', "export async function GET() {\n  const { rows } = await pool.query('select * from sach')\n  return Response.json(rows)\n}", 'Mỗi file là một đường dẫn. Không có app.listen.'),
    f('Biến môi trường', 'bash', 'DATABASE_URL=postgres://...-pooler.example/sach?sslmode=require', 'Khai trên trang quản trị. Nhớ dùng địa chỉ có pooler, vì nghìn hàm chạy cùng lúc sẽ mở nghìn kết nối.'),
  ],
  setup: 'npx vercel\n# hoặc nối kho Git một lần, sau đó cứ git push',
  down: 'API ngừng, giao diện vẫn mở được.',
}

// ───────── Chi tiết đường nối, theo cặp loại máy ─────────

const WIRES: Record<string, Wire> = {
  'browser dns': { how: 'DNS, cổng 53', carries: 'Tên miền đi, địa chỉ IP về. Kết quả được nhớ lại vài phút tới vài giờ.', config: [{ where: 'Trang quản lý tên miền', line: 'A  @  203.0.113.10' }], breaks: 'ERR_NAME_NOT_RESOLVED. Thường do gõ sai bản ghi, hoặc vừa đổi nên chưa lan hết.' },
  'browser nginx': { how: 'HTTPS, cổng 443', carries: 'Request HTTP được mã hóa. Cổng 80 chỉ để chuyển hướng sang 443.', config: [{ where: 'nginx', line: 'listen 443 ssl;' }, { where: 'Tường lửa', line: 'ufw allow "Nginx Full"' }], breaks: 'ERR_CONNECTION_TIMED_OUT là tường lửa chặn. ERR_CONNECTION_REFUSED là nginx chưa chạy.' },
  'browser cdn': { how: 'HTTPS, cổng 443', carries: 'Request tới điểm gần nhất. Có sẵn thì trả luôn, chưa có thì đi hỏi máy gốc.', config: [{ where: 'DNS', line: 'CNAME  @  tiemsach.cdn.example' }], breaks: 'Vẫn thấy bản cũ sau khi deploy là do index.html bị giữ lại quá lâu.' },
  'browser function': { how: 'HTTPS, cổng 443', carries: 'Lời gọi API tới đường dẫn /api/...', config: [{ where: 'Kho code', line: 'api/sach.js  →  /api/sach' }], breaks: '504 là hàm chạy quá thời gian cho phép.' },
  'nginx node': { how: 'HTTP, cổng 3000, không ra khỏi máy', carries: 'Request gốc kèm IP thật của người dùng trong header X-Forwarded-For.', config: [{ where: 'nginx', line: 'proxy_pass http://127.0.0.1:3000;' }, { where: 'server.js', line: "app.listen(3000, '127.0.0.1')" }], breaks: '502 Bad Gateway: app chết, hoặc hai bên ghi hai số cổng khác nhau.' },
  'node postgres': { how: 'Giao thức PostgreSQL, cổng 5432', carries: 'Câu lệnh SQL đi, các dòng về. Vài kết nối được giữ sẵn trong pool.', config: [{ where: '.env', line: 'DATABASE_URL=postgres://sach:...@localhost:5432/sach' }, { where: 'postgresql.conf', line: "listen_addresses = 'localhost'" }], breaks: 'ECONNREFUSED là sai địa chỉ hoặc database tắt. password authentication failed là sai mật khẩu.' },
  'node redis': { how: 'Giao thức Redis, cổng 6379', carries: 'GET, SET, DEL. Mỗi lệnh chưa tới 1 ms.', config: [{ where: '.env', line: 'REDIS_URL=redis://localhost:6379' }], breaks: 'Phải bắt lỗi ở đây: Redis chết thì hỏi database, đừng để cả trang lỗi theo.' },
  'laptop git': { how: 'SSH, cổng 22', carries: 'Các commit mới.', config: [{ where: '.git/config', line: 'url = git@github.com:ban/tiem-sach.git' }], breaks: 'Permission denied (publickey): chưa thêm khóa công khai vào tài khoản.' },
  'git ci': { how: 'Webhook', carries: 'Tin báo có commit mới, kèm mã commit.', config: [{ where: 'deploy.yml', line: 'on: { push: { branches: [main] } }' }], breaks: 'Push rồi mà không thấy chạy: sai tên nhánh, hoặc file không nằm trong .github/workflows.' },
  'ci node': { how: 'SSH, cổng 22', carries: 'Lệnh lấy bản mới và khởi động lại app.', config: [{ where: 'Secrets của CI', line: 'SSH_KEY, SERVER_HOST' }, { where: 'Máy chủ', line: '~/.ssh/authorized_keys' }], breaks: 'Host key verification failed hoặc Permission denied: thiếu khóa ở một trong hai đầu.' },
  'ci storage': { how: 'HTTPS', carries: 'Toàn bộ thư mục dist/ mới.', config: [{ where: 'deploy.yml', line: 'aws s3 sync dist/ s3://tiem-sach --delete' }], breaks: 'AccessDenied: vai trò của CI chưa có quyền ghi vào kho.' },
  'ci cdn': { how: 'HTTPS', carries: 'Yêu cầu bỏ bản index.html đang giữ.', config: [{ where: 'deploy.yml', line: 'aws cloudfront create-invalidation --paths "/index.html"' }], breaks: 'Quên bước này thì người dùng vẫn thấy bản cũ.' },
  'ci function': { how: 'HTTPS', carries: 'Gói code của các hàm.', config: [{ where: 'Trang quản trị', line: 'Nối kho Git với dự án' }], breaks: 'Build lỗi thì bản cũ vẫn phục vụ.' },
  'ci registry': { how: 'HTTPS', carries: 'Các lớp của image. Lớp nào đã có thì không gửi lại.', config: [{ where: 'deploy.yml', line: 'docker push ghcr.io/ban/tiem-sach:${{ github.sha }}' }], breaks: 'denied: CI chưa đăng nhập vào kho image, hoặc thiếu quyền packages: write.' },
  'node registry': { how: 'HTTPS', carries: 'Image phiên bản mới.', config: [{ where: 'compose.yaml', line: 'image: ghcr.io/ban/tiem-sach:${TAG}' }], breaks: 'pull access denied: máy chủ chưa docker login.' },
  'cdn storage': { how: 'HTTPS', carries: 'File mà CDN chưa có. Mỗi file chỉ lấy một lần cho tới khi hết hạn.', config: [{ where: 'CDN', line: 'origin: tiem-sach.s3.amazonaws.com' }], breaks: '403: kho không cho CDN đọc.' },
  'cdn lb': { how: 'HTTPS, cổng 443', carries: 'Mọi request /api, không giữ lại.', config: [{ where: 'CDN', line: '/api/*  →  api-origin.tiemsach.example' }], breaks: '502 hoặc 504 do CDN trả: máy gốc không trả lời kịp.' },
  'lb node': { how: 'HTTP, cổng 3000, trong mạng riêng', carries: 'Request đã được giải mã, chia lần lượt.', config: [{ where: 'Cân bằng tải', line: 'target: 10.0.1.11:3000' }, { where: 'server.js', line: "app.listen(3000, '0.0.0.0')" }], breaks: 'Máy khỏe mà bị loại: /api/health trả lỗi, hoặc app chỉ nghe ở 127.0.0.1.' },
  'node queue': { how: 'Giao thức Redis, cổng 6379', carries: 'Mô tả một việc cần làm.', config: [{ where: 'server.js', line: "hang.add('gui-mail', { don: 1042 })" }], breaks: 'Bỏ việc vào không được thì phải báo lỗi cho người dùng, đừng im lặng.' },
  'worker queue': { how: 'Giao thức Redis, cổng 6379', carries: 'Worker chủ động hỏi việc, hàng đợi không tự gọi sang.', config: [{ where: 'worker.js', line: "new Worker('viec', xuLy)" }], breaks: 'Hàng cứ dài ra: worker chết, hoặc ít worker quá.' },
  'worker postgres': { how: 'Giao thức PostgreSQL, cổng 5432', carries: 'Đọc số liệu, ghi lại kết quả.', config: [{ where: '.env', line: 'DATABASE_URL=...' }], breaks: 'Báo cáo nặng làm chậm cả trang. Khi đó cho worker đọc từ bản sao.' },
  'worker storage': { how: 'HTTPS', carries: 'File kết quả: báo cáo, ảnh đã nén.', config: [{ where: '.env', line: 'S3_BUCKET=tiem-sach' }], breaks: 'AccessDenied: vai trò của worker thiếu quyền ghi.' },
  'node storage': { how: 'HTTPS', carries: 'File người dùng tải lên, hoặc lời xin một đường link có hạn.', config: [{ where: '.env', line: 'S3_BUCKET, S3_KEY, S3_SECRET' }], breaks: 'File lớn làm nghẽn app. Khi đó để trình duyệt tải thẳng lên kho bằng link đã ký.' },
  'node ai': { how: 'HTTPS, cổng 443', carries: 'Câu hỏi đi, từng mẩu chữ về.', config: [{ where: '.env', line: 'AI_API_KEY=...' }], breaks: '429 là gọi quá nhanh, 529 là bên họ quá tải. Chờ một chút rồi thử lại.' },
  'function postgres': { how: 'Giao thức PostgreSQL qua TLS, cổng 5432', carries: 'Câu lệnh SQL, đi qua một pooler.', config: [{ where: 'Biến môi trường', line: 'DATABASE_URL=...-pooler...?sslmode=require' }], breaks: 'too many clients: mỗi hàm mở một kết nối riêng vì không dùng pooler.' },
}
const wiresOf = (g: Graph) => Object.fromEntries(g.links.map(([a, b]) => {
  const t = (id: string) => g.parts.find((p) => p.id === id)!.type
  return [`${a}->${b}`, WIRES[`${t(a)} ${t(b)}`]]
}))

const BASE: Record<string, Detail> = { browser, dns, nginx, node, postgres, redis, git, ci, laptop, cdn, lb, queue, worker, storage, registry, ai, function: fn }

type P = [id: string, type: string, x: number, y: number, zone?: string, files?: string[]]
const build = (o: Omit<System, 'graph' | 'board' | 'parts' | 'wires'> & { zones?: Zone[]; parts: P[]; links: string; requests: Board['requests']; own?: Record<string, Partial<Detail>> }): System => {
  const parts = o.parts.map(([id, type, x, y, zone, files = []]): Part => ({ id, type, at: [x, y], zone, files }))
  const graph: Graph = { parts, links: o.links.split(',').map((l) => l.split('>').map((x) => x.trim()) as [string, string]) }
  return {
    id: o.id, name: o.name, fits: o.fits, about: o.about, cost: o.cost, graph,
    board: { zones: o.zones ?? [], stock: [], files: [], requests: o.requests },
    parts: Object.fromEntries(parts.map((p) => [p.id, { ...BASE[p.type], ...o.own?.[p.id] }])),
    wires: wiresOf(graph),
  }
}
const deploy = { name: 'git push', kind: 'deploy' as const }

export const SYSTEMS: System[] = [
  build({
    id: 'tinh', name: 'Trang tĩnh', fits: 'Blog, trang giới thiệu, tài liệu', cost: 'Gần như miễn phí',
    about: 'Không có server nào chạy code của bạn. Mọi trang đã được build sẵn thành file, CDN chỉ việc phát. Rẻ nhất, nhanh nhất, và gần như không có gì để hỏng.',
    parts: [['web', 'browser', 640, 60], ['cdn', 'cdn', 900, 60, undefined, ['dist/']], ['may', 'laptop', 20, 220], ['git', 'git', 260, 220], ['ci', 'ci', 500, 220], ['kho', 'storage', 900, 260, undefined, ['dist/']]],
    links: 'web > cdn, cdn > kho, may > git, git > ci, ci > kho, ci > cdn',
    requests: [{ name: 'Mở trang', kind: 'page' }, { name: 'Xem ảnh', kind: 'image' }, deploy],
  }),
  build({
    id: 'mot-may', name: 'Tất cả trên một máy', fits: 'Dự án đầu tay, công cụ nội bộ, vài nghìn người dùng', cost: 'Khoảng 5 đô mỗi tháng',
    about: 'Một máy chủ thuê, trên đó có ba chương trình: nginx, app Node và PostgreSQL. Chúng gọi nhau qua localhost. Đây là cách tốt nhất để hiểu mọi thứ, và đủ dùng lâu hơn bạn nghĩ.',
    zones: [{ id: 'vps', label: 'Máy chủ Ubuntu, 203.0.113.10', at: [330, 20], size: [720, 330], open: true }],
    parts: [['web', 'browser', 20, 110], ['dns', 'dns', 20, 270], ['nginx', 'nginx', 370, 110, 'vps', ['dist/', 'nginx.conf']], ['app', 'node', 610, 110, 'vps', ['server.js', '.env']], ['db', 'postgres', 840, 200, 'vps', ['schema.sql']]],
    links: 'web > dns, web > nginx, nginx > app, app > db',
    requests: [{ name: 'Mở trang', kind: 'page' }, { name: 'Xem danh sách sách', kind: 'read' }, { name: 'Đặt mua', kind: 'write' }],
  }),
  build({
    id: 'docker', name: 'Docker trên một máy', fits: 'Nhóm vài người, muốn deploy tự động', cost: 'Khoảng 10 đô mỗi tháng',
    about: 'Vẫn một máy, nhưng mỗi chương trình nằm trong một container riêng, khai báo hết trong compose.yaml. Máy chủ không cần cài Node hay PostgreSQL. CI đóng image, máy chủ chỉ kéo về chạy.',
    zones: [{ id: 'vps', label: 'Máy chủ có Docker, mạng của compose', at: [330, 10], size: [740, 330], open: true }],
    parts: [
      ['web', 'browser', 20, 80], ['nginx', 'nginx', 370, 80, 'vps', ['dist/', 'nginx.conf']], ['app', 'node', 610, 140, 'vps', ['server.js', '.env']], ['db', 'postgres', 860, 60, 'vps'], ['redis', 'redis', 860, 200, 'vps'],
      ['may', 'laptop', 20, 420], ['git', 'git', 250, 420, undefined, ['deploy.yml', 'Dockerfile']], ['ci', 'ci', 480, 420], ['kho', 'registry', 860, 420],
    ],
    links: 'web > nginx, nginx > app, app > redis, app > db, may > git, git > ci, ci > kho, ci > app, app > kho',
    requests: [{ name: 'Mở trang', kind: 'page' }, { name: 'Xem danh sách sách', kind: 'read' }, { name: 'Đặt mua', kind: 'write' }, deploy],
    own: {
      app: {
        inside: [
          f('compose.yaml', 'yaml', 'services:\n  web:\n    image: nginx:1.29\n    ports: ["80:80", "443:443"]\n  app:\n    image: ghcr.io/ban/tiem-sach:${TAG}\n    env_file: .env\n    depends_on: { db: { condition: service_healthy } }\n  db:\n    image: postgres:19\n    volumes: [du-lieu:/var/lib/postgresql]\n  redis:\n    image: redis:8\nvolumes:\n  du-lieu:', 'Cả hệ thống nằm trong một file. Chỉ web mở cổng ra ngoài.'),
          f('Dockerfile', 'dockerfile', 'FROM node:24-slim\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nUSER node\nCMD ["node", "server.js"]', 'Công thức đóng gói app. CI dùng nó, máy chủ thì không cần.'),
          f('.env', 'bash', 'DATABASE_URL=postgres://sach:mat-khau@db:5432/sach\nREDIS_URL=redis://redis:6379', 'Trong mạng của compose, tên dịch vụ chính là tên máy: db, redis.'),
        ],
        setup: 'TAG=a1b2c3 docker compose pull app\nTAG=a1b2c3 docker compose up -d\ndocker compose logs -f app',
      },
      db: { inside: [f('Volume du-lieu', 'bash', '/var/lib/docker/volumes/tiem-sach_du-lieu', 'Dữ liệu nằm ngoài container. Xóa container thì còn, xóa volume thì mất.')], setup: 'docker compose exec db psql -U sach\ndocker compose exec db pg_dump -U sach sach > sao-luu.sql' },
      redis: { setup: 'docker compose exec redis redis-cli ping' },
    },
  }),
  build({
    id: 'nhieu-may', name: 'Nhiều máy', fits: 'Sản phẩm có doanh thu, không được phép ngừng', cost: 'Từ vài trăm đô mỗi tháng',
    about: 'Hai máy app sau cân bằng tải, nên một máy chết thì người dùng không biết. File nằm ở kho riêng, việc nặng đẩy vào hàng đợi, dữ liệu nằm trong mạng riêng mà Internet không chạm tới.',
    zones: [{ id: 'rieng', label: 'Mạng riêng 10.0.0.0/16', at: [500, 20], size: [560, 460] }],
    parts: [
      ['web', 'browser', 10, 180], ['cdn', 'cdn', 240, 60, undefined, ['dist/']], ['lb', 'lb', 260, 280], ['kho', 'storage', 800, 540],
      ['app1', 'node', 540, 90, 'rieng', ['server.js', '.env']], ['app2', 'node', 540, 230, 'rieng', ['server.js', '.env']], ['worker', 'worker', 540, 380, 'rieng', ['worker.js', '.env']],
      ['redis', 'redis', 840, 60, 'rieng'], ['db', 'postgres', 840, 190, 'rieng'], ['hang', 'queue', 840, 330, 'rieng'],
    ],
    links: 'web > cdn, cdn > lb, cdn > kho, lb > app1, lb > app2, app1 > redis, app1 > db, app1 > hang, app1 > kho, app2 > redis, app2 > db, app2 > hang, app2 > kho, worker > hang, worker > db, worker > kho',
    requests: [{ name: 'Mở trang', kind: 'page' }, { name: 'Xem ảnh', kind: 'image' }, { name: 'Xem danh sách sách', kind: 'read' }, { name: 'Đặt mua', kind: 'write' }, { name: 'Tải ảnh lên', kind: 'upload' }, { name: 'Xuất báo cáo', kind: 'job' }],
    own: {
      app1: { down: 'Người dùng không thấy gì. Cân bằng tải dồn hết request sang máy còn lại.' },
      app2: { down: 'Người dùng không thấy gì. Cân bằng tải dồn hết request sang máy còn lại.' },
      db: { inside: [f('Hai bản', 'bash', 'chính    10.0.2.10   ghi và đọc\ndự phòng 10.0.2.20   chép liên tục, tự lên thay khi bản chính chết', 'Dịch vụ quản lý như RDS lo việc này giúp bạn.'), ...postgres.inside.slice(0, 1)], setup: '# Bật trên trang quản trị: Multi-AZ, tự sao lưu 7 ngày\n# Nhóm bảo mật: chỉ nhận kết nối từ các máy app' },
    },
  }),
  build({
    id: 'serverless', name: 'Serverless', fits: 'Lượng truy cập thất thường, nhóm không muốn trông máy', cost: 'Trả theo số lần gọi',
    about: 'Giao diện nằm ở CDN, mỗi API là một hàm chỉ sống khi có request, database thuê sẵn. Không có máy chủ nào để cập nhật hay canh chừng. Đổi lại, bạn phụ thuộc vào nhà cung cấp và phải để ý số kết nối database.',
    zones: [{ id: 'nha', label: 'Nhà cung cấp lo hết phần này', at: [480, 10], size: [540, 310], open: true }],
    parts: [['web', 'browser', 200, 110], ['cdn', 'cdn', 520, 60, 'nha', ['dist/']], ['ham', 'function', 520, 200, 'nha'], ['db', 'postgres', 800, 200, 'nha'], ['may', 'laptop', 20, 390], ['git', 'git', 260, 390], ['ci', 'ci', 520, 390]],
    links: 'web > cdn, web > ham, ham > db, may > git, git > ci, ci > cdn, ci > ham',
    requests: [{ name: 'Mở trang', kind: 'page' }, { name: 'Xem danh sách sách', kind: 'read' }, { name: 'Đặt mua', kind: 'write' }, deploy],
    own: { db: { role: 'PostgreSQL thuê sẵn, như Neon hoặc Supabase. Có địa chỉ công khai nhưng bắt buộc mã hóa và mật khẩu mạnh.', setup: '# Tạo trên trang quản trị rồi chép chuỗi kết nối có chữ pooler\npsql "$DATABASE_URL" -f db/schema.sql' } },
  }),
  build({
    id: 'ai', name: 'App có AI', fits: 'Chatbot, tìm kiếm thông minh, trợ lý viết', cost: 'Phần lớn là tiền token',
    about: 'Giống app thường, thêm một dịch vụ bên ngoài chậm và tốn tiền. Khóa API chỉ nằm trên máy chủ, trình duyệt không bao giờ gọi thẳng tới AI. Redis đếm số câu hỏi của mỗi người để không ai xài hết tiền của bạn.',
    zones: [{ id: 'vps', label: 'Máy chủ', at: [300, 20], size: [710, 330], open: true }],
    parts: [['web', 'browser', 10, 130], ['nginx', 'nginx', 330, 130, 'vps', ['dist/', 'nginx.conf']], ['app', 'node', 560, 130, 'vps', ['server.js', '.env']], ['redis', 'redis', 800, 70, 'vps'], ['db', 'postgres', 800, 210, 'vps'], ['ai', 'ai', 560, 420]],
    links: 'web > nginx, nginx > app, app > redis, app > db, app > ai',
    requests: [{ name: 'Mở trang', kind: 'page' }, { name: 'Hỏi AI', kind: 'ai' }, { name: 'Xem lịch sử chat', kind: 'read' }, { name: 'Lưu cuộc chat', kind: 'write' }],
    own: {
      nginx: { inside: [f('/etc/nginx/sites-available/chat', 'nginx', 'location /api/ {\n  proxy_pass http://127.0.0.1:3000;\n  proxy_buffering off;\n  proxy_read_timeout 120s;\n}', 'Tắt buffer thì chữ mới hiện dần. Để mặc định, nginx gom hết rồi mới gửi một lượt.'), ...nginx.inside.slice(1)] },
      app: { inside: [f('server.js', 'js', "app.post('/api/hoi', dangNhap, gioiHan, async (req, res) => {\n  res.setHeader('Content-Type', 'text/event-stream')\n  const dong = await ai.messages.stream({ messages: lichSu })\n  for await (const chu of dong) res.write(`data: ${JSON.stringify(chu)}\\n\\n`)\n  await luu(req.user.id, dong)\n  res.end()\n})", 'Kiểm tra đăng nhập và giới hạn trước khi tốn tiền gọi AI.'), f('.env', 'bash', 'AI_API_KEY=...\nDATABASE_URL=...', 'Khóa lộ ra là người khác dùng, bạn trả tiền.'), ...node.inside.slice(3)] },
    },
  }),
]
