import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const VENDOR: Record<string, { dir: string; keep: RegExp }> = {
  pyodide: { dir: 'node_modules/pyodide', keep: /^(pyodide\.mjs|pyodide\.asm\.mjs|pyodide\.asm\.wasm|python_stdlib\.zip|pyodide-lock\.json)$/ },
  java: { dir: 'node_modules/@live-codes/java-wasm/dist', keep: /\.(js|wasm|bin)$/ },
}
const MIME: Record<string, string> = { js: 'text/javascript', mjs: 'text/javascript', wasm: 'application/wasm', json: 'application/json' }

/** Bộ máy chạy Python và Java tự tải các file nằm cạnh nó, nên phải giữ nguyên tên và đặt ở vendor/ */
function vendor(): Plugin {
  return {
    name: 'vendor',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const [, pkg, file] = req.url?.split('?')[0].match(/^\/vendor\/(\w+)\/([\w./-]+)$/) ?? []
        const v = VENDOR[pkg]
        if (!v || file.includes('..') || !v.keep.test(file.split('/').at(-1)!) || !existsSync(join(v.dir, file))) return next()
        res.setHeader('Content-Type', MIME[file.split('.').at(-1)!] ?? 'application/octet-stream')
        res.setHeader('Content-Length', statSync(join(v.dir, file)).size)
        res.setHeader('Cache-Control', 'max-age=86400')
        createReadStream(join(v.dir, file)).pipe(res)
      })
    },
    generateBundle() {
      for (const [pkg, v] of Object.entries(VENDOR))
        for (const f of readdirSync(v.dir, { recursive: true, encoding: 'utf8' })) {
          const file = f.replaceAll('\\', '/')
          if (v.keep.test(file.split('/').at(-1)!)) this.emitFile({ type: 'asset', fileName: `vendor/${pkg}/${file}`, source: readFileSync(join(v.dir, file)) })
        }
    },
  }
}

export default defineConfig({
  // Đường dẫn tương đối, để chạy được cả ở tên-bạn.github.io/ten-repo/
  base: './',
  plugins: [react(), tailwindcss(), vendor()],
  worker: { format: 'es' },
  // Gói sẵn mọi thư viện ngay lúc khởi động, để trang không tự tải lại giữa lúc đang học
  // PGlite tự tải file .wasm nằm cạnh nó nên không được gói lại
  optimizeDeps: { exclude: ['@electric-sql/pglite'], entries: ['index.html', 'preview.html', 'src/runner/*.worker.ts', 'src/runner/worker.ts', 'src/pages/*.tsx'] },
  build: {
    chunkSizeWarningLimit: 8000,
    rollupOptions: { input: { main: 'index.html', preview: 'preview.html' } },
  },
})
