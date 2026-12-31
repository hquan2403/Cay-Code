@@unit sv-4 | server | Đưa lên mạng | nginx đứng trước cửa | nginx
@@summary
Hầu như không ai để Node đứng thẳng ra Internet. nginx đứng trước: trả file tĩnh cực nhanh, lo HTTPS, rồi chuyển phần còn lại cho Node. Bạn viết cấu hình thật, bài chấm gửi request vào rồi xem ai trả lời.
@@goals
- Viết khối server và location cho một trang tĩnh
- Chuyển /api sang Node và giữ lại thông tin người gọi
- Bật HTTPS và chuyển mọi người từ HTTP sang
@@guide
- Máy chủ đã dựng sẵn. Web tĩnh nằm ở /var/www/tiem-sach, API Node chạy ở 127.0.0.1:3000.
- Bấm Chạy để xem nginx hiểu cấu hình của bạn ra sao: tên miền nào, đường dẫn nào đi đâu.
- Trên máy thật, luôn chạy nginx -t trước khi systemctl reload nginx.
@@project
Cài nginx bằng Docker (docker run -p 8080:80 nginx), đưa thư mục dist của một dự án React vào và làm cho trang con tải lại không bị 404.
@@docs
- nginx: Beginner's Guide | https://nginx.org/en/docs/beginners_guide.html
- nginx: How nginx processes a request | https://nginx.org/en/docs/http/request_processing.html
- Mozilla SSL Configuration Generator | https://ssl-config.mozilla.org/

@@lesson sv-nginx-dau | Trả về một trang tĩnh | easy | 9
@@theory
Cấu hình nginx gồm các **chỉ thị** kết thúc bằng `;` và các **khối** trong ngoặc nhọn.

```nginx
server {
    listen 80;
    server_name tiemsach.example www.tiemsach.example;

    root /var/www/tiem-sach;
    index index.html;
}
```

Đọc thành lời: "Ai gọi cổng 80 với tên miền này thì lấy file trong thư mục kia." Request `/assets/app.js` sẽ thành file `/var/www/tiem-sach/assets/app.js`.

Một máy chứa được nhiều trang web. nginx nhìn header `Host` để chọn khối `server` có `server_name` khớp. Nếu không khối nào khớp, nó lấy khối đầu tiên, trừ khi có khối ghi `default_server`:

```nginx
server {
    listen 80 default_server;
    return 404;
}
```

Khối này rất đáng có: robot quét IP sẽ chỉ nhận `404`, không thấy trang của bạn.
@@task
Viết hai khối `server`:

1. `tiemsach.example` và `www.tiemsach.example`: trả file trong `/var/www/tiem-sach`, trang chủ là `index.html`
2. Mọi tên miền khác, kể cả gọi thẳng bằng IP: trả `404`
@@starter
server {
    listen 80;

}
@@solution
server {
    listen 80;
    server_name tiemsach.example www.tiemsach.example;

    root /var/www/tiem-sach;
    index index.html;
}

server {
    listen 80 default_server;
    return 404;
}
@@tests
test('Trang chủ trả về index.html của tiệm sách', () => {
  const r = curl('http://tiemsach.example/')
  expect(r.status).toBe(200)
  expect(r.body).toContain('Tiệm sách')
})
test('Tên miền có www cũng vào được', () => {
  expect(curl('http://www.tiemsach.example/').body).toContain('Tiệm sách')
})
test('File con đúng kiểu nội dung', () => {
  const r = curl('http://tiemsach.example/assets/index-100.js')
  expect(r.status).toBe(200)
  expect(r.headers['content-type']).toBe('application/javascript')
})
test('Gọi bằng IP thì nhận 404', () => {
  expect(curl('http://203.0.113.10/').status).toBe(404)
})
@@hints
- server_name nhận nhiều tên, cách nhau bằng dấu cách.
- Đặt root ngay trong khối server thì mọi đường dẫn đều dùng chung.
- Khối thứ hai chỉ có hai dòng: listen 80 default_server; và return 404;

@@lesson sv-nginx-spa | Tải lại trang con mà không 404 | medium | 12
@@theory
Ứng dụng React chỉ có **một** file HTML. Người dùng bấm vào `/sach/12`, React Router đổi trang mà không hỏi server. Nhưng khi họ bấm **tải lại**, trình duyệt hỏi nginx đúng đường dẫn `/sach/12`, và nginx đi tìm một file không hề có.

`try_files` thử lần lượt, cái cuối cùng là đường lui:

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

Có file đúng tên thì trả file, không thì trả `index.html` để React tự lo.

Còn bộ nhớ đệm? Vite đặt tên file theo nội dung, như `index-8f3a.js`. Nội dung đổi thì tên đổi, nên file trong `assets` **giữ cả năm** cũng không sao. Riêng `index.html` thì phải hỏi lại mỗi lần, vì nó là nơi trỏ tới tên file mới.

```nginx
location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
}
```

`=404` nghĩa là không có thì trả 404 thật. Nếu để rơi về `index.html`, trình duyệt sẽ nhận HTML trong khi chờ JavaScript và báo một lỗi rất khó hiểu.

nginx chọn `location` theo tiền tố **dài nhất** khớp, không theo thứ tự viết.
@@task
Hoàn thiện khối `server`:

1. Đường dẫn không có file, như `/sach/12`, trả `index.html` với mã `200`
2. File trong `/assets/` có `Cache-Control: public, max-age=31536000, immutable`
3. File không tồn tại trong `/assets/` trả `404`
4. Mọi thứ còn lại có `Cache-Control: no-cache`
@@starter
server {
    listen 80;
    server_name tiemsach.example;

    root /var/www/tiem-sach;
    index index.html;
}
@@solution
server {
    listen 80;
    server_name tiemsach.example;

    root /var/www/tiem-sach;
    index index.html;

    location / {
        add_header Cache-Control "no-cache";
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }
}
@@tests
const goi = (p) => curl('http://tiemsach.example' + p)
test('Tải lại trang con vẫn ra ứng dụng', () => {
  const r = goi('/sach/12')
  expect(r.status).toBe(200)
  expect(r.body).toContain('<div id="root">')
})
test('File assets được giữ một năm', () => {
  const r = goi('/assets/index-100.js')
  expect(r.status).toBe(200)
  expect(r.headers['cache-control']).toBe('public, max-age=31536000, immutable')
})
test('Thiếu file JS thì báo 404 thật', () => {
  const r = goi('/assets/khong-co.js')
  expect(r.status).toBe(404)
  expect(r.body).not.toContain('<div id="root">')
})
test('index.html luôn được hỏi lại', () => {
  expect(goi('/').headers['cache-control']).toBe('no-cache')
  expect(goi('/sach/12').headers['cache-control']).toBe('no-cache')
})
@@hints
- Cần hai khối location: / và /assets/.
- Giá trị header có dấu cách và dấu phẩy nên phải đặt trong ngoặc kép.
- Đường lui của / là /index.html, của /assets/ là =404.

@@lesson sv-nginx-proxy | Chuyển /api cho Node | medium | 14
@@theory
Trang tĩnh và API chung một tên miền thì không phải lo CORS. nginx đứng giữa, thấy `/api/` là chuyển đi:

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:3000;
}
```

Đây gọi là **reverse proxy**. Trình duyệt chỉ biết có nginx.

Nhưng Node giờ thấy mọi request đều đến từ `127.0.0.1`, với `Host` là `127.0.0.1:3000`. Thông tin người gọi đã mất. Phải tự gửi kèm:

```nginx
proxy_set_header Host              $host;
proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
```

Đây chính là các header mà `trust proxy` của Express đọc ở chương trước.

**Bẫy dấu gạch chéo.** Có đường dẫn sau cổng thì nginx **thay** phần khớp của location:

| proxy_pass | `/api/sach` thành |
| --- | --- |
| `http://127.0.0.1:3000` | `/api/sach` |
| `http://127.0.0.1:3000/` | `/sach` |

Khi nginx trả **502 Bad Gateway**, nghĩa là nginx vẫn sống nhưng không ai nghe ở cổng phía sau: app chết, hoặc sai cổng.

nginx cũng chặn thân request lớn hơn **1 MB** (lỗi `413`). Có tải ảnh lên thì phải nới bằng `client_max_body_size`.
@@task
Thêm phần API vào cấu hình:

1. Mọi đường dẫn bắt đầu bằng `/api/` chuyển tới Node ở `127.0.0.1:3000`, **giữ nguyên** đường dẫn
2. Node phải biết đúng tên miền, IP người gọi và giao thức
3. Cho phép gửi lên tối đa `10m` ở `/api/`
4. Trang React vẫn chạy như cũ
@@starter
server {
    listen 80;
    server_name tiemsach.example;

    root /var/www/tiem-sach;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
@@solution
server {
    listen 80;
    server_name tiemsach.example;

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
        client_max_body_size 10m;
    }
}
@@tests
const goi = (p, o) => curl('http://tiemsach.example' + p, o)
test('/api/sach trả dữ liệu từ database', () => {
  const r = goi('/api/sach')
  expect(r.status).toBe(200)
  expect(r.json).toHaveLength(3)
})
test('Node biết đúng IP, tên miền và giao thức', () => {
  expect(goi('/api/toi').json).toEqual({ ip: '198.51.100.7', host: 'tiemsach.example', proto: 'http' })
})
test('Gửi lên 5 MB thì qua, 20 MB thì bị chặn', () => {
  const gui = (mb) => goi('/api/anh', { method: 'POST', headers: { 'content-length': String(mb * 1024 * 1024) } }).status
  expect(gui(5)).toBe(404)
  expect(gui(20)).toBe(413)
})
test('Trang React không bị ảnh hưởng', () => {
  expect(goi('/sach/12').body).toContain('<div id="root">')
})
@@hints
- Không thêm dấu / sau cổng 3000, nếu không phần /api/ sẽ bị cắt mất.
- Ba dòng proxy_set_header nằm trong khối location /api/.
- Thử tự gọi /api/toi: nó trả về đúng những gì Node nhìn thấy.

@@lesson sv-nginx-https | Ổ khóa trên thanh địa chỉ | medium | 13
@@theory
HTTPS cần một **chứng chỉ** chứng minh bạn sở hữu tên miền. Let's Encrypt cấp miễn phí. Bài sau công cụ `certbot` sẽ tự làm hết, nhưng bạn nên đọc hiểu thứ nó viết ra:

```nginx
server {
    listen 443 ssl;
    server_name tiemsach.example;

    ssl_certificate     /etc/letsencrypt/live/tiemsach.example/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tiemsach.example/privkey.pem;
}
```

nginx là nơi **mở mã hóa**. Từ nginx vào Node là HTTP thường vì cùng nằm trong một máy.

Người dùng vẫn gõ `tiemsach.example` và vào cổng 80, nên cần một khối chỉ để chuyển hướng:

```nginx
server {
    listen 80;
    server_name tiemsach.example;
    return 301 https://$host$request_uri;
}
```

`$request_uri` giữ nguyên đường dẫn và query. Nên chọn **một** tên miền chính và chuyển tên còn lại về, để Google không coi là hai trang.

Khi mọi thứ chạy ổn, thêm `Strict-Transport-Security` để trình duyệt lần sau tự vào thẳng HTTPS.

> `add_header` có một tính xấu: khối con mà có `add_header` riêng thì **bỏ hết** những cái khai báo ở khối cha. Cần cái nào thì phải ghi lại cái đó.
@@task
Chứng chỉ đã có sẵn ở `/etc/letsencrypt/live/tiemsach.example/`, dùng được cho cả tên có `www`.

1. `https://tiemsach.example`: trang React và `/api/` như bài trước
2. Mọi địa chỉ `http://` (có hoặc không `www`): chuyển `301` về `https://tiemsach.example`, giữ nguyên đường dẫn và query
3. `https://www.tiemsach.example`: cũng chuyển `301` về tên không có `www`
4. Trang chính trả về `Strict-Transport-Security: max-age=31536000`
@@starter
server {
    listen 80;
    server_name tiemsach.example;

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
@@solution
# HTTP: chỉ để chuyển hướng
server {
    listen 80;
    server_name tiemsach.example www.tiemsach.example;
    return 301 https://tiemsach.example$request_uri;
}

# www: chuyển về tên chính
server {
    listen 443 ssl;
    server_name www.tiemsach.example;
    ssl_certificate     /etc/letsencrypt/live/tiemsach.example/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tiemsach.example/privkey.pem;
    return 301 https://tiemsach.example$request_uri;
}

# Trang chính
server {
    listen 443 ssl;
    server_name tiemsach.example;
    ssl_certificate     /etc/letsencrypt/live/tiemsach.example/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tiemsach.example/privkey.pem;
    add_header Strict-Transport-Security "max-age=31536000";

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
@@tests
test('Trang chính chạy bằng HTTPS', () => {
  const r = curl('https://tiemsach.example/sach/12')
  expect(r.error).toBeUndefined()
  expect(r.status).toBe(200)
  expect(r.headers['strict-transport-security']).toBe('max-age=31536000')
})
test('Node biết người dùng đang vào bằng https', () => {
  expect(curl('https://tiemsach.example/api/toi').json).toEqual({ ip: '198.51.100.7', host: 'tiemsach.example', proto: 'https' })
})
test('HTTP chuyển sang HTTPS, giữ nguyên query', () => {
  for (const ten of ['tiemsach.example', 'www.tiemsach.example']) {
    const r = curl(`http://${ten}/sach?trang=2`)
    expect(r.status).toBe(301)
    expect(r.headers.location).toBe('https://tiemsach.example/sach?trang=2')
  }
})
test('https có www về tên chính', () => {
  const r = curl('https://www.tiemsach.example/gio')
  expect([r.status, r.headers.location]).toEqual([301, 'https://tiemsach.example/gio'])
})
@@hints
- Cần ba khối server: một cho cổng 80, một cho www ở 443, một cho trang chính ở 443.
- Khối www cũng phải khai báo chứng chỉ, vì trình duyệt bắt tay TLS trước rồi mới nhận được lệnh chuyển hướng.
- Dùng $request_uri, không dùng $uri, để giữ cả phần sau dấu hỏi.

@@quiz sv-q4 | Kiểm tra nhanh: nginx
? nginx trả 502 Bad Gateway. Nên xem gì trước?
- File index.html có tồn tại không
+ App phía sau còn chạy và đúng cổng không
- Tên miền đã hết hạn chưa
- Trình duyệt của người dùng
> 502 nghĩa là nginx nhận được request nhưng không nói chuyện được với server phía sau.
? Tải lại trang /sach/12 của ứng dụng React bị 404. Sửa thế nào?
- Tạo thư mục sach/12 chứa index.html
- Bật gzip
+ Dùng try_files để rơi về /index.html
- Thêm proxy_pass cho /sach
> Đường dẫn đó chỉ có trong React Router. Server phải trả index.html để React tự xử lý.
? Vì sao file trong assets giữ được cả năm mà không sợ cũ?
- nginx tự xóa bộ nhớ đệm
+ Tên file đổi khi nội dung đổi
- Trình duyệt luôn hỏi lại
- Vì file nhỏ
> Bản mới có tên mới nên không bao giờ trùng với bản cũ đang được giữ.
? location /api/ với proxy_pass http://127.0.0.1:3000/ thì /api/sach tới Node thành gì?
+ /sach
- /api/sach
- /api/api/sach
- /
> Có dấu / sau cổng thì phần khớp với location bị thay bằng dấu / đó.
? Vì sao cần X-Forwarded-For?
- Để mã hóa dữ liệu
- Để nginx chạy nhanh hơn
+ Vì Node chỉ thấy IP của nginx
- Để qua mặt CORS
> Kết nối tới Node xuất phát từ nginx. IP thật của người dùng phải được gửi kèm trong header.
