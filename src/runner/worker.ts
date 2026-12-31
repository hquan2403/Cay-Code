import { isConfig, type Kind } from '../lib/types.ts'
import { execute } from './exec.ts'
import { describeError } from './harness.ts'
import express, { currentApp, dispatch, request, type RawRequest } from './express.ts'

export type WorkerIn =
  | { type: 'run'; code: string; tests?: string; kind: Kind; input?: string; setup?: string }
  | { type: 'request'; id: number; req: RawRequest }

// Request có thể tới khi code còn đang nạp module, nên phải đợi lần chạy xong đã
let ready: Promise<unknown> = Promise.resolve()

self.onmessage = ({ data }: MessageEvent<WorkerIn>) => {
  if (data.type === 'request') void ready.then(() => reply(data))
  else ready = run(data)
}

async function reply(data: Extract<WorkerIn, { type: 'request' }>) {
  const t = performance.now()
  try {
    const app = currentApp()
    if (!app) throw new Error('Chưa có server nào. Tạo app bằng express() rồi bấm Chạy.')
    self.postMessage({ type: 'response', id: data.id, res: await dispatch(app, data.req), ms: performance.now() - t })
  } catch (e) {
    self.postMessage({ type: 'response', id: data.id, error: (e as Error).message })
  }
}

async function run(data: Extract<WorkerIn, { type: 'run' }>) {
  const modules: Record<string, unknown> = {}
  if (data.kind.startsWith('express')) {
    const [zod, bcrypt, jwt] = await Promise.all([import('zod'), import('bcryptjs'), import('./jwt.ts')])
    Object.assign(modules, {
      express, zod: { ...zod, __esModule: true }, bcryptjs: bcrypt.default, jsonwebtoken: jwt.default,
    })
  }
  let db: Record<string, unknown> = {}
  if (data.setup && data.kind.startsWith('express')) {
    const { createPg, openDb } = await import('./sql.ts')
    const pglite = await openDb()
    await pglite.exec(data.setup)
    const pg = createPg(pglite)
    modules.pg = pg.module
    db = pg.globals
  }
  const config = isConfig(data.kind) || data.kind === 'system' ? await import('./config.ts') : null
  // Nhịp tim: trang chính thấy im lặng quá lâu thì biết code đang kẹt trong vòng lặp vô hạn
  self.postMessage({ type: 'started' })
  setInterval(() => self.postMessage({ type: 'tick' }), 250)
  const result = await execute({
    code: data.code, tests: data.tests, kind: data.kind,
    require: (name) => {
      const m = modules[name.replace(/^node:/, '')]
      if (!m) throw new Error(`Bài này không có sẵn module "${name}".`)
      return m
    },
    onLog: (level, text) => self.postMessage({ type: 'log', level, text }),
    globals: { request, ...db },
    read: config ? (code) => {
      const read = config.readConfig(data.kind, code, data.setup)
      if (!data.tests) self.postMessage({ type: 'log', level: 'log', text: config.showConfig(read) })
      return read
    } : undefined,
  })
  self.postMessage({ type: 'done', result })
}
// Lỗi trong setTimeout hay trong hàm xử lý sự kiện: không báo ra thì người học chỉ thấy im lặng
self.addEventListener('error', (e) => {
  e.preventDefault()
  self.postMessage({ type: 'log', level: 'error', text: e.error ? describeError(e.error) : e.message })
})
self.addEventListener('unhandledrejection', (e) => {
  e.preventDefault()
  self.postMessage({ type: 'log', level: 'error', text: `Promise bị reject mà không ai bắt lỗi: ${e.reason?.message ?? e.reason}` })
})
self.postMessage({ type: 'boot' })
