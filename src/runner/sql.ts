import type { PGlite, Results } from '@electric-sql/pglite'
import { execute, type ExecResult, type LogLevel } from './exec.ts'

/** Một bảng kết quả hiện ở Console */
export interface Grid {
  cols: string[]
  rows: unknown[][]
  /** Tổng số dòng, khi chỉ gửi về một phần */
  total: number
}
export interface TableInfo extends Grid {
  name: string
  types: string[]
  /** Ghi chú từng cột: khóa chính, trỏ tới bảng nào */
  marks: string[]
}

const SHOW = 200

export async function openDb(): Promise<PGlite> {
  const { PGlite } = await import('@electric-sql/pglite')
  const text = (v: string) => v
  // Ngày giờ giữ nguyên dạng chữ của PostgreSQL, numeric đổi thành số cho dễ so
  return PGlite.create({ parsers: { 1082: text, 1083: text, 1114: text, 1184: text, 1186: text, 1700: Number } })
}

/** Trả database về trống trơn, nhanh hơn mở cái mới */
export const wipe = (db: PGlite) => db.exec('rollback; drop schema public cascade; create schema public; reset all;')

const TIPS: Record<string, string> = {
  '42601': 'Sai cú pháp ngay tại hoặc trước chỗ được nhắc tới. Kiểm tra dấu phẩy, dấu ngoặc và thứ tự: select, from, join, where, group by, having, order by, limit.',
  '42P01': 'Không có bảng tên này. Xem thẻ Dữ liệu để biết tên các bảng đang có.',
  '42703': 'Không có cột tên này. Chuỗi thì dùng nháy đơn, vì nháy kép trong SQL là tên cột.',
  '42702': 'Nhiều bảng cùng có cột này. Viết kèm tên bảng ở trước, ví dụ khach.id.',
  '42803': 'Đã gom nhóm thì mỗi cột ở select phải nằm trong group by, hoặc nằm trong count, sum, avg, min, max.',
  '42P07': 'Bảng này đã có rồi.',
  '42804': 'Hai vế khác kiểu dữ liệu.',
  '42883': 'Không có hàm hoặc phép tính này cho kiểu dữ liệu đang dùng.',
  '23505': 'Giá trị này đã có, mà cột thì không cho trùng.',
  '23503': 'Khóa ngoại đang trỏ tới một dòng không tồn tại, hoặc dòng này còn được bảng khác trỏ tới.',
  '23502': 'Cột này bắt buộc phải có giá trị.',
  '23514': 'Giá trị vi phạm điều kiện check của bảng.',
  '22P02': 'Giá trị không đúng kiểu của cột.',
  '22012': 'Chia cho 0. Dùng nullif(x, 0) để tránh.',
  '25P02': 'Transaction đã hỏng từ lệnh trước, phải rollback rồi mới chạy tiếp được.',
}
interface PgError extends Error { code?: string; position?: string; detail?: string; tip?: string; line?: number }

/** Gắn số dòng và lời giải thích tiếng Việt vào lỗi của PostgreSQL */
function explain(e: unknown, code: string): PgError {
  const err = e as PgError
  if (err.position) err.line = code.slice(0, Number(err.position) - 1).split('\n').length
  if (err.code) err.tip = TIPS[err.code]
  if (err.detail) err.message += `\n${err.detail}`
  return err
}

const toRows = (r: Results<unknown[]>) =>
  r.rows.map((row) => Object.fromEntries(r.fields.map((f, i) => [f.name, (row as unknown[])[i]])))
const DONE: Record<string, string> = { INSERT: 'Đã thêm', UPDATE: 'Đã sửa', DELETE: 'Đã xóa' }

export interface SqlOptions {
  db: PGlite
  code: string
  setup?: string
  tests?: string
  onLog: (level: LogLevel, text: string, grid?: Grid) => void
}

export async function executeSql(o: SqlOptions): Promise<ExecResult> {
  if (o.setup) await o.db.exec(o.setup)
  const query = async (text: string, params?: unknown[]) => (await o.db.query<Record<string, unknown>>(text, params)).rows
  return execute({
    code: o.code, tests: o.tests, kind: 'sql',
    require: (n) => { throw new Error(`Không có module ${n}`) },
    onLog: o.onLog,
    read: async (code) => {
      let results: Results<unknown[]>[]
      try {
        results = (await o.db.exec(code, { rowMode: 'array' })) as unknown as Results<unknown[]>[]
      } catch (e) {
        throw explain(e, code)
      }
      const selects = results.filter((r) => r.fields.length)
      for (const r of results) {
        const { command = '', rowCount = 0 } = r as { command?: string; rowCount?: number }
        if (r.fields.length) o.onLog('log', '', { cols: r.fields.map((f) => f.name), rows: r.rows.slice(0, SHOW), total: r.rows.length })
        else o.onLog('info', DONE[command] ? `${DONE[command]} ${rowCount} dòng.` : `${command || 'Lệnh'}: xong.`)
      }
      const last = selects.at(-1)
      return {
        rows: last ? toRows(last) : [],
        cols: last ? last.fields.map((f) => f.name) : [],
        results: selects.map(toRows),
        sql: query,
        /** Kế hoạch chạy của một câu lệnh, để kiểm tra có dùng index không */
        plan: async (text: string) => {
          await o.db.exec('analyze')
          return (await query('explain ' + text)).map((r) => r['QUERY PLAN']).join('\n')
        },
      }
    },
  })
}

/** Danh sách bảng kèm vài dòng đầu, cho thẻ Dữ liệu */
export async function readTables(db: PGlite): Promise<TableInfo[]> {
  const cols = (await db.query<{ t: string; c: string; type: string; mark: string }>(`
    select c.relname t, a.attname c, format_type(a.atttypid, a.atttypmod) type,
      concat_ws(', ',
        (select 'khóa chính' from pg_constraint k where k.conrelid = c.oid and k.contype = 'p' and a.attnum = any(k.conkey)),
        (select 'trỏ tới ' || k.confrelid::regclass from pg_constraint k where k.conrelid = c.oid and k.contype = 'f' and a.attnum = any(k.conkey) limit 1),
        (select 'không trùng' from pg_constraint k where k.conrelid = c.oid and k.contype = 'u' and k.conkey = array[a.attnum] limit 1)) mark
    from pg_class c join pg_attribute a on a.attrelid = c.oid
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'm') and a.attnum > 0 and not a.attisdropped
    order by c.oid, a.attnum`)).rows
  const out: TableInfo[] = []
  for (const name of new Set(cols.map((c) => c.t))) {
    const mine = cols.filter((c) => c.t === name)
    const q = '"' + name.replaceAll('"', '""') + '"'
    const rows = (await db.query<unknown[]>(`select * from ${q} limit 50`, [], { rowMode: 'array' })).rows
    const total = (await db.query<{ n: number }>(`select count(*) n from ${q}`)).rows[0].n
    out.push({ name, cols: mine.map((c) => c.c), types: mine.map((c) => c.type), marks: mine.map((c) => c.mark), rows, total })
  }
  return out
}

/**
 * Module "pg" cho bài Express: Pool thật sự nói chuyện với PostgreSQL trong trình duyệt.
 * Chỉ có một kết nối, nên mượn bằng connect() mà quên release() thì mọi câu lệnh sau sẽ kẹt, đúng như ngoài đời.
 */
export function createPg(db: PGlite) {
  const log: string[] = []
  let gate: Promise<unknown> = Promise.resolve()
  const run = async (q: string | { text: string; values?: unknown[] }, values?: unknown[]) => {
    const text = typeof q === 'string' ? q : q.text
    log.push(text)
    const r = await db.query(text, typeof q === 'string' ? values : q.values)
    const { rowCount } = r as { rowCount?: number }
    return { rows: r.rows, rowCount: rowCount ?? r.rows.length, fields: r.fields }
  }
  const take = async () => {
    let free!: () => void
    const before = gate
    gate = new Promise<void>((ok) => (free = ok))
    let timer: ReturnType<typeof setTimeout>
    const stuck = new Promise((_, no) => {
      timer = setTimeout(() => no(new Error('Chờ kết nối quá lâu. Có chỗ gọi pool.connect() mà chưa client.release().')), 1500)
    })
    try {
      await Promise.race([before, stuck])
    } catch (e) {
      free()
      throw e
    } finally {
      clearTimeout(timer!)
    }
    return free
  }
  class Pool {
    async query(q: string | { text: string; values?: unknown[] }, values?: unknown[]) {
      const free = await take()
      try {
        return await run(q, values)
      } finally {
        free()
      }
    }
    async connect() {
      const free = await take()
      return { query: run, release: free }
    }
    on() { return this }
    async end() {}
  }
  return {
    module: { Pool, default: { Pool }, __esModule: true },
    globals: {
      /** Mọi câu SQL mà server đã gửi, để đếm số lần hỏi database */
      queries: log,
      sql: async (text: string, params?: unknown[]) => (await db.query(text, params)).rows,
    },
  }
}
