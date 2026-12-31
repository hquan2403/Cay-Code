@@unit sv-3 | server | Đưa lên mạng | Sống được trên máy Linux | shell
@@summary
Server của bạn gần như chắc chắn chạy Linux và không có màn hình. Bạn chỉ có một cửa sổ dòng lệnh. Chương này đủ để bạn đi lại, đọc log, phân quyền và khóa cửa một chiếc máy vừa thuê.
@@goals
- Đi lại, tạo, chép, dời file bằng dòng lệnh
- Nối lệnh bằng ống để đọc log
- Hiểu người dùng và quyền, đăng nhập bằng khóa SSH, bật tường lửa
@@guide
- Máy ở đây là máy giả lập, gõ sai không hỏng gì. Mỗi lần bấm Chạy, máy trở lại như mới rồi chạy cả kịch bản từ đầu.
- Mở thẻ Terminal để gõ thử từng lệnh trước, ưng rồi mới chép vào kịch bản.
- Dấu nhắc luôn cho biết bạn là ai, đang ở máy nào: an@laptop khác hẳn root@vps.
@@project
Thuê một VPS rẻ nhất trong một tháng, làm lại đúng các bước của chương trên máy thật. Hoặc chạy docker run -it ubuntu:24.04 bash để tập miễn phí.
@@docs
- Ubuntu: Command line for beginners | https://ubuntu.com/tutorials/command-line-for-beginners
- Ubuntu Server: OpenSSH server | https://documentation.ubuntu.com/server/how-to/security/openssh-server/
- Ubuntu Server: Firewall | https://documentation.ubuntu.com/server/how-to/security/firewalls/

@@lesson sv-di-lai | Đi lại trong máy | easy | 10
@@theory
Bạn vừa SSH vào server. Không có thư mục để bấm, nên việc đầu tiên là học cách nhìn quanh:

```sh
pwd              # đang đứng ở đâu
ls -la           # có gì ở đây, kể cả file ẩn
cd /var/www      # đi tới
cat app.conf     # đọc file
```

Mọi thứ nằm trong **một cây duy nhất**, gốc là `/`. Vài chỗ bạn sẽ ghé hằng ngày:

| Thư mục | Chứa gì |
| --- | --- |
| `/etc` | cấu hình của mọi thứ |
| `/var/log` | log |
| `/var/www` | web tĩnh |
| `/srv` | ứng dụng của bạn |
| `/home/an` | nhà của người dùng `an`, viết tắt là `~` |

Các lệnh thay đổi file:

```sh
mkdir -p /srv/web/log    # tạo cả thư mục cha nếu thiếu
cp -r cu moi             # chép, -r cho thư mục
mv ten-cu ten-moi        # dời, cũng là đổi tên
rm file.txt              # xóa hẳn, không có thùng rác
```

Không mở được trình soạn thảo thì ghi file bằng **heredoc**: mọi dòng tới chữ `EOF` sẽ vào file.

```sh
cat > ghi-chu.txt <<'EOF'
Dòng một
Dòng hai
EOF
```

`>` ghi đè, `>>` nối thêm vào cuối. Nhầm hai dấu này là mất file như chơi.
@@task
Bạn đang ở trên server với quyền root. Người trước để lại một mớ lộn xộn trong `/root/linh-tinh`. Hãy dọn:

1. Tạo `/srv/tiem-sach/cau-hinh` và `/srv/tiem-sach/log`
2. Dời `app.conf` sang `/srv/tiem-sach/cau-hinh/`
3. Chép `logo.txt` sang `/srv/tiem-sach/`, giữ lại bản gốc
4. Thêm dòng `che_do=that` vào **cuối** `app.conf` ở chỗ mới, không làm mất các dòng cũ
5. Xóa file `nhap.tmp`
@@setup
ssh root@203.0.113.10
mkdir -p /root/linh-tinh
cd /root/linh-tinh
printf 'cong=3000\nten=tiem-sach\n' > app.conf
echo '== TIỆM SÁCH ==' > logo.txt
echo 'xóa đi' > nhap.tmp
cd
@@starter
# Nhìn quanh trước đã
pwd
ls -la /root/linh-tinh
cat /root/linh-tinh/app.conf

# Dọn từ đây
@@solution
# Nhìn quanh trước đã
pwd
ls -la /root/linh-tinh
cat /root/linh-tinh/app.conf

# Dọn từ đây
mkdir -p /srv/tiem-sach/cau-hinh /srv/tiem-sach/log
cd /root/linh-tinh
mv app.conf /srv/tiem-sach/cau-hinh/
cp logo.txt /srv/tiem-sach/
echo 'che_do=that' >> /srv/tiem-sach/cau-hinh/app.conf
rm nhap.tmp

ls -la /srv/tiem-sach
@@tests
test('Có đủ hai thư mục', () => {
  expect(vps.exists('/srv/tiem-sach/cau-hinh')).toBe(true)
  expect(vps.exists('/srv/tiem-sach/log')).toBe(true)
})
test('app.conf đã dời đi chứ không phải chép', () => {
  expect(vps.exists('/srv/tiem-sach/cau-hinh/app.conf')).toBe(true)
  expect(vps.exists('/root/linh-tinh/app.conf')).toBe(false)
})
test('logo.txt có ở cả hai nơi', () => {
  expect(vps.exists('/srv/tiem-sach/logo.txt')).toBe(true)
  expect(vps.exists('/root/linh-tinh/logo.txt')).toBe(true)
})
test('Dòng mới nằm cuối, dòng cũ còn nguyên', () => {
  expect(vps.file('/srv/tiem-sach/cau-hinh/app.conf').trim()).toBe('cong=3000\nten=tiem-sach\nche_do=that')
})
test('nhap.tmp đã bị xóa', () => {
  expect(vps.exists('/root/linh-tinh/nhap.tmp')).toBe(false)
})
@@hints
- mkdir -p nhận nhiều đường dẫn cùng lúc.
- Dấu nối thêm là hai dấu lớn hơn. Một dấu là xóa sạch nội dung cũ.
- echo 'che_do=that' >> /srv/tiem-sach/cau-hinh/app.conf

@@lesson sv-loc-log | Moi câu trả lời từ log | medium | 14
@@theory
Trang web chậm lúc 3 giờ sáng. Không có biểu đồ nào cả, chỉ có một file log. Linux cho bạn các lệnh nhỏ, mỗi lệnh làm một việc, và dấu `|` (ống) để **đưa kết quả của lệnh trước vào lệnh sau**.

Một dòng access log của nginx:

```
203.0.113.77 - - "GET /api/sach HTTP/1.1" 200
```

| Lệnh | Việc |
| --- | --- |
| `grep ' 500$' f` | giữ dòng khớp mẫu, `-v` là giữ dòng **không** khớp |
| `awk '{print $1}'` | lấy cột thứ nhất |
| `sort` | xếp thứ tự, `-n` theo số, `-r` đảo ngược |
| `uniq -c` | gộp các dòng **liền nhau** giống nhau và đếm |
| `wc -l` | đếm dòng |
| `head -3` / `tail -3` | ba dòng đầu / cuối |

Ghép lại thành câu hỏi kinh điển "ai gọi nhiều nhất?":

```sh
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -3
```

Vì sao có hai lần `sort`? Lần đầu để các dòng giống nhau **đứng cạnh nhau** cho `uniq` đếm. Lần sau xếp theo số đếm.

Muốn giữ kết quả thì ghi ra file bằng `>`. Còn `tail -f access.log` sẽ đứng đó in ra từng dòng mới, rất hay dùng khi vừa deploy xong.
@@task
Log nằm ở `/var/log/nginx/access.log`. Trả lời ba câu, mỗi câu ghi ra một file:

1. `/root/loi.txt`: **số** request trả về `500` (chỉ một con số)
2. `/root/ip.txt`: **ba** IP gọi nhiều nhất, mỗi dòng gồm số lần và IP, nhiều nhất đứng trước
3. `/root/duong-dan-loi.txt`: các đường dẫn bị `500`, **không trùng nhau**
@@setup
ssh root@203.0.113.10
apt update && apt install -y nginx
cat > /var/log/nginx/access.log <<'EOF'
203.0.113.77 - - "GET / HTTP/1.1" 200
198.51.100.23 - - "GET /api/sach HTTP/1.1" 200
203.0.113.77 - - "GET /api/sach HTTP/1.1" 200
203.0.113.77 - - "GET /api/don HTTP/1.1" 500
192.0.2.15 - - "GET / HTTP/1.1" 200
203.0.113.77 - - "GET /api/don HTTP/1.1" 500
198.51.100.23 - - "POST /api/don HTTP/1.1" 500
203.0.113.77 - - "GET /sach/500 HTTP/1.1" 200
192.0.2.44 - - "GET /robots.txt HTTP/1.1" 404
198.51.100.23 - - "GET / HTTP/1.1" 304
192.0.2.15 - - "GET /api/bao-cao HTTP/1.1" 500
203.0.113.77 - - "GET /logo.svg HTTP/1.1" 200
198.51.100.23 - - "GET /sach/500 HTTP/1.1" 200
192.0.2.15 - - "GET /api/sach HTTP/1.1" 200
EOF
@@starter
cd /var/log/nginx
head -3 access.log

# 1. Bao nhiêu request bị 500?

# 2. Ba IP gọi nhiều nhất

# 3. Đường dẫn nào bị 500?
@@solution
cd /var/log/nginx
head -3 access.log

# 1. Bao nhiêu request bị 500?
grep ' 500$' access.log | wc -l > /root/loi.txt

# 2. Ba IP gọi nhiều nhất
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -3 > /root/ip.txt

# 3. Đường dẫn nào bị 500?
grep ' 500$' access.log | awk '{print $5}' | sort | uniq > /root/duong-dan-loi.txt

cat /root/loi.txt /root/ip.txt /root/duong-dan-loi.txt
@@tests
const dong = (f) => (vps.file(f) ?? '').trim().split('\n').map((x) => x.trim())
test('Đếm đúng số request 500', () => {
  expect(dong('/root/loi.txt')).toEqual(['4'])
})
test('Ba IP gọi nhiều nhất, nhiều đứng trước', () => {
  expect(dong('/root/ip.txt').map((x) => x.replace(/\s+/, ' '))).toEqual(['6 203.0.113.77', '4 198.51.100.23', '3 192.0.2.15'])
})
test('Đường dẫn bị lỗi, mỗi cái một lần', () => {
  expect(dong('/root/duong-dan-loi.txt').sort()).toEqual(['/api/bao-cao', '/api/don'])
})
test('Log gốc vẫn còn nguyên', () => {
  expect(dong('/var/log/nginx/access.log')).toHaveLength(14)
})
@@hints
- Có trang sách tên là /sach/500. Mẫu ' 500$' chỉ khớp số 500 ở cuối dòng.
- Đếm theo cột từ 1, cách nhau bằng dấu cách: IP là cột 1, đường dẫn là cột 5.
- uniq chỉ gộp dòng liền nhau nên luôn cần sort đứng trước.

@@lesson sv-quyen | Ai được đụng vào file nào | medium | 14
@@theory
Chạy ứng dụng bằng `root` thì tiện, cho tới ngày ứng dụng có lỗ hổng: kẻ tấn công được luôn cả máy. Quy tắc: **mỗi ứng dụng một người dùng riêng, chỉ có đúng quyền nó cần**.

`ls -l` cho thấy quyền của từng file:

```
-rw-r-----  tiemsach  www-data   84  .env
 └┬┘└┬┘└┬┘  chủ       nhóm
 chủ nhóm người khác
```

`r` đọc = 4, `w` ghi = 2, `x` chạy = 1. Cộng lại thành một chữ số cho mỗi phần:

| Số | Nghĩa | Hợp với |
| --- | --- | --- |
| `600` | chỉ chủ đọc và ghi | `.env`, khóa riêng |
| `644` | chủ ghi, mọi người đọc | file web |
| `755` | chủ ghi, mọi người đọc và vào | thư mục, kịch bản |
| `777` | ai cũng làm được mọi thứ | không dùng |

Với **thư mục**, `x` nghĩa là được đi vào. File `644` nằm trong thư mục `700` thì người khác vẫn không đọc được.

```sh
adduser --disabled-password --gecos "" tiemsach   # tài khoản không có mật khẩu
chown -R tiemsach:tiemsach /srv/app                # đổi chủ cả thư mục
chmod 600 /srv/app/.env
sudo -u tiemsach cat /srv/app/.env                 # thử bằng chính người đó
```

Khi gặp `Permission denied`, đừng vội `chmod 777`. Hãy hỏi: tiến trình chạy bằng ai, file thuộc về ai?
@@task
Trong `/srv/tiem-sach` có `server.js`, `.env` và thư mục `anh`, tất cả đang thuộc `root` và mở toang.

1. Tạo người dùng `tiemsach`, không có mật khẩu
2. Giao cả `/srv/tiem-sach` cho người dùng và nhóm `tiemsach`
3. `.env`: chỉ chủ đọc và ghi được
4. `server.js`: chủ ghi, mọi người đọc
5. Thư mục `anh`: chủ ghi được, mọi người vào và đọc được
@@setup
ssh root@203.0.113.10
mkdir -p /srv/tiem-sach/anh
cd /srv/tiem-sach
echo "console.log('Tiệm sách')" > server.js
echo 'DATABASE_URL=postgres://sach:rat-bi-mat@localhost:5432/sach' > .env
echo 'ảnh bìa' > anh/bia.txt
chmod 777 server.js .env anh
@@starter
ls -la /srv/tiem-sach
@@solution
ls -la /srv/tiem-sach

adduser --disabled-password --gecos "" tiemsach
chown -R tiemsach:tiemsach /srv/tiem-sach

chmod 600 /srv/tiem-sach/.env
chmod 644 /srv/tiem-sach/server.js
chmod 755 /srv/tiem-sach/anh

# Thử lại bằng chính người dùng đó
sudo -u tiemsach cat /srv/tiem-sach/.env
ls -la /srv/tiem-sach
@@tests
const d = '/srv/tiem-sach'
test('Có người dùng tiemsach, không đăng nhập bằng mật khẩu được', () => {
  expect(vps.user('tiemsach')).toBeDefined()
  expect(vps.login('tiemsach', { password: true })).toBe(false)
})
test('Mọi thứ thuộc về tiemsach', () => {
  for (const f of ['', '/server.js', '/.env', '/anh', '/anh/bia.txt']) expect(vps.owner(d + f)).toBe('tiemsach')
})
test('.env là 600', () => {
  expect(vps.mode(d + '/.env')).toBe('600')
})
test('server.js là 644, anh là 755', () => {
  expect([vps.mode(d + '/server.js'), vps.mode(d + '/anh')]).toEqual(['644', '755'])
})
test('Người dùng khác không đọc được mật khẩu database', () => {
  vps.sh('adduser --disabled-password khach')
  expect(vps.sh(`cat ${d}/.env`, 'khach').code).not.toBe(0)
  expect(vps.sh(`cat ${d}/.env`, 'tiemsach').code).toBe(0)
})
@@hints
- chown nhận dạng chủ:nhóm, thêm -R để áp cho mọi thứ bên trong.
- Đừng chmod -R 755 cả thư mục, .env cũng sẽ bị mở ra.
- Thư mục cần quyền x thì người khác mới đi vào được, nên là 755 chứ không phải 644.

@@lesson sv-khoa-ssh | Vào nhà bằng chìa, không bằng mật khẩu | medium | 16
@@theory
Máy chủ vừa có địa chỉ công khai là vài phút sau đã có robot dò mật khẩu của `root`. Cách chặn tận gốc: **không nhận mật khẩu nữa, chỉ nhận khóa**.

Khóa SSH là một cặp file:

- `id_ed25519`: **khóa riêng**, nằm yên trên laptop, không gửi cho ai
- `id_ed25519.pub`: **khóa công khai**, dán vào `~/.ssh/authorized_keys` trên server

Server dùng khóa công khai để ra một câu đố mà chỉ khóa riêng giải được. Khóa riêng không bao giờ đi qua mạng.

```sh
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""   # tạo cặp khóa, chạy ở laptop
ssh-copy-id root@203.0.113.10                      # chép khóa công khai lên
```

Rồi tạo một người dùng để làm việc hằng ngày, có quyền `sudo`, và **khóa luôn đường vào của root**. Cấu hình ở `/etc/ssh/sshd_config`:

```
PermitRootLogin no
PasswordAuthentication no
```

Sửa một dòng trong file bằng `sed`:

```sh
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl reload ssh
```

> **Quy tắc sống còn:** mở một cửa sổ thứ hai và thử đăng nhập bằng người dùng mới **trước khi** đóng cửa sổ đang mở. Khóa nhầm chính mình ở ngoài là tai nạn ai cũng từng gặp.

Trên máy thật, nhà cung cấp hay để thêm file trong `/etc/ssh/sshd_config.d/` và file đó **thắng** file chính. Chạy `sshd -T | grep -i password` để xem giá trị đang có hiệu lực.
@@task
Bạn đang đứng ở **laptop**. Server là `203.0.113.10`, hiện vào được bằng mật khẩu của `root`.

1. Tạo cặp khóa ed25519 trên laptop, để ở chỗ mặc định
2. Trên server: tạo người dùng `deploy`, không mật khẩu, thuộc nhóm `sudo`
3. Cho khóa của bạn vào `/home/deploy/.ssh/authorized_keys`. Thư mục `.ssh` để `700`, file để `600`, cả hai thuộc về `deploy`
4. Tắt đăng nhập bằng mật khẩu và tắt đăng nhập root, rồi nạp lại dịch vụ `ssh`
@@starter
# Đang ở laptop
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""

# Vào server
ssh root@203.0.113.10
whoami
@@solution
# Đang ở laptop
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""
ssh-copy-id root@203.0.113.10

# Vào server
ssh root@203.0.113.10
adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy

# Khóa vừa chép cho root thì đem cho deploy dùng
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/authorized_keys
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys

# Đóng cửa cũ
sed -i 's/^PasswordAuthentication .*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
systemctl reload ssh
exit

# Thử lại từ laptop
ssh deploy@203.0.113.10 whoami
@@tests
test('Laptop có cặp khóa, khóa riêng chỉ mình bạn đọc được', () => {
  expect(laptop.exists('/home/an/.ssh/id_ed25519.pub')).toBe(true)
  expect(laptop.mode('/home/an/.ssh/id_ed25519')).toBe('600')
})
test('deploy có quyền sudo', () => {
  expect(vps.user('deploy')?.groups).toContain('sudo')
})
test('Quyền của thư mục .ssh đúng', () => {
  expect([vps.mode('/home/deploy/.ssh'), vps.mode('/home/deploy/.ssh/authorized_keys')]).toEqual(['700', '600'])
  expect(vps.owner('/home/deploy/.ssh/authorized_keys')).toBe('deploy')
})
test('Vào được bằng khóa với tên deploy', () => {
  expect(vps.login('deploy', { key: true })).toBe(true)
})
test('Mật khẩu không còn dùng được', () => {
  vps.sh('adduser thu')
  expect(vps.login('thu', { password: true })).toBe(false)
})
test('root không vào được bằng cách nào', () => {
  expect(vps.login('root', { password: true })).toBe(false)
  expect(vps.login('root', { key: true })).toBe(false)
})
@@hints
- ssh-copy-id chạy ở laptop, trước khi vào server. Khi đó khóa nằm ở /root/.ssh/authorized_keys.
- deploy không có mật khẩu nên không ssh-copy-id thẳng cho deploy được. Hãy chép file từ root sang.
- Sửa file cấu hình xong mà quên systemctl reload ssh thì chưa có gì thay đổi.

@@lesson sv-tuong-lua | Chỉ mở đúng ba cửa | easy | 10
@@theory
Mỗi chương trình nghe mạng chiếm một **cổng**. Máy web thường có: SSH ở 22, HTTP ở 80, HTTPS ở 443, app Node ở 3000, PostgreSQL ở 5432.

Người ngoài chỉ cần ba cổng đầu. App và database là chuyện nội bộ. Xem máy đang nghe ở đâu:

```sh
ss -tlnp
```

```
LISTEN  127.0.0.1:5432    postgres   ← chỉ trong máy
LISTEN  0.0.0.0:3000      node       ← cả thế giới
```

**Tường lửa** chặn từ ngoài vào, dù chương trình có lỡ nghe ở `0.0.0.0`. Trên Ubuntu là `ufw`:

```sh
ufw allow OpenSSH      # cho SSH trước tiên
ufw allow 80/tcp
ufw enable
ufw status
```

Mặc định `ufw` cấm mọi thứ đi vào và cho mọi thứ đi ra. **Thứ tự rất quan trọng**: bật tường lửa trước khi cho phép SSH là bạn tự nhốt mình ở ngoài.

Lưu ý khi dùng Docker: cổng mở bằng `-p 5432:5432` đi **vòng qua** ufw. Với database hãy viết `-p 127.0.0.1:5432:5432`.
@@task
Bạn đang ở server với quyền root. App đang chạy ở cổng `3000` và lộ ra ngoài Internet.

1. Mở đúng ba cổng: SSH, HTTP, HTTPS
2. Bật tường lửa
3. Sau khi xong, từ ngoài không gọi thẳng cổng `3000` được nữa
@@setup
ssh root@203.0.113.10
apt update && apt install -y postgresql nginx git
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
sudo -u postgres psql -c "create user sach password 'x'" -c "create database sach owner sach"
git clone https://git.example/ban/tiem-sach.git /srv/tiem-sach
cd /srv/tiem-sach
npm ci
DATABASE_URL=postgres://sach:x@localhost:5432/sach nohup node server.js &
@@starter
# Máy đang nghe ở những cổng nào?
ss -tlnp
@@solution
# Máy đang nghe ở những cổng nào?
ss -tlnp

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

ufw status
@@tests
test('Tường lửa đã bật', () => {
  expect(vps.firewall().on).toBe(true)
})
test('Vẫn SSH vào được', () => {
  expect(vps.open(22)).toBe(true)
})
test('Người ngoài vào được cổng 80', () => {
  expect(curl('http://203.0.113.10').status).toBe(200)
})
test('Cổng 3000 không còn lộ ra ngoài', () => {
  expect(vps.listening(3000)).toBe(true)
  expect(curl('http://203.0.113.10:3000/api/health').error).toMatch(/Timeout|timed/)
})
test('Chỉ đúng ba cổng được mở', () => {
  expect(vps.firewall().allow.sort()).toEqual(['22', '443', '80'])
})
@@hints
- ufw allow OpenSSH tương đương ufw allow 22/tcp.
- Trong kịch bản không có ai gõ y để đồng ý, nên dùng ufw --force enable.
- Không cần viết luật cấm cổng 3000. Cái gì không được cho phép thì bị cấm.

@@quiz sv-q3 | Kiểm tra nhanh: Linux
? Lệnh nào nối thêm một dòng vào cuối file mà không mất nội dung cũ?
- echo 'a' > file
+ echo 'a' >> file
- echo 'a' | file
- cat file 'a'
> Một dấu > tạo file mới hoặc ghi đè. Hai dấu >> nối thêm.
? File .env chứa mật khẩu database nên để quyền nào?
- 777
- 644
+ 600
- 000
> 600 nghĩa là chỉ chủ file đọc và ghi. 644 thì mọi tài khoản trên máy đọc được mật khẩu.
? Vì sao phải sort trước khi uniq -c?
- Để kết quả đẹp hơn
+ uniq chỉ gộp các dòng giống nhau đứng liền nhau
- uniq không đọc được file lớn
- Để bỏ dòng trống
> Hai dòng giống nhau mà cách nhau một dòng khác thì uniq coi là hai nhóm.
? File nào được phép dán lên server?
+ id_ed25519.pub
- id_ed25519
- Cả hai
- Không file nào
> Khóa công khai có đuôi .pub. Khóa riêng không bao giờ rời khỏi máy của bạn.
? Bạn chạy ufw enable khi chưa cho phép SSH. Chuyện gì xảy ra?
- Không có gì, SSH luôn được cho phép
- Máy tự tắt
+ Lần đăng nhập SSH sau sẽ bị chặn
- Chỉ website bị chặn
> Mặc định ufw cấm mọi kết nối đi vào. Phải cho phép cổng 22 trước rồi mới bật.
? PostgreSQL đang nghe ở 127.0.0.1:5432. Điều đó có nghĩa gì?
- Ai cũng kết nối được
+ Chỉ chương trình trong cùng máy kết nối được
- Database đang tắt
- Chỉ root dùng được
> 127.0.0.1 là chính máy đó. 0.0.0.0 mới là nghe trên mọi địa chỉ.
