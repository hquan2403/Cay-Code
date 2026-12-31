import * as acorn from 'acorn'
import { transform } from 'sucrase'
import type { Kind } from '../lib/types.ts'
import { createSuite, describeError, expect, explainError, fn, type TestResult } from './harness.ts'
import { format } from './inspect.ts'

export type LogLevel = 'log' | 'info' | 'warn' | 'error'
export interface CodeError {
  message: string
  line?: number
  tip?: string
}
export interface ExecResult {
  tests: TestResult[]
  error?: CodeError
}

type Node = acorn.Node & Record<string, unknown>

function walk(node: Node, visit: (n: Node) => void) {
  visit(node)
  for (const key of Object.keys(node)) {
    const v = node[key]
    if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && walk(c, visit))
    else if (v && typeof (v as Node).type === 'string') walk(v as Node, visit)
  }
}

function insert(code: string, edits: [number, string][]) {
  edits.sort((a, b) => b[0] - a[0])
  for (const [at, text] of edits) code = code.slice(0, at) + text + code.slice(at)
  return code
}

const parse = (code: string) =>
  acorn.parse(code, {
    ecmaVersion: 'latest', sourceType: 'script', allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true,
  }) as unknown as Node

export function compile(code: string, kind: Kind, opts: { guardLoops?: boolean; isTest?: boolean } = {}) {
  const typed = kind === 'ts' || kind === 'tsx' || kind === 'express-ts' || opts.isTest
  const jsx = kind === 'jsx' || kind === 'tsx'
  let out: string
  let ast: Node
  try {
    out = transform(code, {
      transforms: ['imports', ...(typed ? (['typescript'] as const) : []), ...(jsx ? (['jsx'] as const) : [])],
      jsxRuntime: 'automatic', production: true, disableESTransforms: true,
    }).code
    ast = parse(out)
  } catch (e) {
    const msg = (e as Error).message
    const line = msg.match(/\((\d+):\d+\)/)?.[1]
    const clean = msg.replace(/^Error transforming .*?: /, '').replace(/\s*\(\d+:\d+\)/, '')
    throw Object.assign(new SyntaxError(clean), { line: line ? Number(line) : undefined })
  }
  const edits: [number, string][] = []
  walk(ast, (n) => {
    if (opts.guardLoops && /^(For|While|DoWhile)/.test(n.type)) {
      const body = n.body as Node
      if (body.type === 'BlockStatement') edits.push([body.start + 1, '__guard();'])
      else edits.push([body.start, '{__guard();'], [body.end, '}'])
    }
    // expect(add(1, 2)) -> expect(add(1, 2), "add(1, 2)") để hiện biểu thức trong kết quả chấm
    if (opts.isTest && n.type === 'CallExpression' && (n.callee as Node).name === 'expect') {
      const args = n.arguments as Node[]
      if (args.length === 1) edits.push([n.end - 1, ', ' + JSON.stringify(out.slice(args[0].start, args[0].end))])
    }
  })
  return insert(out, edits)
}

export interface ExecOptions {
  code: string
  tests?: string
  kind: Kind
  require: (name: string) => unknown
  onLog: (level: LogLevel, text: string) => void
  globals?: Record<string, unknown>
  guardLoops?: boolean
  /** File cấu hình: đọc thành object cho bài chấm dùng, không chạy như code */
  read?: (code: string) => Record<string, unknown> | Promise<Record<string, unknown>>
  /** Nhận module.exports của người học trước khi chấm */
  onReady?: (exports: Record<string, unknown>) => unknown
  /** Nhận các hàm và biến khai báo ở ngoài cùng, để bài chấm DOM gọi thẳng hàm của người học */
  onScope?: (names: Record<string, unknown>) => void
  before?: () => unknown
  after?: () => unknown
}

const AsyncFunction = (async () => {}).constructor as FunctionConstructor

export function toCodeError(e: unknown, userLines = Infinity): CodeError {
  let line = (e as { line?: number })?.line
  if (!line && e instanceof Error) {
    const m = e.stack?.match(/user-code\.js:(\d+):/)
    const n = m ? Number(m[1]) - 2 : 0
    if (n > 0 && n <= userLines) line = n
  }
  const message = describeError(e)
  return { message, line, tip: (e as { tip?: string })?.tip ?? explainError(message) }
}

export async function execute(o: ExecOptions): Promise<ExecResult> {
  const suite = createSuite()
  const logs: string[] = []
  const log = (level: LogLevel) => (...args: unknown[]) => {
    const text = format(args)
    logs.push(text)
    o.onLog(level, text)
  }
  const counts = new Map<string, number>()
  const clocks = new Map<string, number>()
  const count = (label = 'default') => {
    counts.set(label, (counts.get(label) ?? 0) + 1)
    log('log')(`${label}: ${counts.get(label)}`)
  }
  const lap = (label = 'default') => {
    if (clocks.has(label)) log('log')(`${label}: ${(performance.now() - clocks.get(label)!).toFixed(1)} ms`)
  }
  const fakeConsole = {
    log: log('log'), info: log('info'), warn: log('warn'), error: log('error'), debug: log('log'), trace: log('log'),
    table: log('log'), dir: (x: unknown) => log('log')(x), group: log('log'), groupCollapsed: log('log'), groupEnd() {}, clear() {},
    count, countReset: (label = 'default') => void counts.delete(label),
    assert: (ok: unknown, ...args: unknown[]) => { if (!ok) log('error')('Assertion failed:', ...args) },
    time: (label = 'default') => void clocks.set(label, performance.now()), timeLog: lap,
    timeEnd: (label = 'default') => { lap(label); clocks.delete(label) },
  }
  let loops = 0
  const reset = o.guardLoops ? setInterval(() => (loops = 0), 50) : undefined
  const module = { exports: {} as Record<string, unknown> }
  const scope: Record<string, unknown> = {
    require: o.require, module, exports: module.exports, console: fakeConsole,
    process: { env: { NODE_ENV: 'development', JWT_SECRET: 'bi-mat-cua-server', PORT: '3000' }, on() {} },
    __guard: () => {
      if (++loops > 3e6) throw new Error('Vòng lặp chạy quá lâu. Kiểm tra điều kiện dừng của vòng lặp.')
    },
    __ready: () => o.onReady?.(module.exports),
    __scope: o.onScope,
    test: suite.test, expect, fn, logs, source: o.code,
    delay: (ms: number) => new Promise((r) => setTimeout(r, ms)),
    ...o.globals,
  }
  const userLines = o.code.split('\n').length
  let limit: ReturnType<typeof setTimeout> | undefined
  try {
    if (o.read) Object.assign(scope, await o.read(o.code))
    const user = o.read ? '' : compile(o.code, o.kind, { guardLoops: o.guardLoops })
    const tests = o.tests ? compile(o.tests, o.kind, { isTest: true }) : ''
    const names = o.onScope ? [...new Set([...o.code.matchAll(/^(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]))] : []
    const scopeOut = names.length ? `;__scope({${names.map((n) => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`).join(', ')}});` : ''
    const body = `return (async function(){${user}\n;__ready();${scopeOut}\n{${tests}\n}})()\n//# sourceURL=user-code.js`
    // await một Promise không bao giờ xong thì không phải vòng lặp vô hạn, nên phải có hạn giờ riêng
    const wait = o.guardLoops ? 5 : 10
    await Promise.race([
      new AsyncFunction(...Object.keys(scope), body)(...Object.values(scope)),
      new Promise((_, no) => (limit = setTimeout(() => no(Object.assign(new Error(`Code chờ quá ${wait} giây mà chưa xong.`), { tip: 'Có await nào đang chờ một Promise không bao giờ gọi resolve() không?' })), wait * 1000))),
    ])
    return { tests: o.tests ? await suite.run(o.before, o.after) : [] }
  } catch (e) {
    return { tests: [], error: toCodeError(e, userLines) }
  } finally {
    clearTimeout(limit)
    clearInterval(reset)
  }
}
