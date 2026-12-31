import { handleNginx, NginxError, parseNginx, portsOf, serversOf, find, type Directive, type HttpRequest, type HttpResponse } from './nginx.ts'

export interface FileNode { kind: 'file' | 'dir' | 'link'; mode: number; owner: string; group: string; text: string; target?: string; /** số ngày tuổi, cho find -mtime */ age?: number }
export interface User { home: string; groups: Set<string>; password: boolean; uid: number }
export interface Service { active: boolean; enabled: boolean; log: string[]; /** unit do người dùng viết */ custom?: boolean; failed?: boolean; proc?: Process }
export interface Process { pid: number; cmd: string; user: string; port?: number; host?: string; cwd: string; env: Record<string, string>; from: 'service' | 'shell' | 'nohup'; app?: string }
export interface Database { owner: string; tables: Map<string, number> }

export class ShellError extends Error {
  code: number
  constructor(message: string, code = 1) {
    super(message)
    this.code = code
  }
}

export const NODE_OLD = '18.19.1'
export const NODE_NEW = '24.18.0'
const UNITS: Record<string, string> = { nginx: 'A high performance web server and a reverse proxy server', postgresql: 'PostgreSQL RDBMS', ssh: 'OpenBSD Secure Shell server', cron: 'Regular background program processing daemon', redis: 'Advanced key-value store', ufw: 'Uncomplicated firewall' }

export class Machine {
  files = new Map<string, FileNode>()
  users = new Map<string, User>()
  packages = new Set<string>()
  services = new Map<string, Service>()
  procs: Process[] = []
  firewall = { on: false, allow: new Set<string>() }
  crontabs = new Map<string, string>()
  dbUsers = new Map<string, string>()
  dbs = new Map<string, Database>()
  sources = new Set<string>()
  updated = false
  nodeVersion = ''
  clock = 0
  private pid = 900
  private nginx: Directive[] | null = null
  private sshd = ''
  world: World
  name: string
  ip: string

  constructor(world: World, name: string, ip: string) {
    this.world = world
    this.name = name
    this.ip = ip
    for (const d of ['/', '/etc', '/home', '/var', '/var/log', '/var/www', '/tmp', '/opt', '/usr', '/usr/bin', '/usr/local', '/usr/local/bin', '/etc/systemd', '/etc/systemd/system', '/etc/cron.d', '/etc/ssh', '/srv', '/var/backups']) this.files.set(d, dir('root'))
    this.files.get('/tmp')!.mode = 0o777
    this.addUser('root')
    this.write('/etc/hostname', name + '\n')
  }

  // Hệ thống file
  norm(path: string, cwd = '/', home = '/root') {
    if (path === '~' || path.startsWith('~/')) path = home + path.slice(1)
    if (!path.startsWith('/')) path = cwd + '/' + path
    const out: string[] = []
    for (const p of path.split('/')) {
      if (p === '..') out.pop()
      else if (p && p !== '.') out.push(p)
    }
    return '/' + out.join('/')
  }
  /** Đi qua các liên kết để tới đường dẫn thật */
  real(path: string, last = true): string {
    let cur = ''
    const parts = path.split('/').filter(Boolean)
    for (let i = 0; i < parts.length; i++) {
      cur += '/' + parts[i]
      const n = this.files.get(cur)
      if (n?.kind === 'link' && (last || i < parts.length - 1)) {
        const to = this.norm(n.target!, cur.slice(0, cur.lastIndexOf('/')) || '/')
        if (to === cur) return cur
        return this.real(this.norm([to, ...parts.slice(i + 1)].join('/')), last)
      }
    }
    return cur || '/'
  }
  node = (path: string) => this.files.get(this.real(path))
  text(path: string) {
    const n = this.node(path)
    return n?.kind === 'file' ? n.text : undefined
  }
  list(path: string) {
    const p = this.real(path)
    const pre = p === '/' ? '/' : p + '/'
    return [...this.files.keys()].filter((f) => f !== '/' && f.startsWith(pre) && !f.slice(pre.length).includes('/')).map((f) => f.slice(pre.length)).sort()
  }
  write(path: string, text: string, owner = 'root', mode?: number) {
    const p = this.real(path)
    const old = this.files.get(p)
    if (old?.kind === 'dir') throw new ShellError(`${path}: Is a directory`)
    if (old) {
      old.text = text
      delete old.age
      if (mode) old.mode = mode
      return
    }
    const up = p.slice(0, p.lastIndexOf('/')) || '/'
    if (this.files.get(up)?.kind !== 'dir') throw new ShellError(`${path}: No such file or directory`)
    this.files.set(p, { kind: 'file', mode: mode ?? 0o644, owner, group: owner, text })
  }
  mkdirs(path: string, owner = 'root', mode = 0o755) {
    let cur = ''
    for (const p of path.split('/').filter(Boolean)) {
      cur = this.real(cur + '/' + p)
      const n = this.files.get(cur)
      if (n && n.kind !== 'dir') throw new ShellError(`cannot create directory '${path}': Not a directory`)
      if (!n) this.files.set(cur, dir(owner, mode))
    }
  }
  remove(path: string) {
    for (const f of [...this.files.keys()]) if (f === path || f.startsWith(path + '/')) this.files.delete(f)
  }
  can(user: string, path: string, bit: 4 | 2 | 1) {
    if (user === 'root') return true
    const n = this.files.get(this.real(path))
    if (!n) return false
    const g = this.users.get(user)?.groups
    return !!(n.mode & (bit << (n.owner === user ? 6 : g?.has(n.group) ? 3 : 0)))
  }
  /** Đọc được file thì mọi thư mục phía trên cũng phải cho đi qua */
  reach(user: string, path: string) {
    const parts = this.real(path).split('/').filter(Boolean)
    return parts.slice(0, -1).every((_, i) => this.can(user, '/' + parts.slice(0, i + 1).join('/'), 1))
  }

  addUser(name: string, password = true) {
    const home = name === 'root' ? '/root' : `/home/${name}`
    this.users.set(name, { home, groups: new Set([name]), password, uid: name === 'root' ? 0 : 1000 + [...this.users.keys()].filter((u) => u !== 'root').length })
    this.mkdirs(home, name, name === 'root' ? 0o700 : 0o750)
  }

  // Dịch vụ
  service(name: string) {
    name = name.replace(/\.service$/, '').replace(/^sshd$/, 'ssh').replace(/^redis-server$/, 'redis')
    return { name, unit: this.services.get(name) }
  }
  describe = (name: string) => UNITS[name] ?? this.unitValue(name, 'Description') ?? name
  unitText = (name: string) => this.text(`/etc/systemd/system/${name}.service`)
  unitValue(name: string, key: string) {
    return this.unitText(name)?.split('\n').map((l) => l.trim()).find((l) => l.startsWith(key + '='))?.slice(key.length + 1).trim()
  }
  reloadUnits() {
    for (const f of this.list('/etc/systemd/system')) {
      const name = f.match(/^([\w@.-]+)\.service$/)?.[1]
      if (name && !this.services.has(name)) this.services.set(name, { active: false, enabled: false, log: [], custom: true })
    }
  }
  start(name: string) {
    const s = this.services.get(name)!
    s.failed = false
    if (name === 'nginx') {
      const conf = this.nginxConf()
      this.nginx = conf
    }
    if (name === 'ssh') this.sshd = this.text('/etc/ssh/sshd_config') ?? ''
    if (s.custom) {
      this.stopProc(s)
      const fail = (why: string) => {
        s.active = false
        s.failed = true
        s.log.push(why)
        throw new ShellError(`Job for ${name}.service failed because the control process exited with error code.\nSee "systemctl status ${name}.service" and "journalctl -xeu ${name}.service" for details.`)
      }
      const exec = this.unitValue(name, 'ExecStart')
      if (!exec) throw new ShellError(`Failed to start ${name}.service: Unit ${name}.service has a bad unit file setting.\n(ExecStart bị thiếu)`)
      if (!exec.startsWith('/')) throw new ShellError(`Failed to start ${name}.service: Unit ${name}.service has a bad unit file setting.\n(ExecStart phải bắt đầu bằng đường dẫn đầy đủ, ví dụ /usr/bin/node)`)
      const user = this.unitValue(name, 'User') || 'root'
      if (!this.users.has(user)) fail(`${name}.service: Failed to determine user credentials: No such process`)
      const cwd = this.unitValue(name, 'WorkingDirectory') || '/'
      if (this.node(cwd)?.kind !== 'dir') fail(`${name}.service: Changing to the requested working directory failed: No such file or directory`)
      const env: Record<string, string> = {}
      for (const l of this.unitText(name)!.split('\n')) {
        const e = l.trim().match(/^Environment="?(\w+)=(.*?)"?$/)
        if (e) env[e[1]] = e[2]
        const f = l.trim().match(/^EnvironmentFile=(-?)(.+)$/)
        if (f) {
          const t = this.text(f[2].trim())
          if (t === undefined && !f[1]) fail(`${name}.service: Failed to load environment files: No such file or directory`)
          Object.assign(env, readEnv(t ?? ''))
        }
      }
      try {
        s.proc = this.launch(exec.split(/\s+/), { user, cwd, env, from: 'service' }, (l) => s.log.push(l))
      } catch (e) {
        fail((e as Error).message)
      }
    }
    s.active = true
    s.log.push(`Started ${name}.service - ${this.describe(name)}.`)
  }
  private stopProc(s: Service) {
    this.procs = this.procs.filter((p) => p !== s.proc)
    s.proc = undefined
  }
  stop(name: string) {
    const s = this.services.get(name)!
    this.stopProc(s)
    if (s.active) s.log.push(`Stopped ${name}.service - ${this.describe(name)}.`)
    s.active = false
    s.failed = false
  }
  reload(name: string) {
    if (name === 'nginx') this.nginx = this.nginxConf()
    if (name === 'ssh') this.sshd = this.text('/etc/ssh/sshd_config') ?? ''
  }
  /** Tiến trình chết đột ngột: systemd chỉ bật lại nếu unit có Restart= */
  kill(name: string) {
    const s = this.services.get(name)
    if (!s) return
    this.stopProc(s)
    s.log.push(`${name}.service: Main process exited, code=killed, status=9/KILL`)
    s.active = false
    if (/^(always|on-failure|on-abnormal)$/.test(this.unitValue(name, 'Restart') ?? '')) {
      s.log.push(`${name}.service: Scheduled restart job, restart counter is at 1.`)
      this.start(name)
    }
  }
  reboot() {
    this.procs = []
    for (const [name, s] of this.services) {
      this.stop(name)
      if (s.enabled) try { this.start(name) } catch { /* không lên được thì nằm lại ở trạng thái failed */ }
    }
  }

  // nginx
  nginxConf(): Directive[] {
    const out: Directive[] = []
    for (const [d, only] of [['/etc/nginx/conf.d', /\.conf$/], ['/etc/nginx/sites-enabled', /./]] as const)
      for (const f of this.list(d)) {
        if (!only.test(f)) continue
        const path = `${d}/${f}`
        const text = this.text(path)
        if (text === undefined) throw new ShellError(`nginx: [emerg] open() "${path}" failed (2: No such file or directory) in /etc/nginx/nginx.conf:60\nnginx: configuration file /etc/nginx/nginx.conf test failed`)
        try {
          out.push(...parseNginx(text))
        } catch (e) {
          throw new ShellError(`nginx: [emerg] ${(e as Error).message} in ${path}:${(e as NginxError).line}\nnginx: configuration file /etc/nginx/nginx.conf test failed`)
        }
      }
    for (const s of serversOf(out))
      if (portsOf(s).some((l) => l.ssl)) {
        const cert = find(s.block!, 'ssl_certificate')?.args[0]
        if (!cert) throw new ShellError('nginx: [emerg] no "ssl_certificate" is defined for the "listen ... ssl" directive\nnginx: configuration file /etc/nginx/nginx.conf test failed')
        if (this.text(cert) === undefined) throw new ShellError(`nginx: [emerg] cannot load certificate "${cert}": BIO_new_file() failed (No such file or directory)\nnginx: configuration file /etc/nginx/nginx.conf test failed`)
      }
    return out
  }

  // Mạng
  listening(): { port: number; host: string; name: string; user: string }[] {
    const on = (n: string) => this.services.get(n)?.active
    const out = this.procs.filter((p) => p.port).map((p) => ({ port: p.port!, host: p.host!, name: p.cmd.split(' ')[0].split('/').at(-1)!, user: p.user }))
    if (on('ssh')) out.push({ port: 22, host: '0.0.0.0', name: 'sshd', user: 'root' })
    if (on('postgresql')) out.push({ port: 5432, host: /listen_addresses\s*=\s*'\*'/.test(this.text('/etc/postgresql/16/main/postgresql.conf') ?? '') ? '0.0.0.0' : '127.0.0.1', name: 'postgres', user: 'postgres' })
    if (on('redis')) out.push({ port: 6379, host: '127.0.0.1', name: 'redis-server', user: 'redis' })
    if (on('nginx')) for (const port of new Set(serversOf(this.nginx ?? []).flatMap(portsOf).map((l) => l.port))) out.push({ port, host: '0.0.0.0', name: 'nginx', user: 'root' })
    return out.sort((a, b) => a.port - b.port)
  }
  /** Từ ngoài internet có vào được cổng này không */
  open(port: number) {
    return (!this.firewall.on || this.firewall.allow.has(String(port))) && this.listening().some((l) => l.port === port && l.host !== '127.0.0.1')
  }
  serve(req: HttpRequest): HttpResponse | null {
    const l = this.listening().find((x) => x.port === req.port)
    if (!l) return null
    if (l.name === 'nginx') {
      const r = handleNginx(this.nginx!, req, {
        read: (p) => {
          const n = this.node(p)
          if (!n) return null
          if (!this.reach('www-data', p) || !this.can('www-data', p, 4)) return 'denied'
          return n.kind === 'dir' ? 'dir' : { text: n.text }
        },
        connect: (host, port, q) => {
          const m = host === 'localhost' || host === '127.0.0.1' ? this : this.world.find(host)
          return m?.serve({ ...q, port }) ?? null
        },
      })
      this.append('/var/log/nginx/access.log', `${req.ip} - - "${req.method} ${req.url} HTTP/1.1" ${r?.status ?? 0}\n`)
      if (r?.status === 502) this.append('/var/log/nginx/error.log', `connect() failed (111: Connection refused) while connecting to upstream, client: ${req.ip}, request: "${req.method} ${req.url} HTTP/1.1"\n`)
      return r
    }
    const p = this.procs.find((x) => x.port === req.port)
    return p ? this.world.answer(this, p, req) : null
  }
  private append(path: string, text: string) {
    const n = this.node(path)
    if (n) n.text += text
  }
  cert() {
    return serversOf(this.nginx ?? []).filter((s) => portsOf(s).some((l) => l.ssl)).flatMap((s) => this.text(find(s.block!, 'ssl_certificate')!.args[0])?.match(/CN=(.+)/)?.[1].split(',') ?? [])
  }

  /** Chạy một chương trình Node. Ném lỗi nếu nó chết ngay lúc khởi động. */
  launch(argv: string[], o: { user: string; cwd: string; env: Record<string, string>; from: Process['from'] }, log: (l: string) => void): Process {
    const bin = argv[0].split('/').at(-1)!
    let file = argv.slice(1).find((a) => !a.startsWith('-'))
    if (bin === 'npm') file = 'server.js'
    if (argv[0].startsWith('/') && !this.node(argv[0])) throw new ShellError(`Failed to locate executable ${argv[0]}: No such file or directory`, 203)
    if (bin !== 'node' && bin !== 'npm') throw new ShellError(`${argv[0]}: máy giả lập chỉ biết chạy chương trình Node`, 127)
    if (!this.nodeVersion) throw new ShellError(`${bin}: command not found`, 127)
    const envFile = argv.find((a) => a.startsWith('--env-file='))?.slice(11)
    const env = { ...o.env }
    if (envFile) {
      const t = this.text(this.norm(envFile, o.cwd))
      if (t === undefined) throw new ShellError(`node: ${envFile}: not found`, 9)
      Object.assign(env, { ...readEnv(t), ...o.env })
    }
    const path = this.norm(file ?? 'server.js', o.cwd)
    const code = this.text(path)
    if (code === undefined) throw new ShellError(`node:internal/modules/cjs/loader:1386\nError: Cannot find module '${path}'\n    at Module._resolveFilename\n  code: 'MODULE_NOT_FOUND'`)
    if (!this.can(o.user, path, 4) || !this.reach(o.user, path)) throw new ShellError(`Error: EACCES: permission denied, open '${path}'`)
    const p: Process = { pid: ++this.pid, cmd: argv.join(' '), user: o.user, cwd: path.slice(0, path.lastIndexOf('/')), env, from: o.from, app: path }
    this.world.boot(this, p, code, log)
    if (p.port && this.listening().some((l) => l.port === p.port)) throw new ShellError(`Error: listen EADDRINUSE: address already in use :::${p.port}`)
    if (p.port && p.port < 1024 && o.user !== 'root') throw new ShellError(`Error: listen EACCES: permission denied 0.0.0.0:${p.port}`)
    this.procs.push(p)
    return p
  }

  // SSH
  sshOption(key: string, fallback: string) {
    return this.sshd.split('\n').map((l) => l.trim().match(/^(\w+)\s+(\S+)/)).find((m) => m?.[1].toLowerCase() === key.toLowerCase())?.[2] ?? fallback
  }
  /** null là vào được, chuỗi là lý do bị từ chối */
  login(user: string, how: { key?: string; password?: boolean }): string | null {
    const u = this.users.get(user)
    const root = this.sshOption('PermitRootLogin', 'prohibit-password')
    const home = u?.home
    const keyOk = !!u && !!how.key && this.sshOption('PubkeyAuthentication', 'yes') === 'yes' && !!this.text(`${home}/.ssh/authorized_keys`)?.split('\n').some((l) => l.trim() === how.key)
      && [home!, `${home}/.ssh`, `${home}/.ssh/authorized_keys`].every((p) => { const n = this.node(p)!; return !(n.mode & 0o022) && (n.owner === user || n.owner === 'root') }) && this.can(user, `${home}/.ssh/authorized_keys`, 4)
    if (keyOk && !(user === 'root' && root === 'no')) return null
    const passOk = !!u?.password && !!how.password && this.sshOption('PasswordAuthentication', 'yes') === 'yes' && !(user === 'root' && root !== 'yes')
    return passOk ? null : `${user}@${this.ip}: Permission denied (publickey${this.sshOption('PasswordAuthentication', 'yes') === 'yes' ? ',password' : ''}).`
  }
}

export const dir = (owner: string, mode = 0o755): FileNode => ({ kind: 'dir', mode, owner, group: owner, text: '' })
export const readEnv = (t: string): Record<string, string> =>
  Object.fromEntries(t.split('\n').map((l) => l.match(/^\s*(?:export\s+)?(\w+)\s*=\s*(.*?)\s*$/)).filter((m) => !!m).map((m) => [m[1], m[2].replace(/^(['"])(.*)\1$/, '$2')]))

/** Cửa hàng sách mẫu: các phiên bản của kho code mà người học deploy */
const server = (v: string, extra = '') => `import express from 'express'
import pg from 'pg'
${extra}
const { DATABASE_URL, PORT = 3000, HOST = '0.0.0.0' } = process.env
if (!DATABASE_URL) throw new Error('Thiếu DATABASE_URL')

const db = new pg.Pool({ connectionString: DATABASE_URL })
await db.query('select 1')

const app = express()
app.get('/api/health', (req, res) => res.json({ ok: true, version: '${v}' }))
app.get('/api/sach', async (req, res) => {
  const { rows } = await db.query('select * from sach')
  res.json(rows)
})
// Trả về những gì server nhìn thấy, để kiểm tra cấu hình nginx
app.get('/api/toi', (req, res) => res.json({
  ip: req.get('x-forwarded-for') ?? req.ip, host: req.get('host'), proto: req.get('x-forwarded-proto') ?? 'http',
}))
app.listen(PORT, HOST, () => console.log(\`Server chạy ở cổng \${PORT}\`))
`
export const REPO = 'https://git.example/ban/tiem-sach.git'
const tree = (v: string, extra?: string): Record<string, string> => ({
  'package.json': JSON.stringify({ name: 'tiem-sach', version: v, type: 'module', scripts: { start: 'node server.js', build: 'vite build', test: 'node --test' }, engines: { node: '>=22' }, dependencies: { express: '^5.3.0', pg: '^8.23.0' }, devDependencies: { vite: '^8.4.0' } }, null, 2) + '\n',
  'package-lock.json': '{ "name": "tiem-sach", "lockfileVersion": 3 }\n',
  'server.js': server(v, extra),
  'index.html': `<!doctype html>\n<title>Tiệm sách</title>\n<div id="root"></div>\n<script type="module" src="/src/main.jsx"></script>\n`,
  'src/main.jsx': `// Giao diện React của tiệm sách, bản ${v}\n`,
  'db/schema.sql': `create table sach (id serial primary key, ten text not null, gia int not null);\ninsert into sach (ten, gia) values ('Dế Mèn phiêu lưu ký', 65000), ('Số đỏ', 82000), ('Tắt đèn', 54000);\n`,
  '.env.example': 'PORT=3000\nDATABASE_URL=postgres://sach:mat-khau@localhost:5432/sach\n',
  '.gitignore': 'node_modules\ndist\n.env\n',
  'README.md': '# Tiệm sách\n\nnpm ci, npm run build, rồi node server.js\n',
})

export class World {
  machines = new Map<string, Machine>()
  dns = new Map<string, string>()
  /** Các commit của kho code, mới nhất ở cuối */
  commits: { id: string; message: string; files: Record<string, string> }[] = [{ id: '3f9a1c2', message: 'Bản đầu tiên', files: tree('1.0.0') }]
  laptop: Machine
  vps: Machine

  constructor() {
    this.laptop = new Machine(this, 'laptop', '198.51.100.7')
    this.vps = new Machine(this, 'vps', '203.0.113.10')
    for (const m of [this.laptop, this.vps]) this.machines.set(m.name, m)
    this.laptop.addUser('an')
    this.laptop.users.get('an')!.groups.add('sudo')
    this.laptop.packages = new Set(['git', 'nodejs', 'curl', 'openssh-client', 'rsync', 'dnsutils'])
    this.laptop.nodeVersion = NODE_NEW
    this.laptop.write('/usr/bin/node', '', 'root', 0o755)
    for (const [f, t] of Object.entries(this.commits[0].files)) {
      const p = `/home/an/tiem-sach/${f}`
      this.laptop.mkdirs(p.slice(0, p.lastIndexOf('/')), 'an')
      this.laptop.write(p, t, 'an')
    }
    this.prepare(this.vps)
    this.dns.set('tiemsach.example', this.vps.ip).set('www.tiemsach.example', this.vps.ip)
  }
  /** Ubuntu 24.04 mới tinh vừa thuê */
  prepare(v: Machine) {
    v.packages = new Set(['curl', 'openssh-server', 'sudo', 'ufw', 'cron', 'ca-certificates', 'openssl', 'rsync'])
    v.write('/etc/os-release', 'PRETTY_NAME="Ubuntu 24.04.4 LTS"\nID=ubuntu\nVERSION_ID="24.04"\n')
    v.write('/etc/ssh/sshd_config', '# Cấu hình SSH của máy chủ\nPort 22\nPermitRootLogin yes\nPubkeyAuthentication yes\nPasswordAuthentication yes\nX11Forwarding yes\n')
    v.services.set('ssh', { active: false, enabled: true, log: [] }).set('cron', { active: true, enabled: true, log: [] })
    v.start('ssh')
    v.users.set('www-data', { home: '/var/www', groups: new Set(['www-data']), password: false, uid: 33 })
    v.mkdirs('/root/.ssh', 'root', 0o700)
    v.mkdirs('/etc/sudoers.d')
  }
  find(host: string) {
    const ip = this.dns.get(host) ?? host
    return [...this.machines.values()].find((m) => m.ip === ip || m.name === host)
  }
  addMachine(name: string, ip: string) {
    const m = new Machine(this, name, ip)
    this.prepare(m)
    this.machines.set(name, m)
    return m
  }
  /** Đồng đội đẩy bản mới lên kho code */
  push(version: string, broken = false) {
    this.commits.push({ id: broken ? 'bad0c0d' : 'a71e' + version.replaceAll('.', ''), message: broken ? `Bản ${version} (lỡ tay)` : `Bản ${version}`, files: tree(version, broken ? "import './khong-ton-tai.js'" : '') })
  }

  /** Chạy thử server.js của kho mẫu: ném lỗi đúng như Node sẽ in ra */
  boot(m: Machine, p: Process, code: string, log: (l: string) => void) {
    if (/import express/.test(code)) {
      if (!m.node(p.cwd + '/node_modules/express') && !m.node(p.cwd + '/node_modules')) throw new ShellError(`Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'express' imported from ${p.app}`)
      if (Number(m.nodeVersion.split('.')[0]) < 22) throw new ShellError(`Error: tiem-sach cần Node 22 trở lên, máy đang có v${m.nodeVersion}`)
      if (/khong-ton-tai/.test(code)) throw new ShellError(`Error [ERR_MODULE_NOT_FOUND]: Cannot find module '${p.cwd}/khong-ton-tai.js' imported from ${p.app}`)
      if (!p.env.DATABASE_URL) throw new ShellError(`file://${p.app}:5\nif (!DATABASE_URL) throw new Error('Thiếu DATABASE_URL')\n\nError: Thiếu DATABASE_URL`)
      this.database(m, p.env.DATABASE_URL)
    }
    p.env.__v = code.match(/version: '([\d.]+)'/)?.[1] ?? '1.0.0'
    p.port = Number(p.env.PORT) || Number(code.match(/listen\((\d+)/)?.[1]) || 3000
    p.host = p.env.HOST || (/listen\(\d+,\s*['"](127\.0\.0\.1|localhost)/.test(code) ? '127.0.0.1' : '0.0.0.0')
    if (p.host === 'localhost') p.host = '127.0.0.1'
    log(`Server chạy ở cổng ${p.port}`)
  }
  database(m: Machine, url: string): Database {
    const x = url.match(/^postgres(?:ql)?:\/\/([^:]+):([^@]*)@([^:/]+)(?::(\d+))?\/([\w-]+)$/)
    if (!x) throw new ShellError(`Error: DATABASE_URL sai dạng, cần postgres://tên:mật-khẩu@máy:5432/database`)
    const [, user, pass, host, port = '5432', name] = x
    const at = host === 'localhost' || host === '127.0.0.1' ? m : this.find(host)
    const up = at?.listening().find((l) => l.port === Number(port) && l.name === 'postgres')
    if (!at || !up || (at !== m && up.host === '127.0.0.1')) throw new ShellError(`Error: connect ECONNREFUSED ${at?.ip === m.ip || !at ? '127.0.0.1' : at.ip}:${port}`)
    if (at !== m && at.firewall.on && !at.firewall.allow.has(port) && !at.firewall.allow.has(`${port}<${m.ip}`)) throw new ShellError(`Error: connect ETIMEDOUT ${at.ip}:${port}`)
    if (!at.dbUsers.has(user) || at.dbUsers.get(user) !== decodeURIComponent(pass)) throw new ShellError(`error: password authentication failed for user "${user}"`)
    const db = at.dbs.get(name)
    if (!db) throw new ShellError(`error: database "${name}" does not exist`)
    return db
  }
  answer(m: Machine, p: Process, req: HttpRequest): HttpResponse {
    const json = (status: number, body: unknown): HttpResponse => ({ status, headers: { 'content-type': 'application/json; charset=utf-8', 'x-powered-by': 'Express' }, body: JSON.stringify(body) })
    const path = req.url.split('?')[0]
    const code = m.text(p.app!) ?? ''
    if (path === '/api/health') return json(200, { ok: true, version: p.env.__v })
    if (path === '/api/toi') return json(200, { ip: req.headers['x-forwarded-for'] ?? req.ip, host: req.headers.host ?? req.host, proto: req.headers['x-forwarded-proto'] ?? 'http' })
    if (path === '/api/sach') {
      try {
        const n = this.database(m, p.env.DATABASE_URL).tables.get('sach')
        if (n === undefined) throw new Error('relation "sach" does not exist')
        return json(200, Array.from({ length: n }, (_, i) => ({ id: i + 1, ten: ['Dế Mèn phiêu lưu ký', 'Số đỏ', 'Tắt đèn'][i] ?? `Sách số ${i + 1}`, gia: [65000, 82000, 54000][i] ?? 50000 })))
      } catch (e) {
        m.services.forEach((s) => s.proc === p && s.log.push(`error: ${(e as Error).message}`))
        return json(500, { loi: 'Lỗi server' })
      }
    }
    return { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'x-powered-by': 'Express' }, body: `Cannot ${req.method} ${path}` }
  }

  /** Gửi request từ một máy tới một địa chỉ, đi qua DNS, tường lửa và TLS */
  fetch(from: Machine, url: string, o: { method?: string; headers?: Record<string, string>; body?: string; insecure?: boolean; resolve?: string } = {}): HttpResponse {
    const m = url.match(/^(?:(https?):\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/)
    if (!m) throw new ShellError(`curl: (3) URL rejected: ${url}`, 3)
    const [, scheme = 'http', host, p, path = '/'] = m
    const port = Number(p ?? (scheme === 'https' ? 443 : 80))
    const self = host === 'localhost' || host === '127.0.0.1' || host === from.ip
    const at = self ? from : o.resolve ? this.find(o.resolve) : this.find(host)
    if (!at) throw new ShellError(`curl: (6) Could not resolve host: ${host}`, 6)
    const refused = `curl: (7) Failed to connect to ${host} port ${port} after 0 ms: Could not connect to server`
    if (!self && at.firewall.on && !at.firewall.allow.has(String(port)) && !at.firewall.allow.has(`${port}<${from.ip}`)) throw new ShellError(`curl: (28) Failed to connect to ${host} port ${port} after 5001 ms: Timeout was reached`, 28)
    const l = at.listening().find((x) => x.port === port)
    if (!l || (!self && l.host === '127.0.0.1')) throw new ShellError(refused, 7)
    if (scheme === 'https' && !o.insecure) {
      const names = at.cert()
      if (!names.length) throw new ShellError('curl: (35) TLS connect error: wrong version number', 35)
      if (!names.includes(host)) throw new ShellError(`curl: (60) SSL: no alternative certificate subject name matches target host name '${host}'`, 60)
    }
    const headers = Object.fromEntries(Object.entries({ host, 'user-agent': 'curl/8.17.0', accept: '*/*', ...o.headers }).map(([k, v]) => [k.toLowerCase(), v]))
    const r = at.serve({ method: o.method ?? 'GET', scheme: scheme as 'http', host: headers.host, port, url: path, headers, body: o.body, ip: self ? '127.0.0.1' : from.ip })
    if (!r) throw new ShellError(refused, 7)
    return r
  }
}
