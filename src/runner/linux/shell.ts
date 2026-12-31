import { parseBash, type Node, type Redirect, type Script, type Statement, type Word } from './bash.ts'
import { dir, Machine, NODE_NEW, NODE_OLD, readEnv, REPO, ShellError, World, type FileNode } from './machine.ts'

export interface Session { m: Machine; user: string; cwd: string; env: Record<string, string>; code: number; strict: boolean; /** ssh, su hoặc shell gốc */ via: 'root' | 'ssh' | 'su' }
interface Io { stdin: string; out: (s: string) => void; err: (s: string) => void }
interface Ctx extends Io { args: string[]; s: Session; m: Machine; name: string; /** Đường dẫn đầy đủ của một tham số */ path: (p: string) => string }
type Command = (c: Ctx, sh: Shell) => number | void
class Exit extends Error { code: number; constructor(code: number) { super('exit'); this.code = code } }

export type Line = { level: 'log' | 'info' | 'error'; text: string }

export class Shell {
  world = new World()
  stack: Session[]
  onLine: (l: Line) => void = () => {}
  private depth = 0

  constructor() {
    this.stack = [this.session(this.world.laptop, 'an', 'root')]
  }
  get s() { return this.stack.at(-1)! }
  session(m: Machine, user: string, via: Session['via']): Session {
    const { home } = m.users.get(user)!
    return { m, user, via, cwd: home, code: 0, strict: false, env: { HOME: home, USER: user, PATH: '/usr/local/bin:/usr/bin', SHELL: '/bin/bash' } }
  }
  prompt() {
    const { m, user, cwd, env } = this.s
    return `${user}@${m.name}:${cwd === env.HOME ? '~' : cwd.startsWith(env.HOME + '/') ? '~' + cwd.slice(env.HOME.length) : cwd}${user === 'root' ? '#' : '$'}`
  }

  /** Chạy như gõ từng lệnh vào terminal: in dấu nhắc, lệnh, rồi kết quả. Lỗi cú pháp thì ném ra. */
  run(source: string, echo = true): string {
    const script = parseBash(source.replace(/\r\n/g, '\n'))
    let all = ''
    const say = (level: Line['level'], text: string) => {
      text = text.replace(/\n$/, '')
      all += text + '\n'
      if (echo) this.onLine({ level, text })
    }
    for (const st of script) {
      if (echo) this.onLine({ level: 'info', text: `${this.prompt()} ${st.source}` })
      const io: Io = { stdin: '', out: (t) => t && say('log', t), err: (t) => t && say('error', t) }
      try {
        this.statement(st, io)
      } catch (e) {
        if (!(e instanceof Exit)) throw e
        this.s.code = e.code
        if (this.s.strict) {
          say('error', `Kịch bản dừng ở đây vì "set -e" và lệnh vừa rồi lỗi (mã ${e.code}).`)
          break
        }
      }
    }
    return all
  }
  /** Chạy một đoạn lệnh trong shell riêng, trả về mã thoát */
  script(source: string, s: Session, io: Io): number {
    const keep = this.stack
    this.stack = [...keep, s]
    try {
      return this.list(parseBash(source), io)
    } catch (e) {
      if (e instanceof Exit) return e.code
      if (e instanceof Error && !(e instanceof ShellError)) { io.err(`bash: ${e.message}`); return 2 }
      throw e
    } finally {
      this.stack = keep
    }
  }
  private list(script: Script, io: Io) {
    for (const st of script) this.statement(st, io)
    return this.s.code
  }
  private statement(st: Statement, io: Io) {
    const code = this.node(st.node, io)
    this.s.code = code
    // set -e bỏ qua lệnh đứng trong && || và điều kiện
    if (code && this.s.strict && !(st.node.type === 'or' || st.node.type === 'and' || (st.node.type === 'pipe' && st.node.not))) throw new Exit(code)
  }
  private test(script: Script, io: Io) {
    const { strict } = this.s
    this.s.strict = false
    try {
      return this.list(script, io)
    } finally {
      this.s.strict = strict
    }
  }

  private node(n: Node, io: Io): number {
    switch (n.type) {
      case 'and': { const a = this.node(n.a, io); return a || this.node(n.b, io) }
      case 'or': { const a = this.node(n.a, io); return a ? this.node(n.b, io) : 0 }
      case 'pipe': {
        let { stdin } = io
        let code = 0
        n.parts.forEach((part, i) => {
          const last = i === n.parts.length - 1
          let buf = ''
          code = this.node(part, last ? { ...io, stdin } : { ...io, stdin, out: (t) => (buf += t) })
          stdin = buf
        })
        return n.not ? (code ? 0 : 1) : code
      }
      case 'if': {
        for (const c of n.cases) if (this.test(c.when, io) === 0) return this.list(c.then, io)
        this.s.code = 0
        return n.otherwise ? this.list(n.otherwise, io) : 0
      }
      case 'for': {
        this.s.code = 0
        for (const v of n.list.flatMap((w) => this.words(w))) {
          this.s.env[n.name] = v
          this.list(n.body, io)
        }
        return this.s.code
      }
      case 'group': {
        const go = (x: Io) => {
          if (!n.sub) return this.list(n.body, x)
          const { s } = this
          const child = { ...s, env: { ...s.env } }
          this.stack = [...this.stack.slice(0, -1), child]
          try {
            return this.list(n.body, x)
          } finally {
            this.stack = [...this.stack.slice(0, -1), s]
          }
        }
        return this.redirect(n.redirects, io, go)
      }
      case 'simple': return this.simple(n, io)
    }
  }

  private redirect(rs: Redirect[], io: Io, go: (io: Io) => number): number {
    const x = { ...io }
    const files: { path: string; text: string }[] = []
    for (const r of rs) {
      if (r.op === '2>&1') { x.err = x.out; continue }
      if (r.op === '>&2') { x.out = x.err; continue }
      const to = this.words(r.to)[0] ?? ''
      if (r.op === '<<<') { x.stdin = to + '\n'; continue }
      const path = this.s.m.norm(to, this.s.cwd, this.s.env.HOME)
      if (r.op === '<') {
        const t = this.s.m.text(path)
        if (t === undefined) { io.err(`bash: ${to}: No such file or directory`); return 1 }
        x.stdin = t
        continue
      }
      let sink = (_: string) => {}
      if (path !== '/dev/null') {
        const { m, user } = this.s
        const old = m.node(path)
        if (old?.kind === 'dir') { io.err(`bash: ${to}: Is a directory`); return 1 }
        const up = path.slice(0, path.lastIndexOf('/')) || '/'
        if (!m.node(up)) { io.err(`bash: ${to}: No such file or directory`); return 1 }
        if (!m.can(user, old ? path : up, 2)) { io.err(`bash: ${to}: Permission denied`); return 1 }
        const f = { path, text: r.op === '>>' ? (old?.text ?? '') : '' }
        m.write(path, f.text, user)
        sink = (t) => { f.text += t; m.write(path, f.text, user) }
        files.push(f)
      }
      if (r.op === '2>') x.err = (t) => sink(t.endsWith('\n') ? t : t + '\n')
      else {
        x.out = (t) => sink(t.endsWith('\n') || !t ? t : t + '\n')
        if (r.op === '&>') x.err = x.out
      }
    }
    return go(x)
  }

  private value(name: string): string {
    const m = name.match(/^(\w+|[?$!@#*])(?::([-?=])(.*))?$/)
    if (!m) {
      const cut = name.match(/^(\w+)(##?|%%?)(.*)$/)
      if (cut) {
        const v = this.s.env[cut[1]] ?? ''
        const re = cut[3].replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', cut[2].length > 1 ? '.*' : '.*?')
        return v.replace(cut[2][0] === '#' ? new RegExp('^' + re) : new RegExp(re + '$'), '')
      }
      return ''
    }
    if (m[1] === '?') return String(this.s.code)
    const v = this.s.env[m[1]]
    if (!v && m[2] === '?') { this.onLine({ level: 'error', text: `bash: ${m[1]}: ${m[3]}` }); throw new Exit(1) }
    return v || (m[2] ? m[3] : '')
  }
  private capture(cmd: Script) {
    let t = ''
    const { s } = this
    this.stack = [...this.stack.slice(0, -1), { ...s, env: { ...s.env } }]
    try {
      this.list(cmd, { stdin: '', out: (x) => (t += x.endsWith('\n') ? x : x + '\n'), err: (x) => this.onLine({ level: 'error', text: x.replace(/\n$/, '') }) })
    } finally {
      s.code = this.s.code
      this.stack = [...this.stack.slice(0, -1), s]
    }
    return t.replace(/\n+$/, '')
  }
  /** Thay biến, tách từ, nở dấu * */
  private words(w: Word): string[] {
    const out: string[] = ['']
    let any = false
    let glob = false
    for (const p of w) {
      const v = 'text' in p ? p.text : 'var' in p ? this.value(p.var) : this.capture(p.cmd)
      if (p.quoted || 'text' in p) {
        any = true
        if (!p.quoted && 'text' in p && v.includes('*')) glob = true
        out[out.length - 1] += v
      } else {
        const bits = v.split(/\s+/)
        if (v.trim()) any = true
        out[out.length - 1] += bits[0]
        out.push(...bits.slice(1))
      }
    }
    if (!any && !out.some(Boolean)) return []
    const first = w[0]
    if (first && 'text' in first && !first.quoted && /^~(\/|$)/.test(out[0])) out[0] = this.s.env.HOME + out[0].slice(1)
    if (!glob) return out
    return out.flatMap((x) => {
      const cut = x.lastIndexOf('/') + 1
      const base = this.s.m.norm(x.slice(0, cut) || '.', this.s.cwd, this.s.env.HOME)
      const re = new RegExp('^' + x.slice(cut).replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*') + '$')
      const hit = this.s.m.list(base).filter((f) => re.test(f) && (x[cut] === '.' || !f.startsWith('.')))
      return hit.length ? hit.map((f) => x.slice(0, cut) + f) : [x]
    })
  }
  private one = (w: Word) => w.map((p) => ('text' in p ? p.text : 'var' in p ? this.value(p.var) : this.capture(p.cmd))).join('')

  private simple(n: Extract<Node, { type: 'simple' }>, io: Io): number {
    const args = n.words.flatMap((w) => this.words(w))
    const vars = n.assign.map(([k, w]) => [k, this.one(w)] as const)
    if (!args.length) {
      for (const [k, v] of vars) this.s.env[k] = v
      return this.redirect(n.redirects, io, () => 0)
    }
    if (n.heredoc) io = { ...io, stdin: this.one(n.heredoc) }
    return this.redirect(n.redirects, io, (x) => this.call(args, x, Object.fromEntries(vars), n.background))
  }

  /** Gọi một lệnh đã tách sẵn tham số */
  call(argv: string[], io: Io, vars: Record<string, string> = {}, background = false): number {
    const [name, ...args] = argv
    const { s } = this
    if (++this.depth > 40) { this.depth = 0; throw new Exit(1) }
    const env = s.env
    if (Object.keys(vars).length) s.env = { ...env, ...vars }
    const c: Ctx = { ...io, args, s, m: s.m, name, path: (p) => s.m.norm(p, s.cwd, s.env.HOME) }
    try {
      if (background && (name === 'node' || name === 'npm' || name === 'nohup')) return background_(c, this)
      if (name.includes('/')) return runFile(c, this)
      const cmd = COMMANDS[name] as Command | undefined
      const need = NEEDS[name]
      if (!cmd || (need && !need.some((p) => s.m.packages.has(p)))) {
        io.err(`${name}: command not found${need ? `\n(cài bằng: apt install ${need[0]})` : cmd ? '' : '\n(máy giả lập không có lệnh này)'}`)
        return 127
      }
      return cmd(c, this) ?? 0
    } catch (e) {
      if (!(e instanceof ShellError)) throw e
      io.err(e.message.startsWith('\r') ? e.message.slice(1) : /^(curl|nginx|Job|Failed|Error|node|error|ssh|git|file):?|^fatal|^E:|@/.test(e.message) ? e.message : `${name}: ${e.message}`)
      return e.code
    } finally {
      this.depth--
      if (s.env !== env && name !== 'export') s.env = env
    }
  }
  /** Phiên của người khác trên cùng máy, dùng cho sudo và cron */
  as(user: string, keepEnv = false): Session {
    const { s } = this
    const n = this.session(s.m, user, 'su')
    return { ...n, cwd: s.cwd, env: keepEnv ? { ...s.env, USER: user } : n.env }
  }
}

const NEEDS: Record<string, string[]> = {
  nginx: ['nginx'], git: ['git'], node: ['nodejs'], npm: ['nodejs', 'npm'], npx: ['nodejs', 'npm'], psql: ['postgresql', 'postgresql-client'], pg_dump: ['postgresql', 'postgresql-client'], pg_restore: ['postgresql', 'postgresql-client'], createdb: ['postgresql'], createuser: ['postgresql'],
  certbot: ['certbot'], dig: ['dnsutils'], 'redis-cli': ['redis', 'redis-server'], gzip: [],
}
delete NEEDS.gzip

const flagsOf = (args: string[]) => ({ flags: args.filter((a) => /^-./.test(a)), rest: args.filter((a) => !/^-./.test(a)) })
const short = (args: string[], f: string) => args.some((a) => /^-[^-]/.test(a) && a.includes(f))
const need = (c: Ctx, path: string, bit: 4 | 2) => {
  if (!c.m.reach(c.s.user, path) || !c.m.can(c.s.user, path, bit)) throw new ShellError(`${path}: Permission denied`)
}
const rootOnly = (c: Ctx, why = 'Permission denied (cần sudo)') => {
  if (c.s.user !== 'root') throw new ShellError(why)
}
const readFile = (c: Ctx, p: string) => {
  const path = c.path(p)
  const n = c.m.node(path)
  if (!n) throw new ShellError(`${p}: No such file or directory`)
  if (n.kind === 'dir') throw new ShellError(`${p}: Is a directory`)
  need(c, path, 4)
  return n.text
}
const parentOf = (p: string) => p.slice(0, p.lastIndexOf('/')) || '/'
const canCreate = (c: Ctx, path: string, shown: string) => {
  const up = parentOf(path)
  if (!c.m.node(up)) throw new ShellError(`cannot create '${shown}': No such file or directory`)
  if (!c.m.can(c.s.user, up, 2)) throw new ShellError(`cannot create '${shown}': Permission denied`)
}
const chars = (n: FileNode) => (n.kind === 'dir' ? 'd' : n.kind === 'link' ? 'l' : '-') + [6, 3, 0].map((s) => ((n.mode >> s) & 4 ? 'r' : '-') + ((n.mode >> s) & 2 ? 'w' : '-') + ((n.mode >> s) & 1 ? 'x' : '-')).join('')

function runFile(c: Ctx, sh: Shell): number {
  const path = c.path(c.name)
  if (/\/(node|npm|nginx|psql|certbot|bash|sh|env|systemctl|pg_dump|curl)$/.test(path) && /^\/usr|^\/bin/.test(path)) return sh.call([path.split('/').at(-1)!, ...c.args], c)
  const n = c.m.node(path)
  if (!n) { c.err(`bash: ${c.name}: No such file or directory`); return 127 }
  if (!(n.mode & 0o111) || !c.m.can(c.s.user, path, 1)) { c.err(`bash: ${c.name}: Permission denied`); return 126 }
  return COMMANDS.bash({ ...c, args: [c.name, ...c.args] }, sh) as number
}

/** node server.js & */
function background_(c: Ctx, sh: Shell): number {
  const argv = [c.name, ...c.args]
  const nohup = argv[0] === 'nohup'
  if (nohup) argv.shift()
  const p = c.m.launch(argv, { user: c.s.user, cwd: c.s.cwd, env: c.s.env, from: nohup ? 'nohup' : 'shell' }, (l) => c.out(l))
  c.out(`[1] ${p.pid}`)
  void sh
  return 0
}

const SIZES: Record<string, string> = { nginx: '1,2', postgresql: '43', nodejs: '38', git: '4,8', certbot: '6,1', redis: '1,5' }
const VERSION: Record<string, string> = { nginx: '1.24.0', postgresql: '16.11', git: '2.43.0', certbot: '2.9.0' }

function install(c: Ctx, pkgs: string[]) {
  const { m } = c
  if (!m.updated) for (const p of pkgs) if (!m.packages.has(p)) throw new ShellError(`E: Unable to locate package ${p}\n(máy mới tinh chưa có danh sách gói, chạy apt update trước)`, 100)
  const known = ['nginx', 'postgresql', 'postgresql-client', 'nodejs', 'npm', 'git', 'certbot', 'python3-certbot-nginx', 'redis', 'redis-server', 'curl', 'ufw', 'dnsutils', 'rsync', 'fail2ban', 'unattended-upgrades', 'htop', 'cron', 'ca-certificates', 'gnupg', 'openssl', 'unzip', 'build-essential']
  for (const p of pkgs) if (!known.includes(p)) throw new ShellError(`E: Unable to locate package ${p}`, 100)
  for (const p of pkgs) {
    if (m.packages.has(p)) { c.out(`${p} is already the newest version.`); continue }
    m.packages.add(p)
    c.out(`Setting up ${p} (${p === 'nodejs' ? (m.sources.has('nodesource') ? NODE_NEW : NODE_OLD) : VERSION[p] ?? '1.0'})${SIZES[p] ? `, ${SIZES[p]} MB` : ''} ...`)
    if (p === 'nginx') {
      for (const d of ['/etc/nginx/sites-available', '/etc/nginx/sites-enabled', '/etc/nginx/conf.d', '/var/www/html', '/var/log/nginx']) m.mkdirs(d)
      m.write('/etc/nginx/nginx.conf', 'user www-data;\nhttp {\n    include /etc/nginx/conf.d/*.conf;\n    include /etc/nginx/sites-enabled/*;\n}\n')
      m.write('/etc/nginx/sites-available/default', 'server {\n    listen 80 default_server;\n    root /var/www/html;\n    index index.html;\n    server_name _;\n    location / {\n        try_files $uri $uri/ =404;\n    }\n}\n')
      m.files.set('/etc/nginx/sites-enabled/default', { ...dir('root', 0o777), kind: 'link', target: '/etc/nginx/sites-available/default' })
      m.write('/var/www/html/index.html', '<h1>Welcome to nginx!</h1>\n')
      m.write('/var/log/nginx/access.log', '')
      m.write('/var/log/nginx/error.log', '')
      m.services.set('nginx', { active: false, enabled: true, log: [] })
      m.start('nginx')
    }
    if (p === 'postgresql') {
      m.mkdirs('/etc/postgresql/16/main')
      m.write('/etc/postgresql/16/main/postgresql.conf', "listen_addresses = 'localhost'\nport = 5432\nmax_connections = 100\n", 'root')
      m.services.set('postgresql', { active: true, enabled: true, log: [] })
      m.users.set('postgres', { home: '/var/lib/postgresql', groups: new Set(['postgres']), password: false, uid: 114 })
      m.mkdirs('/var/lib/postgresql', 'postgres')
      m.dbUsers.set('postgres', '')
      m.dbs.set('postgres', { owner: 'postgres', tables: new Map() })
    }
    if (p === 'redis' || p === 'redis-server') m.services.set('redis', { active: true, enabled: true, log: [] })
    if (p === 'fail2ban') m.services.set('fail2ban', { active: true, enabled: true, log: [] })
    if (p === 'nodejs') {
      m.nodeVersion = m.sources.has('nodesource') ? NODE_NEW : NODE_OLD
      m.write('/usr/bin/node', '', 'root', 0o755)
      m.write('/usr/bin/npm', '', 'root', 0o755)
    }
  }
}

function psql(c: Ctx, sh: Shell, sql: string, dbName: string, user: string): number {
  const { m } = c
  if (!m.services.get('postgresql')?.active) throw new ShellError('error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory\n\tIs the server running locally and accepting connections on that socket?', 2)
  const db = m.dbs.get(dbName)
  if (!db) throw new ShellError(`error: connection to server failed: FATAL:  database "${dbName}" does not exist`, 2)
  void sh
  for (const raw of sql.replace(/--.*$/gm, '').split(';')) {
    const q = raw.trim().replace(/\s+/g, ' ')
    if (!q) continue
    let x: RegExpMatchArray | null
    if ((x = q.match(/^create (?:user|role) "?(\w+)"?(?:.*?password '([^']*)')?/i))) {
      if (user !== 'postgres') throw new ShellError('ERROR:  permission denied to create role')
      if (m.dbUsers.has(x[1])) throw new ShellError(`ERROR:  role "${x[1]}" already exists`)
      m.dbUsers.set(x[1], x[2] ?? '')
      c.out('CREATE ROLE')
    } else if ((x = q.match(/^alter (?:user|role) "?(\w+)"?.*password '([^']*)'/i))) {
      m.dbUsers.set(x[1], x[2])
      c.out('ALTER ROLE')
    } else if ((x = q.match(/^create database "?(\w+)"?(?:.*?owner[ =]+"?(\w+)"?)?/i))) {
      if (user !== 'postgres') throw new ShellError('ERROR:  permission denied to create database')
      if (m.dbs.has(x[1])) throw new ShellError(`ERROR:  database "${x[1]}" already exists`)
      if (x[2] && !m.dbUsers.has(x[2])) throw new ShellError(`ERROR:  role "${x[2]}" does not exist`)
      m.dbs.set(x[1], { owner: x[2] ?? user, tables: new Map() })
      c.out('CREATE DATABASE')
    } else if ((x = q.match(/^drop database (?:if exists )?"?(\w+)"?/i))) {
      m.dbs.delete(x[1])
      c.out('DROP DATABASE')
    } else if ((x = q.match(/^create table (if not exists )?"?(\w+)"?/i))) {
      if (db.owner !== user && user !== 'postgres') throw new ShellError('ERROR:  permission denied for schema public')
      if (db.tables.has(x[2]) && !x[1]) throw new ShellError(`ERROR:  relation "${x[2]}" already exists`)
      if (!db.tables.has(x[2])) db.tables.set(x[2], 0)
      c.out('CREATE TABLE')
    } else if ((x = q.match(/^insert into "?(\w+)"?.*?values (.*)$/i))) {
      if (!db.tables.has(x[1])) throw new ShellError(`ERROR:  relation "${x[1]}" does not exist`)
      const n = x[2].match(/\((?:[^()']|'[^']*')*\)/g)?.length ?? 1
      db.tables.set(x[1], db.tables.get(x[1])! + n)
      c.out(`INSERT 0 ${n}`)
    } else if ((x = q.match(/^copy "?(\w+)"? rows (\d+)/i))) {
      db.tables.set(x[1], Number(x[2]))
      c.out(`COPY ${x[2]}`)
    } else if ((x = q.match(/^drop table (?:if exists )?"?(\w+)"?/i))) {
      if (!db.tables.delete(x[1]) && !/if exists/i.test(q)) throw new ShellError(`ERROR:  table "${x[1]}" does not exist`)
      c.out('DROP TABLE')
    } else if ((x = q.match(/^delete from "?(\w+)"?/i))) {
      c.out(`DELETE ${db.tables.get(x[1]) ?? 0}`)
      db.tables.set(x[1], 0)
    } else if ((x = q.match(/^select count\(\*\)(?: as \w+)? from "?(\w+)"?/i))) {
      if (!db.tables.has(x[1])) throw new ShellError(`ERROR:  relation "${x[1]}" does not exist`)
      c.out(` count \n-------\n ${String(db.tables.get(x[1])).padStart(5)}\n(1 row)`)
    } else if (/^\\dt/.test(q)) c.out(db.tables.size ? [' Schema | Name | Type  | Owner', '--------+------+-------+-------', ...[...db.tables.keys()].map((t) => ` public | ${t} | table | ${db.owner}`)].join('\n') : 'Did not find any relations.')
    else if (/^\\l/.test(q)) c.out([...m.dbs].map(([k, v]) => ` ${k} | ${v.owner}`).join('\n'))
    else if (/^select 1$/i.test(q)) c.out(' ?column? \n----------\n        1\n(1 row)')
    else if (/^(grant|alter|create|select|set|revoke)/i.test(q)) c.out(q.split(' ')[0].toUpperCase())
    else throw new ShellError(`ERROR:  syntax error at or near "${q.split(' ')[0]}"`)
  }
  return 0
}
/** Kết nối của psql và pg_dump: chuỗi postgres:// hoặc -U -d, mặc định theo tên người đang đăng nhập */
function target(c: Ctx, args: string[]): { db: string; user: string } {
  const url = args.find((a) => a.startsWith('postgres'))
  if (url && url.includes('://')) {
    c.s.m.world.database(c.m, url)
    const [, user, db] = url.match(/\/\/([^:]+):.*\/([\w-]+)$/)!
    return { user, db }
  }
  const at = (f: string) => { const i = args.indexOf(f); return i < 0 ? undefined : args[i + 1] }
  const user = at('-U') ?? c.s.user
  if (!c.m.dbUsers.has(user)) throw new ShellError(`error: connection to server failed: FATAL:  role "${user}" does not exist`, 2)
  if (user !== c.s.user && !at('-h')) throw new ShellError(`error: connection to server failed: FATAL:  Peer authentication failed for user "${user}"`, 2)
  const skip = new Set(['-U', '-d', '-h', '-c', '-f', '-p'])
  const free = args.filter((a, i) => !a.startsWith('-') && !skip.has(args[i - 1]))
  return { user, db: at('-d') ?? free[0] ?? user }
}

const COMMANDS: Record<string, Command> = {
  ':': () => 0, true: () => 0, false: () => 1, clear: () => 0, sleep: () => 0, wait: () => 0,
  pwd: (c) => c.out(c.s.cwd),
  whoami: (c) => c.out(c.s.user),
  id: (c) => {
    const n = c.args[0] ?? c.s.user
    const u = c.m.users.get(n)
    if (!u) throw new ShellError(`'${n}': no such user`)
    c.out(`uid=${u.uid}(${n}) gid=${u.uid}(${n}) groups=${[...u.groups].join(',')}`)
  },
  groups: (c) => c.out([...(c.m.users.get(c.args[0] ?? c.s.user)?.groups ?? [])].join(' ')),
  hostname: (c) => c.out(c.args[0] === '-I' ? c.m.ip : c.m.name),
  uname: (c) => c.out(c.args.length ? `Linux ${c.m.name} 6.8.0-90-generic x86_64 GNU/Linux` : 'Linux'),
  date: (c) => {
    const f = c.args.find((a) => a.startsWith('+'))
    const d = { Y: '2026', m: '12', d: '31', H: '09', M: String(c.m.clock % 60).padStart(2, '0'), S: '00', F: '2026-12-31', s: String(1798707600 + c.m.clock++) }
    c.out(f ? f.slice(1).replace(/%(\w)/g, (_, k: string) => (k === 'T' ? '09:00:00' : d[k as 'Y'] ?? k)) : 'Thu Dec 31 09:00:00 +07 2026')
  },
  echo: (c) => {
    const n = c.args[0] === '-n'
    const e = c.args[0] === '-e'
    const t = (n || e ? c.args.slice(1) : c.args).join(' ')
    c.out((e ? t.replaceAll('\\n', '\n').replaceAll('\\t', '\t') : t) + (n ? '' : '\n'))
  },
  printf: (c) => {
    let i = 1
    c.out((c.args[0] ?? '').replaceAll('\\n', '\n').replace(/%s/g, () => c.args[i++] ?? ''))
  },
  env: (c) => c.out(Object.entries(c.s.env).filter(([k]) => k !== '__v').map((x) => x.join('=')).join('\n')),
  printenv: (c) => { const v = c.s.env[c.args[0]]; if (v === undefined) return 1; c.out(v) },
  export: (c) => { for (const a of c.args) { const i = a.indexOf('='); if (i > 0) c.s.env[a.slice(0, i)] = a.slice(i + 1) } },
  unset: (c) => { for (const a of c.args) delete c.s.env[a] },
  set: (c) => {
    if (c.args.some((a) => /^-\w*e/.test(a))) c.s.strict = true
    if (c.args.includes('+e')) c.s.strict = false
    if (c.args[0] === '-a') c.s.env.__auto = '1'
  },
  source: (c, sh) => { const t = readFile(c, c.args[0]); if (/^\s*[\w]+=/m.test(t) && !/[;&|]/.test(t)) Object.assign(c.s.env, readEnv(t)); else for (const st of parseBash(t)) sh['statement'](st, c) },
  '.': (c, sh) => COMMANDS.source(c, sh),
  exit: (c, sh) => {
    const code = Number(c.args[0] ?? 0)
    if (sh.stack.length > 1 && c.s.via !== 'root' && sh['depth'] <= 1 && !c.s.strict) {
      sh.stack.pop()
      // Chương trình chạy bằng & chết theo phiên đăng nhập
      if (c.s.via === 'ssh') { c.m.procs = c.m.procs.filter((p) => p.from !== 'shell' || p.user !== c.s.user); c.out(`logout\nConnection to ${c.m.ip} closed.`) }
      return 0
    }
    throw new Exit(code)
  },
  logout: (c, sh) => COMMANDS.exit(c, sh),
  cd: (c) => {
    const p = c.args[0] === '-' ? c.s.env.OLDPWD ?? c.s.cwd : c.path(c.args[0] ?? '~')
    const n = c.m.node(p)
    if (!n) throw new ShellError(`${c.args[0]}: No such file or directory`)
    if (n.kind !== 'dir') throw new ShellError(`${c.args[0]}: Not a directory`)
    if (!c.m.reach(c.s.user, p) || !c.m.can(c.s.user, p, 1)) throw new ShellError(`${c.args[0]}: Permission denied`)
    c.s.env.OLDPWD = c.s.cwd
    c.s.cwd = p
  },
  ls: (c) => {
    const { rest } = flagsOf(c.args)
    const long = short(c.args, 'l')
    const all = short(c.args, 'a') || short(c.args, 'A')
    const show = (name: string, path: string) => {
      const n = c.m.files.get(c.m.real(path, false))!
      return long ? `${chars(n)} ${n.owner.padEnd(9)} ${n.group.padEnd(9)} ${String(n.text.length).padStart(6)} ${name}${n.kind === 'link' ? ' -> ' + n.target : n.kind === 'dir' ? '/' : ''}` : name + (n.kind === 'dir' ? '/' : '')
    }
    for (const r of rest.length ? rest : ['.']) {
      const p = c.path(r)
      const n = c.m.node(p) ?? c.m.files.get(c.m.real(p, false))
      if (!n) throw new ShellError(`cannot access '${r}': No such file or directory`, 2)
      if (n.kind !== 'dir' || short(c.args, 'd')) { c.out(show(r, p) + '\n'); continue }
      if (!c.m.reach(c.s.user, p) || !c.m.can(c.s.user, p, 4)) throw new ShellError(`cannot open directory '${r}': Permission denied`, 2)
      const items = c.m.list(p).filter((f) => all || !f.startsWith('.')).map((f) => show(f, (c.m.real(p) + '/' + f).replace('//', '/')))
      if (rest.length > 1) c.out(`${r}:\n`)
      if (items.length) c.out(items.join(long ? '\n' : '  ') + '\n')
    }
  },
  tree: (c) => {
    const walk = (p: string, pre: string): string[] => c.m.list(p).filter((f) => !f.startsWith('.') && f !== 'node_modules').flatMap((f, i, a) => [pre + (i === a.length - 1 ? '└── ' : '├── ') + f, ...walk((p + '/' + f).replace('//', '/'), pre + (i === a.length - 1 ? '    ' : '│   '))])
    c.out([c.args[0] ?? '.', ...walk(c.path(c.args[0] ?? '.'), '')].join('\n'))
  },
  mkdir: (c) => {
    const { rest } = flagsOf(c.args)
    const mode = c.args.indexOf('-m')
    for (const d of rest.filter((x) => mode < 0 || x !== c.args[mode + 1])) {
      const p = c.path(d)
      if (short(c.args, 'p')) {
        let up = p
        while (!c.m.node(up)) up = parentOf(up)
        if (up !== p && !c.m.can(c.s.user, up, 2)) throw new ShellError(`cannot create directory '${d}': Permission denied`)
        c.m.mkdirs(p, c.s.user)
      } else {
        if (c.m.node(p)) throw new ShellError(`cannot create directory '${d}': File exists`)
        const up = c.m.node(parentOf(p))
        if (!up) throw new ShellError(`cannot create directory '${d}': No such file or directory`)
        if (!c.m.can(c.s.user, parentOf(p), 2)) throw new ShellError(`cannot create directory '${d}': Permission denied`)
        c.m.mkdirs(p, c.s.user)
      }
      if (mode >= 0) c.m.node(p)!.mode = parseInt(c.args[mode + 1], 8)
    }
  },
  touch: (c) => {
    const i = c.args.indexOf('-d')
    const age = i < 0 ? 0 : Number(c.args[i + 1].match(/(\d+) days? ago/)?.[1] ?? 0)
    for (const f of c.args.filter((_, k) => i < 0 || (k !== i && k !== i + 1))) {
      const p = c.path(f)
      if (!c.m.node(p)) { canCreate(c, p, f); c.m.write(p, '', c.s.user) }
      c.m.node(p)!.age = age
    }
  },
  cat: (c) => { const { rest } = flagsOf(c.args); c.out(rest.length ? rest.map((f) => readFile(c, f)).join('') : c.stdin) },
  less: (c) => c.out(readFile(c, c.args.at(-1)!)),
  head: (c) => tailHead(c, (l, n) => l.slice(0, n)),
  tail: (c) => tailHead(c, (l, n) => l.slice(-n)),
  wc: (c) => { const { rest } = flagsOf(c.args); const t = rest.length ? readFile(c, rest[0]) : c.stdin; c.out(short(c.args, 'l') ? String(t.split('\n').length - (t.endsWith('\n') || !t ? 1 : 0)) : String(t.length)) },
  sort: (c) => c.out([...lines(c)].sort((a, b) => (short(c.args, 'n') ? parseFloat(a) - parseFloat(b) : a < b ? -1 : 1) * (short(c.args, 'r') ? -1 : 1)).join('\n') + '\n'),
  uniq: (c) => { const l = lines(c); const g: [string, number][] = []; for (const x of l) if (g.at(-1)?.[0] === x) g.at(-1)![1]++; else g.push([x, 1]); c.out(g.map(([x, n]) => (short(c.args, 'c') ? `${String(n).padStart(7)} ${x}` : x)).join('\n') + '\n') },
  cut: (c) => {
    const d = c.args.find((a) => a.startsWith('-d'))
    const f = c.args.find((a) => a.startsWith('-f'))
    const sep = d === '-d' ? c.args[c.args.indexOf('-d') + 1] : d?.slice(2) ?? '\t'
    const [n, end] = (f === '-f' ? c.args[c.args.indexOf('-f') + 1] : f?.slice(2) ?? '1').split('-')
    const last = end === undefined ? Number(n) : Number(end) || Infinity
    c.out(c.stdin.replace(/\n$/, '').split('\n').map((l) => l.split(sep).slice(Number(n) - 1, last).join(sep)).join('\n') + '\n')
  },
  awk: (c) => {
    const n = c.args.find((a) => a.includes('print'))?.match(/\$(\d+)/)?.[1]
    if (!n) throw new ShellError('máy giả lập chỉ hiểu dạng awk \'{print $1}\'')
    const file = c.args.filter((a) => !a.startsWith('-') && !a.includes('print'))[0]
    c.out((file ? readFile(c, file) : c.stdin).replace(/\n$/, '').split('\n').map((l) => l.trim().split(/\s+/)[Number(n) - 1] ?? '').join('\n') + '\n')
  },
  grep: (c) => {
    const { rest } = flagsOf(c.args)
    const [pat, ...files] = rest
    const re = new RegExp(pat, short(c.args, 'i') ? 'i' : '')
    const walk = (f: string): string[] => (c.m.node(c.path(f))?.kind === 'dir' ? c.m.list(c.path(f)).flatMap((x) => walk(f.replace(/\/$/, '') + '/' + x)) : [f])
    const list = short(c.args, 'r') ? files.flatMap(walk) : files
    const src = list.length ? list.map((f) => [f, readFile(c, f)] as const) : ([['', c.stdin]] as const)
    const hit = src.flatMap(([f, t]) => t.replace(/\n$/, '').split('\n').map((l, i) => [f, l, i + 1] as const).filter(([, l]) => re.test(l) !== short(c.args, 'v')))
    if (!short(c.args, 'q')) c.out(short(c.args, 'c') ? String(hit.length) : hit.map(([f, l, i]) => (src.length > 1 ? f + ':' : '') + (short(c.args, 'n') ? i + ':' : '') + l).join('\n') + (hit.length ? '\n' : ''))
    return hit.length ? 0 : 1
  },
  sed: (c) => {
    const inPlace = c.args.some((a) => /^-\w*i/.test(a))
    const { rest } = flagsOf(c.args)
    const [expr, ...files] = rest
    const m = expr?.match(/^(?:(\d+|\/.*?\/))?s(.)(.*?)\2(.*?)\2(g?)$/) ?? null
    const del = expr?.match(/^\/(.*)\/d$/)
    if (!m && !del) throw new ShellError(`máy giả lập chỉ hiểu dạng s/cũ/mới/ và /mẫu/d`)
    const fix = (p: string) => p.replace(/\\([()|+?])/g, '\u0001$1').replace(/(?<!\u0001)([()|+?])/g, (x) => (c.args.some((a) => /^-\w*E/.test(a)) ? x : '\\' + x)).replace(/\u0001/g, '')
    const go = (t: string) => t.split('\n').filter((l) => !del || !new RegExp(del[1]).test(l)).map((l) => (m ? l.replace(new RegExp(fix(m[3]), m[5]), m[4].replace(/\\(\d)/g, '$$$1').replaceAll('&', '$$&')) : l)).join('\n')
    if (!files.length) return void c.out(go(c.stdin))
    for (const f of files) {
      const t = go(readFile(c, f))
      if (!inPlace) { c.out(t); continue }
      need(c, c.path(f), 2)
      c.m.write(c.path(f), t)
    }
  },
  tee: (c) => {
    const { rest } = flagsOf(c.args)
    for (const f of rest) {
      const p = c.path(f)
      const old = c.m.node(p)
      if (old) need(c, p, 2)
      else canCreate(c, p, f)
      c.m.write(p, (short(c.args, 'a') ? old?.text ?? '' : '') + c.stdin, c.s.user)
    }
    c.out(c.stdin)
  },
  cp: (c) => {
    const { rest } = flagsOf(c.args)
    const to = rest.pop()!
    for (const f of rest) copy(c, f, to, short(c.args, 'r') || short(c.args, 'a') || short(c.args, 'R'))
  },
  mv: (c) => {
    const { rest } = flagsOf(c.args)
    const to = rest.pop()!
    for (const f of rest) {
      const from = c.path(f)
      const at = c.m.real(from, false)
      const n = c.m.files.get(at)
      if (!n) throw new ShellError(`cannot stat '${f}': No such file or directory`)
      const isDir = c.m.node(c.path(to))?.kind === 'dir' && !(short(c.args, 'T') && c.m.files.get(c.path(to))?.kind === 'link')
      const dest = isDir ? c.path(to) + '/' + at.split('/').at(-1) : c.m.real(parentOf(c.path(to))) + '/' + c.path(to).split('/').at(-1)
      canCreate(c, dest, to)
      if (!c.m.can(c.s.user, parentOf(at), 2)) throw new ShellError(`cannot move '${f}': Permission denied`)
      const moved = [...c.m.files].filter(([p]) => p === at || p.startsWith(at + '/'))
      c.m.remove(at)
      c.m.remove(dest)
      for (const [p, x] of moved) c.m.files.set(dest + p.slice(at.length), x)
    }
  },
  rm: (c) => {
    const { rest } = flagsOf(c.args)
    for (const f of rest) {
      const p = c.m.real(c.path(f), false)
      const n = c.m.files.get(p)
      if (!n) { if (short(c.args, 'f')) continue; throw new ShellError(`cannot remove '${f}': No such file or directory`) }
      if (n.kind === 'dir' && !short(c.args, 'r')) throw new ShellError(`cannot remove '${f}': Is a directory`)
      if (p === '/') throw new ShellError("it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe")
      if (!c.m.can(c.s.user, parentOf(p), 2)) throw new ShellError(`cannot remove '${f}': Permission denied`)
      c.m.remove(p)
    }
  },
  ln: (c) => {
    const { rest } = flagsOf(c.args)
    const [target, name] = rest
    let p = c.path(name)
    const link = c.m.files.get(c.m.real(parentOf(p)) + '/' + p.split('/').at(-1))
    if (c.m.node(p)?.kind === 'dir' && !(link?.kind === 'link' && short(c.args, 'n'))) p += '/' + target.split('/').at(-1)
    p = c.m.real(parentOf(p)) + '/' + p.split('/').at(-1)
    canCreate(c, p, name)
    if (c.m.files.has(p) && !short(c.args, 'f')) throw new ShellError(`failed to create symbolic link '${name}': File exists`)
    if (!short(c.args, 's')) throw new ShellError('hãy dùng ln -s')
    c.m.files.set(p, { ...dir(c.s.user, 0o777), kind: 'link', target })
  },
  readlink: (c) => { const n = c.m.files.get(c.m.real(c.path(c.args.at(-1)!), false)); if (short(c.args, 'f')) c.out(c.m.real(c.path(c.args.at(-1)!))); else if (n?.kind === 'link') c.out(n.target!); else return 1 },
  basename: (c) => c.out(c.args[0].split('/').filter(Boolean).at(-1)!), dirname: (c) => c.out(parentOf(c.args[0])),
  chmod: (c) => {
    const [mode, ...files] = c.args.filter((a) => a !== '-R')
    each(c, files, c.args.includes('-R'), (n, f) => {
      if (c.s.user !== 'root' && n.owner !== c.s.user) throw new ShellError(`changing permissions of '${f}': Operation not permitted`)
      if (/^\d+$/.test(mode)) n.mode = parseInt(mode, 8)
      else for (const part of mode.split(',')) {
        const m = part.match(/^([ugoa]*)([+\-=])([rwxX]*)$/)
        if (!m) throw new ShellError(`invalid mode: '${mode}'`)
        const bits = [...m[3]].reduce((b, x) => b | { r: 4, w: 2, x: 1, X: n.kind === 'dir' ? 1 : 0 }[x]!, 0)
        for (const [who, s] of [['u', 6], ['g', 3], ['o', 0]] as const) if (!m[1] || m[1].includes('a') || m[1].includes(who)) n.mode = m[2] === '+' ? n.mode | (bits << s) : m[2] === '-' ? n.mode & ~(bits << s) : (n.mode & ~(7 << s)) | (bits << s)
      }
    })
  },
  chown: (c) => {
    const [who, ...files] = c.args.filter((a) => a !== '-R')
    const [u, g] = who.split(':')
    if (u && !c.m.users.has(u)) throw new ShellError(`invalid user: '${who}'`)
    each(c, files, c.args.includes('-R'), (n, f) => {
      if (c.s.user !== 'root') throw new ShellError(`changing ownership of '${f}': Operation not permitted`)
      if (u) n.owner = u
      if (g !== undefined) n.group = g || u
    })
  },
  stat: (c) => { const f = c.args.at(-1)!; const n = c.m.node(c.path(f)); if (!n) throw new ShellError(`cannot statx '${f}': No such file or directory`); c.out(c.args.includes('%a') ? n.mode.toString(8) : `${n.mode.toString(8)} ${n.owner} ${f}`) },
  du: (c) => c.out(`${c.m.list(c.path(c.args.at(-1)!)).length * 4}K\t${c.args.at(-1)}`), df: (c) => c.out('Filesystem      Size  Used Avail Use% Mounted on\n/dev/vda1        25G  3.1G   22G  13% /'), free: (c) => c.out('               total        used        free\nMem:           1.9Gi       412Mi       1.1Gi'),
  find: (c) => {
    const base = c.args[0]?.startsWith('-') ? '.' : c.args[0] ?? '.'
    const name = c.args[c.args.indexOf('-name') + 1]
    const re = c.args.includes('-name') ? new RegExp('^' + name.replaceAll('.', '\\.').replaceAll('*', '.*') + '$') : /./
    const root = c.m.real(c.path(base))
    const after = (f: string) => { const i = c.args.indexOf(f); return i < 0 ? undefined : c.args[i + 1] }
    const type = after('-type')
    const time = after('-mtime')
    const deep = Number(after('-maxdepth') ?? Infinity)
    const fits = (n: FileNode) => (!type || n.kind[0] === type) && (!time || (time[0] === '+' ? (n.age ?? 0) > Number(time) : time[0] === '-' ? (n.age ?? 0) < -Number(time) : (n.age ?? 0) === Number(time)))
    const hit = [...c.m.files].filter(([p, n]) => p.startsWith(root + '/') && p.slice(root.length + 1).split('/').length <= deep && re.test(p.split('/').at(-1)!) && fits(n)).map(([p]) => p).sort()
    if (c.args.includes('-delete')) hit.forEach((p) => c.m.remove(p))
    else c.out(hit.map((p) => base.replace(/\/$/, '') + p.slice(root.length)).join('\n') + '\n')
  },
  which: (c) => { const n = c.args[0]; if (!Object.hasOwn(COMMANDS, n) || (NEEDS[n] && !NEEDS[n].some((p) => c.m.packages.has(p)))) return 1; c.out(`/usr/bin/${n}`) },
  command: (c, sh) => COMMANDS.which({ ...c, args: c.args.slice(1) }, sh),
  test: (c) => (check(c, c.args) ? 0 : 1),
  '[': (c) => { if (c.args.at(-1) !== ']') throw new ShellError("missing ']'", 2); return check(c, c.args.slice(0, -1)) ? 0 : 1 },
  '[[': (c) => (check(c, c.args.slice(0, -1)) ? 0 : 1),
  nano: (c) => { throw new ShellError(`ở đây không mở được trình soạn thảo. Hãy ghi file bằng: cat > ${c.args[0] ?? 'file'} <<'EOF'`) },
  vim: (c, sh) => COMMANDS.nano(c, sh), vi: (c, sh) => COMMANDS.nano(c, sh),
  bash: (c, sh) => {
    if (c.args[0] === '-c') return sh.script(c.args[1], { ...c.s, env: { ...c.s.env }, strict: false }, c)
    const f = c.args.find((a) => !a.startsWith('-') )
    const at = f ? c.args.indexOf(f) : -1
    const src = f ? readFile(c, f) : c.stdin
    if (/# nodesource/.test(src)) { rootOnly(c, 'Error: Please run this script as root'); c.m.sources.add('nodesource'); c.m.updated = true; c.out('Repository configured successfully.\nTo install Node.js, run: apt install nodejs -y'); return 0 }
    const pos = Object.fromEntries(c.args.slice(at + 1).map((v, i) => [String(i + 1), v]))
    return sh.script(src, { ...c.s, env: { ...c.s.env, ...pos }, strict: c.args.some((a) => /^-\w*e/.test(a)) }, c)
  },
  sh: (c, sh) => COMMANDS.bash(c, sh),
  nohup: (c, sh) => background_({ ...c, name: 'nohup' }, sh),

  // Người dùng và quyền
  sudo: (c, sh) => {
    const a = [...c.args]
    const { user } = c.s
    if (user !== 'root' && !c.m.users.get(user)!.groups.has('sudo')) throw new ShellError(`\r${user} is not in the sudoers file.`)
    // Tài khoản không có mật khẩu thì không trả lời được câu hỏi của sudo
    if (user !== 'root' && c.m.name !== 'laptop' && !c.m.users.get(user)!.password && !c.m.list('/etc/sudoers.d').some((f) => new RegExp(`^(${user}|%sudo)\\s.*NOPASSWD`, 'm').test(c.m.text('/etc/sudoers.d/' + f) ?? '')))
      throw new ShellError(`a password is required\n(tài khoản ${user} không có mật khẩu để nhập: cho phép NOPASSWD trong /etc/sudoers.d)`)
    let to = 'root'
    let keep = false
    let login = false
    while (a[0]?.startsWith('-')) {
      const f = a.shift()!
      if (f === '-u') to = a.shift()!
      else if (f.startsWith('-u')) to = f.slice(2)
      if (f === '-E') keep = true
      if (f === '-i' || f === '-s') login = true
    }
    if (!c.m.users.has(to)) throw new ShellError(`unknown user ${to}`)
    if (login && !a.length) { sh.stack.push(sh.session(c.m, to, 'su')); return 0 }
    const vars: Record<string, string> = {}
    while (/^\w+=/.test(a[0] ?? '')) { const [k, ...v] = a.shift()!.split('='); vars[k] = v.join('=') }
    if (!a.length) throw new ShellError('a command is required')
    if (a[0] === 'su') { sh.stack.push(sh.session(c.m, a.at(-1) === 'su' || a.at(-1) === '-' ? 'root' : a.at(-1)!, 'su')); return 0 }
    const s = sh.as(to, keep)
    s.env = { ...s.env, ...vars }
    const stack = sh.stack
    sh.stack = [...stack, s]
    try {
      return sh.call(a, c)
    } finally {
      sh.stack = stack
    }
  },
  su: (c, sh) => {
    const { rest } = flagsOf(c.args)
    const to = rest.find((x) => x !== '-') ?? 'root'
    if (!c.m.users.has(to)) throw new ShellError(`user ${to} does not exist`)
    if (c.s.user !== 'root') throw new ShellError('Authentication failure')
    sh.stack.push(sh.session(c.m, to, 'su'))
  },
  adduser: (c) => {
    rootOnly(c, 'Only root may add a user or group to the system.')
    const { rest } = flagsOf(c.args)
    const gecos = c.args.indexOf('--gecos')
    const names = rest.filter((x) => gecos < 0 || x !== c.args[gecos + 1])
    if (names.length === 2) { join(c, names[0], [names[1]]); return }
    if (c.m.users.has(names[0])) throw new ShellError(`The user '${names[0]}' already exists.`)
    if (!/^[a-z][a-z0-9_-]*$/.test(names[0] ?? '')) throw new ShellError('Tên người dùng chỉ gồm chữ thường, số, gạch dưới, gạch ngang.')
    c.m.addUser(names[0], !c.args.includes('--disabled-password'))
    c.out(`Adding user '${names[0]}' ...\nCreating home directory '/home/${names[0]}' ...`)
  },
  useradd: (c) => {
    rootOnly(c)
    const name = c.args.at(-1)!
    if (c.m.users.has(name)) throw new ShellError(`user '${name}' already exists`)
    c.m.addUser(name, false)
    if (!short(c.args, 'm')) c.m.remove(`/home/${name}`)
    const g = c.args.indexOf('-G')
    if (g >= 0) join(c, name, c.args[g + 1].split(','))
  },
  usermod: (c) => {
    rootOnly(c)
    const name = c.args.at(-1)!
    const g = c.args.findIndex((a) => /^-\w*G$/.test(a))
    if (!c.m.users.has(name)) throw new ShellError(`user '${name}' does not exist`)
    if (g < 0) throw new ShellError('dùng: usermod -aG nhóm người-dùng')
    if (!short(c.args, 'a')) c.m.users.get(name)!.groups = new Set([name])
    join(c, name, c.args[g + 1].split(','))
  },
  passwd: (c) => { const n = flagsOf(c.args).rest[0] ?? c.s.user; if (c.args.includes('-l')) c.m.users.get(n)!.password = false; else c.m.users.get(n)!.password = true; c.out('passwd: password updated successfully') },
  chpasswd: (c) => { rootOnly(c); for (const l of c.stdin.trim().split('\n')) c.m.users.get(l.split(':')[0])!.password = true },

  // SSH
  'ssh-keygen': (c) => {
    const at = (f: string) => { const i = c.args.indexOf(f); return i < 0 ? undefined : c.args[i + 1] }
    const type = at('-t') ?? 'ed25519'
    const f = c.path(at('-f') ?? `~/.ssh/id_${type}`)
    if (!c.m.node(parentOf(f))) c.m.mkdirs(parentOf(f), c.s.user, 0o700)
    c.m.write(f, `-----BEGIN OPENSSH PRIVATE KEY-----\n(${type} của ${c.s.user}, không bao giờ gửi file này cho ai)\n`, c.s.user, 0o600)
    c.m.write(f + '.pub', `ssh-${type} AAAAC3NzaC1lZDI1${(c.s.user + c.m.name + f).length}Kh7x ${at('-C') ?? `${c.s.user}@${c.m.name}`}\n`, c.s.user)
    c.out(`Your identification has been saved in ${f}\nYour public key has been saved in ${f}.pub`)
  },
  ssh: (c, sh) => {
    const { user, host, key, rest } = remote(c)
    const to = connect(c, sh, user, host, key)
    if (!rest.length) { sh.stack.push(sh.session(to, user, 'ssh')); c.out(`Welcome to Ubuntu 24.04.4 LTS\n`); return 0 }
    return sh.script(rest.join(' '), sh.session(to, user, 'ssh'), c)
  },
  'ssh-copy-id': (c, sh) => {
    const { user, host, key } = remote(c)
    const pub = c.m.text(key + '.pub')
    if (!pub) throw new ShellError('ERROR: No identities found\n(tạo khóa bằng ssh-keygen trước)')
    const to = connect(c, sh, user, host, key)
    const { home } = to.users.get(user)!
    to.mkdirs(`${home}/.ssh`, user, 0o700)
    const f = `${home}/.ssh/authorized_keys`
    if (!to.text(f)?.includes(pub.trim())) to.write(f, (to.text(f) ?? '') + pub, user, 0o600)
    c.out(`Number of key(s) added: 1\nNow try logging into the machine, with: "ssh '${user}@${host}'"`)
  },
  scp: (c, sh) => transfer(c, sh, short(c.args, 'r'), false),
  rsync: (c, sh) => transfer(c, sh, short(c.args, 'a') || short(c.args, 'r'), c.args.includes('--delete')),

  // Gói phần mềm và dịch vụ
  apt: (c) => {
    const { rest } = flagsOf(c.args)
    const [sub, ...pkgs] = rest
    if (sub === 'list') return
    rootOnly(c, 'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?')
    if (sub === 'update') { c.m.updated = true; c.out('Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done') }
    else if (sub === 'upgrade' || sub === 'full-upgrade') c.out('0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.')
    else if (sub === 'install') install(c, pkgs)
    else if (sub === 'remove' || sub === 'purge') for (const p of pkgs) { c.m.packages.delete(p); if (c.m.services.has(p)) { c.m.stop(p); c.m.services.delete(p) } }
    else if (sub !== 'autoremove') throw new ShellError(`E: Invalid operation ${sub}`)
  },
  'apt-get': (c, sh) => COMMANDS.apt(c, sh),
  systemctl: (c) => {
    const { rest, flags } = flagsOf(c.args)
    const [sub, ...names] = rest
    if (sub === 'daemon-reload') { rootOnly(c, 'Failed to reload daemon: Access denied (cần sudo)'); c.m.reloadUnits(); return }
    if (sub === 'reboot') { rootOnly(c); c.m.reboot(); return }
    if (sub === 'list-units') return void c.out([...c.m.services].map(([n, s]) => `${n}.service  ${s.active ? 'active' : s.failed ? 'failed' : 'inactive'}`).join('\n'))
    let code = 0
    for (const x of names) {
      const { name, unit } = c.m.service(x)
      if (!unit) {
        const onDisk = c.m.unitText(name) !== undefined
        throw new ShellError(`Failed to ${sub} ${name}.service: Unit ${name}.service not found.${onDisk ? '\n(file có rồi, nhưng systemd chưa đọc: chạy systemctl daemon-reload)' : ''}`, 5)
      }
      if (sub === 'is-active') { c.out(unit.active ? 'active' : unit.failed ? 'failed' : 'inactive'); code = unit.active ? 0 : 3; continue }
      if (sub === 'is-enabled') { c.out(unit.enabled ? 'enabled' : 'disabled'); code = unit.enabled ? 0 : 1; continue }
      if (sub === 'status') {
        c.out(`● ${name}.service - ${c.m.describe(name)}\n     Loaded: loaded (${unit.custom ? `/etc/systemd/system/${name}.service` : `/usr/lib/systemd/system/${name}.service`}; ${unit.enabled ? 'enabled' : 'disabled'})\n     Active: ${unit.active ? 'active (running)' : unit.failed ? 'failed (Result: exit-code)' : 'inactive (dead)'}${unit.proc ? `\n   Main PID: ${unit.proc.pid} (${unit.proc.cmd})` : ''}\n${unit.log.slice(-4).map((l) => `${c.m.name} ${name}[1]: ${l}`).join('\n')}`)
        code = unit.active ? 0 : 3
        continue
      }
      rootOnly(c, `Failed to ${sub} ${name}.service: Access denied (cần sudo)`)
      if (sub === 'start') { if (!unit.active) c.m.start(name) }
      else if (sub === 'restart' || sub === 'try-restart') { if (name === 'nginx') c.m.nginxConf(); c.m.stop(name); c.m.start(name) }
      else if (sub === 'stop') c.m.stop(name)
      else if (sub === 'reload' || sub === 'reload-or-restart') { if (unit.custom && sub === 'reload') throw new ShellError(`Failed to reload ${name}.service: Job type reload is not applicable for unit ${name}.service.`); if (!unit.active) throw new ShellError(`Failed to reload ${name}.service: Unit is not active.`); if (unit.custom) { c.m.stop(name); c.m.start(name) } else c.m.reload(name) }
      else if (sub === 'enable') {
        if (unit.custom && !c.m.unitValue(name, 'WantedBy')) throw new ShellError(`The unit files have no installation config (WantedBy=, RequiredBy=... trong mục [Install])`)
        unit.enabled = true
        c.out(`Created symlink /etc/systemd/system/multi-user.target.wants/${name}.service → ${name}.service.`)
        if (flags.includes('--now') && !unit.active) c.m.start(name)
      } else if (sub === 'disable') { unit.enabled = false; if (flags.includes('--now')) c.m.stop(name) }
      else throw new ShellError(`Unknown command verb ${sub}.`)
    }
    return code
  },
  service: (c, sh) => COMMANDS.systemctl({ ...c, args: [c.args[1], c.args[0]] }, sh),
  reboot: (c) => { rootOnly(c); c.m.reboot() },
  journalctl: (c) => {
    const i = c.args.findIndex((a) => /^-\w*u$/.test(a))
    const { name, unit } = c.m.service(i >= 0 ? c.args[i + 1] : c.args.at(-1) ?? '')
    if (!unit) return void c.out('-- No entries --')
    const n = c.args.findIndex((a) => a === '-n')
    c.out(unit.log.flatMap((l) => l.split('\n')).slice(-(n >= 0 ? Number(c.args[n + 1]) : 30)).map((l) => `Dec 31 09:00:00 ${c.m.name} ${name}[1]: ${l}`).join('\n') || '-- No entries --')
  },
  ufw: (c) => {
    rootOnly(c, 'ERROR: You need to be root to run this script')
    const { m } = c
    const a = c.args.filter((x) => x !== '--force')
    const ports = (rule: string[]) => {
      const from = rule.indexOf('from')
      if (from >= 0) return [`${rule[rule.indexOf('port') + 1]}<${rule[from + 1]}`]
      const r = rule.join(' ').replace(/^in /, '')
      const app: Record<string, string[]> = { OpenSSH: ['22'], ssh: ['22'], http: ['80'], https: ['443'], 'Nginx Full': ['80', '443'], 'Nginx HTTP': ['80'], 'Nginx HTTPS': ['443'] }
      if (r.startsWith('Nginx') && !m.packages.has('nginx')) throw new ShellError(`ERROR: Could not find a profile matching '${r}'`)
      const p = app[r] ?? r.replace(/\/(tcp|udp)$/, '').split(',')
      if (!p.every((x) => /^\d+$/.test(x))) throw new ShellError(`ERROR: Could not find a profile matching '${r}'`)
      return p
    }
    if (a[0] === 'allow' || a[0] === 'limit') { for (const p of ports(a.slice(1))) m.firewall.allow.add(p); c.out('Rules updated\nRules updated (v6)') }
    else if (a[0] === 'delete') { for (const p of ports(a.slice(2))) m.firewall.allow.delete(p); c.out('Rule deleted') }
    else if (a[0] === 'deny') { for (const p of ports(a.slice(1))) m.firewall.allow.delete(p); c.out('Rule added') }
    else if (a[0] === 'enable') {
      m.firewall.on = true
      c.out('Firewall is active and enabled on system startup')
      if (!m.firewall.allow.has('22')) c.err('(Cảnh báo: chưa cho phép cổng 22. Thoát ra là bạn không SSH vào lại được nữa.)')
    } else if (a[0] === 'disable') { m.firewall.on = false; c.out('Firewall stopped and disabled on system startup') }
    else if (a[0] === 'default') c.out(`Default ${a[2]} policy changed to '${a[1]}'`)
    else if (a[0] === 'reload') c.out('Firewall reloaded')
    else c.out(m.firewall.on ? `Status: active\n\nTo                         Action      From\n--                         ------      ----\n${[...m.firewall.allow].map((p) => `${(p.split('<')[0] + '/tcp').padEnd(26)} ALLOW       ${p.split('<')[1] ?? 'Anywhere'}`).join('\n')}` : 'Status: inactive')
  },
  ss: (c) => c.out(['State   Local Address:Port   Process', ...c.m.listening().map((l) => `LISTEN  ${`${l.host}:${l.port}`.padEnd(20)} ${l.name}`)].join('\n')),
  netstat: (c, sh) => COMMANDS.ss(c, sh),
  ps: (c) => c.out(['USER       PID COMMAND', ...c.m.procs.map((p) => `${p.user.padEnd(10)} ${p.pid} ${p.cmd}`)].join('\n')),
  kill: (c) => { const pid = Number(c.args.at(-1)); const p = c.m.procs.find((x) => x.pid === pid); if (!p) throw new ShellError(`(${pid}) - No such process`); const svc = [...c.m.services].find(([, s]) => s.proc === p); if (svc) c.m.kill(svc[0]); else c.m.procs = c.m.procs.filter((x) => x !== p) },
  pkill: (c) => { const p = c.args.at(-1)!; for (const x of [...c.m.procs]) if (x.cmd.includes(p)) { const svc = [...c.m.services].find(([, s]) => s.proc === x); if (svc) c.m.kill(svc[0]); else c.m.procs = c.m.procs.filter((y) => y !== x) } },

  // Mạng
  curl: (c) => {
    const o = { method: undefined as string | undefined, headers: {} as Record<string, string>, body: undefined as string | undefined, insecure: false }
    let url = ''
    let write = ''
    let out = ''
    let head = false
    let withHead = false
    let fail = false
    let silent = false
    let follow = false
    for (let i = 0; i < c.args.length; i++) {
      const a = c.args[i]
      const next = () => c.args[++i]
      if (a === '-X' || a === '--request') o.method = next()
      else if (a === '-H' || a === '--header') { const [k, ...v] = next().split(':'); o.headers[k.toLowerCase()] = v.join(':').trim() }
      else if (a === '-d' || a === '--data') { o.body = next(); o.method ??= 'POST' }
      else if (a === '-w') write = next()
      else if (a === '--max-time' || a === '-m' || a === '--connect-timeout' || a === '--retry' || a === '--retry-delay') i++
      else if (a === '--insecure') o.insecure = true
      else if (a === '--fail') fail = true
      else if (a === '--retry-connrefused' || a === '--compressed') { if (a === '--compressed') o.headers['accept-encoding'] = 'gzip' }
      else if (/^-\w/.test(a)) {
        if (a.includes('f')) fail = true
        if (a.includes('s')) silent = true
        if (a.includes('L')) follow = true
        if (a.includes('I')) { head = true; o.method = 'HEAD' }
        if (a.includes('i')) withHead = true
        if (a.includes('k')) o.insecure = true
        if (a.endsWith('o')) out = next()
      } else url = a
    }
    if (!url) throw new ShellError("curl: (2) no URL specified", 2)
    if (/^https:\/\/deb\.nodesource\.com\/setup_(\d+)/.test(url)) return void c.out('# nodesource\n')
    const { world } = c.m
    let r
    try {
      for (let hop = 0; ; hop++) {
        r = world.fetch(c.m, url, o)
        if (!follow || !r.headers.location || hop > 9) break
        url = r.headers.location.startsWith('/') ? url.replace(/^((?:https?:\/\/)?[^/]+).*$/, '$1') + r.headers.location : r.headers.location
      }
    } catch (e) {
      if (silent && !short(c.args, 'S') && e instanceof ShellError) { if (write) c.out('000'); return e.code }
      throw e
    }
    if (fail && r.status >= 400) { if (!silent || short(c.args, 'S')) c.err(`curl: (22) The requested URL returned error: ${r.status}`); return 22 }
    const heads = `HTTP/1.1 ${r.status}\n${Object.entries(r.headers).map((x) => x.join(': ')).join('\n')}\n`
    const text = head ? heads : (withHead ? heads + '\n' : '') + r.body
    if (out && out !== '/dev/null') c.m.write(c.path(out), text, c.s.user)
    else if (!out) c.out(text)
    if (write) c.out(write.replaceAll('%{http_code}', String(r.status)).replaceAll('\\n', '\n'))
  },
  wget: (c, sh) => COMMANDS.curl({ ...c, args: ['-sSL', c.args.at(-1)!] }, sh),
  ping: (c) => { const m = c.m.world.find(c.args.at(-1)!); if (!m) throw new ShellError(`${c.args.at(-1)}: Name or service not known`, 2); c.out(`64 bytes from ${m.ip}: icmp_seq=1 ttl=52 time=21.4 ms`) },
  dig: (c) => { const h = c.args.find((a) => a.includes('.') && !a.startsWith('@')); const ip = c.m.world.dns.get(h ?? ''); if (c.args.includes('+short')) { if (ip) c.out(ip) } else c.out(ip ? `;; ANSWER SECTION:\n${h}.\t300\tIN\tA\t${ip}` : `;; status: NXDOMAIN`) },
  nslookup: (c, sh) => COMMANDS.dig(c, sh), host: (c, sh) => COMMANDS.dig(c, sh),

  // Ứng dụng
  nginx: (c) => {
    if (c.args[0] === '-v') return void c.err('nginx version: nginx/1.24.0 (Ubuntu)')
    rootOnly(c, 'nginx: [alert] could not open error log file: open() "/var/log/nginx/error.log" failed (13: Permission denied) (cần sudo)')
    const conf = c.m.nginxConf()
    void conf
    if (c.args[0] === '-t') c.out('nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful')
    else if (c.args[0] === '-s') c.m.reload('nginx')
  },
  certbot: (c) => {
    rootOnly(c, 'The following error was encountered:\n[Errno 13] Permission denied: \'/var/log/letsencrypt\' (cần sudo)')
    const { m } = c
    if (c.args[0] === 'renew') return void c.out('Congratulations, all simulated renewals succeeded')
    if (c.args[0] === 'certificates') return void c.out(m.list('/etc/letsencrypt/live').join('\n') || 'No certificates found.')
    if (!c.args.includes('--nginx')) throw new ShellError('máy giả lập chỉ hỗ trợ certbot --nginx')
    if (!m.packages.has('python3-certbot-nginx')) throw new ShellError('The requested nginx plugin does not appear to be installed (gói python3-certbot-nginx)')
    const domains = c.args.flatMap((a, i) => (c.args[i - 1] === '-d' || c.args[i - 1] === '--domain' ? a.split(',') : []))
    if (!domains.length) throw new ShellError('thiếu tên miền: -d tiemsach.example')
    for (const d of domains) {
      const ip = m.world.dns.get(d)
      if (!ip) throw new ShellError(`Certbot failed to authenticate some domains\n  Domain: ${d}\n  Type:   dns\n  Detail: DNS problem: NXDOMAIN looking up A for ${d}`)
      if (ip !== m.ip) throw new ShellError(`Certbot failed to authenticate some domains\n  Domain: ${d}\n  Type:   unauthorized\n  Detail: ${ip}: Invalid response (tên miền đang trỏ tới máy khác)`)
      if (!m.open(80)) throw new ShellError(`Certbot failed to authenticate some domains\n  Domain: ${d}\n  Type:   connection\n  Detail: ${ip}: Fetching http://${d}/.well-known/acme-challenge: Timeout during connect (likely firewall problem)`)
    }
    let done = false
    for (const f of m.list('/etc/nginx/sites-enabled')) {
      const path = m.real(`/etc/nginx/sites-enabled/${f}`)
      const t = m.text(path)
      if (!t || !domains.every((d) => new RegExp(`server_name[^;]*\\b${d.replaceAll('.', '\\.')}\\b`).test(t)) || /listen\s+443/.test(t)) continue
      m.mkdirs(`/etc/letsencrypt/live/${domains[0]}`)
      m.write(`/etc/letsencrypt/live/${domains[0]}/fullchain.pem`, `CN=${domains.join(',')}\n`)
      m.write(`/etc/letsencrypt/live/${domains[0]}/privkey.pem`, '(khóa bí mật)\n', 'root', 0o600)
      const ssl = `listen 443 ssl; # managed by Certbot\n    ssl_certificate /etc/letsencrypt/live/${domains[0]}/fullchain.pem; # managed by Certbot\n    ssl_certificate_key /etc/letsencrypt/live/${domains[0]}/privkey.pem; # managed by Certbot`
      let first = true
      m.write(path, t.replace(/[ \t]*listen\s+(\[::\]:)?80\b[^;]*;\n?/g, () => { const x = first ? `    ${ssl}\n` : ''; first = false; return x }) + `\nserver {\n    listen 80;\n    server_name ${domains.join(' ')};\n    return 301 https://$host$request_uri; # managed by Certbot\n}\n`)
      done = true
      break
    }
    if (!done) throw new ShellError(`Could not automatically find a matching server block for ${domains[0]}. Set the \`server_name\` directive to use the Nginx installer.`)
    m.reload('nginx')
    m.mkdirs('/etc/cron.d')
    m.write('/etc/cron.d/certbot', '0 */12 * * * root certbot -q renew\n')
    c.out(`Successfully received certificate.\nCertificate is saved at: /etc/letsencrypt/live/${domains[0]}/fullchain.pem\nThis certificate expires on 2027-03-31.\nCertbot has set up a scheduled task to automatically renew this certificate in the background.`)
  },
  git: (c) => {
    const { rest } = flagsOf(c.args)
    const { world } = c.m
    const at = c.args.indexOf('-C')
    const base = at >= 0 ? c.path(c.args[at + 1]) : c.s.cwd
    const a = at >= 0 ? rest.filter((x) => x !== c.args[at + 1]) : rest
    const put = (dir: string, commit: World['commits'][number]) => {
      for (const [f, t] of Object.entries(commit.files)) { const p = `${dir}/${f}`; c.m.mkdirs(parentOf(p), c.s.user); c.m.write(p, t, c.s.user) }
      c.m.write(`${dir}/.git/HEAD`, commit.id, c.s.user)
    }
    if (a[0] === 'clone') {
      const [, url, to = url?.split('/').at(-1)?.replace('.git', '')] = a.filter((x, i) => !(c.args[c.args.indexOf(x) - 1] === '--depth' || c.args[c.args.indexOf(x) - 1] === '--branch') || i === 0)
      if (url !== REPO) throw new ShellError(`fatal: repository '${url}' not found`, 128)
      const p = c.path(to!)
      if (c.m.node(p) && c.m.list(p).length) throw new ShellError(`fatal: destination path '${to}' already exists and is not an empty directory.`, 128)
      if (c.m.node(p)) { if (!c.m.can(c.s.user, p, 2)) throw new ShellError(`fatal: could not create work tree dir '${to}': Permission denied`, 128) }
      else if (!c.m.node(parentOf(p)) || !c.m.can(c.s.user, parentOf(p), 2)) throw new ShellError(`fatal: could not create work tree dir '${to}': Permission denied`, 128)
      c.out(`Cloning into '${to}'...`)
      c.m.mkdirs(p + '/.git', c.s.user)
      put(p, world.commits.at(-1)!)
      return
    }
    const head = c.m.text(`${base}/.git/HEAD`)
    if (!head) throw new ShellError('fatal: not a git repository (or any of the parent directories): .git', 128)
    if (c.m.node(`${base}/.git`)!.owner !== c.s.user) throw new ShellError(`fatal: detected dubious ownership in repository at '${base}'`, 128)
    const now = world.commits.findIndex((x) => x.id === head)
    if (a[0] === 'pull') { const last = world.commits.at(-1)!; if (last.id === head) c.out('Already up to date.'); else { put(base, last); c.out(`Updating ${head}..${last.id}\nFast-forward`) } }
    else if (a[0] === 'fetch') c.out('')
    else if (a[0] === 'log') c.out(world.commits.slice(0, now + 1).reverse().map((x) => `${x.id} ${x.message}`).join('\n'))
    else if (a[0] === 'rev-parse') c.out(head)
    else if (a[0] === 'reset' || a[0] === 'checkout') { const x = /origin|main/.test(a[1] ?? '') ? world.commits.at(-1) : world.commits.find((k) => k.id === a[1]); if (!x) throw new ShellError(`error: pathspec '${a[1]}' did not match any file(s) known to git`); put(base, x); c.out(`HEAD is now at ${x.id} ${x.message}`) }
    else if (a[0] === 'status') c.out('On branch main\nnothing to commit, working tree clean')
    else throw new ShellError(`git: '${a[0]}' chưa có trong máy giả lập`)
  },
  node: (c, sh) => {
    if (c.args[0] === '-v' || c.args[0] === '--version') return void c.out('v' + c.m.nodeVersion)
    const p = c.m.launch(['node', ...c.args], { user: c.s.user, cwd: c.s.cwd, env: c.s.env, from: 'shell' }, (l) => c.out(l))
    c.m.procs = c.m.procs.filter((x) => x !== p)
    void sh
    c.out('^C\n(node chiếm luôn terminal, nên phải bấm Ctrl+C thì mới gõ tiếp được. Bấm xong là server tắt.)')
  },
  npm: (c, sh) => {
    const [sub, ...a] = c.args
    if (sub === '-v') return void c.out('11.6.0')
    const { rest } = flagsOf(a)
    const prefix = c.args.indexOf('--prefix')
    const cwd = prefix >= 0 ? c.path(c.args[prefix + 1]) : c.s.cwd
    const pkg = c.m.text(cwd + '/package.json')
    if (!pkg) throw new ShellError(`npm error code ENOENT\nnpm error path ${cwd}/package.json\nnpm error enoent Could not read package.json`, 254)
    const j = JSON.parse(pkg) as { version: string; scripts: Record<string, string> }
    if (sub === 'ci' || sub === 'install' || sub === 'i') {
      if (sub === 'ci' && c.m.text(cwd + '/package-lock.json') === undefined) throw new ShellError('npm error The `npm ci` command can only install with an existing package-lock.json')
      if (!c.m.can(c.s.user, cwd, 2)) throw new ShellError(`npm error code EACCES\nnpm error Error: EACCES: permission denied, mkdir '${cwd}/node_modules'`)
      const slim = c.args.some((x) => /omit=dev|--production/.test(x))
      c.m.remove(cwd + '/node_modules')
      for (const p of ['express', 'pg', ...(slim ? [] : ['vite'])]) c.m.mkdirs(`${cwd}/node_modules/${p}`, c.s.user)
      if (Number(c.m.nodeVersion.split('.')[0]) < 22) c.err(`npm warn EBADENGINE Unsupported engine: cần node >=22, đang có v${c.m.nodeVersion}`)
      c.out(`added ${slim ? 78 : 93} packages in 3s`)
    } else if (sub === 'run' || sub === 'test' || sub === 'start') {
      const name = sub === 'run' ? rest[0] : sub
      if (!j.scripts[name]) throw new ShellError(`npm error Missing script: "${name}"`)
      c.out(`> tiem-sach@${j.version} ${name}\n> ${j.scripts[name]}\n`)
      if (name === 'build') {
        if (!c.m.node(cwd + '/node_modules/vite')) throw new ShellError('\rsh: 1: vite: not found', 127)
        c.m.remove(cwd + '/dist')
        c.m.mkdirs(cwd + '/dist/assets', c.s.user)
        const h = j.version.replaceAll('.', '')
        c.m.write(cwd + '/dist/index.html', `<!doctype html>\n<title>Tiệm sách</title>\n<div id="root"></div>\n<script type="module" src="/assets/index-${h}.js"></script>\n`, c.s.user)
        c.m.write(`${cwd}/dist/assets/index-${h}.js`, `console.log('Tiệm sách ${j.version}')\n`, c.s.user)
        c.out(`dist/index.html                0.31 kB\ndist/assets/index-${h}.js   186.20 kB\n✓ built in 1.42s`)
      } else if (name === 'start') return sh.call(['node', 'server.js'], c)
      else c.out('# pass 12\n# fail 0')
    } else throw new ShellError(`npm: "${sub}" chưa có trong máy giả lập`)
  },
  psql: (c, sh) => {
    const { db, user } = target(c, c.args)
    const get = (f: string) => c.args.flatMap((a, i) => (c.args[i - 1] === f ? [a] : []))
    const sql = [...get('-c'), ...get('-f').map((f) => readFile(c, f))].join(';\n') || c.stdin
    if (!sql) { c.out('psql (16.11)\nType "help" for help.\n(ở đây hãy dùng psql -c "câu lệnh" hoặc -f file.sql)'); return 0 }
    return psql(c, sh, sql, db, user)
  },
  createuser: (c) => { if (c.s.user !== 'postgres') throw new ShellError('error: role does not exist (chạy bằng sudo -u postgres)'); c.m.dbUsers.set(c.args.at(-1)!, '') },
  createdb: (c) => { if (c.s.user !== 'postgres') throw new ShellError('error: role does not exist (chạy bằng sudo -u postgres)'); const o = c.args.indexOf('-O'); c.m.dbs.set(c.args.filter((_, i) => i !== o && i !== o + 1 || o < 0).at(-1)!, { owner: o >= 0 ? c.args[o + 1] : 'postgres', tables: new Map() }) },
  pg_dump: (c) => {
    const f = c.args.indexOf('-f')
    const { db } = target(c, f >= 0 ? c.args.filter((_, i) => i !== f && i !== f + 1) : c.args)
    const x = c.m.dbs.get(db)
    if (!x) throw new ShellError(`error: connection to server failed: FATAL:  database "${db}" does not exist`)
    const text = `-- PostgreSQL database dump\n${[...x.tables].map(([t, n]) => `CREATE TABLE ${t} (...);\nCOPY ${t} ROWS ${n};`).join('\n')}\n-- PostgreSQL database dump complete\n`
    if (f >= 0) { const p = c.path(c.args[f + 1]); canCreate(c, p, c.args[f + 1]); c.m.write(p, text, c.s.user) } else c.out(text)
  },
  gzip: (c) => { if (c.args.length) { const f = c.path(c.args.at(-1)!); const n = c.m.node(f)!; c.m.write(f + '.gz', n.text, c.s.user); c.m.remove(f) } else c.out(c.stdin) },
  gunzip: (c) => c.out(c.args.length ? readFile(c, c.args.at(-1)!) : c.stdin), zcat: (c) => c.out(readFile(c, c.args[0])),
  'redis-cli': (c) => c.out(c.args[0]?.toLowerCase() === 'ping' ? 'PONG' : 'OK'),
  openssl: (c) => { if (c.args[0] !== 'rand') throw new ShellError('máy giả lập chỉ có openssl rand'); c.out('9f2c4e7ab81d03c65e2f7a90b4d1c836'.repeat(3).slice(0, Number(c.args.at(-1)) * 2 || 32)) },
  crontab: (c) => {
    const i = c.args.indexOf('-u')
    const who = i >= 0 ? c.args[i + 1] : c.s.user
    const a = c.args.filter((_, k) => i < 0 || (k !== i && k !== i + 1))
    if (a[0] === '-l') { const t = c.m.crontabs.get(who); if (!t) throw new ShellError(`\rno crontab for ${who}`); c.out(t); return }
    if (a[0] === '-r') { c.m.crontabs.delete(who); return }
    if (a[0] === '-e') throw new ShellError('ở đây dùng: (crontab -l 2>/dev/null; echo "0 3 * * * lệnh") | crontab -')
    const t = !a[0] || a[0] === '-' ? c.stdin : readFile(c, a[0])
    for (const l of t.split('\n')) if (l.trim() && !l.startsWith('#') && !/^\w+=/.test(l) && !/^(@\w+|(\S+\s+){5})\S/.test(l)) throw new ShellError(`errors in crontab file, can't install: "${l}"\n(cần đủ năm cột thời gian rồi mới tới lệnh)`)
    c.m.crontabs.set(who, t)
  },
}

const lines = (c: Ctx) => { const f = flagsOf(c.args).rest[0]; return (f ? readFile(c, f) : c.stdin).replace(/\n$/, '').split('\n') }
function tailHead(c: Ctx, pick: (l: string[], n: number) => string[]) {
  const i = c.args.indexOf('-n')
  const n = i >= 0 ? Number(c.args[i + 1]) : Number(c.args.find((a) => /^-\d+$/.test(a))?.slice(1) ?? 10)
  const file = c.args.find((a, k) => !a.startsWith('-') && (i < 0 || k !== i + 1))
  const l = (file ? readFile(c, file) : c.stdin).replace(/\n$/, '').split('\n')
  // tail -n +4: từ dòng 4 trở đi
  c.out((i >= 0 && c.args[i + 1].startsWith('+') ? l.slice(n - 1) : pick(l, Math.abs(n))).join('\n') + '\n')
}
function check(c: Ctx, a: string[]): boolean {
  if (a[0] === '!') return !check(c, a.slice(1))
  if (a.length === 2) {
    const n = c.m.node(c.path(a[1]))
    if (a[0] === '-z') return !a[1]
    if (a[0] === '-n') return !!a[1]
    if (a[0] === '-f') return n?.kind === 'file'
    if (a[0] === '-d') return n?.kind === 'dir'
    if (a[0] === '-e') return !!n
    if (a[0] === '-L') return c.m.files.get(c.m.real(c.path(a[1]), false))?.kind === 'link'
    if (a[0] === '-s') return !!n?.text
    if (a[0] === '-x') return !!n && !!(n.mode & 0o111)
  }
  if (a.length === 3) {
    const [x, op, y] = a
    if (op === '=' || op === '==') return x === y
    if (op === '!=') return x !== y
    return { '-eq': +x === +y, '-ne': +x !== +y, '-gt': +x > +y, '-lt': +x < +y, '-ge': +x >= +y, '-le': +x <= +y }[op] ?? false
  }
  return a.length === 1 ? !!a[0] : false
}
function each(c: Ctx, files: string[], deep: boolean, go: (n: FileNode, f: string) => void) {
  for (const f of files) {
    const p = c.m.real(c.path(f))
    const n = c.m.files.get(p)
    if (!n) throw new ShellError(`cannot access '${f}': No such file or directory`)
    go(n, f)
    if (deep) for (const [q, x] of c.m.files) if (q.startsWith(p + '/')) go(x, q)
  }
}
function join(c: Ctx, name: string, groups: string[]) {
  const u = c.m.users.get(name)
  if (!u) throw new ShellError(`user '${name}' does not exist`)
  for (const g of groups) u.groups.add(g)
}
function copy(c: Ctx, f: string, to: string, deep: boolean) {
  const from = c.m.real(c.path(f))
  const n = c.m.files.get(from)
  if (!n) throw new ShellError(`cannot stat '${f}': No such file or directory`)
  if (n.kind === 'dir' && !deep) throw new ShellError(`-r not specified; omitting directory '${f}'`)
  need(c, from, 4)
  const isDir = c.m.node(c.path(to))?.kind === 'dir'
  const inner = f.endsWith('/.')
  const dest = c.m.real(isDir && !inner ? c.path(to) + '/' + from.split('/').at(-1) : c.path(to))
  if (!c.m.node(dest)) canCreate(c, dest, to)
  else need(c, dest, 2)
  for (const [p, x] of [...c.m.files]) if (p === from || p.startsWith(from + '/')) {
    const old = c.m.files.get(dest + p.slice(from.length))
    c.m.files.set(dest + p.slice(from.length), { ...x, owner: old?.owner ?? c.s.user, group: old?.group ?? c.s.user, mode: old?.mode ?? x.mode })
  }
}

/** Đọc user@máy và các tùy chọn của ssh */
function remote(c: Ctx) {
  let key = c.path('~/.ssh/id_ed25519')
  const a = [...c.args]
  while (a[0]?.startsWith('-')) {
    const f = a.shift()!
    if (f === '-i') key = c.path(a.shift()!).replace(/\.pub$/, '')
    else if (f === '-p' || f === '-o') a.shift()
  }
  const [who, ...rest] = a
  if (!who) throw new ShellError('ssh: thiếu địa chỉ, ví dụ ssh root@203.0.113.10')
  const [user, host] = who.includes('@') ? who.split('@') : [c.s.user, who]
  return { user, host, key, rest }
}
function connect(c: Ctx, sh: Shell, user: string, host: string, keyFile: string): Machine {
  const to = sh.world.find(host)
  if (!to) throw new ShellError(`ssh: Could not resolve hostname ${host}: Name or service not known`, 255)
  if (to.firewall.on && !to.firewall.allow.has('22') && !to.firewall.allow.has(`22<${c.m.ip}`)) throw new ShellError(`ssh: connect to host ${host} port 22: Connection timed out`, 255)
  if (!to.services.get('ssh')?.active) throw new ShellError(`ssh: connect to host ${host} port 22: Connection refused`, 255)
  const key = c.m.text(keyFile + '.pub')?.trim()
  if (key && c.m.node(keyFile)!.mode & 0o077) throw new ShellError(`Permissions 0${c.m.node(keyFile)!.mode.toString(8)} for '${keyFile}' are too open.`, 255)
  const no = to.login(user, { key, password: true })
  if (no) throw new ShellError(no, 255)
  if (to.login(user, { key })) c.out(`${user}@${host}'s password: ********`)
  return to
}
function transfer(c: Ctx, sh: Shell, deep: boolean, wipe: boolean) {
  const list = c.args.filter((a, i) => !a.startsWith('-') && !/^(-e|-i|--exclude|-P)$/.test(c.args[i - 1] ?? ''))
  const skip = c.args.flatMap((a, i) => (a.startsWith('--exclude=') ? [a.slice(10)] : c.args[i - 1] === '--exclude' ? [a] : [])).map((x) => x.replace(/\/$/, ''))
  const to = list.pop()!
  const place = (p: string) => {
    const m = p.match(/^(?:([\w-]+)@)?([\w.-]+):(.*)$/)
    if (!m) return { m: c.m, path: c.path(p), user: c.s.user }
    const user = m[1] ?? c.s.user
    const at = connect(c, sh, user, m[2], c.path('~/.ssh/id_ed25519'))
    const { home } = at.users.get(user)!
    return { m: at, path: at.norm(m[3] || '~', home, home), user }
  }
  const dst = place(to)
  for (const f of list) {
    const src = place(f)
    const n = src.m.node(src.path)
    if (!n) throw new ShellError(`${f}: No such file or directory`)
    if (n.kind === 'dir' && !deep) throw new ShellError(`${f}: not a regular file`)
    const isDir = dst.m.node(dst.path)?.kind === 'dir'
    const root = src.m.real(src.path)
    const base = isDir && !f.endsWith('/') ? `${dst.path}/${root.split('/').at(-1)}` : dst.path
    const up = dst.m.node(base) ? base : parentOf(base)
    if (!dst.m.node(up)) throw new ShellError(`${to}: No such file or directory`)
    if (!dst.m.can(dst.user, up, 2)) throw new ShellError(`${to}: Permission denied`)
    if (wipe) for (const x of dst.m.list(base)) dst.m.remove(`${dst.m.real(base)}/${x}`)
    let count = 0
    for (const [p, x] of [...src.m.files]) {
      if (p !== root && !p.startsWith(root + '/')) continue
      const tail = p.slice(root.length)
      if (skip.some((s) => tail.split('/').includes(s))) continue
      dst.m.files.set(dst.m.real(base) + tail, { ...x, owner: dst.user, group: dst.user })
      if (x.kind === 'file') count++
    }
    c.out(`${f} → ${to}: ${count} file`)
  }
}
