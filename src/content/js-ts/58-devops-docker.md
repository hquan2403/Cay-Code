@@unit do-2 | devops | Đóng gói | Docker và Compose | dockerfile
@@summary
"Máy em chạy được mà" kết thúc ở đây. Bạn viết Dockerfile từ bản ngây thơ tới bản dùng được ở production, rồi dựng cả hệ thống bằng một file compose.
@@goals
- Viết Dockerfile build nhanh nhờ cache theo lớp
- Dùng multi-stage để image nhỏ và ít lỗ hổng
- Chạy bằng user thường, tắt êm, có health check
- Dựng app, database và cache bằng Docker Compose
@@guide
- Trong chương này bạn viết file cấu hình thật. Nút Đọc thử cho thấy máy hiểu file của bạn ra sao.
- Cài Docker Desktop hoặc OrbStack để build thử từng file. Trang này kiểm tra nội dung, không build được image.
- Sau mỗi lần sửa, chạy docker build hai lần và đọc xem bước nào ghi CACHED.
@@project
Đóng gói một app Express bạn đã viết. Đo dung lượng image ở bản đầu và bản multi-stage, mục tiêu là dưới 250 MB.
@@docs
- Docker: Building best practices | https://docs.docker.com/build/building/best-practices/
- OWASP: Node.js Docker Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/NodeJS_Docker_Cheat_Sheet.html
- Compose file reference | https://docs.docker.com/reference/compose-file/

@@lesson do-docker-dau | Dockerfile đầu tiên | easy | 8
@@theory
**Image** là gói đóng sẵn: hệ điều hành thu gọn, Node, thư viện và code của bạn. **Container** là image đang chạy. Dockerfile là công thức tạo image.

```dockerfile
FROM python:3.14-slim
WORKDIR /srv
COPY . .
RUN pip install -r requirements.txt
EXPOSE 8000
CMD ["python", "main.py"]
```

- `FROM`: bắt đầu từ image có sẵn. Luôn ghi phiên bản, đừng dùng `latest` vì mai nó là bản khác
- `WORKDIR`: thư mục làm việc bên trong container
- `COPY nguồn đích`: chép file từ máy bạn vào image
- `RUN`: chạy **lúc build**
- `CMD`: lệnh chạy **lúc container khởi động**
- `EXPOSE`: ghi chú cổng app dùng, không tự mở cổng

`CMD` nên viết dạng mảng JSON. Viết dạng chuỗi thì Docker chạy qua `sh`, và app không nhận được tín hiệu tắt.

```bash
docker build -t sach-api .
docker run -p 3000:3000 sach-api
```
@@task
Viết Dockerfile cho app Express, file chính là `server.js`, chạy cổng 3000:

- Từ image `node:26-slim`
- Thư mục làm việc `/app`
- Chép toàn bộ code vào
- Cài thư viện bằng `npm ci`
- Ghi chú cổng 3000
- Khởi động bằng `node server.js`, dạng mảng
@@starter
# Công thức đóng gói app Express
FROM node
@@solution
FROM node:26-slim
WORKDIR /app
COPY . .
RUN npm ci
EXPOSE 3000
CMD ["node", "server.js"]
@@tests
const s = docker.last
test('Bắt đầu từ node:26-slim', () => { expect(s.image).toBe('node:26-slim') })
test('Có thư mục làm việc /app', () => { expect(s.one('WORKDIR')?.args).toBe('/app') })
test('Chép code rồi cài thư viện', () => { const c = s.one('COPY'); const r = s.all('RUN').find((x) => x.args.includes('npm ci')); expect(!!c, 'có COPY').toBe(true); expect(!!r, 'có RUN npm ci').toBe(true); expect(c.line < r.line, 'COPY đứng trước RUN npm ci').toBe(true) })
test('Ghi chú cổng 3000', () => { expect(s.one('EXPOSE')?.args).toBe('3000') })
test('CMD dạng mảng', () => { expect(s.one('CMD')?.exec).toEqual(['node', 'server.js']) })
@@hints
- Tên image có dạng ten:phienban, ở đây là node:26-slim.
- COPY . . nghĩa là chép mọi thứ ở thư mục hiện tại vào thư mục làm việc của image.
- CMD ["node", "server.js"] dùng nháy kép.

@@lesson do-docker-cache | Sửa một chữ, build ba phút? | medium | 10
@@theory
Mỗi lệnh tạo ra một **lớp**, và Docker nhớ lớp đã build. Khi một lớp thay đổi thì **mọi lớp sau nó** phải làm lại.

```dockerfile
COPY . .        # sửa một chữ trong README, lớp này đổi
RUN npm ci      # nên cài lại toàn bộ thư viện, dù package.json y nguyên
```

Cách sửa: thứ **ít đổi** đặt trước, thứ **hay đổi** đặt sau. Chép riêng file khai báo thư viện, cài, rồi mới chép code:

```dockerfile
COPY requirements.txt ./
RUN pip install -r requirements.txt
COPY . .
```

Giờ sửa code thì bước cài lấy từ cache.

Đi kèm là file `.dockerignore`, để `node_modules`, `.git` và `.env` trên máy bạn không bị chép vào:

```text
node_modules
.git
.env*
dist
```

BuildKit còn có cache mount, giữ thư mục tải của npm giữa các lần build:

```dockerfile
RUN --mount=type=cache,target=/root/.npm npm ci
```
@@task
Sửa Dockerfile để khi chỉ sửa code thì không phải cài lại thư viện:

- Chép **chỉ** `package.json` và `package-lock.json` trước
- Chạy `npm ci`, có `--omit=dev` để không cài thư viện chỉ dùng khi phát triển
- Dùng cache mount cho `/root/.npm`
- Sau đó mới chép phần còn lại
@@starter
FROM node:26-slim
WORKDIR /app
COPY . .
RUN npm ci
EXPOSE 3000
CMD ["node", "server.js"]
@@solution
FROM node:26-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
@@tests
const s = docker.last
const [dau, sau] = s.all('COPY')
const cai = s.all('RUN').find((x) => /npm ci/.test(x.args))
test('Lần chép đầu chỉ có file khai báo thư viện', () => { const f = dau?.words.slice(0, -1).map((x) => x.replace('./', '')) ?? []; expect(f.length > 0 && f.every((x) => ['package.json', 'package-lock.json', 'package*.json'].includes(x)), 'chỉ chép package.json và lockfile').toBe(true); expect(f.includes('package*.json') || f.length === 2, 'đủ cả hai file').toBe(true) })
test('Cài thư viện nằm giữa hai lần chép', () => { expect(!!cai && !!sau && dau.line < cai.line && cai.line < sau.line, 'COPY package, RUN npm ci, COPY code').toBe(true) })
test('Không cài thư viện phát triển', () => { expect(cai.args).toContain('--omit=dev') })
test('Có cache mount cho npm', () => { expect(cai.flags.mount ?? '').toContain('type=cache'); expect(cai.flags.mount).toContain('target=/root/.npm') })
test('Vẫn chạy được', () => { expect(sau.words).toEqual(['.', '.']); expect(s.one('CMD')?.exec).toEqual(['node', 'server.js']) })
@@hints
- Hai lệnh COPY: một cho file package, một cho tất cả. RUN npm ci nằm giữa.
- COPY nhiều file thì đích phải kết thúc bằng /, ví dụ ./
- Cờ --mount đứng ngay sau RUN, trước npm ci.

@@lesson do-docker-stage | Multi-stage: bỏ lại đồ nghề | medium | 12
@@theory
Build TypeScript cần `typescript`, `vite`, bộ kiểu dữ liệu. Chạy thì chỉ cần file JavaScript. Mang cả bộ đồ nghề lên production làm image nặng và thêm chỗ cho lỗ hổng bảo mật.

**Multi-stage** dùng nhiều `FROM` trong một file. Mỗi `FROM` là một giai đoạn, và chỉ giai đoạn **cuối** thành image. Muốn lấy gì từ giai đoạn trước thì chép sang:

```dockerfile
FROM golang:1.26 AS build
WORKDIR /src
COPY . .
RUN go build -o /out/app

FROM debian:13-slim
COPY --from=build /out/app /usr/local/bin/app
CMD ["app"]
```

Với Node, bạn thường cần ba giai đoạn:

1. `deps`: chỉ cài thư viện production
2. `build`: cài đủ, rồi `npm run build` ra thư mục `dist`
3. Giai đoạn chạy: lấy `node_modules` từ `deps`, lấy `dist` từ `build`

BuildKit chạy `deps` và `build` **song song** vì chúng không phụ thuộc nhau.
@@task
Viết Dockerfile ba giai đoạn cho app TypeScript, mọi giai đoạn từ `node:26-slim`, làm việc ở `/app`:

- `deps`: chép file package, `npm ci --omit=dev`
- `build`: chép file package, `npm ci`, chép code, `npm run build`
- Giai đoạn cuối: chép `/app/node_modules` từ `deps`, chép `/app/dist` từ `build`, chạy `node dist/server.js`

Giai đoạn cuối không được có lệnh `npm` nào.
@@starter
FROM node:26-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
CMD ["node", "dist/server.js"]
@@solution
FROM node:26-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:26-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:26-slim
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
CMD ["node", "dist/server.js"]
@@tests
const chay = (s, lenh) => s?.all('RUN').find((r) => r.args.includes(lenh))
const lay = (ten, thuMuc) => docker.last.all('COPY').find((c) => c.flags.from === ten && c.words[0]?.replace(/\/$/, '') === thuMuc)
test('Có giai đoạn deps, chỉ cài thư viện production', () => { expect(!!docker.stage('deps'), 'có stage deps').toBe(true); expect(chay(docker.stage('deps'), 'npm ci')?.args ?? '').toContain('--omit=dev') })
test('Có giai đoạn build, cài đủ rồi build', () => { const b = docker.stage('build'); expect(!!b, 'có stage build').toBe(true); expect(chay(b, 'npm ci')?.args.includes('--omit=dev'), 'build cũng bỏ thư viện dev').toBe(false); expect(!!chay(b, 'npm run build'), 'có npm run build').toBe(true) })
test('Build vẫn tận dụng cache', () => { const b = docker.stage('build'); const c = b.all('COPY'); expect(c[0].line < chay(b, 'npm ci').line && chay(b, 'npm ci').line < c.at(-1).line, 'package trước, npm ci, rồi code').toBe(true) })
test('Giai đoạn cuối lấy đúng thứ cần', () => { expect(!!lay('deps', '/app/node_modules'), 'node_modules từ deps').toBe(true); expect(!!lay('build', '/app/dist'), 'dist từ build').toBe(true) })
test('Giai đoạn cuối gọn gàng', () => { expect(docker.last.all('RUN').some((r) => /npm/.test(r.args)), 'còn lệnh npm').toBe(false); expect(docker.last.all('COPY').every((c) => c.flags.from), 'mọi COPY đều có --from').toBe(true); expect(docker.last.one('CMD')?.exec).toEqual(['node', 'dist/server.js']) })
@@hints
- FROM node:26-slim AS deps đặt tên cho giai đoạn.
- Mỗi giai đoạn bắt đầu lại từ đầu, nên phải viết lại WORKDIR và COPY package.
- COPY --from=deps /app/node_modules ./node_modules chép từ giai đoạn khác, không phải từ máy bạn.

@@lesson do-docker-an-toan | Sẵn sàng cho production | medium | 12
@@theory
Ba việc cuối trước khi đưa image lên production.

**1. Không chạy bằng root.** Mặc định container chạy bằng root. Kẻ tấn công chiếm được app là có quyền root trong container. Image Node có sẵn user `node`:

```dockerfile
COPY --chown=node:node . .
USER node
```

Sau dòng `USER`, mọi lệnh chạy bằng user đó. Vì vậy những việc cần root phải làm trước.

**2. Cho biết app còn sống không.** `HEALTHCHECK` chạy định kỳ, lệnh trả về mã khác 0 vài lần liền là "unhealthy":

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s CMD ["node", "kiem-tra.js"]
```

Bản `slim` không có `curl`, nên dùng chính Node: `node -e "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"`. Kubernetes bỏ qua lệnh này và dùng probe riêng, bạn sẽ gặp ở chương sau.

**3. Đặt `NODE_ENV=production`.** Express và nhiều thư viện chạy nhanh hơn và không lộ chi tiết lỗi.

Và **đừng bao giờ** đưa bí mật vào `ENV` hay `ARG`. Ai có image cũng đọc được bằng `docker history`. Bí mật lúc build thì dùng `RUN --mount=type=secret`.
@@task
Bản dưới đây có 4 vấn đề: chạy bằng root, lộ khóa bí mật, thiếu health check, thiếu `NODE_ENV`. Sửa lại giai đoạn cuối:

- Bỏ khóa bí mật khỏi file
- `ENV NODE_ENV=production`
- Chạy bằng user `node`
- `HEALTHCHECK` gọi tới `/health` ở cổng 3000, có `--interval` và `--timeout`
- `CMD` dạng mảng, chạy thẳng `node` chứ không qua `npm start`, để app nhận được tín hiệu tắt
@@starter
FROM node:26-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:26-slim
WORKDIR /app
ENV JWT_SECRET=sieu-bi-mat-123
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
CMD npm start
@@solution
FROM node:26-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "server.js"]
@@tests
const s = docker.last
test('Không còn bí mật trong file', () => { expect(/secret|bi-mat/i.test(source.replace(/^\s*#.*$/gm, '')), 'còn khóa bí mật').toBe(false) })
test('NODE_ENV là production', () => { expect(s.all('ENV').some((e) => /^NODE_ENV[= ]"?production"?/.test(e.args)), 'có ENV NODE_ENV=production').toBe(true) })
test('Chạy bằng user node', () => { const u = s.one('USER'); expect(u?.args.split(':')[0]).toBe('node'); expect(s.all('COPY').every((c) => c.line < u.line) || s.all('COPY').every((c) => c.line < u.line || c.flags.chown), 'USER đứng sau các lệnh cần root').toBe(true) })
test('Có health check', () => { const h = s.one('HEALTHCHECK'); expect(h?.args ?? '').toMatch(/:3000\/health/); expect(!!h.flags.interval && !!h.flags.timeout, 'có interval và timeout').toBe(true); expect(/curl|wget/.test(h.args), 'dùng curl hoặc wget, vốn không có trong bản slim').toBe(false) })
test('Node nhận được tín hiệu tắt', () => { expect(s.one('CMD')?.exec).toEqual(['node', 'server.js']) })
@@hints
- Xóa hẳn dòng ENV JWT_SECRET. Khóa sẽ được truyền lúc chạy: docker run --env-file .env ...
- USER node đặt sau các lệnh COPY.
- Chép lệnh node -e "fetch(...)" trong phần lý thuyết vào sau HEALTHCHECK --interval=30s --timeout=3s CMD.

@@lesson do-compose | Cả hệ thống trong một file | medium | 14 | yaml
@@theory
App cần PostgreSQL và Redis. Thay vì ba lệnh `docker run` dài, bạn viết **Compose**:

```yaml
services:
  web:
    build: .
    ports:
      - "8080:80"
    depends_on:
      kho:
        condition: service_healthy
  kho:
    image: mysql:9
    volumes:
      - dulieu:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping"]
      interval: 5s
volumes:
  dulieu:
```

- Các service gọi nhau bằng **tên**: trong `web`, địa chỉ database là `kho:3306`, không phải `localhost`
- `volumes` có tên thì dữ liệu còn khi xóa container
- `depends_on` thường chỉ chờ container **khởi động**. Thêm `condition: service_healthy` mới chờ tới khi database **sẵn sàng**
- `"8080:80"` là `cổng máy bạn:cổng trong container`

YAML thụt dòng bằng dấu cách, không dùng Tab. `- ` là phần tử của mảng.

Chạy bằng `docker compose up`, xem log bằng `docker compose logs -f api`.
@@task
Viết `compose.yaml` có ba service:

- `api`: build từ thư mục hiện tại, mở cổng `3000:3000`, có `DATABASE_URL` là `postgres://app:app@db:5432/app` và `REDIS_URL` là `redis://cache:6379`. Chờ `db` khỏe rồi mới chạy
- `db`: image `postgres:18`, có `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` đều là `app`, dữ liệu lưu ở volume có tên `dulieu` gắn vào `/var/lib/postgresql`, health check bằng `pg_isready -U app`
- `cache`: image `redis:8`

Không mở cổng của `db` và `cache` ra ngoài.
@@file
compose.yaml
@@starter
services:
  api:
    build: .
    environment:
      DATABASE_URL: postgres://app:app@localhost:5432/app
@@solution
services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgres://app:app@db:5432/app
      REDIS_URL: redis://cache:6379
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_started

  db:
    image: postgres:18
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    volumes:
      - dulieu:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s
      timeout: 3s
      retries: 5

  cache:
    image: redis:8

volumes:
  dulieu:
@@tests
const { api, db, cache } = config?.services ?? {}
const env = (s) => Array.isArray(s?.environment) ? Object.fromEntries(s.environment.map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)] })) : s?.environment ?? {}
test('api build và mở cổng', () => { expect(api?.build?.context ?? api?.build).toBe('.'); expect((api.ports ?? []).map(String)).toEqual(['3000:3000']) })
test('api gọi các service bằng tên', () => { expect(env(api).DATABASE_URL).toBe('postgres://app:app@db:5432/app'); expect(env(api).REDIS_URL).toBe('redis://cache:6379') })
test('api chờ db sẵn sàng', () => { expect(api?.depends_on?.db?.condition).toBe('service_healthy') })
test('db đúng image và biến', () => { expect(db?.image).toBe('postgres:18'); expect(env(db)).toMatchObject({ POSTGRES_USER: 'app', POSTGRES_PASSWORD: 'app', POSTGRES_DB: 'app' }) })
test('Dữ liệu còn lại khi xóa container', () => { expect(db?.volumes ?? []).toContain('dulieu:/var/lib/postgresql'); expect(Object.keys(config.volumes ?? {})).toContain('dulieu') })
test('db có health check', () => { expect([db?.healthcheck?.test].flat().join(' ')).toContain('pg_isready -U app') })
test('cache, và không mở cổng thừa', () => { expect(cache?.image).toBe('redis:8'); expect(!db.ports && !cache.ports, 'db và cache không có ports').toBe(true) })
@@hints
- Ba service nằm cùng cấp, thụt vào hai dấu cách dưới services.
- depends_on viết dạng object: db rồi xuống dòng thụt vào condition: service_healthy.
- healthcheck: test: ["CMD-SHELL", "pg_isready -U app"].
- Volume có tên phải khai báo thêm lần nữa ở cấp ngoài cùng: volumes rồi thụt vào dulieu và dấu hai chấm.

@@quiz do-2-quiz | Ôn tập
? Vì sao chép `package.json` và cài thư viện trước khi chép code?
+ Để sửa code không làm mất cache của bước cài thư viện
- Vì npm yêu cầu thư mục trống
- Để image nhỏ hơn
> Lớp đổi thì mọi lớp sau phải làm lại. Thư viện ít đổi hơn code nên đứng trước.
? Container `api` kết nối tới `localhost:5432` và bị từ chối, dù `db` đang chạy. Vì sao?
- Chưa mở cổng 5432 ra ngoài
+ localhost trong container là chính container đó. Phải dùng tên service db
- PostgreSQL không chạy được trong Docker
> Compose tạo mạng riêng và mỗi service có tên miền là tên của nó.
? `RUN` và `CMD` khác nhau thế nào?
+ RUN chạy lúc build, CMD chạy lúc container khởi động
- RUN chạy một lần mỗi ngày
- CMD chỉ dùng được với Node
> Kết quả của RUN nằm trong image, còn CMD chỉ được ghi lại để chạy sau.
? Image và container giống cặp nào nhất trong JavaScript?
- Biến và hằng
- Import và export
+ Class và instance
> Từ một image chạy được nhiều container, mỗi cái có trạng thái riêng.
? Xóa container PostgreSQL không có volume thì dữ liệu ra sao?
- Còn nguyên trong image
+ Mất
- Tự lưu lên Docker Hub
> Dữ liệu ghi trong container biến mất cùng container. Volume nằm ngoài vòng đời đó.
? Vì sao nên có `.dockerignore` chứa `.env`?
- Để build nhanh hơn một chút
+ Để bí mật trên máy bạn không bị chép vào image
- Vì Docker không đọc được file bắt đầu bằng dấu chấm
> COPY . . chép mọi thứ. Image đẩy lên registry là bí mật đi theo.
