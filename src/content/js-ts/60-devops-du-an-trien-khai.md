@@unit da-trien-khai | devops | Dự án thực tế | Đưa API lên production | yaml
@@summary
Một API Node đang chỉ chạy trên máy bạn. Qua sáu bước, nó có image gọn, được kiểm tra tự động, quét lỗ hổng, đẩy lên registry và deploy có người duyệt.
@@brief
- Image ba giai đoạn, chạy bằng user thường, có health check
- Mỗi pull request được lint và test
- Merge vào main thì tự build image, gắn theo commit
- Quét lỗ hổng, có lỗ hổng nghiêm trọng thì dừng
- Deploy staging tự động, production cần người duyệt
@@goals
- Viết một pipeline hoàn chỉnh từ commit tới production
- Hiểu mỗi bước chặn được loại sự cố nào
- Có một mẫu dùng lại được cho dự án của bạn
@@guide
- Hai bước đầu là Dockerfile, bốn bước sau là cùng một file workflow lớn dần.
- Chép file cuối cùng vào một repo thật. Bạn chỉ cần đổi tên image và địa chỉ deploy.
- Mỗi bước hãy tự hỏi: nếu bỏ bước này thì sự cố nào lọt qua?
@@project
Làm thật với một app của bạn: GitHub Container Registry miễn phí cho repo công khai, còn chỗ chạy có thể là một máy ảo với docker compose.
@@docs
- GitHub: Publishing Docker images | https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images
- GitHub: Deployment environments | https://docs.github.com/en/actions/concepts/workflows-and-actions/deployment-environments

@@lesson tk-image | Bước 1: đóng gói | medium | 12 | dockerfile
@@theory
API viết bằng TypeScript. `npm run build` tạo thư mục `dist`, file chạy là `dist/server.js`, cổng 3000.

Bạn đã học đủ để viết bản này: cache theo lớp và multi-stage. Lần này gộp cả hai mà không có mẫu.

Vì sao tách `deps` khỏi `build`? Giai đoạn chạy cần `node_modules` **chỉ có** thư viện production. Nếu lấy từ `build` thì sẽ kéo theo cả TypeScript và công cụ test.
@@task
Viết Dockerfile ba giai đoạn từ `node:26-slim`, thư mục `/app`:

- `deps`: `npm ci --omit=dev`
- `build`: `npm ci` rồi `npm run build`
- Giai đoạn cuối: `node_modules` từ `deps`, `dist` từ `build`, `CMD` dạng mảng chạy `node dist/server.js`
- Ở hai giai đoạn đầu, file package được chép trước khi cài
@@starter
FROM node:26-slim AS deps
WORKDIR /app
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
test('deps chỉ cài thư viện production', () => { const d = docker.stage('deps'); expect(chay(d, 'npm ci')?.args ?? '').toContain('--omit=dev'); expect(d.one('COPY')?.line < chay(d, 'npm ci').line, 'chép package trước khi cài').toBe(true) })
test('build cài đủ, chép package trước, code sau', () => { const b = docker.stage('build'); const cai = chay(b, 'npm ci'); const c = b?.all('COPY') ?? []; expect(!!cai && !cai.args.includes('--omit=dev'), 'npm ci đủ thư viện').toBe(true); expect(c.length >= 2 && c[0].line < cai.line && cai.line < c.at(-1).line, 'package, npm ci, code').toBe(true); expect(chay(b, 'npm run build')?.line > c.at(-1).line, 'build sau khi có code').toBe(true) })
test('Giai đoạn cuối lấy đúng hai thư mục', () => { expect(!!lay('deps', '/app/node_modules'), 'node_modules từ deps').toBe(true); expect(!!lay('build', '/app/dist'), 'dist từ build').toBe(true) })
test('Khởi động đúng', () => { expect(docker.last.one('CMD')?.exec).toEqual(['node', 'dist/server.js']); expect(docker.last.one('WORKDIR')?.args).toBe('/app') })
@@hints
- Xem lại bài "Multi-stage: bỏ lại đồ nghề" nếu quên cú pháp.
- COPY --from=deps /app/node_modules ./node_modules

@@lesson tk-chat | Bước 2: siết lại | medium | 10 | dockerfile
@@theory
Bản ở bước 1 chạy được, nhưng chạy bằng root và không ai biết nó còn sống không.

Thêm một điều mới: **nhãn** OCI. Registry và công cụ quét đọc nhãn này để biết image đến từ repo nào:

```dockerfile
LABEL org.opencontainers.image.source=https://github.com/ten/repo
```

GitHub dùng chính nhãn đó để nối image với repo.
@@task
Bổ sung cho giai đoạn cuối:

- `NODE_ENV` là `production`
- Chạy bằng user `node`
- `HEALTHCHECK` gọi `/health/live` ở cổng 3000 bằng `node`, có `--interval` và `--timeout`
- Nhãn `org.opencontainers.image.source` là `https://github.com/caycode/api`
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
LABEL org.opencontainers.image.source=https://github.com/caycode/api
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://localhost:3000/health/live').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "dist/server.js"]
@@tests
const cuoi = docker.last
test('Môi trường production', () => { expect(cuoi.all('ENV').some((e) => /^NODE_ENV[= ]"?production"?/.test(e.args)), 'ENV NODE_ENV=production ở giai đoạn cuối').toBe(true) })
test('Chạy bằng user node', () => { expect(cuoi.one('USER')?.args.split(':')[0]).toBe('node') })
test('Có health check', () => { const h = cuoi.one('HEALTHCHECK'); expect(h?.args ?? '').toMatch(/:3000\/health\/live/); expect(!!h.flags.interval && !!h.flags.timeout, 'có interval và timeout').toBe(true) })
test('Nối image với repo', () => { expect(cuoi.one('LABEL')?.args ?? '').toMatch(/org\.opencontainers\.image\.source="?https:\/\/github\.com\/caycode\/api"?/) })
@@hints
- Mọi dòng thêm vào đều nằm sau FROM cuối cùng.
- USER node đặt sau các dòng COPY.

@@lesson tk-ci | Bước 3: cổng gác đầu tiên | medium | 12
@@theory
Từ đây là một workflow duy nhất, lớn dần qua bốn bước.

Job `kiem-tra` chạy cho **mọi** pull request và mọi lần push lên main. Nó phải nhanh, vì cả đội chờ nó.

Quyền mặc định đặt thấp nhất ở cấp ngoài cùng. Job nào cần hơn thì tự xin thêm.
@@task
Viết workflow `CI/CD`:

- Chạy khi `pull_request` và khi push lên `main`
- Quyền mặc định `contents: read`
- Job `kiem-tra` trên `ubuntu-latest`, `timeout-minutes: 10`: checkout, setup-node `26` có cache npm, `npm ci`, `npm run lint`, `npm test`
@@file
.github/workflows/ci-cd.yml
@@starter
name: CI/CD
@@solution
name: CI/CD
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  kiem-tra:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
@@tests
const viec = config?.jobs ?? {}
const vt = (j, s) => (j?.steps ?? []).findIndex((b) => (b.uses ?? b.run ?? '').includes(s))
test('Chạy cho pull request và main', () => { expect(config.on).toHaveProperty('pull_request'); expect(config.on.push?.branches).toEqual(['main']) })
test('Quyền mặc định thấp nhất', () => { expect(config.permissions).toEqual({ contents: 'read' }) })
test('Kiểm tra đủ bước, đúng thứ tự', () => { const v = ['actions/checkout', 'actions/setup-node', 'npm ci', 'npm run lint', 'npm test'].map((s) => vt(viec['kiem-tra'], s)); expect(v.every((x, i) => x >= 0 && (i === 0 || x > v[i - 1])), 'checkout, setup-node, npm ci, lint, test').toBe(true) })
test('Có giới hạn thời gian', () => { expect(viec['kiem-tra']['timeout-minutes']).toBe(10) })
@@hints
- on, permissions, jobs là ba khóa cùng cấp ngoài cùng.
- Tên job kiem-tra là một khóa trong jobs.

@@lesson tk-day | Bước 4: build và đẩy image | hard | 15
@@theory
Image được đẩy lên **GitHub Container Registry** (`ghcr.io`). Ở đây `GITHUB_TOKEN` đủ dùng, chỉ cần quyền `packages: write`:

```yaml
- uses: docker/login-action@v4
  with:
    registry: ghcr.io
    username: ${{ github.actor }}
    password: ${{ secrets.GITHUB_TOKEN }}
- uses: docker/build-push-action@v7
  with:
    push: true
    tags: ghcr.io/ten/app:${{ github.sha }}
    cache-from: type=gha
    cache-to: type=gha,mode=max
```

`GITHUB_TOKEN` được tạo cho từng lần chạy và tự hết hạn, nên dùng nó không trái với quy tắc "không lưu khóa".

Pull request thì **không** được đẩy image. Dùng điều kiện `if`:

```yaml
if: github.event_name == 'push'
```

`type=gha` cất cache của Docker trong GitHub, để lần sau không build lại từ đầu.
@@task
Thêm job `day-image`:

- Chạy sau `kiem-tra`, chỉ khi sự kiện là `push`
- Quyền: `contents: read` và `packages: write`
- Các bước: checkout, `docker/setup-buildx-action@v4`, `docker/login-action@v4` vào `ghcr.io`, `docker/build-push-action@v7`
- `push: true`, tag `ghcr.io/caycode/api:${{ github.sha }}`, có `cache-from` và `cache-to` kiểu `gha`
@@solution
name: CI/CD
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  kiem-tra:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test

  day-image:
    needs: kiem-tra
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        with:
          push: true
          tags: ghcr.io/caycode/api:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
@@tests
const day = viec['day-image']
const bay = (s) => day?.steps?.[vt(day, s)]?.with ?? {}
test('Chờ kiểm tra xong, chỉ chạy khi push', () => { expect([day?.needs].flat()).toContain('kiem-tra'); expect(day.if ?? '').toMatch(/github\.event_name\s*==\s*'push'|github\.ref\s*==\s*'refs\/heads\/main'/) })
test('Xin đúng quyền cần dùng', () => { expect(day.permissions).toEqual({ contents: 'read', packages: 'write' }) })
test('Đăng nhập ghcr.io bằng token tạm', () => { const w = bay('docker/login-action'); expect(w.registry).toBe('ghcr.io'); expect(w.password ?? '').toMatch(/secrets\.GITHUB_TOKEN|github\.token/) })
test('Đúng thứ tự', () => { const v = ['actions/checkout', 'docker/setup-buildx-action', 'docker/login-action', 'docker/build-push-action'].map((s) => vt(day, s)); expect(v.every((x, i) => x >= 0 && (i === 0 || x > v[i - 1])), 'checkout, buildx, login, build-push').toBe(true) })
test('Đẩy image gắn theo commit', () => { const w = bay('docker/build-push-action'); expect(w.push).toBe(true); expect(String(w.tags ?? '')).toMatch(/ghcr\.io\/caycode\/api:\$\{\{\s*github\.sha\s*\}\}/); expect(/:latest/.test(String(w.tags)) && !/github\.sha/.test(String(w.tags)), 'chỉ dùng latest').toBe(false) })
test('Có cache cho Docker', () => { const w = bay('docker/build-push-action'); expect(w['cache-from'] ?? '').toContain('type=gha'); expect(w['cache-to'] ?? '').toContain('type=gha') })
@@hints
- needs, if, permissions, runs-on, steps đều là khóa của job day-image.
- Khi job có permissions riêng thì phải ghi lại cả contents: read.

@@lesson tk-quet | Bước 5: quét lỗ hổng | medium | 12
@@theory
Image có hàng trăm gói từ hệ điều hành và npm. Công cụ như **Trivy** so chúng với cơ sở dữ liệu lỗ hổng đã biết.

Trớ trêu là chính công cụ quét cũng có thể bị tấn công, nên cách chạy nó trong image có phiên bản cố định thường dễ kiểm soát hơn là một action lạ:

```yaml
- run: >
    docker run --rm aquasec/trivy:0.77.0 image
    --exit-code 1 --severity CRITICAL
    --ignore-unfixed ghcr.io/ten/app:1.0
```

- `--exit-code 1`: có lỗ hổng thì bước này **đỏ**. Thiếu nó thì quét xong chỉ để ngắm
- `--ignore-unfixed`: bỏ qua lỗ hổng chưa có bản vá, vì bạn chưa làm gì được
- `>` trong YAML gộp nhiều dòng thành một dòng

Đừng đặt ngưỡng quá thấp. CI đỏ suốt ngày thì mọi người sẽ học cách lờ nó đi.
@@task
Thêm job `quet` sau `day-image`:

- Quyền `packages: read`, đăng nhập `ghcr.io` để kéo được image
- Một bước `run` dùng `trivy image` để quét `ghcr.io/caycode/api:${{ github.sha }}`
- Có `--exit-code 1`, `--severity` gồm `HIGH` và `CRITICAL`, `--ignore-unfixed`
@@solution
name: CI/CD
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  kiem-tra:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test

  day-image:
    needs: kiem-tra
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        with:
          push: true
          tags: ghcr.io/caycode/api:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  quet:
    needs: day-image
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      packages: read
    steps:
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - run: >
          docker run --rm -v "$HOME/.docker/config.json:/root/.docker/config.json:ro"
          aquasec/trivy:0.77.0 image
          --exit-code 1 --severity HIGH,CRITICAL --ignore-unfixed
          ghcr.io/caycode/api:${{ github.sha }}
@@tests
const quet = viec.quet
const lenh = (quet?.steps ?? []).map((b) => b.run ?? '').find((r) => /trivy/.test(r)) ?? ''
test('Quét sau khi đẩy image', () => { expect([quet?.needs].flat()).toContain('day-image'); expect(quet.permissions?.packages).toBe('read'); expect(vt(quet, 'docker/login-action') >= 0, 'có đăng nhập').toBe(true) })
test('Quét đúng image vừa build', () => { expect(lenh).toMatch(/ghcr\.io\/caycode\/api:\$\{\{\s*github\.sha\s*\}\}/) })
test('Có lỗ hổng thì dừng pipeline', () => { expect(lenh).toMatch(/--exit-code[ =]1/) })
test('Ngưỡng hợp lý', () => { expect(lenh).toMatch(/--severity[ =](HIGH,CRITICAL|CRITICAL,HIGH)/); expect(lenh).toContain('--ignore-unfixed') })
@@hints
- Job mới chạy trên máy mới, nên phải docker login lại.
- Dùng run: > rồi xuống dòng thụt vào để viết lệnh dài cho dễ đọc.
- Nhiều mức ngăn cách bằng dấu phẩy, không có dấu cách: HIGH,CRITICAL

@@lesson tk-deploy | Bước 6: staging rồi production | hard | 16
@@theory
Hai môi trường, **cùng một image**. Đây là nguyên tắc *build once, deploy many*: thứ bạn đã thử ở staging chính là thứ lên production, không build lại.

`environment` cho bạn ba thứ: nút duyệt, bí mật riêng từng môi trường, và lịch sử deploy. Người duyệt được cấu hình trong phần cài đặt của repo, không nằm trong file này.

```yaml
environment:
  name: staging
  url: https://staging.vd.vn
```

Sau khi deploy phải **thử thật**. Lệnh dưới gọi lại vài lần, vẫn hỏng thì bước đỏ:

```bash
curl --fail --retry 5 --retry-all-errors https://staging.vd.vn/health/ready
```

Thiếu `--fail` thì curl coi trang lỗi 500 là thành công.
@@task
Thêm hai job:

- `staging`: sau `quet`, `environment` tên `staging` với url `https://staging.caycode.vn`. Chạy `./deploy.sh staging ${{ github.sha }}`, rồi kiểm tra `https://staging.caycode.vn/health/ready` bằng `curl` có `--fail` và `--retry`
- `production`: sau `staging`, `environment` tên `production`, `./deploy.sh production ${{ github.sha }}`, rồi kiểm tra `https://caycode.vn/health/ready` cùng cách
- Cả hai có `concurrency` theo tên môi trường, không hủy giữa chừng, và checkout trước khi chạy script
@@solution
name: CI/CD
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  kiem-tra:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test

  day-image:
    needs: kiem-tra
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        with:
          push: true
          tags: ghcr.io/caycode/api:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  quet:
    needs: day-image
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      packages: read
    steps:
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - run: >
          docker run --rm -v "$HOME/.docker/config.json:/root/.docker/config.json:ro"
          aquasec/trivy:0.77.0 image
          --exit-code 1 --severity HIGH,CRITICAL --ignore-unfixed
          ghcr.io/caycode/api:${{ github.sha }}

  staging:
    needs: quet
    runs-on: ubuntu-latest
    timeout-minutes: 10
    environment:
      name: staging
      url: https://staging.caycode.vn
    concurrency:
      group: deploy-staging
      cancel-in-progress: false
    steps:
      - uses: actions/checkout@v7
      - run: ./deploy.sh staging ${{ github.sha }}
      - run: curl --fail --retry 5 --retry-all-errors https://staging.caycode.vn/health/ready

  production:
    needs: staging
    runs-on: ubuntu-latest
    timeout-minutes: 10
    environment:
      name: production
      url: https://caycode.vn
    concurrency:
      group: deploy-production
      cancel-in-progress: false
    steps:
      - uses: actions/checkout@v7
      - run: ./deploy.sh production ${{ github.sha }}
      - run: curl --fail --retry 5 --retry-all-errors https://caycode.vn/health/ready
@@tests
const { staging, production } = viec
const mt = (j) => j?.environment?.name ?? j?.environment
const thu = (j) => (j?.steps ?? []).map((b) => b.run ?? '').find((r) => r.includes('curl')) ?? ''
test('Thứ tự: quét, staging, production', () => { expect([staging?.needs].flat()).toContain('quet'); expect([production?.needs].flat()).toContain('staging') })
test('Hai môi trường riêng', () => { expect([mt(staging), mt(production)]).toEqual(['staging', 'production']); expect(staging.environment.url).toBe('https://staging.caycode.vn') })
test('Cùng một image cho cả hai', () => { for (const [ten, j] of [['staging', staging], ['production', production]]) { const v = vt(j, './deploy.sh'); expect(j.steps[v]?.run ?? '').toMatch(new RegExp('\\./deploy\\.sh ' + ten + ' \\$\\{\\{\\s*github\\.sha\\s*\\}\\}')); expect(vt(j, 'actions/checkout') >= 0 && vt(j, 'actions/checkout') < v, 'checkout trước khi deploy').toBe(true) } })
test('Thử lại sau khi deploy', () => { expect(thu(staging)).toContain('https://staging.caycode.vn/health/ready'); expect(thu(production)).toContain('https://caycode.vn/health/ready'); for (const j of [staging, production]) { expect(/--fail|(^|\s)-\w*f/.test(thu(j)), 'curl có --fail').toBe(true); expect(thu(j)).toContain('--retry') } })
test('Không hủy khi đang deploy', () => { for (const j of [staging, production]) { expect(!!j.concurrency?.group, 'có concurrency').toBe(true); expect(j.concurrency['cancel-in-progress'] ?? false).toBe(false) } expect(staging.concurrency.group === production.concurrency.group, 'hai môi trường dùng chung nhóm').toBe(false) })
@@hints
- Hai job gần như giống nhau, chỉ khác tên môi trường và tên miền.
- environment, concurrency và needs đều là khóa của job.
- Bước kiểm tra: curl --fail --retry 5 --retry-all-errors <địa chỉ>
