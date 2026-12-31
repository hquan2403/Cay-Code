import type { Kind } from '../lib/types.ts'
import type { ExecResult, LogLevel } from './exec.ts'
import type { RawRequest, RawResponse } from './express.ts'
import type { WorkerIn } from './worker.ts'
import type { PythonIn } from './python.worker.ts'
import type { Grid, TableInfo } from './sql.ts'
import { buildJava, readJava } from './java.ts'
import type { Shell } from './linux/index.ts'

export interface LogLine {
  level: LogLevel
  text: string
  /** Bảng kết quả của câu lệnh SQL */
  grid?: Grid
}
export type ApiReply = { res: RawResponse; ms: number } | { error: string }

export interface RunOptions {
  code: string
  tests?: string
  kind: Kind
  input?: string
  setup?: string
  /** SQL: nội dung các bảng sau khi chạy */
  onTables?: (t: TableInfo[]) => void
  onLog: (l: LogLine) => void
  /** Báo việc đang làm khi phải chờ lâu, ví dụ tải Python lần đầu */
  onStatus?: (text: string) => void
}
export interface CodeRunner {
  run: (o: RunOptions) => Promise<ExecResult>
  dispose: () => void
}
export const createRunner = (kind: Kind): CodeRunner =>
  kind === 'shell' ? new ShellRunner() : kind === 'java' ? new JavaRunner() : kind === 'sql' ? new WorkerRunner(spawnSql, 'Đang mở PostgreSQL...') : kind === 'python' ? new WorkerRunner(spawnPython, 'Đang khởi động Python...') : new WorkerRunner()

const vendor = (name: string) => new URL(`vendor/${name}/`, document.baseURI).href
const spawnJs = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
const spawnSql = () => new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' })
const spawnPython = () => {
  const w = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' })
  w.postMessage({ type: 'warm', base: vendor('pyodide') } satisfies PythonIn)
  return w
}
const FROZEN_MS = 3500
/** Bộ máy Java không báo lúc nào biên dịch xong, nên giới hạn này gồm cả thời gian biên dịch */
const JAVA_MS = 12000
const TOO_LONG: ExecResult = {
  tests: [],
  error: {
    message: 'Code chạy quá lâu nên đã bị dừng.',
    tip: 'Thường là do vòng lặp vô hạn. Kiểm tra xem điều kiện dừng có lúc nào trở thành sai không.',
  },
}

const REPLACED: ExecResult = { tests: [], error: { message: 'Đã có lần chạy mới hơn.' } }

/** Mỗi lần chạy dùng một worker mới; luôn có sẵn một worker dự phòng để bấm Chạy là chạy ngay. */
export class WorkerRunner implements CodeRunner {
  private spawn: () => Worker
  private status?: string
  private spare: Worker | null
  private current: Worker | null = null
  private watchdog = 0
  private giveUp: (() => void) | null = null
  private waiting = new Map<number, (r: ApiReply) => void>()
  private seq = 0

  constructor(spawn = spawnJs, status?: string) {
    this.spawn = spawn
    this.status = status
    this.spare = spawn()
  }

  run(o: RunOptions): Promise<ExecResult> {
    this.stop()
    const w = (this.current = this.spare ?? this.spawn())
    this.spare = this.spawn()
    if (this.status) o.onStatus?.(this.status)
    return new Promise((resolve) => {
      // Bị lần chạy sau chen ngang thì vẫn phải trả lời, để nơi đang chờ không bị treo
      this.giveUp = () => resolve(REPLACED)
      let last = 0
      w.onmessage = ({ data }) => {
        last = performance.now()
        if (data.type === 'started')
          this.watchdog = window.setInterval(() => {
            if (document.hidden) last = performance.now()
            if (performance.now() - last < FROZEN_MS) return
            resolve(TOO_LONG)
            this.stop()
          }, 500)
        else if (data.type === 'log') o.onLog({ level: data.level, text: data.text, grid: data.grid })
        else if (data.type === 'tables') o.onTables?.(data.tables)
        else if (data.type === 'done') resolve(data.result)
        else if (data.type === 'response') {
          this.waiting.get(data.id)?.(data.error ? { error: data.error } : { res: data.res, ms: data.ms })
          this.waiting.delete(data.id)
        }
      }
      w.onerror = (e) => resolve({ tests: [], error: { message: e.message || 'Không khởi động được trình chạy code.' } })
      w.postMessage({ type: 'run', code: o.code, tests: o.tests, kind: o.kind, input: o.input, setup: o.setup } satisfies WorkerIn & PythonIn)
    })
  }

  request(req: RawRequest): Promise<ApiReply> {
    if (!this.current) return Promise.resolve({ error: 'Server chưa chạy. Bấm Chạy trước đã.' })
    const id = ++this.seq
    this.current.postMessage({ type: 'request', id, req } satisfies WorkerIn)
    return new Promise((ok) => this.waiting.set(id, ok))
  }

  private stop() {
    clearInterval(this.watchdog)
    this.current?.terminate()
    this.current = null
    this.giveUp?.()
    this.giveUp = null
    this.waiting.forEach((ok) => ok({ error: 'Server đã khởi động lại.' }))
    this.waiting.clear()
  }

  dispose() {
    this.stop()
    this.spare?.terminate()
    this.spare = null
  }
}

/** Máy chủ giả lập chạy ngay trong trang, và còn sống sau khi bấm Chạy để người học gõ tiếp từng lệnh. */
export class ShellRunner implements CodeRunner {
  private shell: Shell | null = null
  private lib = import('./linux/index.ts')

  async run(o: RunOptions): Promise<ExecResult> {
    const { executeShell } = await this.lib
    return executeShell({ code: o.code, setup: o.setup, tests: o.tests, onLog: (level, text) => o.onLog({ level, text }), onShell: (s) => { if (!o.tests) this.shell = s } })
  }
  async open(setup: string) {
    this.shell ??= (await this.lib).startShell(setup)
    return this.shell.prompt()
  }
  /** Gõ một dòng vào terminal, trả về dấu nhắc mới */
  type(line: string, onLog: (l: LogLine) => void) {
    const sh = this.shell!
    sh.onLine = onLog
    try {
      sh.run(line)
    } catch (e) {
      onLog({ level: 'info', text: `${sh.prompt()} ${line}` })
      onLog({ level: 'error', text: `bash: ${(e as Error).message}` })
    }
    return sh.prompt()
  }
  dispose() {
    this.shell = null
  }
}

export interface JavaRuntime {
  run: (source: string, o: { input?: string; mainClass?: string }) => Promise<{ ok: boolean; stdout: string; stderr: string; generateMs?: number }>
  destroy: () => void
}
declare const JavaWasm: { createRuntime: (o: { baseUrl: string }) => Promise<JavaRuntime> }

let javaScript: Promise<unknown> | null = null
const loadJava = () =>
  (javaScript ??= new Promise((ok, no) => {
    const s = document.createElement('script')
    s.src = vendor('java') + 'java-wasm.iife.js'
    s.onload = ok
    s.onerror = () => {
      javaScript = null
      no(new Error('không tải được trình biên dịch'))
    }
    document.head.append(s)
  }))

/** Biên dịch rồi chạy Java. Bộ máy khởi động mất hơn một giây nên được giữ lại giữa các lần chạy. */
class JavaRunner implements CodeRunner {
  private engine = this.boot()
  private abort: ((r: ExecResult) => void) | null = null

  private boot() {
    const engine = loadJava().then(() => JavaWasm.createRuntime({ baseUrl: vendor('java') }))
    engine.catch(() => {})
    return engine
  }

  async run(o: RunOptions): Promise<ExecResult> {
    this.restart(REPLACED)
    const program = buildJava(o.code, o.tests)
    if ('message' in program) return { tests: [], error: program }
    o.onStatus?.('Đang biên dịch Java...')
    const stopped = new Promise<ExecResult>((ok) => (this.abort = ok))
    let timer = 0
    const work = async (): Promise<ExecResult> => {
      const engine = await this.engine
      timer = window.setTimeout(() => this.restart(TOO_LONG), JAVA_MS)
      const r = await engine.run(program.source, { input: o.input, mainClass: program.mainClass })
      return readJava(program, r, (text) => o.onLog({ level: 'log', text }))
    }
    try {
      return await Promise.race([work(), stopped])
    } catch (e) {
      this.engine = this.boot()
      return { tests: [], error: { message: `Không khởi động được Java: ${(e as Error).message}` } }
    } finally {
      clearTimeout(timer)
      this.abort = null
    }
  }

  /** Lần chạy còn dở thì phải bỏ cả bộ máy, vì không dừng riêng chương trình được */
  private restart(reason: ExecResult) {
    if (!this.abort) return
    this.abort(reason)
    this.abort = null
    void this.engine.then((e) => e.destroy(), () => {})
    this.engine = this.boot()
  }

  dispose() {
    this.abort?.({ tests: [], error: { message: 'Đã đóng.' } })
    void this.engine.then((e) => e.destroy(), () => {})
  }
}
