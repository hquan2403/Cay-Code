/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Express 5 thu nhỏ chạy trong trình duyệt, cùng cách dùng với bản thật cho phần API mà các bài học đụng tới.
 * scripts/validate.ts chạy mọi lời giải trên cả bản này lẫn package "express" thật để hai bên không lệch nhau.
 */
type Fn = (...a: any[]) => any
interface Layer {
  match: (path: string) => { params: Record<string, any>; matched: string } | null
  method?: string
  route?: boolean
  fns: Fn[]
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'] as const
const STATUS: Record<number, string> = {
  200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified',
  400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 410: 'Gone', 412: 'Precondition Failed',
  413: 'Payload Too Large', 415: 'Unsupported Media Type', 418: "I'm a Teapot", 422: 'Unprocessable Entity', 428: 'Precondition Required', 429: 'Too Many Requests',
  500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable',
}
export const statusText = (n: number) => STATUS[n] ?? ''

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

function compilePath(path: string | RegExp | (string | RegExp)[], end: boolean): Layer['match'] {
  if (Array.isArray(path)) {
    const all = path.map((p) => compilePath(p, end))
    return (p) => all.reduce<ReturnType<Layer['match']>>((r, m) => r ?? m(p), null)
  }
  if (path instanceof RegExp)
    return (p) => {
      const m = path.exec(p)
      return m && { params: { ...m.slice(1), ...m.groups }, matched: m[0] }
    }
  if (path === '/' && !end) return () => ({ params: {}, matched: '' })
  if (/[?+()]|\*(?!\w)/.test(path)) throw new TypeError(`Express 5 không nhận đường dẫn "${path}". Dùng "/*ten" cho wildcard và "{/:id}" cho phần tùy chọn.`)
  const keys: { name: string; wild: boolean }[] = []
  const src = path
    .replace(/\/$/, '')
    .replace(/[.\\^$|[\]]/g, '\\$&')
    .replace(/\{/g, '(?:').replace(/\}/g, ')?')
    .replace(/([:*])(\w+)/g, (_, t, name) => {
      keys.push({ name, wild: t === '*' })
      return t === '*' ? '(.+)' : '([^/]+)'
    })
  const re = new RegExp(`^${src}${end ? '/?$' : '(?=/|$)'}`, 'i')
  return (p) => {
    const m = re.exec(p)
    if (!m) return null
    const params: Record<string, any> = {}
    keys.forEach((k, i) => {
      if (m[i + 1] !== undefined) params[k.name] = k.wild ? m[i + 1].split('/').map(decodeURIComponent) : decodeURIComponent(m[i + 1])
    })
    return { params, matched: m[0] }
  }
}

function Router(opts: { mergeParams?: boolean } = {}): any {
  const layers: Layer[] = []
  const paramFns: Record<string, Fn[]> = {}

  const router: any = (req: any, res: any, next: Fn) => router.handle(req, res, next)

  router.handle = (req: any, res: any, done: Fn) => {
    const parentParams = req.params ?? {}
    const { url: startUrl, baseUrl: startBase } = req
    const restore = () => {
      req.url = startUrl
      req.baseUrl = startBase
      req.params = parentParams
    }
    let i = 0
    const nextLayer = (err?: any): void => {
      restore()
      if (err === 'router') return done()
      if (err === 'route') err = undefined
      const path = startUrl.split('?')[0] || '/'
      let layer: Layer | undefined
      let hit: ReturnType<Layer['match']> = null
      while (i < layers.length && !hit) {
        layer = layers[i++]
        if (layer.method && layer.method !== req.method && !(layer.method === 'GET' && req.method === 'HEAD')) continue
        hit = layer.match(path)
      }
      if (!hit || !layer) return done(err)
      req.params = opts.mergeParams ? { ...parentParams, ...hit.params } : hit.params
      if (!layer.route) {
        req.url = startUrl.slice(hit.matched.length) || '/'
        if (req.url[0] !== '/') req.url = '/' + req.url
        req.baseUrl = startBase + hit.matched.replace(/\/$/, '')
      }
      const fns = layer.fns
      let j = 0
      const step = (e?: any): void => {
        if (e === 'route' || e === 'router') return nextLayer(e)
        const f = fns[j++]
        if (!f) return nextLayer(e)
        if (e ? f.length !== 4 : f.length === 4) return step(e)
        let called = false
        const next = (x?: any) => {
          if (called) return
          called = true
          step(x)
        }
        try {
          const r = e ? f(e, req, res, next) : f(req, res, next)
          if (r && typeof r.then === 'function') r.then(null, (x: any) => next(x ?? new Error('Rejected promise')))
        } catch (x) {
          next(x)
        }
      }
      const pending = err ? [] : Object.keys(hit.params).flatMap((k) => (paramFns[k] ?? []).map((f) => [f, k] as const))
      const runParams = (e?: any): void => {
        if (e) return step(e)
        const p = pending.shift()
        if (!p) return step(err)
        try {
          const r = p[0](req, res, runParams, req.params[p[1]], p[1])
          r?.then?.(null, runParams)
        } catch (x) {
          step(x)
        }
      }
      runParams()
    }
    nextLayer()
  }

  const flat = (fns: any[]): Fn[] => {
    const out = fns.flat(Infinity)
    if (!out.length) throw new TypeError('Cần ít nhất một hàm xử lý')
    for (const f of out)
      if (typeof f !== 'function') throw new TypeError(`Hàm xử lý phải là function nhưng nhận được ${f === null ? 'null' : typeof f}. Có phải bạn quên export hoặc gọi nhầm hàm?`)
    return out
  }
  router.use = (first: any, ...rest: any[]) => {
    const hasPath = typeof first === 'string' || first instanceof RegExp || (Array.isArray(first) && typeof first[0] === 'string')
    layers.push({ match: compilePath(hasPath ? first : '/', false), fns: flat(hasPath ? rest : [first, ...rest]) })
    return router
  }
  router.all = (path: any, ...fns: any[]) => {
    layers.push({ match: compilePath(path, true), route: true, fns: flat(fns) })
    return router
  }
  for (const m of METHODS)
    router[m] = (path: any, ...fns: any[]) => {
      layers.push({ match: compilePath(path, true), method: m.toUpperCase(), route: true, fns: flat(fns) })
      return router
    }
  router.route = (path: any) => {
    const r: any = { all: (...f: any[]) => (router.all(path, ...f), r) }
    for (const m of METHODS) r[m] = (...f: any[]) => (router[m](path, ...f), r)
    return r
  }
  router.param = (name: string, f: Fn) => ((paramFns[name] ??= []).push(f), router)
  return router
}

function makeResponse(req: any, app: any, finish: (r: RawResponse) => void) {
  const headers: Record<string, any> = {}
  const listeners: Record<string, Fn[]> = {}
  const res: any = {
    statusCode: 200, locals: {}, headersSent: false, writableEnded: false, app, req,
    status(code: number) {
      if (!Number.isInteger(code)) throw new TypeError(`Invalid status code: ${JSON.stringify(code)}. Status code must be an integer.`)
      if (code < 100 || code > 999) throw new RangeError(`Invalid status code: ${code}`)
      res.statusCode = code
      return res
    },
    set(k: any, v?: any) {
      if (res.headersSent) throw new Error('Cannot set headers after they are sent to the client')
      if (typeof k === 'object') Object.entries(k).forEach(([a, b]) => res.set(a, b))
      else headers[k.toLowerCase()] = Array.isArray(v) ? v.map(String) : String(v)
      return res
    },
    get: (k: string) => headers[k.toLowerCase()],
    removeHeader: (k: string) => void delete headers[k.toLowerCase()],
    append(k: string, v: any) {
      const old = headers[k.toLowerCase()]
      return res.set(k, old ? [old, v].flat() : v)
    },
    type: (t: string) => res.set('Content-Type', { json: 'application/json', html: 'text/html', text: 'text/plain', txt: 'text/plain' }[t] ?? t),
    json(v: any) {
      if (!headers['content-type']) res.set('Content-Type', 'application/json; charset=utf-8')
      return res.end(JSON.stringify(v))
    },
    send(v?: any) {
      if (v !== null && v !== undefined && typeof v !== 'string') return res.json(v)
      if (typeof v === 'string' && !headers['content-type']) res.set('Content-Type', 'text/html; charset=utf-8')
      return res.end(v ?? '')
    },
    sendStatus: (n: number) => res.status(n).type('txt').send(statusText(n) || String(n)),
    location: (u: string) => res.set('Location', u),
    redirect(a: any, b?: any) {
      const [code, url] = typeof a === 'number' ? [a, b] : [302, a]
      return res.status(code).location(url).type('txt').send(`${statusText(code)}. Redirecting to ${url}`)
    },
    cookie(name: string, value: any, o: any = {}) {
      const v = typeof value === 'object' ? 'j:' + JSON.stringify(value) : String(value)
      let s = `${name}=${encodeURIComponent(v)}`
      if (o.maxAge != null) s += `; Max-Age=${Math.floor(o.maxAge / 1000)}`
      s += `; Path=${o.path ?? '/'}`
      if (o.httpOnly) s += '; HttpOnly'
      if (o.secure) s += '; Secure'
      if (o.sameSite) s += `; SameSite=${o.sameSite === true ? 'Strict' : o.sameSite[0].toUpperCase() + o.sameSite.slice(1)}`
      return res.append('Set-Cookie', s)
    },
    clearCookie: (name: string) => res.append('Set-Cookie', `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT`),
    on: (ev: string, f: Fn) => ((listeners[ev] ??= []).push(f), res),
    end(text = '') {
      if (res.headersSent) throw new Error('Cannot set headers after they are sent to the client')
      res.headersSent = res.writableEnded = true
      const empty = res.statusCode === 204 || res.statusCode === 304 || req.method === 'HEAD'
      if (res.statusCode === 204) delete headers['content-type']
      queueMicrotask(() => {
        for (const ev of ['finish', 'close']) listeners[ev]?.forEach((f) => f())
        finish({ status: res.statusCode, headers, text: empty ? '' : text })
      })
      return res
    },
  }
  res.header = res.setHeader = res.set
  res.getHeader = res.get
  res.once = res.on
  return res
}

export interface RawRequest {
  method: string
  url: string
  headers?: Record<string, string>
  body?: unknown
}
export interface RawResponse {
  status: number
  headers: Record<string, any>
  text: string
}

const parseQuery = (s: string) => {
  const q: Record<string, any> = {}
  for (const [k, v] of new URLSearchParams(s)) q[k] = k in q ? [q[k], v].flat() : v
  return q
}

let current: any = null
export const currentApp = () => current

function express(): any {
  const settings: Record<string, any> = { 'x-powered-by': true, env: 'development' }
  const router = Router()
  const app: any = (req: any, res: any, next: Fn) => router.handle(req, res, next)
  Object.assign(app, router, { locals: {}, settings, handle: router.handle })
  for (const k of ['use', 'all', 'param', 'post', 'put', 'patch', 'delete', 'options', 'head'])
    app[k] = (...a: any[]) => (router[k](...a), app)
  app.route = router.route
  app.get = (path: any, ...fns: any[]) => (fns.length ? (router.get(path, ...fns), app) : settings[path])
  app.set = (k: string, v: any) => ((settings[k] = v), app)
  app.enable = (k: string) => app.set(k, true)
  app.disable = (k: string) => app.set(k, false)
  app.listen = (port?: any, ...a: any[]) => {
    current = app
    const cb = [port, ...a].find((x) => typeof x === 'function')
    if (cb) setTimeout(cb)
    return { close: (f?: Fn) => f?.(), address: () => ({ port }), on() {} }
  }
  current = app
  return app
}

express.Router = Router
const bodyParser = (match: RegExp, parse: (s: string) => any) => () => (req: any, _res: any, next: Fn) => {
  if (!req._raw || !match.test(req.headers['content-type'] ?? '')) return next()
  try {
    req.body = parse(req._raw)
    next()
  } catch (e) {
    next(Object.assign(e as Error, { status: 400, statusCode: 400, type: 'entity.parse.failed' }))
  }
}
express.json = bodyParser(/json/, (s) => {
  if (!/^\s*[[{]/.test(s)) throw new SyntaxError(`Unexpected token in JSON: ${s}`)
  return JSON.parse(s)
})
express.urlencoded = bodyParser(/x-www-form-urlencoded/, parseQuery)
express.text = bodyParser(/text\/plain/, (s) => s)
express.static = () => (_q: any, _s: any, next: Fn) => next()
export default express

export function dispatch(app: any, r: RawRequest, timeout = 2000): Promise<RawResponse> {
  const headers: Record<string, string> = { host: 'localhost:3000' }
  for (const [k, v] of Object.entries(r.headers ?? {})) headers[k.toLowerCase()] = String(v)
  const hasBody = r.body !== undefined && r.body !== ''
  if (hasBody && !headers['content-type']) headers['content-type'] = 'application/json'
  const method = r.method.toUpperCase()
  const url = r.url.startsWith('/') ? r.url : '/' + r.url
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${method} ${url} bị treo: không có phản hồi. Có nhánh nào quên gọi res.json(), res.send() hoặc next() không?`)),
      timeout,
    )
    const req: any = {
      method, url, originalUrl: url, baseUrl: '', headers, params: {}, app, ip: '127.0.0.1', protocol: 'http', secure: false, hostname: 'localhost',
      query: parseQuery(url.split('?')[1] ?? ''), body: undefined,
      _raw: hasBody ? (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)) : '',
      get: (k: string) => headers[k.toLowerCase()],
      is: (t: string) => (headers['content-type']?.includes(t) ? t : false),
      get path() { return this.url.split('?')[0] },
      on() {},
    }
    req.header = req.get
    const res = makeResponse(req, app, (out) => {
      clearTimeout(timer)
      resolve(out)
    })
    if (app.get('x-powered-by')) res.set('X-Powered-By', 'Express')
    req.res = res
    app.handle(req, res, (err?: any) => {
      if (res.headersSent) return
      const s = err?.status ?? err?.statusCode
      const code = !err ? 404 : s >= 400 && s < 600 ? s : 500
      const msg = err ? (err.stack ?? String(err)) : `Cannot ${method} ${req.originalUrl.split('?')[0]}`
      res.status(code).set('Content-Type', 'text/html; charset=utf-8')
      res.end(`<!DOCTYPE html>\n<html lang="en">\n<body>\n<pre>${esc(msg)}</pre>\n</body>\n</html>\n`)
    })
  })
}

/** Cùng cách gọi với thư viện supertest. */
export function request(app: any) {
  const start = (method: string) => (url: string) => {
    const r: RawRequest & { headers: Record<string, string> } = { method, url, headers: {} }
    const chain: any = {
      set(k: any, v?: string) {
        if (typeof k === 'object') Object.assign(r.headers, k)
        else r.headers[k] = v!
        return chain
      },
      query(q: Record<string, string>) {
        r.url += (r.url.includes('?') ? '&' : '?') + new URLSearchParams(q)
        return chain
      },
      send: (b: unknown) => ((r.body = b), chain),
      then: (ok: Fn, no: Fn) =>
        dispatch(app, r)
          .then((x) => ({ ...x, body: /json/.test(x.headers['content-type'] ?? '') && x.text ? JSON.parse(x.text) : {} }))
          .then(ok, no),
    }
    return chain
  }
  return Object.fromEntries(METHODS.map((m) => [m, start(m)]))
}
