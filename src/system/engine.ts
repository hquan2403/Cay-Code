import { parse, stringify } from 'yaml'
import { FILES, PARTS, PRIVATE } from './parts.ts'

export type RequestKind = 'page' | 'image' | 'read' | 'write' | 'job' | 'upload' | 'ai' | 'deploy'
export interface Part { id: string; type: string; at: [number, number]; zone?: string; files: string[]; fixed?: boolean }
/** open: khu này có địa chỉ công khai, ngoài Internet gọi vào được. Không có open là mạng riêng. */
export interface Zone { id: string; label: string; at: [number, number]; size: [number, number]; open?: boolean }
export interface Graph { parts: Part[]; links: [string, string][] }
/** Phần @@setup của bài sơ đồ: khu vực, kho đồ và các request sẽ thử */
export interface Board { zones: Zone[]; stock: string[]; files: string[]; requests: { name: string; kind: RequestKind }[] }
/** Một chặng của request. back là câu trả lời đi ngược về. */
export interface Step { from: string; to: string; say: string; back?: boolean; bad?: boolean }
export interface Trip { ok: boolean; status: number; ms: number; why: string; steps: Step[]; path: string[] }

type Raw = Record<string, unknown>
const spot = (i: number): [number, number] => [40 + (i % 4) * 220, 60 + Math.floor(i / 4) * 150]

export function readBoard(setup: string): Board {
  const b = (parse(setup || '{}') ?? {}) as { zones?: Record<string, Raw>; stock?: string[]; files?: string[]; requests?: Record<string, RequestKind> }
  return {
    zones: Object.entries(b.zones ?? {}).map(([id, z]) => ({ id, label: String(z.label ?? id), at: z.at as [number, number], size: z.size as [number, number], open: !!z.open })),
    stock: b.stock ?? [],
    files: b.files ?? [],
    requests: Object.entries(b.requests ?? {}).map(([name, kind]) => ({ name, kind })),
  }
}

export function readGraph(source: string): Graph {
  const g = (parse(source || '{}') ?? {}) as { parts?: Record<string, Raw>; links?: string[] }
  const parts = Object.entries(g.parts ?? {}).map(([id, p], i): Part => {
    if (!PARTS[String(p.type)]) throw new Error(`Không có loại máy "${p.type}"`)
    return { id, type: String(p.type), at: (p.at as [number, number]) ?? spot(i), zone: p.zone as string | undefined, files: (p.files as string[]) ?? [], fixed: !!p.fixed }
  })
  const has = (id: string) => parts.some((p) => p.id === id)
  const links = (g.links ?? []).map((l) => l.split('->').map((x) => x.trim()) as [string, string])
  for (const [a, b] of links) if (!has(a) || !has(b)) throw new Error(`Đường nối ${a} -> ${b} trỏ tới máy không có`)
  return { parts, links }
}

export function writeGraph(g: Graph): string {
  const parts = Object.fromEntries(g.parts.map((p) => [p.id, {
    type: p.type, at: p.at.map(Math.round),
    ...(p.zone && { zone: p.zone }), ...(p.files.length && { files: p.files }), ...(p.fixed && { fixed: true }),
  }]))
  return stringify({ parts, links: g.links.map(([a, b]) => `${a} -> ${b}`) }, { flowCollectionPadding: true, collectionStyle: 'any' })
}

/** Tên gọi trên sơ đồ. Nhiều máy cùng loại thì thêm số. */
export function labelOf(g: Graph, id: string): string {
  const p = g.parts.find((x) => x.id === id)
  if (!p) return id
  const same = g.parts.filter((x) => x.type === p.type)
  return PARTS[p.type].name + (same.length > 1 ? ` ${same.indexOf(p) + 1}` : '')
}

const closed = (board: Board, p: Part) => !!p.zone && !board.zones.find((z) => z.id === p.zone)?.open

class Broken extends Error {
  status: number
  constructor(status: number, why: string) {
    super(why)
    this.status = status
  }
}
const NAMES: Record<RequestKind, string> = {
  page: 'GET /', image: 'GET /anh/bia.jpg', read: 'GET /api/sach', write: 'POST /api/don', job: 'POST /api/bao-cao', upload: 'POST /api/anh', ai: 'POST /api/hoi', deploy: 'git push',
}

/** Bộ nhớ giữa các lần gửi: Redis đã nhớ gì, lượt của cân bằng tải */
export interface Memory { cache: Set<string>; turn: number }
export const freshMemory = (): Memory => ({ cache: new Set(), turn: 0 })

/**
 * Gửi thử một request qua sơ đồ. Mỗi loại máy có luật riêng, viết theo cách máy thật cư xử:
 * thiếu file thì 404, app chết thì nginx trả 502, mọi máy app chết thì 503, database chết thì app trả 500.
 */
export function send(g: Graph, board: Board, kind: RequestKind, opts: { off?: string[]; memory?: Memory; broken?: string[] } = {}): Trip {
  const memory = opts.memory ?? freshMemory()
  const steps: Step[] = []
  let ms = 0
  const part = (id: string) => g.parts.find((p) => p.id === id)!
  const label = (id: string) => labelOf(g, id)
  const off = (id: string) => !!opts.off?.includes(id)
  const out = (id: string) => g.links.filter(([a]) => a === id).map(([, b]) => part(b))
  const next = (id: string, ...types: string[]) => out(id).filter((p) => types.includes(p.type)).sort((a, b) => types.indexOf(a.type) - types.indexOf(b.type))
  /** Chỉ đòi file khi bài có phát file đó */
  const lacks = (p: Part, file: string) => board.files.includes(file) && !p.files.includes(file)

  /** Đi từ máy này sang máy kia. Kiểm tra đường đi và máy bên kia còn sống không. */
  const hop = (a: Part, b: Part, say: string, cost: number, dead = 502) => {
    steps.push({ from: a.id, to: b.id, say })
    ms += cost
    if (closed(board, b) && PARTS[a.type].outside) {
      steps.at(-1)!.bad = true
      throw new Broken(0, `${label(b.id)} nằm trong mạng riêng nên ${label(a.id)} ở ngoài Internet không tới được. Request treo cho tới khi hết giờ chờ.`)
    }
    if (off(b.id)) {
      steps.at(-1)!.bad = true
      throw new Broken(dead, `${label(b.id)} không trả lời (ECONNREFUSED).`)
    }
  }
  const back = (a: Part, b: Part, say: string) => steps.push({ from: b.id, to: a.id, say, back: true })

  const isStatic = kind === 'page'
  const nodeWork = (p: Part) => {
    if (lacks(p, 'server.js')) throw new Broken(502, `${label(p.id)} chưa có server.js nên không có gì để chạy.`)
    const db = next(p.id, 'postgres')[0]
    const redis = next(p.id, 'redis')[0]
    const store = next(p.id, 'storage')[0]
    const secret = (what: string) => {
      if (lacks(p, '.env')) throw new Broken(500, `${label(p.id)} không có .env nên không biết ${what}.`)
    }
    const query = (sql: string, cost: number) => {
      if (!db) throw new Broken(500, `${label(p.id)} chưa nối tới database nào.`)
      secret('địa chỉ và mật khẩu database')
      hop(p, db, sql, cost, 500)
      if (lacks(db, 'schema.sql')) throw new Broken(500, `${label(db.id)} trả lỗi: relation "sach" does not exist. Database chưa có bảng.`)
      back(p, db, 'Trả về các dòng')
    }
    if (isStatic) {
      if (!p.files.includes('dist/')) throw new Broken(404, `${label(p.id)} không có file giao diện (dist/).`)
      return
    }
    if (kind === 'read') {
      if (redis && !off(redis.id)) {
        hop(p, redis, 'GET sach:moi', 1, 500)
        const hit = memory.cache.has('sach')
        back(p, redis, hit ? 'Có sẵn, khỏi hỏi database' : 'Chưa có')
        if (hit) return
      }
      query('select * from sach', 25)
      if (redis && !off(redis.id)) {
        hop(p, redis, 'SET sach:moi, hết hạn sau 60 giây', 1, 500)
        memory.cache.add('sach')
      }
    } else if (kind === 'write') {
      query('insert into don ...', 12)
      if (redis && !off(redis.id)) {
        hop(p, redis, 'DEL sach:moi', 1, 500)
        memory.cache.delete('sach')
      }
    } else if (kind === 'upload') {
      if (store) {
        secret('khóa của kho tệp')
        hop(p, store, 'PUT bia.jpg', 60, 500)
        back(p, store, 'Đã lưu')
      } else throw new Broken(500, `${label(p.id)} chưa nối tới kho tệp. Lưu ảnh ngay trên máy app thì máy kia không thấy, và deploy lại là mất.`)
    } else if (kind === 'ai') {
      const ai = next(p.id, 'ai')[0]
      if (!ai) throw new Broken(500, `${label(p.id)} chưa nối tới API của AI.`)
      secret('khóa API')
      hop(p, ai, 'POST /v1/messages, kèm khóa trong header', 2500, 502)
      back(p, ai, 'Câu trả lời')
    } else if (kind === 'job') {
      const queue = next(p.id, 'queue')[0]
      if (!queue) {
        ms += 30000
        throw new Broken(504, `${label(p.id)} tự làm việc nặng mất 30 giây trong lúc người dùng chờ, nên bị cắt vì quá giờ. Hãy đẩy việc vào hàng đợi.`)
      }
      hop(p, queue, 'Bỏ việc "xuất báo cáo" vào hàng', 2, 500)
      back(p, queue, 'Đã nhận')
    }
  }
  /** Việc trong hàng đợi, chạy sau khi người dùng đã nhận được trả lời */
  const jobWork = () => {
    const queue = g.parts.find((p) => p.type === 'queue')!
    const workers = g.parts.filter((p) => p.type === 'worker' && out(p.id).includes(queue))
    const w = workers.find((x) => !off(x.id))
    if (!w) throw new Broken(202, workers.length ? 'Worker đang tắt nên việc nằm chờ trong hàng. Bật lại là nó làm tiếp, không mất việc nào.' : 'Việc đã vào hàng nhưng không có worker nào nối tới hàng đợi để làm.')
    hop(w, queue, 'Lấy việc tiếp theo', 1)
    back(w, queue, '"xuất báo cáo"')
    if (lacks(w, 'worker.js')) throw new Broken(202, `${label(w.id)} chưa có worker.js nên không biết làm gì.`)
    const db = next(w.id, 'postgres')[0]
    if (!db) throw new Broken(202, `${label(w.id)} chưa nối tới database nên không có số liệu để xuất.`)
    if (lacks(w, '.env')) throw new Broken(202, `${label(w.id)} không có .env nên không biết mật khẩu database.`)
    hop(w, db, 'select ... from don', 0)
    back(w, db, 'Số liệu cả tháng')
    const store = next(w.id, 'storage')[0]
    if (store) hop(w, store, 'PUT bao-cao.pdf', 0)
  }

  const visit = (from: Part, to: Part, cost: number): void => {
    if (to.type === 'cdn') {
      hop(from, to, NAMES[kind], 8)
      const cached = isStatic || kind === 'image'
      if (cached && (to.files.includes('dist/') && isStatic || memory.cache.has('cdn:' + kind))) return void back(from, to, 'Có sẵn ở CDN')
      const origin = next(to.id, ...(cached ? ['storage', 'nginx', 'lb', 'node'] : ['lb', 'nginx', 'node']))[0]
      if (!origin) throw new Broken(502, 'CDN không có file này và cũng chưa được nối tới máy gốc nào.')
      visit(to, origin, 40)
      if (cached) memory.cache.add('cdn:' + kind)
    } else if (to.type === 'storage') {
      hop(from, to, NAMES[kind], 30, 503)
      if (isStatic && !to.files.includes('dist/')) throw new Broken(404, `${label(to.id)} không có file giao diện (dist/).`)
      if (kind !== 'image' && !isStatic) throw new Broken(405, 'Kho tệp chỉ giữ file, không chạy được API.')
    } else if (to.type === 'lb') {
      hop(from, to, NAMES[kind], cost)
      const all = next(to.id, 'node', 'nginx')
      if (!all.length) throw new Broken(503, 'Cân bằng tải chưa được nối tới máy app nào.')
      const alive = all.filter((p) => !off(p.id))
      if (!alive.length) throw new Broken(503, 'Mọi máy app đều hỏng, cân bằng tải không còn chỗ nào để gửi.')
      visit(to, alive[memory.turn++ % alive.length], 1)
    } else if (to.type === 'nginx') {
      hop(from, to, NAMES[kind], cost)
      if (isStatic) {
        if (!to.files.includes('dist/')) {
          const app = next(to.id, 'node').find((p) => p.files.includes('dist/'))
          if (!app || lacks(to, 'nginx.conf')) throw new Broken(404, 'nginx không tìm thấy index.html vì chưa có dist/.')
          visit(to, app, 1)
        }
      } else if (kind === 'image') {
        const store = next(to.id, 'storage')[0]
        if (!store) throw new Broken(404, 'nginx không có ảnh này và cũng chưa nối tới kho tệp.')
        visit(to, store, 1)
      } else {
        if (lacks(to, 'nginx.conf')) throw new Broken(404, 'nginx chưa có nginx.conf nên không biết phải chuyển /api vào app. Nó đi tìm file tên "api/sach" và không thấy.')
        const apps = next(to.id, 'node')
        if (!apps.length) throw new Broken(502, 'nginx chưa được nối tới app nào.')
        const alive = apps.filter((p) => !off(p.id))
        visit(to, alive.length ? alive[memory.turn++ % alive.length] : apps[0], 1)
      }
    } else if (to.type === 'node' || to.type === 'function') {
      hop(from, to, NAMES[kind], from.type === 'browser' ? 40 : cost)
      if (kind === 'image') throw new Broken(404, `${label(to.id)} không giữ ảnh.`)
      nodeWork(to)
    } else throw new Broken(0, `${label(from.id)} không nói chuyện trực tiếp với ${label(to.id)} được. ${PRIVATE.includes(to.type) ? 'Dữ liệu phải đi qua app, nơi có kiểm tra quyền.' : ''}`)
    back(from, to, '200 OK')
  }

  const deploy = (me: Part) => {
    const git = next(me.id, 'git')[0]
    if (!git) throw new Broken(0, 'Máy của bạn chưa nối tới kho code Git.')
    hop(me, git, 'git push origin main', 0)
    const ci = next(git.id, 'ci')[0]
    if (!ci) throw new Broken(0, 'Code đã lên Git nhưng không có máy CI nào được báo.')
    if (lacks(git, 'deploy.yml')) throw new Broken(0, 'Kho code không có .github/workflows/deploy.yml nên CI không chạy gì.')
    hop(git, ci, 'Có commit mới trên main', 0)
    if (opts.broken?.includes('test')) throw new Broken(1, 'Test đỏ. CI dừng lại ở đây, bản đang chạy không bị đụng tới.')
    const registry = next(ci.id, 'registry')[0]
    if (registry) {
      if (lacks(git, 'Dockerfile')) throw new Broken(1, 'Kho code không có Dockerfile nên CI không đóng được image.')
      hop(ci, registry, 'docker push tiem-sach:a1b2c3', 0)
    }
    const files = next(ci.id, 'storage', 'cdn')
    const apps = next(ci.id, 'node', 'function')
    if (!apps.length && !files.length) throw new Broken(1, 'CI chưa được nối tới máy app nào để cập nhật.')
    for (const f of files) {
      hop(ci, f, 'Chép dist/ mới lên', 0)
      back(ci, f, 'Đã thay bản cũ')
    }
    for (const app of apps) {
      hop(ci, app, app.type === 'function' ? 'Đưa hàm phiên bản a1b2c3 lên' : 'ssh: lấy bản a1b2c3 về rồi khởi động lại', 0)
      if (registry) {
        if (!out(app.id).includes(registry)) throw new Broken(1, `${label(app.id)} chưa nối tới kho image nên không kéo được bản mới.`)
        hop(app, registry, 'docker pull tiem-sach:a1b2c3', 0)
        back(app, registry, 'Image')
      }
      back(ci, app, '/api/health trả ok')
    }
  }

  const done = (ok: boolean, status: number, why: string): Trip => ({ ok, status, ms, why, steps, path: [...new Set(steps.flatMap((s) => [s.from, s.to]))] })
  try {
    if (kind === 'deploy') {
      const me = g.parts.find((p) => p.type === 'laptop')
      if (!me) throw new Broken(0, 'Chưa có máy của bạn trên sơ đồ.')
      deploy(me)
      return done(true, 0, 'Bản mới đã chạy trên máy chủ.')
    }
    const me = g.parts.find((p) => p.type === 'browser')
    if (!me) throw new Broken(0, 'Chưa có trình duyệt trên sơ đồ.')
    const dns = next(me.id, 'dns')[0]
    if (dns) {
      hop(me, dns, 'tiemsach.example ở địa chỉ nào?', 15, 0)
      back(me, dns, 'Địa chỉ IP')
    }
    const doors = out(me.id).filter((p) => p.type !== 'dns')
    if (!doors.length) throw new Broken(0, 'Trình duyệt chưa được nối tới máy nào.')
    const want = isStatic || kind === 'image' ? ['cdn', 'storage', 'nginx', 'lb', 'node', 'function'] : ['lb', 'nginx', 'node', 'function', 'cdn', 'storage']
    const door = doors.sort((a, b) => (want.indexOf(a.type) + 1 || 99) - (want.indexOf(b.type) + 1 || 99))[0]
    visit(me, door, 40)
    if (kind === 'job') jobWork()
    return done(true, kind === 'job' ? 202 : kind === 'write' || kind === 'upload' ? 201 : 200, kind === 'job' ? 'Người dùng nhận trả lời ngay, worker làm nốt ở phía sau.' : 'Request đi trọn vòng.')
  } catch (e) {
    if (!(e instanceof Broken)) throw e
    return done(false, e.status, e.message)
  }
}

/** Biến "so" cho bài chấm sơ đồ */
export function systemGlobals(source: string, setup: string) {
  const board = readBoard(setup)
  const graph = readGraph(source)
  const memory = freshMemory()
  const of = (x: string) => graph.parts.filter((p) => p.id === x || p.type === x)
  return {
    so: {
      ...graph, board,
      /** Các máy thuộc một loại, hoặc máy có mã này */
      all: of,
      part: (x: string) => of(x)[0],
      count: (type: string) => of(type).length,
      linked: (a: string, b: string) => graph.links.some(([x, y]) => of(a).some((p) => p.id === x) && of(b).some((p) => p.id === y)),
      /** off: mã các máy bị tắt. offAll: tắt mọi máy thuộc các loại này. */
      send: (kind: RequestKind, o: { off?: string[]; offAll?: string[]; broken?: string[] } = {}) =>
        send(graph, board, kind, { broken: o.broken, off: [...(o.off ?? []), ...(o.offAll ?? []).flatMap((t) => of(t).map((p) => p.id))], memory }),
      /** Những máy giữ dữ liệu mà đang nằm ngoài mạng riêng */
      exposed: () => graph.parts.filter((p) => PRIVATE.includes(p.type) && !closed(board, p)).map((p) => p.type),
    },
  }
}

/** Kết quả gửi thử mọi request của bài, để hiện ở Console */
export function report(g: Graph, board: Board): string {
  const memory = freshMemory()
  return board.requests.map(({ name, kind }) => {
    const t = send(g, board, kind, { memory })
    const way = t.steps.filter((s) => !s.back).map((s) => `   ${labelOf(g, s.from)} → ${labelOf(g, s.to)}: ${s.say}${s.bad ? '  ✗' : ''}`)
    return [`${t.ok ? '✓' : '✗'} ${name}${t.status > 1 ? ` (${t.status}` + (t.ms ? `, ${t.ms} ms)` : ')') : ''}`, ...way, `   ${t.why}`].join('\n')
  }).join('\n\n') || 'Bài này không có request mẫu.'
}

export const fileFits = (file: string, type: string) => !FILES[file] || FILES[file].on.includes(type)
