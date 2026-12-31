import { execute, type ExecResult, type LogLevel } from '../exec.ts'
import { ShellSyntaxError } from './bash.ts'
import { ShellError, type Machine } from './machine.ts'
import { NginxError, parseNginx, portsOf, serversOf, find, findAll } from './nginx.ts'
import { Shell } from './shell.ts'

export { Shell }
export type { World, Machine } from './machine.ts'

/** Những gì bài chấm dùng để soi máy chủ */
function probe(sh: Shell) {
  const { world } = sh
  const inspect = (m: Machine) => ({
    file: (p: string) => m.text(p),
    exists: (p: string) => !!m.node(p),
    mode: (p: string) => m.node(p)?.mode.toString(8),
    owner: (p: string) => m.node(p)?.owner,
    list: (p: string) => m.list(p),
    link: (p: string) => m.files.get(m.real(p, false))?.target,
    user: (n: string) => { const u = m.users.get(n); return u && { groups: [...u.groups], home: u.home } },
    has: (p: string) => m.packages.has(p),
    service: (n: string) => { const s = m.service(n).unit; return s && { active: s.active, enabled: s.enabled, user: s.proc?.user, log: s.log.join('\n') } },
    unit: (n: string, k: string) => m.unitValue(n, k),
    /** Từ internet có vào được cổng này không */
    open: (p: number) => m.open(p),
    listening: (p: number) => m.listening().some((l) => l.port === p),
    firewall: () => ({ on: m.firewall.on, allow: [...m.firewall.allow] }),
    db: (n: string) => { const d = m.dbs.get(n); return d && { owner: d.owner, tables: Object.fromEntries(d.tables) } },
    cron: () => [...m.crontabs].flatMap(([user, t]) => t.split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => ({ user, when: l.startsWith('@') ? l.split(/\s+/)[0] : l.trim().split(/\s+/).slice(0, 5).join(' '), cmd: l.startsWith('@') ? l.split(/\s+/).slice(1).join(' ') : l.trim().split(/\s+/).slice(5).join(' ') }))),
    login: (user: string, how: { key?: boolean; password?: boolean }) => m.login(user, { password: how.password, key: how.key ? world.laptop.text('/home/an/.ssh/id_ed25519.pub')?.trim() : undefined }) === null,
    reboot: () => m.reboot(),
    kill: (n: string) => m.kill(n),
    /** Chạy một lệnh trên máy này, trả về mọi thứ in ra */
    sh: (cmd: string, user = 'root') => {
      let t = ''
      const add = (x: string) => { t += x && !x.endsWith('\n') ? x + '\n' : x }
      const code = sh.script(cmd, sh.session(m, user, 'ssh'), { stdin: '', out: add, err: add })
      return { code, out: t.trim() }
    },
  })
  return {
    vps: inspect(world.vps),
    laptop: inspect(world.laptop),
    machine: (n: string) => inspect(world.machines.get(n)!),
    world,
    /** Request từ máy của người dùng ở ngoài internet */
    curl: (url: string, o: { method?: string; headers?: Record<string, string>; body?: string } = {}) => {
      try {
        const r = world.fetch(world.laptop, url, o)
        let json: unknown
        try { json = JSON.parse(r.body) } catch { /* không phải JSON */ }
        return { ...r, json, error: undefined as string | undefined }
      } catch (e) {
        if (!(e instanceof ShellError)) throw e
        return { status: 0, headers: {} as Record<string, string>, body: '', json: undefined, error: e.message }
      }
    },
  }
}

const syntax = (e: unknown, line: number | undefined, tip: string) => Object.assign(new SyntaxError((e as Error).message), { line, tip })

export function startShell(setup: string): Shell {
  const sh = new Shell()
  if (setup) {
    const errors: string[] = []
    sh.onLine = (l) => l.level === 'error' && errors.push(l.text)
    for (const l of setup.split(/^::(.*)$/m)) {
      // Dòng "::push 1.1.0" hay "::may db 203.0.113.20": chuyện xảy ra ngoài terminal
      const m = l.trim().match(/^(push|broken|may|dns)\s+(\S+)(?:\s+(\S+))?$/)
      if (m?.[1] === 'push' || m?.[1] === 'broken') sh.world.push(m[2], m[1] === 'broken')
      else if (m?.[1] === 'may') sh.world.addMachine(m[2], m[3])
      else if (m?.[1] === 'dns') sh.world.dns.set(m[2], m[3])
      else sh.run(l)
    }
    if (errors.length) console.error('Phần chuẩn bị của bài bị lỗi:', errors.join('\n'))
    sh.onLine = () => {}
  }
  return sh
}

export async function executeShell(o: { code: string; setup?: string; tests?: string; onLog: (level: LogLevel, text: string) => void; onShell?: (s: Shell) => void }): Promise<ExecResult> {
  const sh = startShell(o.setup ?? '')
  o.onShell?.(sh)
  return execute({
    code: o.code, tests: o.tests, kind: 'shell',
    require: (n) => { throw new Error(`Không có module ${n}`) },
    onLog: o.onLog,
    read: (code) => {
      sh.onLine = (l) => o.onLog(l.level, l.text)
      let out: string
      try {
        out = sh.run(code)
      } catch (e) {
        if (e instanceof ShellSyntaxError) throw syntax(e, e.line, 'Bash chưa đọc hết được kịch bản này nên chưa chạy lệnh nào.')
        throw e
      }
      return { ...probe(sh), out, shell: { user: sh.s.user, cwd: sh.s.cwd, machine: sh.s.m.name } }
    },
  })
}

/** Máy chủ mẫu của các bài chỉ sửa cấu hình nginx: có web tĩnh ở /var/www/tiem-sach và API ở cổng 3000 */
const READY = `ssh root@203.0.113.10
apt update && apt install -y nginx postgresql
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs git
sudo -u postgres psql -c "create user sach password 'x'" -c "create database sach owner sach"
git clone https://git.example/ban/tiem-sach.git /srv/tiem-sach
cd /srv/tiem-sach
npm ci
npm run build
psql postgres://sach:x@localhost:5432/sach -f db/schema.sql
mkdir -p /var/www/tiem-sach
cp -r dist/. /var/www/tiem-sach
DATABASE_URL=postgres://sach:x@localhost:5432/sach HOST=127.0.0.1 nohup node server.js &
mkdir -p /etc/letsencrypt/live/tiemsach.example
echo "CN=tiemsach.example,www.tiemsach.example" > /etc/letsencrypt/live/tiemsach.example/fullchain.pem
echo khoa > /etc/letsencrypt/live/tiemsach.example/privkey.pem
`

export function readNginx(source: string, setup = ''): Record<string, unknown> {
  let tree
  try {
    tree = parseNginx(source)
  } catch (e) {
    throw syntax(e, e instanceof NginxError ? e.line : undefined, 'nginx -t cũng sẽ báo đúng lỗi này. Mỗi chỉ thị kết thúc bằng dấu chấm phẩy, mỗi khối nằm trong một cặp ngoặc nhọn.')
  }
  const sh = startShell(READY + setup)
  const { vps } = sh.world
  vps.write('/etc/nginx/sites-available/default', source)
  try {
    vps.reload('nginx')
  } catch (e) {
    throw syntax(new Error((e as Error).message.split('\n')[0]), undefined, 'Cú pháp đúng nhưng nginx không chịu khởi động với cấu hình này.')
  }
  return { nginx: tree, ...probe(sh) }
}

export function showNginx(tree: ReturnType<typeof parseNginx>): string {
  return serversOf(tree).map((s) => {
    const b = s.block!
    return [
      `Máy chủ ảo ${find(b, 'server_name')?.args.join(', ') ?? '(mọi tên miền)'}, cổng ${portsOf(s).map((p) => p.port + (p.ssl ? ' (https)' : '')).join(', ')}`,
      ...findAll(b, 'location').map((l) => {
        const pass = find(l.block!, 'proxy_pass')?.args[0]
        const ret = find(l.block!, 'return')?.args.join(' ')
        return `  ${l.args.join(' ').padEnd(16)} → ${pass ? `chuyển tới ${pass}` : ret ? `trả về ${ret}` : `file trong ${(find(l.block!, 'alias') ?? find(l.block!, 'root') ?? find(b, 'root'))?.args[0] ?? '(chưa có root)'}`}`
      }),
      ...(find(b, 'return') ? [`  mọi đường dẫn   → trả về ${find(b, 'return')!.args.join(' ')}`] : []),
    ].join('\n')
  }).join('\n\n') || 'Chưa có khối server nào.'
}
