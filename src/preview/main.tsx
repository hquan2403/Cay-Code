import * as React from 'react'
import * as ReactDOM from 'react-dom'
import * as ReactDOMClient from 'react-dom/client'
import * as jsxRuntime from 'react/jsx-runtime'
import * as ReactRouter from 'react-router'
import * as Zustand from 'zustand'
// @ts-expect-error gói không kèm kiểu
import { unstable_IdlePriority as IDLE, unstable_scheduleCallback as schedule } from 'scheduler'
import { configure, fireEvent, screen, waitFor, within } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import './preview.css'
import type { Kind } from '../lib/types.ts'
import { execute, toCodeError } from '../runner/exec.ts'
import express, { currentApp, dispatch } from '../runner/express.ts'

export interface PreviewIn {
  type: 'run'
  id: number
  code: string
  tests?: string
  html?: string
  /** Code Express trả lời các lời gọi fetch('/api/...') */
  server?: string
  /** Server mẫu dùng khi chấm, để điểm không phụ thuộc vào server người học tự viết */
  testServer?: string
  kind: Kind
}

// Mặc định chỉ chờ 1 giây, máy yếu sẽ bị chấm trượt oan
// Chuyển trang và startTransition được React vẽ ở mức ưu tiên thấp, chưa chắc đã xong khi user.click() trả về.
// Việc xếp mức rảnh rỗi chỉ chạy khi React không còn gì để vẽ, nên đợi nó là đợi vẽ xong.
const settled = () => new Promise<void>((ok) => {
  const timer = setTimeout(ok, 800)
  schedule(IDLE, () => { clearTimeout(timer); ok() })
})
configure({ asyncUtilTimeout: 2200, asyncWrapper: async (work) => { const r = await work(); await settled(); return r }, getElementError: (msg) => new Error(msg ?? 'Không tìm thấy phần tử') })

const modules: Record<string, unknown> = {
  react: React, 'react-dom': ReactDOM, 'react-dom/client': ReactDOMClient, 'react/jsx-runtime': jsxRuntime,
  'react-router': ReactRouter, 'react-router-dom': ReactRouter, zustand: Zustand,
}
const host = document.getElementById('root')!
const send = (m: unknown) => window.parent.postMessage(m, location.origin)

let roots: { unmount(): void }[] = []
function clear() {
  roots.forEach((r) => r.unmount())
  roots = []
  host.replaceChildren()
}

/** Khung này cùng origin với trang chính, nên thay localStorage bằng bản trong bộ nhớ để code thử không đụng tới tiến độ học. */
class MemoryStorage {
  #m = new Map<string, string>()
  getItem = (k: string) => this.#m.get(k) ?? null
  setItem = (k: string, v: unknown) => void this.#m.set(k, String(v))
  removeItem = (k: string) => void this.#m.delete(k)
  clear = () => this.#m.clear()
  key = (i: number) => [...this.#m.keys()][i] ?? null
  get length() {
    return this.#m.size
  }
}

/** Đồng hồ và hàm nghe sự kiện mà code bài DOM để lại trên document, window. Trang thật thì tải lại là hết, ở đây phải tự dọn. */
const cleanups = new Set<() => void>()
const timers = {
  setTimeout: (f: () => void, ms?: number, ...a: []) => { const id = window.setTimeout(f, ms, ...a); cleanups.add(() => clearTimeout(id)); return id },
  setInterval: (f: () => void, ms?: number, ...a: []) => { const id = window.setInterval(f, ms, ...a); cleanups.add(() => clearInterval(id)); return id },
  requestAnimationFrame: (f: FrameRequestCallback) => { const id = window.requestAnimationFrame(f); cleanups.add(() => cancelAnimationFrame(id)); return id },
}
async function runDom(o: Parameters<typeof execute>[0]) {
  const spots = [window, document, document.documentElement, document.body]
  for (const spot of spots)
    spot.addEventListener = function (this: EventTarget, ...a: Parameters<EventTarget['addEventListener']>) {
      EventTarget.prototype.addEventListener.apply(spot, a)
      if (a[1]) cleanups.add(() => EventTarget.prototype.removeEventListener.apply(spot, a))
    } as typeof window.addEventListener
  try {
    return await execute({ ...o, globals: { ...timers, ...o.globals } })
  } finally {
    for (const spot of spots) delete (spot as Partial<Window>).addEventListener
  }
}
const shell = [document.documentElement, document.body].map((el) => ({ el, attrs: [...el.attributes].map((a) => [a.name, a.value]) }))
const furniture = new Set<Node>(document.body.childNodes)

function resetPage(html = '', storage = new MemoryStorage()) {
  clear()
  cleanups.forEach((f) => f())
  cleanups.clear()
  // Class gắn lên body, hộp thoại thêm vào cuối body cũng phải mất theo
  for (const { el, attrs } of shell) {
    for (const { name } of [...el.attributes]) el.removeAttribute(name)
    for (const [k, v] of attrs) el.setAttribute(k, v)
  }
  for (const n of [...document.body.childNodes]) if (!furniture.has(n)) n.remove()
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true })
  document.title = 'Preview'
  host.innerHTML = html
}

/** Server Express của bài fullstack, chạy ngay trong khung này. Null thì dùng API giả bên dưới. */
let api: unknown = null
async function startServer(code: string, onLog: (level: 'log' | 'info' | 'warn' | 'error', text: string) => void) {
  const [zod, bcrypt, jwt] = await Promise.all([import('zod'), import('bcryptjs'), import('../runner/jwt.ts')])
  const mods: Record<string, unknown> = { express, zod: { ...zod, __esModule: true }, bcryptjs: bcrypt.default, jsonwebtoken: jwt.default }
  const { error } = await execute({
    code, kind: 'express', guardLoops: true, onLog: (l, t) => onLog(l, `[server] ${t}`),
    require: (n) => mods[n] ?? (() => { throw new Error(`Server không có module "${n}".`) })(),
  })
  if (error) onLog('error', `[server] ${error.message}`)
  return currentApp()
}
/** Dữ liệu trong khung xem trước được giữ khi người học sửa giao diện, chỉ làm mới khi code server đổi */
let live: { code: string; app: unknown; storage: MemoryStorage } | null = null

const callServer = async (url: string, init: RequestInit = {}) => {
  const headers: Record<string, string> = Object.fromEntries(new Headers(init.headers))
  if (typeof init.body === 'string' && !headers['content-type']) headers['content-type'] = 'text/plain;charset=UTF-8'
  const app = api
  await new Promise((ok, no) => {
    const timer = setTimeout(ok, 40)
    init.signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      no(new DOMException('Request đã bị hủy', 'AbortError'))
    })
  })
  const res = await dispatch(app, { method: init.method ?? 'GET', url, headers, body: init.body ?? undefined })
  return new Response(res.status === 204 || res.status === 304 ? null : res.text, {
    status: res.status, headers: Object.entries(res.headers).filter(([k]) => k !== 'set-cookie') as [string, string][],
  })
}

const USERS = [
  { id: 1, name: 'An', city: 'Hà Nội' },
  { id: 2, name: 'Bình', city: 'Đà Nẵng' },
  { id: 3, name: 'Chi', city: 'Cần Thơ' },
]
/** API giả cho các bài fetch: /api/users và /api/users/:id */
const realFetch = window.fetch.bind(window)
const fakeFetch: typeof fetch = (input, init) => {
  if (api && String(input).startsWith('/api')) return callServer(String(input), init)
  const m = String(input).match(/^\/api\/users(?:\/(\w+))?$/)
  if (!m) return realFetch(input, init)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const data = m[1] ? USERS.find((u) => u.id === Number(m[1])) : USERS
      resolve(Response.json(data ?? { error: 'Không tìm thấy' }, { status: data ? 200 : 404 }))
    }, m[1] === '1' ? 220 : 90)
    init?.signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Request đã bị hủy', 'AbortError'))
    })
  })
}

window.fetch = fakeFetch

// user-event nhớ chữ đã gõ ở từng ô và không biết form.reset() đã xóa chúng. Gán lại value để nó biết.
const nativeReset = HTMLFormElement.prototype.reset
HTMLFormElement.prototype.reset = function () {
  nativeReset.call(this)
  for (const el of this.elements) if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) if (!/file|checkbox|radio/.test(el.type)) el.value = el.defaultValue
}

const testTools = { screen, within, waitFor, fireEvent, user: userEvent }
/** Lưới an toàn: component lỗi thì báo lên bảng kết quả thay vì để khung trắng. */
let report: (e: unknown) => void = () => {}
const onError = (e: unknown) => report(e)

function render(el: React.ReactNode) {
  const container = host.appendChild(document.createElement('div'))
  const root = ReactDOMClient.createRoot(container, { onUncaughtError: onError })
  ReactDOM.flushSync(() => root.render(el))
  roots.push(root)
  return {
    container,
    rerender: (n: React.ReactNode) => ReactDOM.flushSync(() => root.render(n)),
    unmount: () => ReactDOM.flushSync(() => root.unmount()),
  }
}

let warn: (text: string) => void = () => {}
let busy: Promise<unknown> = Promise.resolve()
window.addEventListener('message', ({ data }: MessageEvent<PreviewIn>) => {
  if (data?.type === 'run') busy = busy.then(() => run(data))
})

async function run({ id, code, tests, html, kind, server, testServer }: PreviewIn) {
  clear()
  window.fetch = fakeFetch
  const onLog = (level: string, text: string) => send({ type: 'log', id, level, text })
  warn = (text) => onLog('warn', text)
  report = (e) => send({ type: 'runtime-error', id, error: toCodeError(e, code.split('\n').length) })
  const dom = kind === 'dom'
  api = null
  if (server && live?.code !== server) live = { code: server, app: await startServer(server, onLog), storage: new MemoryStorage() }
  if (!server) live = null
  /** Trang mới tinh cho mỗi bài kiểm tra, kể cả dữ liệu trên server */
  const freshPage = async () => {
    window.fetch = fakeFetch
    resetPage(html)
    if (testServer) api = await startServer(testServer, () => {})
  }
  const livePage = () => {
    window.fetch = fakeFetch
    api = live?.app ?? null
    resetPage(html, live?.storage)
  }
  livePage()
  let App: unknown

  const common = {
    kind, onLog, guardLoops: true,
    require: (name: string) => {
      if (!modules[name]) throw new Error(`Bài này không có sẵn module "${name}".`)
      return modules[name]
    },
  }
  const show = () => {
    if (typeof App === 'function' || (typeof App === 'object' && App)) render(React.createElement(App as React.FC))
    else onError(new Error('Chưa có component để hiển thị. Thêm "export default" trước component App.'))
  }

  if (dom) {
    let own: Record<string, unknown> = {}
    let result = await runDom({ ...common, code, onScope: (names) => (own = names) })
    if (tests && !result.error) {
      // Mỗi bài kiểm tra bắt đầu từ trang mới: nạp lại HTML rồi chạy lại code của người học
      const fresh = async () => {
        resetPage(html)
        await runDom({ ...common, code, onLog: () => {} })
      }
      // Như người dùng bấm F5: trang nạp lại nhưng localStorage còn nguyên
      const reload = async () => {
        resetPage(html, window.localStorage as unknown as MemoryStorage)
        await runDom({ ...common, code, onLog: () => {} })
      }
      result = await execute({ ...common, code: '', tests, globals: { ...own, ...testTools, reload }, before: fresh })
      await fresh()
    }
    send({ type: 'done', id, result })
    return
  }

  const result = await execute({
    ...common, code, tests,
    onReady: (exports) => void (App = exports.default),
    globals: { ...testTools, render, React },
    before: () => {
      report = () => {}
      return freshPage()
    },
    after: clear,
  })
  if (!result.error) {
    livePage()
    report = (e) => send({ type: 'runtime-error', id, error: toCodeError(e, code.split('\n').length) })
    show()
  }
  send({ type: 'done', id, result })
}

window.addEventListener('error', (e) => report(e.error))
window.addEventListener('unhandledrejection', (e) => report(e.reason))

// Form và link chưa xử lý sẽ làm khung này tải trang khác, mất cả code đang chạy. Chặn lại và nói cho người học biết.
window.addEventListener('submit', (e) => {
  if (e.defaultPrevented) return
  e.preventDefault()
  warn('Form vừa định tải lại trang. Gọi e.preventDefault() trong hàm xử lý onSubmit để giữ trang lại.')
})
window.addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[href]')
  if (!a || e.defaultPrevented || a.getAttribute('href')!.startsWith('#')) return
  e.preventDefault()
  warn(`Link này sẽ rời khỏi trang tới ${a.getAttribute('href')}. Khung xem trước đã chặn lại.`)
})

send({ type: 'preview-ready' })
