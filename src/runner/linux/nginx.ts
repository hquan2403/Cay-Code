/** Đọc cấu hình nginx và quyết định một request được trả lời thế nào, theo đúng luật chọn server và location của nginx. */
export interface Directive {
  name: string
  args: string[]
  line: number
  block?: Directive[]
}
export interface HttpRequest {
  method: string
  scheme: 'http' | 'https'
  host: string
  port: number
  /** Đường dẫn kèm query */
  url: string
  headers: Record<string, string>
  body?: string
  ip: string
}
export interface HttpResponse {
  status: number
  headers: Record<string, string>
  body: string
}
export interface Backend {
  /** Nội dung file, 'dir' nếu là thư mục, null nếu không có, 'denied' nếu nginx không có quyền đọc */
  read: (path: string) => { text: string } | 'dir' | 'denied' | null
  /** Gọi tới tiến trình đang nghe cổng; null là không ai nghe */
  connect: (host: string, port: number, req: HttpRequest) => HttpResponse | null
}

export class NginxError extends Error {
  line: number
  constructor(message: string, line: number) {
    super(message)
    this.line = line
  }
}

const BLOCKS = new Set(['server', 'location', 'upstream', 'http', 'events', 'if', 'map'])
const KNOWN = new Set(('listen server_name root alias index location try_files return rewrite proxy_pass proxy_set_header proxy_http_version proxy_read_timeout proxy_buffering proxy_cache_bypass '
  + 'add_header expires gzip gzip_types gzip_min_length client_max_body_size ssl_certificate ssl_certificate_key ssl_protocols ssl_session_cache ssl_dhparam include access_log error_log error_page '
  + 'limit_req limit_req_zone upstream server least_conn ip_hash keepalive server_tokens autoindex internal deny allow http2 map default_type sendfile user worker_processes events http worker_connections etag').split(' '))

export function parseNginx(source: string): Directive[] {
  const tokens: { t: string; line: number }[] = []
  let line = 1
  for (let i = 0; i < source.length; i++) {
    const c = source[i]
    if (c === '\n') line++
    else if (c === '#') {
      while (i + 1 < source.length && source[i + 1] !== '\n') i++
    } else if (c === '{' || c === '}' || c === ';') tokens.push({ t: c, line })
    else if (/\S/.test(c)) {
      let t = ''
      const at = line
      if (c === '"' || c === "'") {
        i++
        while (i < source.length && source[i] !== c) {
          if (source[i] === '\n') line++
          t += source[i++]
        }
      } else {
        while (i < source.length && !/[\s;{}]/.test(source[i])) {
          // ${bien} và {2,3} trong regex
          t += source[i++]
          if (source[i] === '{' && t.endsWith('$')) while (i < source.length && source[i - 1] !== '}') t += source[i++]
        }
        i--
      }
      tokens.push({ t: ' ' + t, line: at })
    }
  }
  let p = 0
  const read = (depth: number): Directive[] => {
    const out: Directive[] = []
    while (p < tokens.length) {
      if (tokens[p].t === '}') {
        if (!depth) throw new NginxError('unexpected "}"', tokens[p].line)
        return out
      }
      if (tokens[p].t.length === 1) throw new NginxError(`unexpected "${tokens[p].t}"`, tokens[p].line)
      const name = tokens[p].t.slice(1)
      const at = tokens[p++].line
      const args: string[] = []
      while (p < tokens.length && tokens[p].t.length > 1) {
        // Quên dấu chấm phẩy: tên chỉ thị kế tiếp bị nuốt vào làm tham số
        if (tokens[p].line > at && KNOWN.has(tokens[p].t.slice(1)) && !BLOCKS.has(name)) throw new NginxError(`invalid number of arguments in "${name}" directive (thiếu dấu ; ở cuối dòng?)`, at)
        args.push(tokens[p++].t.slice(1))
      }
      const end = tokens[p]
      if (!end) throw new NginxError('unexpected end of file, expecting ";" or "}"', line)
      if (!KNOWN.has(name)) throw new NginxError(`unknown directive "${name}"`, at)
      if (end.t === '{') {
        if (!BLOCKS.has(name)) throw new NginxError(`directive "${name}" is not terminated by ";"`, at)
        p++
        const block = read(depth + 1)
        if (!tokens[p]) throw new NginxError('unexpected end of file, expecting "}"', line)
        p++
        out.push({ name, args, line: at, block })
      } else if (end.t === '}') throw new NginxError('unexpected "}"', end.line)
      else {
        if (['location', 'http', 'events'].includes(name)) throw new NginxError(`directive "${name}" has no opening "{"`, at)
        if (!args.length && name !== 'ip_hash' && name !== 'least_conn' && name !== 'internal') throw new NginxError(`invalid number of arguments in "${name}" directive`, at)
        p++
        out.push({ name, args, line: at })
      }
    }
    if (depth) throw new NginxError('unexpected end of file, expecting "}"', line)
    return out
  }
  const tree = read(0)
  for (const d of tree) if (!['server', 'upstream', 'http', 'events', 'map', 'limit_req_zone', 'user', 'worker_processes', 'include', 'gzip', 'gzip_types'].includes(d.name)) throw new NginxError(`"${d.name}" directive is not allowed here`, d.line)
  return tree
}

export const find = (ds: Directive[], name: string) => ds.find((d) => d.name === name)
export const findAll = (ds: Directive[], name: string) => ds.filter((d) => d.name === name)

const TYPES: Record<string, string> = {
  html: 'text/html', css: 'text/css', js: 'application/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', ico: 'image/x-icon', txt: 'text/plain', woff2: 'font/woff2',
}
const REASON: Record<number, string> = { 301: 'Moved Permanently', 302: 'Found', 403: 'Forbidden', 404: 'Not Found', 405: 'Not Allowed', 413: 'Request Entity Too Large', 500: 'Internal Server Error', 502: 'Bad Gateway' }
const page = (status: number, extra: Record<string, string> = {}): HttpResponse => ({
  status, headers: { server: 'nginx', 'content-type': 'text/html', ...extra },
  body: `<html>\n<head><title>${status} ${REASON[status] ?? ''}</title></head>\n<body>\n<center><h1>${status} ${REASON[status] ?? ''}</h1></center>\n<hr><center>nginx</center>\n</body>\n</html>`,
})
const size = (s: string) => parseFloat(s) * ({ k: 1024, m: 1024 ** 2, g: 1024 ** 3 }[s.at(-1)!.toLowerCase()] ?? 1)

export const serversOf = (tree: Directive[]) => tree.flatMap((d) => (d.name === 'http' ? d.block! : [d])).filter((d) => d.name === 'server')
export const portsOf = (server: Directive) => {
  const l = findAll(server.block!, 'listen').map((d) => ({ port: Number(d.args[0].match(/(\d+)$/)?.[1] ?? 80), ssl: d.args.includes('ssl'), fallback: d.args.includes('default_server') }))
  return l.length ? l : [{ port: 80, ssl: false, fallback: false }]
}

export function handleNginx(tree: Directive[], req: HttpRequest, back: Backend): HttpResponse | null {
  const http = tree.flatMap((d) => (d.name === 'http' ? d.block! : [d]))
  const here = serversOf(tree).filter((s) => portsOf(s).some((l) => l.port === req.port))
  if (!here.length) return null
  const names = (s: Directive) => find(s.block!, 'server_name')?.args ?? []
  const server = here.find((s) => names(s).includes(req.host))
    ?? here.find((s) => names(s).some((n) => n.startsWith('*.') && req.host.endsWith(n.slice(1))))
    ?? here.find((s) => portsOf(s).some((l) => l.port === req.port && l.fallback)) ?? here[0]

  const [rawPath, args = ''] = req.url.split('?')
  let uri = decodeURI(rawPath)
  for (let hop = 0; hop < 10; hop++) {
    const vars: Record<string, string> = {
      host: req.host, request_uri: req.url, uri, document_uri: uri, args, is_args: args && '?', query_string: args, scheme: req.scheme, remote_addr: req.ip,
      proxy_add_x_forwarded_for: [req.headers['x-forwarded-for'], req.ip].filter(Boolean).join(', '), server_port: String(req.port), request_method: req.method,
      http_upgrade: req.headers.upgrade ?? '', http_host: req.host,
    }
    const fill = (s: string) => s.replace(/\$\{?(\w+)\}?/g, (_, k: string) => vars[k] ?? (k.startsWith('http_') ? req.headers[k.slice(5).replaceAll('_', '-')] ?? '' : ''))
    const loc = pickLocation(server.block!, uri)
    const scope = [loc?.block ?? [], server.block!, http]
    const get = (name: string) => scope.map((s) => find(s, name)).find(Boolean)
    /** add_header và proxy_set_header: có ở tầng trong thì bỏ hết tầng ngoài */
    const all = (name: string) => scope.map((s) => findAll(s, name)).find((x) => x.length) ?? []
    const extra = Object.fromEntries(all('add_header').map((d) => [d.args[0].toLowerCase(), fill(d.args[1] ?? '')]))
    const exp = get('expires')?.args[0]
    if (exp && exp !== 'off') extra['cache-control'] ??= exp === '-1' ? 'no-cache' : `max-age=${exp === 'max' ? 315360000 : parseInt(exp) * ({ d: 86400, h: 3600, m: 60, y: 31536000, M: 2592000 }[exp.at(-1)!] ?? 1)}`

    const ret = find(server.block!, 'return') ?? (loc && find(loc.block!, 'return'))
    if (ret) {
      const [code, to = ''] = /^\d+$/.test(ret.args[0]) ? ret.args : ['302', ret.args[0]]
      const status = Number(code)
      if (status >= 300 && status < 400) return page(status, { ...extra, location: fill(to) })
      return to ? { status, headers: { server: 'nginx', 'content-type': 'text/plain', ...extra }, body: fill(to) } : page(status, extra)
    }
    const limit = size(get('client_max_body_size')?.args[0] ?? '1m')
    if (Number(req.headers['content-length'] ?? req.body?.length ?? 0) > limit && limit > 0) return page(413, extra)

    const pass = loc && find(loc.block!, 'proxy_pass')
    if (pass) {
      const m = pass.args[0].match(/^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/)
      if (!m) return page(500)
      const [, proto, name, port, path] = m
      const up = find(http.filter((d) => d.args[0] === name), 'upstream')
      const targets = up ? findAll(up.block!, 'server').map((d) => d.args[0]) : [`${name}:${port ?? (proto === 'https' ? 443 : 80)}`]
      const prefix = loc.args.at(-1)!
      const url = path === undefined ? req.url : path + req.url.slice(prefix.length)
      const headers: Record<string, string> = { ...req.headers, host: name + (port ? ':' + port : ''), connection: 'close' }
      for (const d of all('proxy_set_header')) headers[d.args[0].toLowerCase()] = fill(d.args[1] ?? '')
      for (const t of targets) {
        const [h, p = '80'] = t.split(':')
        const r = back.connect(h, Number(p), { ...req, scheme: 'http', host: headers.host, port: Number(p), url, headers, ip: '127.0.0.1' })
        if (r) return { ...r, headers: { ...r.headers, server: 'nginx', ...extra } }
      }
      return page(502)
    }

    const root = get('root')?.args[0] ?? '/usr/share/nginx/html'
    const alias = loc && find(loc.block!, 'alias')?.args[0]
    const disk = (u: string) => (alias ? alias + u.slice(loc.args.at(-1)!.length) : root.replace(/\/$/, '') + u)
    const index = get('index')?.args ?? ['index.html']
    const file = (path: string): HttpResponse | null => {
      const f = back.read(path)
      if (f === 'denied') return page(403, extra)
      if (!f || f === 'dir') return null
      const type = TYPES[path.split('.').at(-1)!] ?? 'application/octet-stream'
      const zip = get('gzip')?.args[0] === 'on' && (type === 'text/html' || get('gzip_types')?.args.some((t) => t === type || t === '*')) && /gzip/.test(req.headers['accept-encoding'] ?? '')
      return { status: 200, headers: { server: 'nginx', 'content-type': type, 'content-length': String(f.text.length), ...(zip ? { 'content-encoding': 'gzip' } : {}), ...extra }, body: f.text }
    }
    const dir = (u: string): HttpResponse | null => {
      if (back.read(disk(u)) !== 'dir') return null
      for (const i of index) {
        const r = file(disk(u.replace(/\/?$/, '/')) + i)
        if (r) return r
      }
      return page(403, extra)
    }
    const tries = get('try_files')?.args
    if (tries) {
      let hit: HttpResponse | null = null
      for (const t of tries.slice(0, -1)) {
        const u = fill(t)
        hit = u.endsWith('/') ? dir(u) : file(disk(u))
        if (hit) break
      }
      if (hit) return hit
      const end = tries.at(-1)!
      if (end.startsWith('=')) return page(Number(end.slice(1)), extra)
      const next = fill(end).split('?')[0]
      const direct = next === uri ? null : file(disk(next))
      if (direct) return direct
      if (next === uri) return page(500)
      uri = next
      continue
    }
    return file(disk(uri)) ?? dir(uri) ?? page(404, extra)
  }
  return page(500)
}

function pickLocation(block: Directive[], uri: string): Directive | undefined {
  const locs = findAll(block, 'location')
  const exact = locs.find((l) => l.args[0] === '=' && l.args[1] === uri)
  if (exact) return exact
  const prefix = locs.filter((l) => (l.args.length === 1 || l.args[0] === '^~') && uri.startsWith(l.args.at(-1)!)).sort((a, b) => b.args.at(-1)!.length - a.args.at(-1)!.length)[0]
  if (prefix?.args[0] === '^~') return prefix
  return locs.find((l) => /^~\*?$/.test(l.args[0]) && new RegExp(l.args[1], l.args[0] === '~*' ? 'i' : '').test(uri)) ?? prefix
}
