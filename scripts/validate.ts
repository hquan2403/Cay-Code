/**
 * Kiểm tra bài học: lời giải phải qua mọi test, code khởi đầu thì không. File mẫu "_*.md" cũng được kiểm tra.
 *   npm run check-lessons                         mọi ngôn ngữ, trừ bài phải chạy trong trình duyệt
 *   npm run check-lessons -- python               chỉ một ngôn ngữ, theo tên thư mục trong src/content
 *   npm run check-lessons -- py-vong-lap          chỉ các bài có mã chứa chuỗi này
 *   npm run check-lessons -- java --browser       thêm bài Java, DOM, React trong Chrome (cần "npm run dev" đang chạy)
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { buildCourses } from '../src/lib/courses.ts'
import { isConfig, type CodeLesson, type CourseInfo } from '../src/lib/types.ts'
import { execute, type ExecResult } from '../src/runner/exec.ts'
import miniExpress, { request as miniRequest } from '../src/runner/express.ts'
import miniJwt from '../src/runner/jwt.ts'
import type { JavaRuntime } from '../src/runner/client.ts'
import { readConfig } from '../src/runner/config.ts'
import { executeShell } from '../src/runner/linux/index.ts'
import { createPg, executeSql, openDb, wipe } from '../src/runner/sql.ts'
import { buildJava, readJava } from '../src/runner/java.ts'
import { runPython, type Py } from '../src/runner/python.ts'
import { TYPE_PRELUDE } from '../src/runner/prelude.ts'

const require = createRequire(import.meta.url)
const only = process.argv.slice(2).find((a) => !a.startsWith('--'))
const dir = new URL('../src/content/', import.meta.url)
const infos: Record<string, CourseInfo> = {}
const files: Record<string, string> = {}
const samples: Record<string, string> = {}
for (const d of readdirSync(dir, { withFileTypes: true }).filter((x) => x.isDirectory())) {
  if (existsSync(new URL(`${d.name}/course.ts`, dir))) infos[`./${d.name}/course.ts`] = (await import(new URL(`${d.name}/course.ts`, dir).href)).default
  for (const f of readdirSync(new URL(d.name, dir)).filter((x) => x.endsWith('.md')))
    (f.startsWith('_') ? samples : files)[`./${d.name}/${f}`] = readFileSync(new URL(`${d.name}/${f}`, dir), 'utf8')
}
const real = buildCourses(infos, files)
const sample = buildCourses(infos, samples)
const byCourse = real.courses.some((c) => c.id === only)
const courses = [...real.courses, ...sample.courses].filter((c) => !byCourse || c.id === only)
const units = courses.flatMap((c) => c.units)
const all = units.flatMap((u) => u.lessons).filter((l) => !only || byCourse || l.id.includes(only))
const code = all.filter((l): l is CodeLesson => l.type === 'code')
let bad = 0
const fail = (id: string, why: string) => {
  bad++
  console.log(`✗ ${id}: ${why}`)
}

// Cấu trúc
for (const p of [...real.problems, ...sample.problems]) if (!byCourse || p.file.startsWith(only + '/')) fail(p.file, p.message)
for (const c of real.courses) {
  const listed = c.phases?.flatMap((p) => p.tracks)
  if (listed && listed.join() !== c.tracks.map((t) => t.id).join()) fail(c.id, 'phases trong course.ts phải có đủ các chặng, đúng thứ tự trong tracks')
  for (const t of c.tracks) for (const n of t.needs ?? []) if (!c.tracks.some((x) => x.id === n)) fail(t.id, `needs có chặng "${n}" không tồn tại`)
}
for (const c of real.courses) for (const u of c.units) {
  if (byCourse && c.id !== only) continue
  for (const k of ['stage', 'title', 'summary', 'project'] as const) if (!u[k]) fail(u.id, `chương thiếu ${k}`)
  for (const k of ['goals', 'guide', 'docs'] as const) if (!u[k].length) fail(u.id, `chương thiếu ${k}`)
  if (u.docs.some((d) => !d.url)) fail(u.id, 'mỗi dòng @@docs phải có dạng: - Tên | https://...')
  for (const id of [u.id, ...u.lessons.map((l) => l.id)]) if (id.includes('-mau')) fail(id, 'vẫn là mã của file mẫu, hãy đổi mã khác')
}
for (const l of all) {
  if (!l.title) fail(l.id, 'thiếu tên bài')
  if (l.type === 'cards') {
    if (l.cards.length < 3) fail(l.id, 'bộ thẻ cần ít nhất 3 câu')
    for (const c of l.cards) if (!c.q || !c.a) fail(l.id, `thẻ thiếu câu hỏi hoặc câu trả lời (dòng "= ..."): ${c.q}`)
  } else if (l.type === 'quiz') {
    for (const q of l.questions)
      if (q.options.filter((o) => o.correct).length !== 1 || q.options.length < 3 || !q.explain) fail(l.id, `câu hỏi sai cấu trúc: ${q.q}`)
  } else {
    for (const k of ['theory', 'task', 'starter', 'solution', 'tests'] as const) if (!l[k]) fail(l.id, `thiếu ${k}`)
    if (!l.hints.length) fail(l.id, 'thiếu gợi ý')
    if (!['easy', 'medium', 'hard'].includes(l.difficulty)) fail(l.id, `độ khó phải là easy, medium hoặc hard, không phải "${l.difficulty}"`)
    if (!(l.minutes > 0)) fail(l.id, 'thiếu số phút')
  }
}

const realExpress = require('express')
realExpress.application.listen = function (...a: unknown[]) {
  const cb = a.find((x) => typeof x === 'function') as (() => void) | undefined
  cb?.()
}
const common = { zod: require('zod'), bcryptjs: require('bcryptjs') }
const stacks: Record<string, { modules: Record<string, unknown>; request?: unknown }> = {
  mini: { modules: { ...common, express: miniExpress, jsonwebtoken: miniJwt }, request: miniRequest },
  real: { modules: { ...common, express: realExpress, jsonwebtoken: require('jsonwebtoken') }, request: require('supertest') },
}
const describe = (r: ExecResult) =>
  r.error ? `${r.error.line ? `dòng ${r.error.line}: ` : ''}${r.error.message}` : r.tests.filter((t) => !t.ok).map((t) => `[${t.name}] ${t.expr ?? ''} ${t.message ?? `mong đợi ${t.expected}, nhận được ${t.received}`}`).join('\n    ')
const passed = (r: ExecResult) => !r.error && r.tests.length > 0 && r.tests.every((t) => t.ok)

let database: ReturnType<typeof openDb> | undefined
/** Mọi bài dùng chung một PostgreSQL, dọn sạch trước mỗi lần chạy */
const cleanDb = async () => {
  const db = await (database ??= openDb())
  await wipe(db)
  return db
}

async function runNode(l: CodeLesson, src: string, stack: string) {
  if (l.kind === 'sql') return executeSql({ db: await cleanDb(), code: src, setup: l.setup, tests: l.tests, onLog() {} })
  if (l.kind === 'shell') return executeShell({ code: src, setup: l.setup, tests: l.tests, onLog() {} })
  let modules = stacks[stack].modules
  let db = {}
  if (l.setup && l.kind.startsWith('express')) {
    const lite = await cleanDb()
    await lite.exec(l.setup)
    const pg = createPg(lite)
    modules = { ...modules, pg: pg.module }
    db = pg.globals
  }
  return execute({
    code: src, tests: l.tests, kind: l.kind, onLog() {},
    require: (n) => modules[n] ?? (() => { throw new Error('module ' + n) })(),
    globals: { request: stacks[stack].request, ...db },
    read: isConfig(l.kind) || l.kind === 'system' ? (c) => readConfig(l.kind, c, l.setup) : undefined,
  })
}

// Kiểu của bài TypeScript
const starterTypeErrors = new Set<string>()
const typed = code.filter((l) => l.kind === 'ts')
if (typed.length) {
  rmSync('node_modules/.check', { recursive: true, force: true })
  mkdirSync('node_modules/.check')
  for (const l of typed)
    for (const k of ['solution', 'starter'] as const)
      writeFileSync(`node_modules/.check/${l.id}.${k}.ts`, `${l[k]}\n${l.types}\n${TYPE_PRELUDE}\nexport {}\n`)
  writeFileSync('node_modules/.check/tsconfig.json', JSON.stringify({
    compilerOptions: { strict: true, noEmit: true, target: 'ES2023', lib: ['ES2023', 'DOM'], skipLibCheck: true, types: [], moduleDetection: 'force' },
    include: ['*.ts'],
  }))
  const out = spawnSync('npx', ['tsc', '-p', 'node_modules/.check'], { encoding: 'utf8', shell: true })
  for (const line of (out.stdout + out.stderr).split('\n')) {
    const m = line.match(/([\w-]+)\.(solution|starter)\.ts/)
    if (m?.[2] === 'solution') fail(m[1], 'kiểu: ' + line)
    if (m?.[2] === 'starter') starterTypeErrors.add(m[1])
  }
  rmSync('node_modules/.check', { recursive: true, force: true })
}

const python = code.filter((l) => l.kind === 'python')
if (python.length) {
  const { loadPyodide } = await import('pyodide')
  const py = (await loadPyodide()) as unknown as Py
  for (const l of python) {
    const run = (src: string) => runPython(py, { code: src, tests: l.tests, input: l.input, onLog() {} })
    const r = run(l.solution)
    if (!passed(r)) fail(l.id, `lời giải hỏng\n    ${describe(r)}`)
    if (passed(run(l.starter))) fail(l.id, 'code khởi đầu đã qua hết test')
  }
}

const VIEW = ['dom', 'jsx', 'tsx']
// Code khởi đầu được phép để lọt Promise hỏng, vì đó có khi chính là lỗi cần sửa. Lời giải thì không.
let leaked = ''
process.on('unhandledRejection', (e) => { leaked = e instanceof Error ? e.message : String(e) })
const inNode = code.filter((l) => ![...VIEW, 'python', 'java'].includes(l.kind))
for (const l of inNode) {
  for (const stack of l.kind.startsWith('express') ? ['mini', 'real'] : ['mini']) {
    leaked = ''
    const r = await runNode(l, l.solution, stack)
    await new Promise((ok) => setTimeout(ok))
    if (leaked) fail(l.id, `lời giải để lọt Promise hỏng: ${leaked}`)
    if (!passed(r)) fail(l.id, `lời giải hỏng (${stack})\n    ${describe(r)}`)
  }
  if (passed(await runNode(l, l.starter, 'mini')) && !starterTypeErrors.has(l.id)) fail(l.id, 'code khởi đầu đã qua hết test')
  await new Promise((ok) => setTimeout(ok))
}

const java = code.filter((l) => l.kind === 'java')
const inBrowser = code.filter((l) => VIEW.includes(l.kind))
if (process.argv.includes('--browser')) {
  const { launch } = await import('puppeteer-core')
  const browser = await launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage()
  await page.goto(process.env.URL ?? 'http://localhost:5173/preview.html')
  await page.waitForFunction(() => document.readyState === 'complete')
  await new Promise((r) => setTimeout(r, 1500))
  if (java.length) {
    await page.addScriptTag({ url: new URL('vendor/java/java-wasm.iife.js', page.url()).href })
    for (const l of java)
      for (const k of ['solution', 'starter'] as const) {
        const program = buildJava(l[k], l.tests)
        if ('message' in program) {
          fail(l.id, program.message)
          continue
        }
        const out = await page.evaluate(async (source, mainClass, input) => {
          const w = window as unknown as { JavaWasm: { createRuntime: () => Promise<JavaRuntime> }; java?: Promise<JavaRuntime> }
          const java = await (w.java ??= w.JavaWasm.createRuntime())
          const late = new Promise<Awaited<ReturnType<typeof java.run>>>((ok) => setTimeout(() => {
            java.destroy()
            w.java = undefined
            ok({ ok: false, stdout: '', stderr: 'hết giờ' } as never)
          }, 15000))
          return Promise.race([java.run(source, { mainClass, input }), late])
        }, program.source, program.mainClass, l.input)
        const r = readJava(program, out, () => {})
        if (k === 'solution' && !passed(r)) fail(l.id, `lời giải hỏng\n    ${describe(r)}`)
        if (k === 'starter' && passed(r)) fail(l.id, 'code khởi đầu đã qua hết test')
      }
  }
  for (const l of inBrowser)
    for (const k of ['solution', 'starter'] as const) {
      const msg = { type: 'run', id: Math.random(), code: l[k], tests: l.tests, html: l.html, kind: l.kind, server: l.server, testServer: l.server }
      const r = (await page.evaluate(
        (m) => new Promise((ok) => {
          const on = ({ data }: MessageEvent) => {
            if (data?.type !== 'done' || data.id !== m.id) return
            removeEventListener('message', on)
            ok(data.result)
          }
          addEventListener('message', on)
          postMessage(m)
          setTimeout(() => ok({ tests: [], error: { message: 'hết giờ' } }), 30000)
        }), msg)) as ExecResult
      if (k === 'solution' && !passed(r)) fail(l.id, `lời giải hỏng (trình duyệt)\n    ${describe(r)}`)
      if (k === 'starter' && passed(r)) fail(l.id, 'code khởi đầu đã qua hết test')
    }
  await browser.close()
}

console.log(`\n${units.length} chương (kể cả file mẫu), ${all.length} bài (${code.length} bài code, ${all.filter((l) => l.type === 'quiz').length} bài trắc nghiệm, ${all.filter((l) => l.type === 'cards').length} bộ thẻ).`)
const skipped = java.length + inBrowser.length
if (skipped && !process.argv.includes('--browser')) console.log(`Bỏ qua ${skipped} bài Java, DOM, React. Mở "npm run dev" ở một cửa sổ khác rồi thêm --browser để kiểm tra.`)
console.log(bad ? `${bad} vấn đề.` : 'Tất cả đều ổn.')
process.exit(bad ? 1 : 0)
