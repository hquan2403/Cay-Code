import type { Py } from './python.ts'
import { runPython } from './python.ts'

export type PythonIn = { type: 'warm'; base: string } | { type: 'run'; code: string; tests?: string; input?: string }

let ready: Promise<Py>

self.onmessage = async ({ data }: MessageEvent<PythonIn>) => {
  if (data.type === 'warm') {
    ready = import(/* @vite-ignore */ `${data.base}pyodide.mjs`).then((m) => m.loadPyodide({ indexURL: data.base }))
    ready.catch(() => {})
    return
  }
  try {
    const py = await ready
    self.postMessage({ type: 'started' })
    setInterval(() => self.postMessage({ type: 'tick' }), 250)
    const result = runPython(py, { ...data, onLog: (text) => self.postMessage({ type: 'log', level: 'log', text }) })
    self.postMessage({ type: 'done', result })
  } catch (e) {
    self.postMessage({ type: 'done', result: { tests: [], error: { message: `Không khởi động được Python: ${(e as Error).message}` } } })
  }
}
