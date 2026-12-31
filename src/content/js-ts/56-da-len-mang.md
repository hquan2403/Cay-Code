@@unit da-len-mang | server | Dự án thực tế | Đưa tiệm sách lên mạng | shell
@@summary
Một chiếc máy vừa thuê, một tên miền, một ứng dụng trên kho code. Sáu bước để nó thành trang web chạy thật, an toàn và tự chăm sóc được mình. Kịch bản bạn viết xong dùng lại được cho dự án của chính bạn.
@@brief
- Khóa máy: người dùng riêng, chỉ nhận khóa SSH, tường lửa
- Database và ứng dụng chạy bằng tài khoản ít quyền
- nginx, tên miền và HTTPS
- Deploy bản mới bằng một lệnh, hỏng thì tự quay lại
- Sao lưu mỗi đêm và tự kiểm tra sức khỏe
@@goals
- Tự dựng trọn một máy chủ từ đầu tới cuối
- Viết kịch bản dài mà vẫn dễ đọc, chạy lại được
@@guide
- Bạn luôn bắt đầu ở laptop. Kịch bản của bước trước được giữ lại, bạn viết tiếp vào cuối.
- Bị khóa ngoài máy cũng không sao, sửa kịch bản rồi chạy lại từ đầu.
- Dán được kết quả cuối cùng vào một VPS Ubuntu 24.04 thật, chỉ cần đổi IP, tên miền và địa chỉ kho code.
@@project
Thuê một VPS và chạy kịch bản này với dự án của bạn. Sau đó thử thêm: giám sát từ ngoài bằng một dịch vụ uptime, và chuyển bản sao lưu lên kho lưu trữ đám mây.
@@docs
- Ubuntu Server: Security | https://documentation.ubuntu.com/server/how-to/security/
- systemd.exec: Sandboxing | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html
- The Twelve-Factor App | https://12factor.net/

@@lesson da-len-mang-1 | Bước 1: Khóa máy lại đã | medium | 15
@@theory
Việc đầu tiên trên máy mới không phải là cài app, mà là đóng những cánh cửa đang mở. Đây là ôn tập của hai bài Khóa SSH và Tường lửa, lần này bạn tự làm từ đầu.

Có một điểm mới. Tài khoản `deploy` không có mật khẩu, nên khi gõ `sudo` nó sẽ không biết trả lời gì. Cách thường gặp là cho phép nhóm này dùng `sudo` không hỏi mật khẩu:

```sh
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/deploy
chmod 440 /etc/sudoers.d/deploy
```

Sau bước này bạn sẽ làm mọi thứ bằng `deploy` và thêm `sudo` khi cần.
@@task
Từ laptop, chuẩn bị server `203.0.113.10` (hiện vào được bằng mật khẩu của `root`):

1. Tạo khóa ed25519 ở laptop
2. Tạo `deploy` trong nhóm `sudo`, vào được bằng khóa đó, dùng `sudo` không cần mật khẩu
3. Tắt đăng nhập bằng mật khẩu và đăng nhập root
4. Tường lửa bật, chỉ mở cổng `22`, `80`, `443`
5. Thoát ra, rồi SSH lại bằng `deploy`. Kịch bản kết thúc khi bạn đang ở server với tên `deploy`
@@starter
# ===== Bước 1: khóa máy =====
@@solution
# ===== Bước 1: khóa máy =====
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.10
ssh root@203.0.113.10

adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/deploy
chmod 440 /etc/sudoers.d/deploy

mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

sed -i 's/^PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl reload ssh

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
exit

ssh deploy@203.0.113.10
@@tests
test('Bước 1: deploy vào bằng khóa, có sudo', () => {
  expect(vps.login('deploy', { key: true })).toBe(true)
  expect(vps.user('deploy').groups).toContain('sudo')
  expect(vps.file('/etc/sudoers.d/deploy')).toMatch(/^deploy .*NOPASSWD/)
})
test('Bước 1: root và mật khẩu đều bị chặn', () => {
  expect(vps.login('root', { key: true })).toBe(false)
  vps.sh('adduser thu1')
  expect(vps.login('thu1', { password: true })).toBe(false)
})
test('Bước 1: tường lửa chỉ mở ba cổng', () => {
  expect(vps.firewall().on).toBe(true)
  expect(vps.firewall().allow.sort()).toEqual(['22', '443', '80'])
})
test('Bước 1: đang đứng ở server với tên deploy', () => {
  expect([shell.machine, shell.user]).toEqual(['vps', 'deploy'])
})
@@hints
- Mở cổng SSH trước khi bật tường lửa.
- exit ở server đưa bạn về laptop, dòng tiếp theo chạy ở laptop.
- Không SSH lại được thì gõ từng lệnh trong thẻ Terminal để xem câu báo lỗi: publickey là sai khóa hoặc sai quyền file, timed out là tường lửa.

@@lesson da-len-mang-2 | Bước 2: Phần mềm và database | medium | 13
@@theory
Từ đây bạn là `deploy`, nên lệnh nào đụng tới hệ thống phải có `sudo`.

Bẫy kinh điển: `sudo echo "x" > /etc/file` vẫn bị từ chối. `sudo` chỉ áp cho `echo`, còn dấu `>` do shell của **bạn** làm. Dùng `tee`:

```sh
echo "x" | sudo tee /etc/file > /dev/null
```

Tương tự với ống: `curl ... | sudo bash -`.

**Mật khẩu database** không nên nằm trong kịch bản mà bạn đưa lên Git. Sinh ngẫu nhiên ngay trên máy và ghi thẳng vào file cấu hình:

```sh
MK=$(openssl rand -hex 16)
sudo -u postgres psql -c "create user sach password '$MK'"
```

Không ai cần biết mật khẩu này, kể cả bạn. Cần thì mở file cấu hình ra đọc.
@@task
Viết tiếp vào cuối kịch bản:

1. Cài `git`, `nginx`, `postgresql` và Node 24
2. Sinh mật khẩu ngẫu nhiên, tạo tài khoản và database cùng tên `sach`
3. Tạo người dùng hệ thống `tiemsach` để chạy app
4. Tạo `/srv/tiem-sach/ban` và `/srv/tiem-sach/chung`
5. Ghi `/srv/tiem-sach/chung/.env` gồm `PORT=3000`, `HOST=127.0.0.1`, `DATABASE_URL`, thuộc về `tiemsach`, quyền `600`
@@solution
# ===== Bước 1: khóa máy =====
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.10
ssh root@203.0.113.10

adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/deploy
chmod 440 /etc/sudoers.d/deploy

mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

sed -i 's/^PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl reload ssh

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
exit

ssh deploy@203.0.113.10

# ===== Bước 2: phần mềm và database =====
sudo apt update
sudo apt install -y git nginx postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo bash -
sudo apt install -y nodejs

MK=$(openssl rand -hex 16)
sudo -u postgres psql -c "create user sach password '$MK'"
sudo -u postgres psql -c "create database sach owner sach"

sudo adduser --disabled-password --gecos "" tiemsach
sudo mkdir -p /srv/tiem-sach/ban /srv/tiem-sach/chung
sudo tee /srv/tiem-sach/chung/.env > /dev/null <<EOF
PORT=3000
HOST=127.0.0.1
DATABASE_URL=postgres://sach:$MK@localhost:5432/sach
EOF
sudo chown tiemsach:tiemsach /srv/tiem-sach/chung/.env
sudo chmod 600 /srv/tiem-sach/chung/.env
@@tests
const env = () => vps.file('/srv/tiem-sach/chung/.env') ?? ''
test('Bước 2: Node đủ mới, có nginx và PostgreSQL', () => {
  expect(Number(vps.sh('node -v').out.match(/\d+/)[0])).toBeGreaterThanOrEqual(22)
  expect([vps.has('nginx'), vps.has('postgresql'), vps.has('git')]).toEqual([true, true, true])
})
test('Bước 2: tài khoản trong .env vào được database', () => {
  expect(vps.db('sach')?.owner).toBe('sach')
  const url = env().match(/DATABASE_URL=(\S+)/)?.[1]
  expect(vps.sh(`psql ${url} -c "select 1"`).code).toBe(0)
})
test('Bước 2: mật khẩu đủ dài', () => {
  expect(env().match(/sach:([^@]+)@/)?.[1].length).toBeGreaterThanOrEqual(16)
})
test('Bước 2: .env chỉ tiemsach đọc được', () => {
  expect(vps.owner('/srv/tiem-sach/chung/.env')).toBe('tiemsach')
  expect(vps.mode('/srv/tiem-sach/chung/.env')).toBe('600')
})
@@hints
- Heredoc viết <<EOF không có nháy thì bash mới thay $MK bằng mật khẩu thật.
- Ghi vào /srv cần sudo tee, vì dấu > chạy bằng quyền của deploy.
- Biến MK chỉ sống trong phiên SSH hiện tại, nên tạo user và ghi .env phải ở cùng một phiên.

@@lesson da-len-mang-3 | Bước 3: Bản đầu tiên chạy nền | hard | 18
@@theory
Sắp xếp mỗi bản một thư mục như bài Deploy một lệnh, ngay từ bản đầu tiên:

```
/srv/tiem-sach/ban/<mã commit>
/srv/tiem-sach/hien-tai  →  bản đang chạy
/srv/tiem-sach/chung/.env
```

Mã nguồn thuộc về `deploy`, còn app chạy bằng `tiemsach`. App chỉ **đọc** được mã nguồn của chính nó, không sửa được. Nếu có lỗ hổng, kẻ tấn công cũng không cài cắm gì vào mã nguồn được.

systemd còn cho nhốt tiến trình chặt hơn, thêm vài dòng vào `[Service]`:

```ini
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
```

`ProtectSystem=strict` khiến cả ổ đĩa thành chỉ đọc với app. Nếu app cần ghi vào đâu thì khai báo `ReadWritePaths=`.
@@task
Viết tiếp:

1. Lấy mã nguồn vào `ban/<mã commit>`, thư mục `ban` thuộc về `deploy`, cài thư viện và build
2. Trỏ `hien-tai` vào bản đó, tạo bảng từ `db/schema.sql`
3. Dịch vụ `tiem-sach` chạy bằng `tiemsach`, tự bật lại, bật cùng máy, có `NoNewPrivileges=true` và `ProtectSystem=strict`
@@solution
# ===== Bước 1: khóa máy =====
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.10
ssh root@203.0.113.10

adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/deploy
chmod 440 /etc/sudoers.d/deploy

mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

sed -i 's/^PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl reload ssh

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
exit

ssh deploy@203.0.113.10

# ===== Bước 2: phần mềm và database =====
sudo apt update
sudo apt install -y git nginx postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo bash -
sudo apt install -y nodejs

MK=$(openssl rand -hex 16)
sudo -u postgres psql -c "create user sach password '$MK'"
sudo -u postgres psql -c "create database sach owner sach"

sudo adduser --disabled-password --gecos "" tiemsach
sudo mkdir -p /srv/tiem-sach/ban /srv/tiem-sach/chung
sudo tee /srv/tiem-sach/chung/.env > /dev/null <<EOF
PORT=3000
HOST=127.0.0.1
DATABASE_URL=postgres://sach:$MK@localhost:5432/sach
EOF
sudo chown tiemsach:tiemsach /srv/tiem-sach/chung/.env
sudo chmod 600 /srv/tiem-sach/chung/.env

# ===== Bước 3: bản đầu tiên =====
sudo chown deploy:deploy /srv/tiem-sach /srv/tiem-sach/ban
cd /srv/tiem-sach
git clone https://git.example/ban/tiem-sach.git ban/moi
MA=$(git -C ban/moi rev-parse --short HEAD)
mv ban/moi ban/$MA
npm ci --prefix ban/$MA
npm run build --prefix ban/$MA
ln -sfn /srv/tiem-sach/ban/$MA hien-tai
psql postgres://sach:$MK@localhost:5432/sach -f hien-tai/db/schema.sql

sudo tee /etc/systemd/system/tiem-sach.service > /dev/null <<'EOF'
[Unit]
Description=Tiệm sách
After=network.target postgresql.service

[Service]
User=tiemsach
WorkingDirectory=/srv/tiem-sach/hien-tai
EnvironmentFile=/srv/tiem-sach/chung/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now tiem-sach
@@tests
const goc = '/srv/tiem-sach'
const goi = (p) => vps.sh('curl -fsS http://127.0.0.1:3000' + p)
test('Bước 3: hien-tai trỏ vào thư mục theo mã commit', () => {
  expect(vps.link(goc + '/hien-tai')).toMatch(/ban\/3f9a1c2$/)
  expect(vps.exists(goc + '/hien-tai/dist/index.html')).toBe(true)
})
test('Bước 3: API đọc được sách trong database', () => {
  expect(JSON.parse(goi('/api/sach').out || '[]')).toHaveLength(3)
})
test('Bước 3: app chạy bằng tiemsach và không sửa được mã nguồn', () => {
  expect(vps.service('tiem-sach')?.user).toBe('tiemsach')
  expect(vps.sh(`echo x >> ${goc}/hien-tai/server.js`, 'tiemsach').code).not.toBe(0)
})
test('Bước 3: có hai lớp bảo vệ của systemd', () => {
  expect(vps.unit('tiem-sach', 'NoNewPrivileges')).toBe('true')
  expect(vps.unit('tiem-sach', 'ProtectSystem')).toBe('strict')
})
test('Bước 3: sống qua lỗi và qua khởi động lại', () => {
  vps.kill('tiem-sach')
  expect(goi('/api/health').code).toBe(0)
  vps.reboot()
  expect(goi('/api/health').code).toBe(0)
})
@@hints
- sudo chown deploy:deploy /srv/tiem-sach /srv/tiem-sach/ban để deploy tự clone, không cần sudo git.
- Đừng clone bằng sudo rồi lại dùng git bằng deploy: git sẽ báo dubious ownership.
- WorkingDirectory trỏ vào hien-tai, không trỏ vào một mã commit cụ thể.

@@lesson da-len-mang-4 | Bước 4: Mở cửa đón khách | medium | 14
@@theory
Web tĩnh lần này không chép ra `/var/www` nữa. nginx đọc thẳng từ `hien-tai/dist`, nên đổi liên kết là cả giao diện lẫn API cùng sang bản mới, không có khoảnh khắc lệch nhau.

Muốn vậy, nginx (người dùng `www-data`) phải đi vào được từng thư mục trên đường: `/srv`, `/srv/tiem-sach`, `ban`... Các thư mục này đang là `755` nên không sao, còn `.env` có quyền `600` thì vẫn kín.

Tiện tay thêm khối bắt mọi tên miền lạ:

```nginx
server {
    listen 80 default_server;
    return 444;
}
```

`444` là mã riêng của nginx: ngắt kết nối, không trả lời gì. Robot quét web sẽ bỏ đi nhanh hơn.
@@task
Viết tiếp:

1. Cấu hình nginx cho `tiemsach.example` và `www.tiemsach.example`: file tĩnh từ `/srv/tiem-sach/hien-tai/dist`, `/api/` chuyển tới Node kèm đủ ba header
2. File trong `/assets/` được giữ một năm: `public, max-age=31536000, immutable`
3. Bỏ trang mặc định, kiểm tra cấu hình rồi nạp lại nginx
4. Lấy chứng chỉ cho cả hai tên bằng `certbot`
@@solution
# ===== Bước 1: khóa máy =====
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.10
ssh root@203.0.113.10

adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/deploy
chmod 440 /etc/sudoers.d/deploy

mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

sed -i 's/^PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl reload ssh

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
exit

ssh deploy@203.0.113.10

# ===== Bước 2: phần mềm và database =====
sudo apt update
sudo apt install -y git nginx postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo bash -
sudo apt install -y nodejs

MK=$(openssl rand -hex 16)
sudo -u postgres psql -c "create user sach password '$MK'"
sudo -u postgres psql -c "create database sach owner sach"

sudo adduser --disabled-password --gecos "" tiemsach
sudo mkdir -p /srv/tiem-sach/ban /srv/tiem-sach/chung
sudo tee /srv/tiem-sach/chung/.env > /dev/null <<EOF
PORT=3000
HOST=127.0.0.1
DATABASE_URL=postgres://sach:$MK@localhost:5432/sach
EOF
sudo chown tiemsach:tiemsach /srv/tiem-sach/chung/.env
sudo chmod 600 /srv/tiem-sach/chung/.env

# ===== Bước 3: bản đầu tiên =====
sudo chown deploy:deploy /srv/tiem-sach /srv/tiem-sach/ban
cd /srv/tiem-sach
git clone https://git.example/ban/tiem-sach.git ban/moi
MA=$(git -C ban/moi rev-parse --short HEAD)
mv ban/moi ban/$MA
npm ci --prefix ban/$MA
npm run build --prefix ban/$MA
ln -sfn /srv/tiem-sach/ban/$MA hien-tai
psql postgres://sach:$MK@localhost:5432/sach -f hien-tai/db/schema.sql

sudo tee /etc/systemd/system/tiem-sach.service > /dev/null <<'EOF'
[Unit]
Description=Tiệm sách
After=network.target postgresql.service

[Service]
User=tiemsach
WorkingDirectory=/srv/tiem-sach/hien-tai
EnvironmentFile=/srv/tiem-sach/chung/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now tiem-sach

# ===== Bước 4: nginx và HTTPS =====
sudo tee /etc/nginx/sites-available/tiem-sach > /dev/null <<'EOF'
server {
    listen 80;
    server_name tiemsach.example www.tiemsach.example;

    root /srv/tiem-sach/hien-tai/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF
sudo ln -s /etc/nginx/sites-available/tiem-sach /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d tiemsach.example -d www.tiemsach.example \
  --agree-tos --no-eff-email --email ban@tiemsach.example
@@tests
const web = (p) => curl('https://tiemsach.example' + p)
test('Bước 4: trang chủ, trang con và API chạy qua HTTPS', () => {
  expect(web('/').body).toContain('Tiệm sách')
  expect(web('/sach/12').body).toContain('<div id="root">')
  expect(web('/api/sach').json).toHaveLength(3)
})
test('Bước 4: Node nhận đúng IP và giao thức', () => {
  expect(web('/api/toi').json).toEqual({ ip: '198.51.100.7', host: 'tiemsach.example', proto: 'https' })
})
test('Bước 4: assets được giữ một năm', () => {
  expect(web('/assets/index-100.js').headers['cache-control']).toBe('public, max-age=31536000, immutable')
})
test('Bước 4: HTTP chuyển sang HTTPS, tên có www cũng có chứng chỉ', () => {
  expect(curl('http://tiemsach.example/').headers.location).toMatch(/^https:/)
  expect(curl('https://www.tiemsach.example/').error).toBeUndefined()
})
@@hints
- Dùng sudo tee với <<'EOF' có nháy, vì trong file có $uri và $host.
- Chạy nginx -t bằng sudo.
- Cổng 80 và 443 đã mở từ bước 1 nên certbot gọi vào được.

@@lesson da-len-mang-5 | Bước 5: Một lệnh cho mọi lần sau | hard | 18
@@theory
Lần đầu bạn làm từng bước bằng tay. Từ lần thứ hai trở đi, máy làm.

Kịch bản này do `deploy` chạy. Phần lớn việc không cần `sudo`, chỉ có khởi động lại dịch vụ là cần.

Vì mỗi lần deploy đẻ thêm một thư mục, ổ đĩa sẽ đầy dần. Giữ **ba bản gần nhất** là đủ. Có nhiều cách, cách dưới đây dựa vào ngày sửa đổi:

```sh
ls -1t ban | tail -n +4
```

`-t` xếp mới nhất lên đầu, `tail -n +4` in từ dòng thứ tư trở đi. Trong bài này bạn chưa cần dọn, cứ để dành cho phần làm thêm.

Hãy nhớ hai điều của bài trước: chuẩn bị xong hết rồi mới đổi liên kết, và đặt lệnh có thể hỏng vào trong `if`.
@@task
Viết `/srv/tiem-sach/deploy.sh`, chạy được bằng tài khoản `deploy`:

1. Tải bản mới nhất vào `ban/<mã commit>`, cài thư viện, build
2. Đổi `hien-tai`, khởi động lại dịch vụ bằng `sudo`
3. Kiểm tra `/api/health`. Hỏng thì quay về bản cũ, khởi động lại, kết thúc bằng mã lỗi
4. Cho file quyền chạy

Bạn chưa cần chạy nó. Bài chấm sẽ đẩy một bản tốt, rồi một bản hỏng, và gọi kịch bản của bạn.
@@solution
# ===== Bước 1: khóa máy =====
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.10
ssh root@203.0.113.10

adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/deploy
chmod 440 /etc/sudoers.d/deploy

mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

sed -i 's/^PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl reload ssh

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
exit

ssh deploy@203.0.113.10

# ===== Bước 2: phần mềm và database =====
sudo apt update
sudo apt install -y git nginx postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo bash -
sudo apt install -y nodejs

MK=$(openssl rand -hex 16)
sudo -u postgres psql -c "create user sach password '$MK'"
sudo -u postgres psql -c "create database sach owner sach"

sudo adduser --disabled-password --gecos "" tiemsach
sudo mkdir -p /srv/tiem-sach/ban /srv/tiem-sach/chung
sudo tee /srv/tiem-sach/chung/.env > /dev/null <<EOF
PORT=3000
HOST=127.0.0.1
DATABASE_URL=postgres://sach:$MK@localhost:5432/sach
EOF
sudo chown tiemsach:tiemsach /srv/tiem-sach/chung/.env
sudo chmod 600 /srv/tiem-sach/chung/.env

# ===== Bước 3: bản đầu tiên =====
sudo chown deploy:deploy /srv/tiem-sach /srv/tiem-sach/ban
cd /srv/tiem-sach
git clone https://git.example/ban/tiem-sach.git ban/moi
MA=$(git -C ban/moi rev-parse --short HEAD)
mv ban/moi ban/$MA
npm ci --prefix ban/$MA
npm run build --prefix ban/$MA
ln -sfn /srv/tiem-sach/ban/$MA hien-tai
psql postgres://sach:$MK@localhost:5432/sach -f hien-tai/db/schema.sql

sudo tee /etc/systemd/system/tiem-sach.service > /dev/null <<'EOF'
[Unit]
Description=Tiệm sách
After=network.target postgresql.service

[Service]
User=tiemsach
WorkingDirectory=/srv/tiem-sach/hien-tai
EnvironmentFile=/srv/tiem-sach/chung/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now tiem-sach

# ===== Bước 4: nginx và HTTPS =====
sudo tee /etc/nginx/sites-available/tiem-sach > /dev/null <<'EOF'
server {
    listen 80;
    server_name tiemsach.example www.tiemsach.example;

    root /srv/tiem-sach/hien-tai/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF
sudo ln -s /etc/nginx/sites-available/tiem-sach /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d tiemsach.example -d www.tiemsach.example \
  --agree-tos --no-eff-email --email ban@tiemsach.example

# ===== Bước 5: kịch bản deploy =====
cat > /srv/tiem-sach/deploy.sh <<'EOF'
#!/bin/bash
set -euo pipefail

GOC=/srv/tiem-sach
CU=$(readlink -f $GOC/hien-tai)

rm -rf $GOC/ban/moi
git clone --depth 1 https://git.example/ban/tiem-sach.git $GOC/ban/moi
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

ln -sfn $MOI $GOC/hien-tai

if sudo systemctl restart tiem-sach && curl -fsS --retry 10 --retry-connrefused --retry-delay 1 http://127.0.0.1:3000/api/health; then
  echo "Đã lên bản $MA"
else
  echo "Bản $MA hỏng, quay lại bản cũ" >&2
  ln -sfn $CU $GOC/hien-tai
  sudo systemctl restart tiem-sach
  exit 1
fi
EOF
chmod +x /srv/tiem-sach/deploy.sh
@@tests
const lenBan = () => vps.sh('/srv/tiem-sach/deploy.sh', 'deploy')
const dangChay = () => curl('https://tiemsach.example/api/health').json?.version
test('Bước 5: chạy khi chưa có gì mới thì không làm hỏng gì', () => {
  expect(lenBan().code).toBe(0)
  expect(dangChay()).toBe('1.0.0')
})
test('Bước 5: có bản mới thì cả API và giao diện cùng đổi', () => {
  world.push('1.1.0')
  expect(lenBan().code).toBe(0)
  expect(dangChay()).toBe('1.1.0')
  expect(curl('https://tiemsach.example/').body).toContain('index-110.js')
})
test('Bước 5: bản hỏng thì tự quay về', () => {
  world.push('1.2.0', true)
  expect(lenBan().code).not.toBe(0)
  expect(dangChay()).toBe('1.1.0')
  expect(curl('https://tiemsach.example/').body).toContain('index-110.js')
})
@@hints
- Thư mục /srv/tiem-sach và ban đều thuộc deploy nên không cần sudo cho git, npm và ln.
- Trong kịch bản chỉ có systemctl là cần sudo.
- Trường hợp không có gì mới: nếu mã commit trùng bản đang chạy thì thoát sớm, đừng xóa thư mục đang dùng.

@@lesson da-len-mang-6 | Bước 6: Ngủ ngon | medium | 14
@@theory
Trang đã chạy. Phần còn lại là để nó tự chăm sóc mình khi bạn ngủ.

**Sao lưu** lúc 3 giờ sáng, giữ 7 ngày, chép sang máy khác.

**Kiểm tra sức khỏe** mỗi năm phút. `systemd` chỉ bật lại khi tiến trình *chết*. Có lúc tiến trình còn sống nhưng treo, không trả lời ai. Một dòng cron nhỏ lo chuyện đó:

```sh
curl -fsS --max-time 5 http://127.0.0.1:3000/api/health > /dev/null || systemctl restart tiem-sach
```

`||` nghĩa là lệnh trước hỏng thì chạy lệnh sau. Trong cron, `*/5 * * * *` là mỗi năm phút.

**Bản vá bảo mật** tự cài bằng gói `unattended-upgrades`.

Đặt những việc này vào lịch của `root` (`sudo crontab -`) vì chúng cần quyền hệ thống.
@@task
Có thêm máy `kho` ở `203.0.113.50`, root của server đã SSH sang được. Viết tiếp:

1. `/usr/local/bin/sao-luu.sh`: xuất database `sach` ra `/var/backups/sach-<năm-tháng-ngày>.sql.gz`, chép sang `root@203.0.113.50:/srv/sao-luu/`, xóa bản cũ hơn 7 ngày
2. `/usr/local/bin/kiem-tra.sh`: `/api/health` không trả lời tốt thì khởi động lại `tiem-sach`
3. Lịch của `root`: sao lưu lúc 3 giờ sáng, kiểm tra mỗi 5 phút
4. Cài `unattended-upgrades`
@@setup
::may kho 203.0.113.50
ssh root@203.0.113.50
mkdir -p /srv/sao-luu
exit
ssh root@203.0.113.10
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.50
mkdir -p /var/backups
touch -d '20 days ago' /var/backups/sach-2026-12-11.sql.gz
exit
@@solution
# ===== Bước 1: khóa máy =====
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.10
ssh root@203.0.113.10

adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/deploy
chmod 440 /etc/sudoers.d/deploy

mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

sed -i 's/^PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl reload ssh

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
exit

ssh deploy@203.0.113.10

# ===== Bước 2: phần mềm và database =====
sudo apt update
sudo apt install -y git nginx postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo bash -
sudo apt install -y nodejs

MK=$(openssl rand -hex 16)
sudo -u postgres psql -c "create user sach password '$MK'"
sudo -u postgres psql -c "create database sach owner sach"

sudo adduser --disabled-password --gecos "" tiemsach
sudo mkdir -p /srv/tiem-sach/ban /srv/tiem-sach/chung
sudo tee /srv/tiem-sach/chung/.env > /dev/null <<EOF
PORT=3000
HOST=127.0.0.1
DATABASE_URL=postgres://sach:$MK@localhost:5432/sach
EOF
sudo chown tiemsach:tiemsach /srv/tiem-sach/chung/.env
sudo chmod 600 /srv/tiem-sach/chung/.env

# ===== Bước 3: bản đầu tiên =====
sudo chown deploy:deploy /srv/tiem-sach /srv/tiem-sach/ban
cd /srv/tiem-sach
git clone https://git.example/ban/tiem-sach.git ban/moi
MA=$(git -C ban/moi rev-parse --short HEAD)
mv ban/moi ban/$MA
npm ci --prefix ban/$MA
npm run build --prefix ban/$MA
ln -sfn /srv/tiem-sach/ban/$MA hien-tai
psql postgres://sach:$MK@localhost:5432/sach -f hien-tai/db/schema.sql

sudo tee /etc/systemd/system/tiem-sach.service > /dev/null <<'EOF'
[Unit]
Description=Tiệm sách
After=network.target postgresql.service

[Service]
User=tiemsach
WorkingDirectory=/srv/tiem-sach/hien-tai
EnvironmentFile=/srv/tiem-sach/chung/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now tiem-sach

# ===== Bước 4: nginx và HTTPS =====
sudo tee /etc/nginx/sites-available/tiem-sach > /dev/null <<'EOF'
server {
    listen 80;
    server_name tiemsach.example www.tiemsach.example;

    root /srv/tiem-sach/hien-tai/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host              $host;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF
sudo ln -s /etc/nginx/sites-available/tiem-sach /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d tiemsach.example -d www.tiemsach.example \
  --agree-tos --no-eff-email --email ban@tiemsach.example

# ===== Bước 5: kịch bản deploy =====
cat > /srv/tiem-sach/deploy.sh <<'EOF'
#!/bin/bash
set -euo pipefail

GOC=/srv/tiem-sach
CU=$(readlink -f $GOC/hien-tai)

rm -rf $GOC/ban/moi
git clone --depth 1 https://git.example/ban/tiem-sach.git $GOC/ban/moi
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

ln -sfn $MOI $GOC/hien-tai

if sudo systemctl restart tiem-sach && curl -fsS --retry 10 --retry-connrefused --retry-delay 1 http://127.0.0.1:3000/api/health; then
  echo "Đã lên bản $MA"
else
  echo "Bản $MA hỏng, quay lại bản cũ" >&2
  ln -sfn $CU $GOC/hien-tai
  sudo systemctl restart tiem-sach
  exit 1
fi
EOF
chmod +x /srv/tiem-sach/deploy.sh

# ===== Bước 6: tự chăm sóc =====
sudo tee /usr/local/bin/sao-luu.sh > /dev/null <<'EOF'
#!/bin/bash
set -euo pipefail
FILE=/var/backups/sach-$(date +%F).sql.gz
sudo -u postgres pg_dump sach | gzip > $FILE
scp $FILE root@203.0.113.50:/srv/sao-luu/
find /var/backups -name 'sach-*' -mtime +7 -delete
EOF

sudo tee /usr/local/bin/kiem-tra.sh > /dev/null <<'EOF'
#!/bin/bash
curl -fsS --max-time 5 http://127.0.0.1:3000/api/health > /dev/null || systemctl restart tiem-sach
EOF
sudo chmod +x /usr/local/bin/sao-luu.sh /usr/local/bin/kiem-tra.sh

(sudo crontab -l 2>/dev/null
 echo "0 3 * * * /usr/local/bin/sao-luu.sh"
 echo "*/5 * * * * /usr/local/bin/kiem-tra.sh") | sudo crontab -

sudo apt install -y unattended-upgrades
@@tests
test('Bước 6: sao lưu ra file hôm nay, chép sang kho, dọn bản cũ', () => {
  expect(vps.sh('/usr/local/bin/sao-luu.sh').code).toBe(0)
  expect(vps.file('/var/backups/sach-2026-12-31.sql.gz')).toMatch(/ROWS 3/)
  expect(machine('kho').exists('/srv/sao-luu/sach-2026-12-31.sql.gz')).toBe(true)
  expect(vps.exists('/var/backups/sach-2026-12-11.sql.gz')).toBe(false)
})
test('Bước 6: app dừng thì kiem-tra.sh bật lại', () => {
  vps.sh('systemctl stop tiem-sach')
  expect(curl('https://tiemsach.example/api/health').status).toBe(502)
  vps.sh('/usr/local/bin/kiem-tra.sh')
  expect(curl('https://tiemsach.example/api/health').status).toBe(200)
})
test('Bước 6: lịch của root có đủ hai việc', () => {
  const lich = vps.cron().filter((c) => c.user === 'root')
  expect(lich.find((c) => c.cmd.includes('sao-luu.sh'))?.when).toBe('0 3 * * *')
  expect(lich.find((c) => c.cmd.includes('kiem-tra.sh'))?.when).toBe('*/5 * * * *')
})
test('Bước 6: tự cài bản vá bảo mật', () => {
  expect(vps.has('unattended-upgrades')).toBe(true)
})
@@hints
- Lịch của root phải đặt bằng sudo crontab -, còn crontab - trần là lịch của deploy.
- kiem-tra.sh chạy bằng root nên bên trong không cần sudo.
- Dấu || nối hai lệnh: lệnh trước thất bại thì lệnh sau mới chạy.
