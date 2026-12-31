@@unit do-4 | devops | Để dành | Kubernetes vừa đủ dùng | yaml
@@summary
Có 50 container trên 10 máy thì ai khởi động lại cái bị sập lúc 3 giờ sáng? Bạn viết những file mà một lập trình viên hay phải đọc và sửa nhất trong Kubernetes.
@@later
Khi công ty bạn dùng Kubernetes. Docker và CI/CD đủ cho hầu hết dự án đầu tay.
@@goals
- Hiểu Pod, Deployment, Service nối với nhau bằng nhãn
- Đặt probe và giới hạn tài nguyên để cập nhật không gián đoạn
- Mở app ra ngoài bằng Gateway API
- Biết khi nào không cần Kubernetes
@@guide
- Cài kind hoặc bật Kubernetes trong Docker Desktop, rồi kubectl apply từng file bạn viết.
- Khi có sự cố, ba lệnh đầu tiên luôn là kubectl get pods, kubectl describe pod, kubectl logs.
- Lập trình viên web chỉ cần hiểu chương này. Quản trị cụm là một nghề riêng.
@@project
Chạy app của bạn trên kind với 3 bản. Xóa một Pod bằng tay và xem Kubernetes dựng lại nó. Đổi image rồi xem rolling update.
@@docs
- Kubernetes: Concepts | https://kubernetes.io/docs/concepts/
- Kubernetes: Configure probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
- Gateway API | https://gateway-api.sigs.k8s.io/

@@lesson do-k8s-deploy | Deployment: luôn có đủ ba bản | medium | 11
@@theory
Với Kubernetes, bạn không ra lệnh "chạy cái này". Bạn **mô tả trạng thái mong muốn**: "luôn có 3 bản". Hệ thống liên tục so thực tế với mô tả rồi sửa cho khớp.

- **Pod**: một hoặc vài container chạy cùng nhau. Có thể chết bất cứ lúc nào
- **Deployment**: giữ cho đủ số Pod, và cập nhật dần khi đổi image

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: blog
spec:
  replicas: 2
  selector:
    matchLabels:
      app: blog
  template:            # khuôn để đúc Pod
    metadata:
      labels:
        app: blog      # phải khớp với selector
    spec:
      containers:
        - name: blog
          image: ghcr.io/toi/blog:1.4.2
          ports:
            - containerPort: 8080
```

Deployment tìm Pod của mình qua **nhãn**, nên `selector.matchLabels` phải khớp `template.metadata.labels`.

Mọi file Kubernetes đều có bốn phần: `apiVersion`, `kind`, `metadata`, `spec`.
@@task
Viết Deployment tên `api`:

- 3 bản, nhãn `app: api`
- Container tên `api`, image `ghcr.io/caycode/api:2.1.0`, cổng `3000`
- Biến môi trường `NODE_ENV` là `production`
- `DATABASE_URL` lấy từ Secret tên `api-bi-mat`, khóa `database-url`, qua `valueFrom.secretKeyRef`
@@file
k8s/deployment.yaml
@@starter
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 1
@@solution
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: ghcr.io/caycode/api:2.1.0
          ports:
            - containerPort: 3000
          env:
            - name: NODE_ENV
              value: production
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: api-bi-mat
                  key: database-url
@@tests
const s = config?.spec ?? {}
const c = s.template?.spec?.containers?.[0] ?? {}
test('Đúng loại và tên', () => { expect([config.apiVersion, config.kind, config.metadata?.name]).toEqual(['apps/v1', 'Deployment', 'api']) })
test('Ba bản', () => { expect(s.replicas).toBe(3) })
test('Nhãn của khuôn khớp với selector', () => { expect(s.selector?.matchLabels).toEqual({ app: 'api' }); expect(s.template?.metadata?.labels?.app).toBe('api') })
test('Container', () => { expect([c.name, c.image]).toEqual(['api', 'ghcr.io/caycode/api:2.1.0']); expect(c.ports?.[0]?.containerPort).toBe(3000) })
test('Biến thường và biến bí mật', () => { const e = Object.fromEntries((c.env ?? []).map((x) => [x.name, x])); expect(e.NODE_ENV?.value).toBe('production'); expect(e.DATABASE_URL?.valueFrom?.secretKeyRef).toMatchObject({ name: 'api-bi-mat', key: 'database-url' }); expect(e.DATABASE_URL.value).toBeUndefined() })
@@hints
- Bắt đầu từ ví dụ trong phần lý thuyết, đổi tên, số bản và image.
- env là mảng các object có name và value.
- Với DATABASE_URL, thay value bằng valueFrom, bên trong là secretKeyRef có name và key.

@@lesson do-k8s-probe | Cập nhật không ai hay biết | hard | 15
@@theory
Rolling update tạo Pod mới rồi mới tắt Pod cũ. Nhưng Kubernetes chỉ biết container **đã khởi động**, không biết app **đã sẵn sàng**. Không có probe thì trong vài giây khởi động, khách nhận lỗi 502.

Ba loại probe, ba câu hỏi khác nhau:

- `startupProbe`: khởi động xong chưa? Chưa xong thì hai loại kia chưa chạy
- `readinessProbe`: nhận khách được chưa? Hỏng thì **ngừng gửi request**, không khởi động lại
- `livenessProbe`: có bị treo không? Hỏng thì **khởi động lại**

**Sai lầm kinh điển**: liveness kiểm tra cả database. Database chậm một phút là toàn bộ Pod bị khởi động lại cùng lúc, sự cố nhỏ thành sự cố lớn. Liveness chỉ hỏi bản thân tiến trình.

```yaml
readinessProbe:
  httpGet: { path: /san-sang, port: 8080 }
  periodSeconds: 5
```

**Tài nguyên**: `requests` là phần được đặt chỗ, dùng để chọn máy. `limits` là trần. Vượt trần RAM thì bị giết (`OOMKilled`), vượt trần CPU thì chỉ bị chậm lại. Vì vậy nhiều đội đặt trần RAM nhưng không đặt trần CPU. `100m` là 0,1 nhân.

**Chiến lược**: `maxUnavailable: 0` và `maxSurge: 1` nghĩa là không bao giờ thiếu bản nào, mỗi lần thêm một bản mới.
@@task
Bổ sung cho Deployment:

- `readinessProbe` gọi `/health/ready`, `livenessProbe` gọi `/health/live`, đều ở cổng `3000`
- `requests`: `100m` CPU và `128Mi` RAM. `limits`: chỉ RAM `256Mi`
- Chiến lược `RollingUpdate`, `maxUnavailable` là `0`, `maxSurge` là `1`
- `securityContext` của container: `runAsNonRoot: true` và `allowPrivilegeEscalation: false`
@@file
k8s/deployment.yaml
@@starter
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: ghcr.io/caycode/api:2.1.0
          ports:
            - containerPort: 3000
          livenessProbe:
            httpGet:
              path: /health/ready
              port: 3000
@@solution
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0
      maxSurge: 1
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: ghcr.io/caycode/api:2.1.0
          ports:
            - containerPort: 3000
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 3000
            periodSeconds: 5
          livenessProbe:
            httpGet:
              path: /health/live
              port: 3000
            periodSeconds: 10
            failureThreshold: 3
          resources:
            requests:
              cpu: 100m
              memory: 128Mi
            limits:
              memory: 256Mi
          securityContext:
            runAsNonRoot: true
            allowPrivilegeEscalation: false
@@tests
const s = config?.spec ?? {}
const c = s.template?.spec?.containers?.[0] ?? {}
test('readiness hỏi đúng chỗ', () => { expect(c.readinessProbe?.httpGet).toMatchObject({ path: '/health/ready', port: 3000 }) })
test('liveness chỉ hỏi bản thân tiến trình', () => { expect(c.livenessProbe?.httpGet).toMatchObject({ path: '/health/live', port: 3000 }) })
test('Đặt chỗ tài nguyên', () => { expect(c.resources?.requests).toEqual({ cpu: '100m', memory: '128Mi' }) })
test('Trần RAM, không trần CPU', () => { expect(c.resources?.limits).toEqual({ memory: '256Mi' }) })
test('Không lúc nào thiếu bản', () => { expect(s.strategy?.type).toBe('RollingUpdate'); expect(s.strategy.rollingUpdate).toEqual({ maxUnavailable: 0, maxSurge: 1 }) })
test('Không chạy bằng root', () => { expect(c.securityContext).toMatchObject({ runAsNonRoot: true, allowPrivilegeEscalation: false }) })
@@hints
- strategy nằm ngay dưới spec ngoài cùng, ngang cấp với replicas.
- Probe, resources và securityContext nằm trong container, ngang cấp với image.
- limits chỉ có memory. Đừng thêm cpu.

@@lesson do-k8s-mang | Service và Gateway API | hard | 16
@@theory
Pod chết đi sống lại với địa chỉ IP mới mỗi lần. **Service** cho một địa chỉ cố định, và chia request cho mọi Pod có nhãn khớp:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: blog
spec:
  selector:
    app: blog        # tìm Pod theo nhãn
  ports:
    - port: 80         # cổng của Service
      targetPort: 8080 # cổng của container
```

Trong cụm, app khác gọi `http://blog`. Còn từ internet thì cần một cửa vào.

Trước đây người ta dùng **Ingress**, phổ biến nhất là controller `ingress-nginx`. Dự án đó đã **ngừng phát triển từ tháng 3/2026** và không còn bản vá bảo mật. Hướng thay thế được Kubernetes khuyên dùng là **Gateway API**, chia việc rõ hơn:

- `Gateway`: đội hạ tầng quản lý, mở cổng và chứng chỉ TLS
- `HTTPRoute`: đội ứng dụng quản lý, nói đường dẫn nào đi vào Service nào

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: blog
spec:
  parentRefs:
    - name: cong-chinh
  hostnames: ["blog.vd.vn"]
  rules:
    - matches:
        - path: { type: PathPrefix, value: / }
      backendRefs:
        - name: blog
          port: 80
```

`backendRefs` có nhiều mục kèm `weight` thì chia lưu lượng theo tỷ lệ. Đó là cách làm **canary**: cho 10% khách dùng thử bản mới.

Nhiều tài liệu trong một file YAML ngăn cách bằng `---`.
@@task
Viết một file gồm **hai** tài liệu:

1. `Service` tên `api`, tìm Pod có nhãn `app: api`, cổng `80` trỏ tới cổng `3000` của container
2. `HTTPRoute` tên `api`:
   - Gắn vào Gateway tên `cong-chinh`, tên miền `caycode.vn`
   - Đường dẫn bắt đầu bằng `/api` chia **90%** cho Service `api` và **10%** cho `api-moi`, đều cổng 80
@@file
k8s/mang.yaml
@@starter
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  ports:
    - port: 3000
@@solution
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector:
    app: api
  ports:
    - port: 80
      targetPort: 3000
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: api
spec:
  parentRefs:
    - name: cong-chinh
  hostnames:
    - caycode.vn
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /api
      backendRefs:
        - name: api
          port: 80
          weight: 90
        - name: api-moi
          port: 80
          weight: 10
@@tests
const sv = docs.find((d) => d?.kind === 'Service')
const rt = docs.find((d) => d?.kind === 'HTTPRoute')
test('Có đủ hai tài liệu', () => { expect(docs.map((d) => d?.kind).toSorted()).toEqual(['HTTPRoute', 'Service']) })
test('Service tìm Pod theo nhãn', () => { expect(sv?.spec?.selector).toEqual({ app: 'api' }) })
test('Cổng 80 trỏ tới 3000', () => { expect(sv?.spec?.ports?.[0]).toMatchObject({ port: 80, targetPort: 3000 }) })
test('HTTPRoute gắn đúng cổng và tên miền', () => { expect(rt?.apiVersion).toBe('gateway.networking.k8s.io/v1'); expect(rt.metadata?.name).toBe('api'); expect(rt.spec?.parentRefs?.[0]?.name).toBe('cong-chinh'); expect(rt.spec.hostnames).toEqual(['caycode.vn']) })
test('Khớp đường dẫn /api', () => { expect(rt?.spec?.rules?.[0]?.matches?.[0]?.path).toEqual({ type: 'PathPrefix', value: '/api' }) })
test('Chia 90/10 cho bản mới', () => { const b = rt?.spec?.rules?.[0]?.backendRefs ?? []; const t = b.reduce((x, y) => x + (y.weight ?? 1), 0); expect(b.map((x) => [x.name, x.port, x.weight / t])).toEqual([['api', 80, 0.9], ['api-moi', 80, 0.1]]) })
@@hints
- Giữa hai tài liệu có một dòng chỉ gồm ba dấu gạch ngang ---
- Service: selector là app: api, còn port và targetPort nằm trong cùng một phần tử của ports.
- backendRefs có hai phần tử, mỗi cái có name, port, weight.

@@quiz do-4-quiz | Ôn tập
? Pod báo `CrashLoopBackOff`. Lệnh nào nên chạy đầu tiên?
+ kubectl logs <pod> --previous
- kubectl delete deployment
- kubectl scale --replicas=100
> Container vừa chết nên log hiện tại có thể trống. --previous xem log của lần chạy trước.
? Readiness probe thất bại thì điều gì xảy ra?
- Pod bị khởi động lại
+ Pod bị tạm bỏ khỏi Service, không nhận request nữa
- Deployment quay về bản cũ
> Khởi động lại là việc của liveness probe.
? Startup nhỏ, một app Express và một database, hai lập trình viên. Lựa chọn hợp lý?
- Tự dựng cụm Kubernetes ba master
+ Một dịch vụ chạy container có sẵn như Cloud Run, Fly.io, Render hoặc một máy ảo với Compose
- Service mesh
> Kubernetes có cái giá về công sức vận hành. Chỉ dùng khi lợi ích lớn hơn cái giá đó.
? `Secret` của Kubernetes mặc định bảo vệ dữ liệu thế nào?
- Mã hóa bằng AES
+ Chỉ mã hóa kiểu base64, ai đọc được Secret là đọc được nội dung
- Không ai đọc được
> base64 không phải mã hóa bảo mật. Cần bật mã hóa ở etcd, giới hạn RBAC, hoặc dùng kho bí mật ngoài.
? GitOps (Argo CD, Flux) nghĩa là gì?
- Chạy Git trong container
+ Trạng thái mong muốn nằm trong Git, một công cụ trong cụm tự kéo về và giữ cho khớp
- Mỗi Pod có một repo riêng
> Muốn đổi thì mở pull request, muốn lùi thì revert commit. Lịch sử Git là nhật ký vận hành.
? Vì sao dự án mới không nên chọn ingress-nginx?
- Vì nó quá chậm
- Vì nó chỉ chạy trên AWS
+ Vì dự án đã ngừng từ tháng 3/2026, không còn bản vá bảo mật
> Kubernetes khuyên chuyển sang Gateway API hoặc một controller khác còn được bảo trì.
