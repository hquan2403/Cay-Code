import type { WorkerIn } from './worker.ts'
import { executeSql, openDb, readTables } from './sql.ts'

// Mở database ngay khi có worker, để bấm Chạy là chạy liền
const opening = openDb()
opening.catch(() => {})

self.onmessage = async ({ data }: MessageEvent<WorkerIn>) => {
  if (data.type !== 'run') return
  try {
    const db = await opening
    self.postMessage({ type: 'started' })
    setInterval(() => self.postMessage({ type: 'tick' }), 250)
    const result = await executeSql({
      db, code: data.code, setup: data.setup, tests: data.tests,
      onLog: (level, text, grid) => self.postMessage({ type: 'log', level, text, grid }),
    })
    if (!data.tests) {
      await db.exec('rollback')
      self.postMessage({ type: 'tables', tables: await readTables(db) })
    }
    self.postMessage({ type: 'done', result })
  } catch (e) {
    self.postMessage({ type: 'done', result: { tests: [], error: { message: `Không mở được PostgreSQL: ${(e as Error).message}` } } })
  }
}
