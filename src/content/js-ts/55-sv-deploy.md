@@unit sv-5 | server | Đưa lên mạng | Deploy từ con số không | shell
@@summary
Từ một chiếc máy trắng tới địa chỉ https chạy thật: cài đặt, chạy nền, gắn tên miền, cập nhật bản mới mà hỏng thì tự quay lại, và sao lưu mỗi đêm.
@@goals
- Đưa một dự án Node và PostgreSQL lên máy chủ
- Giữ ứng dụng sống qua lỗi và qua khởi động lại bằng systemd
- Viết kịch bản deploy biết tự quay lại bản cũ
@@guide
- Mỗi bài bắt đầu từ một máy đã làm xong các bước trước, bạn chỉ lo phần của bài.
- Đọc kỹ thông báo lỗi trong Terminal. Các câu báo lỗi giống hệt máy thật, sau này gặp lại bạn sẽ nhận ra ngay.
- Không chắc một lệnh làm gì thì gõ thử ở thẻ Terminal.
@@project
Làm trên VPS thật với một dự án của bạn. Tên miền có thể mua loại rẻ nhất, hoặc dùng tên miền con miễn phí của DuckDNS.
@@docs
- systemd.service | https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html
- Certbot: Instructions | https://certbot.eff.org/instructions
- PostgreSQL: Backup and Restore | https://www.postgresql.org/docs/current/backup.html

@@lesson sv-cai-dat | Đưa mã nguồn lên máy trắng | medium | 16
@@theory
Có một ứng dụng chạy tốt trên laptop. Đưa nó lên máy mới gồm đúng những việc bạn từng làm trên laptop, chỉ là làm bằng lệnh:

1. Cài phần mềm: Node, Git, PostgreSQL
2. Tạo database và tài khoản cho app
3. Lấy mã nguồn, cài thư viện, build giao diện
4. Tạo bảng
5. Chạy thử

Node trong kho mặc định của Ubuntu 24.04 là bản 18, đã hết hỗ trợ. Lấy bản mới từ NodeSource:

```sh
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
```

PostgreSQL vừa cài xong chỉ có một tài khoản là `postgres`, và chỉ người dùng Linux tên `postgres` mới vào được:

```sh
sudo -u postgres psql -c "create user sach password 'mat-khau'"
sudo -u postgres psql -c "create database sach owner sach"
```

App dùng tài khoản riêng này, không bao giờ dùng `postgres`.

`npm ci` khác `npm install` ở chỗ nó cài **đúng y** phiên bản trong `package-lock.json`. Trên server luôn dùng `npm ci`.

Cấu hình nằm trong file `.env`, không nằm trong Git. Node đọc thẳng file này được:

```sh
node --env-file=.env server.js
```
@@task
Bạn đang ở server, quyền root, máy mới tinh.

1. Cài Git, PostgreSQL và Node 24
2. Tạo tài khoản database `sach` (mật khẩu tùy bạn) và database `sach` do tài khoản đó làm chủ
3. Lấy mã nguồn từ `https://git.example/ban/tiem-sach.git` về `/srv/tiem-sach`, cài thư viện và build
4. Tạo bảng từ `db/schema.sql` bằng tài khoản `sach`
5. Tạo `/srv/tiem-sach/.env` có `DATABASE_URL` và `PORT=3000`, quyền `600`
@@setup
ssh root@203.0.113.10
@@starter
apt update
cat /etc/os-release
@@solution
# 1. Phần mềm
apt update
apt install -y git postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
node -v

# 2. Database
sudo -u postgres psql -c "create user sach password 'mat-khau'"
sudo -u postgres psql -c "create database sach owner sach"

# 3. Mã nguồn
git clone https://git.example/ban/tiem-sach.git /srv/tiem-sach
cd /srv/tiem-sach
npm ci
npm run build

# 4. Bảng
psql postgres://sach:mat-khau@localhost:5432/sach -f db/schema.sql

# 5. Cấu hình
cat > .env <<'EOF'
PORT=3000
DATABASE_URL=postgres://sach:mat-khau@localhost:5432/sach
EOF
chmod 600 .env

# Chạy thử
node --env-file=.env server.js
@@tests
const d = '/srv/tiem-sach'
test('Node đủ mới', () => {
  expect(Number(vps.sh('node -v').out.match(/\d+/)[0])).toBeGreaterThanOrEqual(22)
})
test('Database sach thuộc về tài khoản sach và có dữ liệu', () => {
  const db = vps.db('sach')
  expect(db?.owner).toBe('sach')
  expect(db?.tables.sach).toBe(3)
})
test('Có mã nguồn, thư viện và bản build', () => {
  for (const f of ['server.js', 'node_modules/express', 'dist/index.html']) expect(vps.exists(`${d}/${f}`)).toBe(true)
})
test('.env chỉ chủ đọc được', () => {
  expect(vps.mode(d + '/.env')).toBe('600')
})
test('Ứng dụng khởi động được với cấu hình đó', () => {
  const r = vps.sh(`cd ${d} && node --env-file=.env server.js`)
  expect(r.out).toContain('Server chạy ở cổng 3000')
})
@@hints
- Phải chạy setup_24.x trước khi apt install nodejs, nếu không sẽ nhận bản 18.
- Mật khẩu trong lệnh create user, trong psql và trong .env phải giống nhau.
- psql nhận thẳng địa chỉ kết nối: psql postgres://sach:mat-khau@localhost:5432/sach -f db/schema.sql

@@lesson sv-systemd | Chạy nền và tự sống dậy | medium | 15
@@theory
Gõ `node server.js` rồi đóng cửa sổ SSH thì server tắt theo. Bạn cần một người trông coi: khởi động cùng máy, chết thì bật lại, gom log. Linux có sẵn người đó, tên là **systemd**.

Mỗi chương trình là một file mô tả trong `/etc/systemd/system/`:

```ini
[Unit]
Description=Tiệm sách
After=network.target postgresql.service

[Service]
User=tiemsach
WorkingDirectory=/srv/tiem-sach
EnvironmentFile=/srv/tiem-sach/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=2

[Install]
WantedBy=multi-user.target
```

- `ExecStart` cần **đường dẫn đầy đủ** tới chương trình
- `User` là người dùng ít quyền, không phải root
- `Restart=always` bật lại mỗi khi tiến trình chết
- `[Install]` cho biết khi nào được bật lúc khởi động máy

Sau khi sửa file:

```sh
systemctl daemon-reload              # bảo systemd đọc lại
systemctl enable --now tiem-sach     # bật ngay, và bật cùng máy
systemctl status tiem-sach
journalctl -u tiem-sach -n 50        # xem log
```

`start` chỉ bật lần này. `enable` mới là "lần sau khởi động máy thì bật". Quên `enable` là lỗi chỉ lộ ra vào đúng đêm nhà cung cấp khởi động lại máy.

App nên chỉ nghe ở `127.0.0.1`, vì người ngoài sẽ đi qua nginx. Ứng dụng này đọc biến `HOST`.
@@task
Mã nguồn đã ở `/srv/tiem-sach`, có sẵn `.env` và người dùng `tiemsach`.

1. Viết `/etc/systemd/system/tiem-sach.service`: chạy bằng người dùng `tiemsach`, đọc cấu hình từ `.env`, chết thì tự bật lại
2. App chỉ nghe ở `127.0.0.1` (thêm `HOST` vào `.env` hoặc dùng `Environment=`)
3. Bật ngay và bật cùng máy
@@setup
ssh root@203.0.113.10
apt update && apt install -y git postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
sudo -u postgres psql -c "create user sach password 'mat-khau'" -c "create database sach owner sach"
git clone https://git.example/ban/tiem-sach.git /srv/tiem-sach
cd /srv/tiem-sach
npm ci
npm run build
psql postgres://sach:mat-khau@localhost:5432/sach -f db/schema.sql
printf 'PORT=3000\nDATABASE_URL=postgres://sach:mat-khau@localhost:5432/sach\n' > .env
adduser --disabled-password --gecos "" tiemsach
chown -R tiemsach:tiemsach /srv/tiem-sach
chmod 600 .env
cd
@@starter
cat > /etc/systemd/system/tiem-sach.service <<'EOF'
[Unit]
Description=Tiệm sách

[Service]
ExecStart=node server.js
EOF

systemctl daemon-reload
systemctl start tiem-sach
@@solution
echo 'HOST=127.0.0.1' >> /srv/tiem-sach/.env

cat > /etc/systemd/system/tiem-sach.service <<'EOF'
[Unit]
Description=Tiệm sách
After=network.target postgresql.service

[Service]
User=tiemsach
WorkingDirectory=/srv/tiem-sach
EnvironmentFile=/srv/tiem-sach/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=2

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now tiem-sach
systemctl status tiem-sach
curl -s http://127.0.0.1:3000/api/health
@@tests
const song = () => vps.sh('curl -fsS http://127.0.0.1:3000/api/health').code === 0
test('Dịch vụ đang chạy bằng người dùng tiemsach', () => {
  const s = vps.service('tiem-sach')
  expect(s?.active).toBe(true)
  expect(s?.user).toBe('tiemsach')
})
test('API trả lời ở trong máy', () => {
  expect(song()).toBe(true)
})
test('Người ngoài không gọi thẳng cổng 3000 được', () => {
  expect(vps.open(3000)).toBe(false)
})
test('Tiến trình chết thì tự bật lại', () => {
  vps.kill('tiem-sach')
  expect(song()).toBe(true)
})
test('Khởi động lại máy, ứng dụng vẫn lên', () => {
  vps.reboot()
  expect(song()).toBe(true)
})
@@hints
- Lỗi "bad unit file setting" thường do ExecStart thiếu đường dẫn đầy đủ. Gõ which node để biết.
- Thêm HOST=127.0.0.1 vào .env bằng dấu nối thêm >>.
- systemctl enable cần mục [Install] trong file, nếu không nó không biết bật vào lúc nào.

@@lesson sv-ten-mien | Tên miền và HTTPS miễn phí | medium | 14
@@theory
Ứng dụng đang chạy trong máy, giờ mở cửa cho mọi người. Ba mảnh ghép:

**1. DNS.** Ở nơi mua tên miền, tạo bản ghi `A` trỏ `tiemsach.example` tới IP của máy. Kiểm tra bằng:

```sh
dig +short tiemsach.example
```

**2. nginx.** Ubuntu chia cấu hình làm hai thư mục: file thật ở `sites-available`, còn `sites-enabled` chứa **liên kết** tới những trang đang bật.

```sh
ln -s /etc/nginx/sites-available/tiem-sach /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
```

`nginx -t` kiểm tra trước. Có lỗi thì `&&` dừng lại, trang đang chạy không bị ảnh hưởng.

**3. Chứng chỉ.** `certbot` xin chứng chỉ của Let's Encrypt, tự sửa cấu hình nginx và tự gia hạn:

```sh
apt install -y certbot python3-certbot-nginx
certbot --nginx -d tiemsach.example -d www.tiemsach.example \
  --agree-tos --no-eff-email --email ban@tiemsach.example
```

Let's Encrypt xác minh bằng cách gọi vào **cổng 80** của tên miền. Vì thế DNS phải trỏ đúng, nginx phải chạy và tường lửa phải mở cổng 80 **trước khi** gõ lệnh.

Web tĩnh nên để ở `/var/www`, vì nginx chạy bằng `www-data` và không vào được những thư mục đóng kín.
@@task
Máy đã có ứng dụng chạy ở `127.0.0.1:3000`, đã cài nginx, tường lửa **đang bật** và mới chỉ mở SSH.

1. Chép bản build ở `/srv/tiem-sach/dist` sang `/var/www/tiem-sach`
2. Viết cấu hình nginx cho `tiemsach.example` và `www.tiemsach.example`: trang React, và `/api/` chuyển tới Node
3. Bật trang này, bỏ trang mặc định
4. Mở cổng cần thiết rồi lấy chứng chỉ HTTPS cho cả hai tên
@@setup
ssh root@203.0.113.10
apt update && apt install -y git postgresql nginx
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
sudo -u postgres psql -c "create user sach password 'mat-khau'" -c "create database sach owner sach"
git clone https://git.example/ban/tiem-sach.git /srv/tiem-sach
cd /srv/tiem-sach
npm ci
npm run build
psql postgres://sach:mat-khau@localhost:5432/sach -f db/schema.sql
printf 'PORT=3000\nHOST=127.0.0.1\nDATABASE_URL=postgres://sach:mat-khau@localhost:5432/sach\n' > .env
adduser --disabled-password --gecos "" tiemsach
chown -R tiemsach:tiemsach /srv/tiem-sach
chmod 600 .env
chmod 750 /srv/tiem-sach
printf '[Service]\nUser=tiemsach\nWorkingDirectory=/srv/tiem-sach\nEnvironmentFile=/srv/tiem-sach/.env\nExecStart=/usr/bin/node server.js\nRestart=always\n[Install]\nWantedBy=multi-user.target\n' > /etc/systemd/system/tiem-sach.service
systemctl daemon-reload
systemctl enable --now tiem-sach
ufw allow OpenSSH
ufw --force enable
cd
@@starter
dig +short tiemsach.example
hostname -I
@@solution
# 1. Web tĩnh
mkdir -p /var/www/tiem-sach
cp -r /srv/tiem-sach/dist/. /var/www/tiem-sach

# 2. Cấu hình nginx
cat > /etc/nginx/sites-available/tiem-sach <<'EOF'
server {
    listen 80;
    server_name tiemsach.example www.tiemsach.example;

    root /var/www/tiem-sach;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

# 3. Bật trang
ln -s /etc/nginx/sites-available/tiem-sach /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# 4. Mở cửa và lấy chứng chỉ
ufw allow 'Nginx Full'
apt install -y certbot python3-certbot-nginx
certbot --nginx -d tiemsach.example -d www.tiemsach.example \
  --agree-tos --no-eff-email --email ban@tiemsach.example

curl -s https://tiemsach.example/api/health
@@tests
test('Trang chủ và trang con chạy qua HTTPS', () => {
  for (const p of ['/', '/sach/12']) {
    const r = curl('https://tiemsach.example' + p)
    expect(r.error).toBeUndefined()
    expect(r.body).toContain('Tiệm sách')
  }
})
test('API chạy qua cùng tên miền và biết là https', () => {
  expect(curl('https://tiemsach.example/api/sach').json).toHaveLength(3)
  expect(curl('https://tiemsach.example/api/toi').json.proto).toBe('https')
})
test('Tên có www cũng có chứng chỉ', () => {
  expect(curl('https://www.tiemsach.example/').error).toBeUndefined()
})
test('HTTP được chuyển sang HTTPS', () => {
  const r = curl('http://tiemsach.example/')
  expect(r.status).toBe(301)
  expect(r.headers.location).toMatch(/^https:/)
})
test('Trang mặc định đã tắt', () => {
  expect(vps.exists('/etc/nginx/sites-enabled/default')).toBe(false)
})
@@hints
- certbot báo Timeout nghĩa là cổng 80 đang bị tường lửa chặn.
- Trong heredoc phải viết <<'EOF' có nháy đơn, nếu không $uri và $host sẽ bị bash thay bằng chuỗi rỗng.
- Sau khi certbot chạy xong, mở file cấu hình ra đọc để thấy những dòng nó thêm vào.

@@lesson sv-kich-ban | Deploy một lệnh, hỏng thì tự lùi | hard | 20
@@theory
Cập nhật bằng cách `git pull` ngay trong thư mục đang chạy có hai vấn đề: giữa chừng thì trang nửa cũ nửa mới, và bản mới hỏng thì không có đường lui.

Cách làm lâu đời mà vẫn tốt: **mỗi bản một thư mục**, một liên kết trỏ tới bản đang dùng.

```
/srv/tiem-sach/
├── ban/
│   ├── 3f9a1c2/          bản cũ, để nguyên
│   └── a71e110/          bản mới
├── hien-tai -> ban/a71e110
└── chung/.env            dùng chung cho mọi bản
```

Deploy là chuẩn bị xong hết ở thư mục mới, rồi **đổi liên kết** trong chớp mắt. Quay lại là đổi liên kết về chỗ cũ.

```sh
ln -sfn /srv/tiem-sach/ban/$MA /srv/tiem-sach/hien-tai
```

`-f` ghi đè, `-n` để thay chính liên kết thay vì chui vào thư mục nó trỏ tới.

Kịch bản bash nên bắt đầu bằng:

```sh
#!/bin/bash
set -euo pipefail
```

Một lệnh lỗi là dừng luôn, không cố chạy tiếp. Riêng lệnh nằm trong điều kiện `if` thì được phép lỗi, đó là chỗ để bạn xử lý:

```sh
if systemctl restart tiem-sach && curl -fsS http://127.0.0.1:3000/api/health; then
  echo "Xong"
else
  echo "Hỏng, quay lại bản cũ" >&2
  exit 1
fi
```

`curl -f` trả mã lỗi khi server trả 4xx hoặc 5xx. Thêm `--retry 10 --retry-connrefused --retry-delay 1` để chờ app khởi động.

Biến hay dùng: `$(lệnh)` lấy kết quả của lệnh, `$(readlink -f duong-dan)` cho biết liên kết đang trỏ tới đâu.
@@task
Máy đã sắp xếp theo kiểu trên và đang chạy bản `3f9a1c2`. Dịch vụ `tiem-sach` chạy từ `/srv/tiem-sach/hien-tai`. Hãy viết `/srv/tiem-sach/deploy.sh`:

1. Lấy bản mới nhất từ `https://git.example/ban/tiem-sach.git` vào `ban/<mã commit>`, cài thư viện và build
2. Đổi `hien-tai` sang bản mới, khởi động lại dịch vụ
3. Gọi `/api/health`. Không ổn thì **đổi về bản cũ**, khởi động lại, và kết thúc bằng mã lỗi
4. Cho file quyền chạy, rồi chạy nó một lần

Đồng đội vừa đẩy bản `1.1.0` lên. Bài chấm sẽ đẩy tiếp một bản **bị hỏng** để thử kịch bản của bạn.
@@setup
ssh root@203.0.113.10
apt update && apt install -y git postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
sudo -u postgres psql -c "create user sach password 'mat-khau'" -c "create database sach owner sach"
adduser --disabled-password --gecos "" tiemsach
mkdir -p /srv/tiem-sach/ban /srv/tiem-sach/chung
git clone https://git.example/ban/tiem-sach.git /srv/tiem-sach/ban/3f9a1c2
cd /srv/tiem-sach/ban/3f9a1c2
npm ci
npm run build
psql postgres://sach:mat-khau@localhost:5432/sach -f db/schema.sql
cd /srv/tiem-sach
ln -sfn /srv/tiem-sach/ban/3f9a1c2 hien-tai
printf 'PORT=3000\nHOST=127.0.0.1\nDATABASE_URL=postgres://sach:mat-khau@localhost:5432/sach\n' > chung/.env
printf '[Service]\nUser=tiemsach\nWorkingDirectory=/srv/tiem-sach/hien-tai\nEnvironmentFile=/srv/tiem-sach/chung/.env\nExecStart=/usr/bin/node server.js\nRestart=always\n[Install]\nWantedBy=multi-user.target\n' > /etc/systemd/system/tiem-sach.service
systemctl daemon-reload
systemctl enable --now tiem-sach
::push 1.1.0
@@starter
cat > /srv/tiem-sach/deploy.sh <<'EOF'
#!/bin/bash
set -euo pipefail

GOC=/srv/tiem-sach
KHO=https://git.example/ban/tiem-sach.git
CU=$(readlink -f $GOC/hien-tai)

# 1. Chuẩn bị bản mới trong một thư mục riêng

# 2. Đổi liên kết

# 3. Kiểm tra, hỏng thì quay lại $CU
EOF

chmod +x /srv/tiem-sach/deploy.sh
/srv/tiem-sach/deploy.sh
@@solution
cat > /srv/tiem-sach/deploy.sh <<'EOF'
#!/bin/bash
set -euo pipefail

GOC=/srv/tiem-sach
KHO=https://git.example/ban/tiem-sach.git
CU=$(readlink -f $GOC/hien-tai)

# 1. Chuẩn bị bản mới trong một thư mục riêng
rm -rf $GOC/ban/moi
git clone --depth 1 $KHO $GOC/ban/moi
MA=$(git -C $GOC/ban/moi rev-parse --short HEAD)
MOI=$GOC/ban/$MA
if [ "$MOI" = "$CU" ]; then
  echo "Đang chạy đúng bản mới nhất rồi"
  rm -rf $GOC/ban/moi
  exit 0
fi
rm -rf $MOI
mv $GOC/ban/moi $MOI
npm ci --prefix $MOI
npm run build --prefix $MOI

# 2. Đổi liên kết
ln -sfn $MOI $GOC/hien-tai

# 3. Kiểm tra, hỏng thì quay lại $CU
if systemctl restart tiem-sach && curl -fsS --retry 10 --retry-connrefused --retry-delay 1 http://127.0.0.1:3000/api/health; then
  echo "Đã lên bản $MA"
else
  echo "Bản $MA hỏng, quay lại bản cũ" >&2
  ln -sfn $CU $GOC/hien-tai
  systemctl restart tiem-sach
  exit 1
fi
EOF

chmod +x /srv/tiem-sach/deploy.sh
/srv/tiem-sach/deploy.sh
@@tests
const ban = () => {
  const r = vps.sh('curl -fsS http://127.0.0.1:3000/api/health')
  return r.code ? null : JSON.parse(r.out).version
}
test('deploy.sh chạy được trực tiếp', () => {
  expect(vps.mode('/srv/tiem-sach/deploy.sh')?.endsWith('55')).toBe(true)
})
test('Bản 1.1.0 đang chạy', () => {
  expect(ban()).toBe('1.1.0')
  expect(vps.link('/srv/tiem-sach/hien-tai')).toContain('a71e110')
})
test('Bản cũ vẫn còn để quay lại', () => {
  expect(vps.exists('/srv/tiem-sach/ban/3f9a1c2/server.js')).toBe(true)
})
test('Gặp bản hỏng thì báo lỗi và trang vẫn sống ở bản cũ', () => {
  world.push('1.2.0', true)
  expect(vps.sh('/srv/tiem-sach/deploy.sh').code).not.toBe(0)
  expect(ban()).toBe('1.1.0')
  expect(vps.link('/srv/tiem-sach/hien-tai')).toContain('a71e110')
})
test('Sửa xong, deploy lại thì lên bản mới', () => {
  world.push('1.2.1')
  expect(vps.sh('/srv/tiem-sach/deploy.sh').code).toBe(0)
  expect(ban()).toBe('1.2.1')
})
@@hints
- Lấy mã commit sau khi clone: git -C thư-mục rev-parse --short HEAD.
- npm nhận --prefix để làm việc trong thư mục khác mà không cần cd.
- Đừng viết systemctl restart thành một dòng riêng: có set -e, bản hỏng sẽ làm kịch bản dừng trước khi kịp quay lại.

@@lesson sv-sao-luu | Sao lưu lúc ba giờ sáng | medium | 14
@@theory
Ổ cứng hỏng, gõ nhầm `delete` quên `where`, máy bị xóa vì quên trả tiền. Mã nguồn còn trong Git, còn **dữ liệu thì không có bản thứ hai** trừ khi bạn tạo ra nó.

`pg_dump` xuất cả database thành câu lệnh SQL, không cần dừng server:

```sh
sudo -u postgres pg_dump sach | gzip > /var/backups/sach-2026-12-31.sql.gz
```

Phục hồi là chiều ngược lại:

```sh
gunzip -c /var/backups/sach-2026-12-31.sql.gz | psql postgres://...
```

`cron` chạy lệnh theo giờ. Năm cột đầu là phút, giờ, ngày, tháng, thứ:

```
0 3 * * *   /usr/local/bin/sao-luu.sh
```

Thêm một dòng vào lịch hiện có mà không mất dòng cũ:

```sh
(crontab -l 2>/dev/null; echo "0 3 * * * /usr/local/bin/sao-luu.sh") | crontab -
```

Dọn file cũ hơn 7 ngày: `find /var/backups -name 'sach-*' -mtime +7 -delete`.

Hai quy tắc dễ quên:

- Bản sao lưu nằm **cùng máy** với database thì mất máy là mất cả hai. Hãy chép thêm sang nơi khác.
- Bản sao lưu **chưa từng phục hồi thử** thì chưa phải là bản sao lưu.
@@task
Server đang có database `sach`. Có một máy thứ hai tên `kho` ở `203.0.113.50`, root của bạn đã SSH sang được bằng khóa.

1. Viết `/usr/local/bin/sao-luu.sh`: xuất database ra `/var/backups/sach-<năm-tháng-ngày>.sql.gz`, chép file đó sang `root@203.0.113.50:/srv/sao-luu/`, rồi xóa bản cũ hơn 7 ngày trong `/var/backups`
2. Cho nó quyền chạy và chạy thử một lần
3. Đặt lịch 3 giờ sáng hằng ngày cho `root`, không làm mất lịch đang có
@@setup
::may kho 203.0.113.50
ssh root@203.0.113.50
mkdir -p /srv/sao-luu
exit
ssh root@203.0.113.10
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.50
apt update && apt install -y postgresql
sudo -u postgres psql -c "create user sach password 'mat-khau'" -c "create database sach owner sach"
psql postgres://sach:mat-khau@localhost:5432/sach -c "create table sach (id int); insert into sach values (1), (2), (3)"
mkdir -p /var/backups
touch -d '20 days ago' /var/backups/sach-2026-12-11.sql.gz
touch -d '3 days ago' /var/backups/sach-2026-12-28.sql.gz
touch -d '90 days ago' /var/backups/dpkg.status.0
echo '0 4 * * 0 apt update' | crontab -
@@starter
date +%F
crontab -l
ls -l /var/backups
@@solution
cat > /usr/local/bin/sao-luu.sh <<'EOF'
#!/bin/bash
set -euo pipefail

FILE=/var/backups/sach-$(date +%F).sql.gz

sudo -u postgres pg_dump sach | gzip > $FILE
scp $FILE root@203.0.113.50:/srv/sao-luu/
find /var/backups -name 'sach-*' -mtime +7 -delete
EOF

chmod +x /usr/local/bin/sao-luu.sh
/usr/local/bin/sao-luu.sh

(crontab -l 2>/dev/null; echo "0 3 * * * /usr/local/bin/sao-luu.sh") | crontab -

ls -l /var/backups
crontab -l
@@tests
const file = '/var/backups/sach-2026-12-31.sql.gz'
test('Có bản sao lưu của hôm nay', () => {
  expect(vps.file(file)).toMatch(/PostgreSQL database dump/)
})
test('Bản sao có mặt ở máy kho', () => {
  expect(machine('kho').file('/srv/sao-luu/sach-2026-12-31.sql.gz')).toBe(vps.file(file))
})
test('Bản quá 7 ngày bị xóa, bản mới và file lạ còn nguyên', () => {
  expect(vps.list('/var/backups')).toEqual(['dpkg.status.0', 'sach-2026-12-28.sql.gz', 'sach-2026-12-31.sql.gz'])
})
test('Lịch chạy 3 giờ sáng, lịch cũ còn nguyên', () => {
  const lich = vps.cron().filter((c) => c.user === 'root')
  expect(lich.find((c) => c.when === '0 3 * * *')?.cmd).toContain('/usr/local/bin/sao-luu.sh')
  expect(lich).toHaveLength(2)
})
test('Lịch gọi được kịch bản, và phục hồi được thật', () => {
  vps.sh('rm -f ' + file)
  expect(vps.sh('/usr/local/bin/sao-luu.sh').code).toBe(0)
  vps.sh('sudo -u postgres psql -c "drop database sach" -c "create database sach owner sach"')
  vps.sh(`gunzip -c ${file} | psql postgres://sach:mat-khau@localhost:5432/sach`)
  expect(vps.db('sach').tables.sach).toBe(3)
})
@@hints
- date +%F cho ra 2026-12-31. Đặt nó trong $( ) để lấy kết quả.
- Gõ crontab - với một dòng duy nhất sẽ thay toàn bộ lịch cũ. Phải in lịch cũ ra trước rồi mới thêm dòng mới.
- find lọc theo tên trước rồi mới -delete, kẻo xóa nhầm file của hệ thống.

@@quiz sv-q5 | Kiểm tra nhanh: deploy
? systemctl start và systemctl enable khác nhau thế nào?
- Giống nhau
+ start bật ngay, enable cho phép bật cùng máy
- enable bật ngay, start bật cùng máy
- start chỉ dành cho root
> Dùng enable --now để làm cả hai trong một lệnh.
? Vì sao nên dùng npm ci thay cho npm install trên server?
- Vì nó tải ít hơn
- Vì nó không cần mạng
+ Vì nó cài đúng phiên bản trong package-lock.json
- Vì nó tự khởi động lại app
> npm install có thể lấy bản mới hơn của một thư viện, khác với bản bạn đã thử trên laptop.
? certbot báo Timeout during connect. Nguyên nhân hay gặp nhất là gì?
- Hết hạn mức của Let's Encrypt
+ Tường lửa đang chặn cổng 80
- Chưa cài Node
- Mật khẩu root sai
> Let's Encrypt phải gọi được vào cổng 80 của tên miền để xác minh.
? Lợi ích lớn nhất của kiểu mỗi bản một thư mục là gì?
- Tốn ít ổ cứng
- Không cần Git
+ Quay lại bản cũ chỉ bằng một lần đổi liên kết
- Build nhanh hơn
> Bản cũ còn nguyên, kể cả node_modules, nên quay lại mất chưa tới một giây.
? Thế nào là một bản sao lưu đáng tin?
- Nằm cùng ổ cứng với database
- Được tạo mỗi phút
+ Nằm ở máy khác và đã thử phục hồi thành công
- Có dung lượng lớn
> Rất nhiều công ty phát hiện file sao lưu bị rỗng đúng vào ngày cần tới nó.
