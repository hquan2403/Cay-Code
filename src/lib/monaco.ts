import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
// @ts-expect-error gói không kèm kiểu cho file này
import { language as tsLanguage } from 'monaco-editor/languages/definitions/typescript/typescript.js'
import TsWorker from 'monaco-editor/language/typescript/ts.worker.js?worker'
import reactTypes from '../../node_modules/@types/react/index.d.ts?raw'
import reactGlobal from '../../node_modules/@types/react/global.d.ts?raw'
import reactJsx from '../../node_modules/@types/react/jsx-runtime.d.ts?raw'
import csstype from '../../node_modules/csstype/index.d.ts?raw'
import { TYPE_PRELUDE } from '../runner/prelude.ts'
import type { TestResult } from '../runner/harness.ts'
import type { Kind } from './types.ts'
import { skinColors } from './look.ts'

self.MonacoEnvironment = {
  getWorker: (_, label) => (label === 'typescript' || label === 'javascript' ? new TsWorker() : new EditorWorker()),
}

// Bộ tô màu gốc không hiểu JSX: chữ tiếng Việt trong thẻ bị coi là ký tự lỗi, tên thẻ không có màu.
// JavaScript dùng chung bộ luật này nên sửa một lần là đủ.
tsLanguage.tokenizer.common.unshift(
  [/[A-Za-z]*[À-ỹ][A-Za-zÀ-ỹ]*/, ''],
  [/(<\/?)(?!(?:string|number|boolean|bigint|symbol|unknown|never|any|void|object|null|undefined|typeof|keyof)\b)([a-z][\w-]*)(?=[\s>/]|$)/, ['delimiter', 'tag']],
)

const { typescriptDefaults, javascriptDefaults, ScriptTarget, ModuleKind, ModuleResolutionKind, JsxEmit } = monaco.typescript
const options = {
  target: ScriptTarget.ESNext, module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.NodeJs,
  jsx: JsxEmit.ReactJSX, strict: true, allowNonTsExtensions: true, esModuleInterop: true,
  // 3 = "force": mỗi file là một module, nhờ vậy "const name" không đụng biến toàn cục của trình duyệt
  moduleDetection: 3,
}
typescriptDefaults.setCompilerOptions(options)
// Các gói như zod không có file kiểu trong trình duyệt, coi như any thay vì gạch đỏ
typescriptDefaults.setDiagnosticsOptions({ diagnosticCodesToIgnore: [2307, 2792, 7016] })
javascriptDefaults.setCompilerOptions({ ...options, strict: false, allowJs: true, checkJs: false })
javascriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSuggestionDiagnostics: true })

const EXPRESS = `declare module 'express' {
  export interface Request<P = any, R = any, B = any, Q = any> {
    params: P; query: Q; body: B; method: string; url: string; originalUrl: string; path: string; ip: string
    headers: Record<string, string>; get(name: string): string | undefined; [k: string]: any
  }
  export interface Response {
    statusCode: number; headersSent: boolean; locals: Record<string, any>
    status(code: number): this; json(body?: any): this; send(body?: any): this; sendStatus(code: number): this
    set(name: string, value: string): this; get(name: string): string | undefined; end(): this
    redirect(url: string): void; redirect(status: number, url: string): void
    cookie(name: string, value: string, options?: any): this; on(event: string, fn: () => void): this
  }
  export type NextFunction = (err?: any) => void
  type Handler = ((req: Request, res: Response, next: NextFunction) => any) | ((err: any, req: Request, res: Response, next: NextFunction) => any)
  export interface Router {
    use(...h: (string | Handler | Router)[]): this
    get(path: string, ...h: Handler[]): this; post(path: string, ...h: Handler[]): this; put(path: string, ...h: Handler[]): this
    patch(path: string, ...h: Handler[]): this; delete(path: string, ...h: Handler[]): this; all(path: string, ...h: Handler[]): this
  }
  export interface Express extends Router { listen(port: number, cb?: () => void): any }
  function express(): Express
  namespace express { function json(): Handler; function urlencoded(o?: any): Handler; function Router(o?: any): Router }
  export default express
}
declare const process: { env: Record<string, string> }
declare function delay(ms: number): Promise<void>`
for (const d of [typescriptDefaults, javascriptDefaults])
  d.setExtraLibs([
    { content: reactTypes, filePath: 'file:///node_modules/@types/react/index.d.ts' },
    { content: reactGlobal, filePath: 'file:///node_modules/@types/react/global.d.ts' },
    { content: reactJsx, filePath: 'file:///node_modules/@types/react/jsx-runtime.d.ts' },
    { content: csstype, filePath: 'file:///node_modules/csstype/index.d.ts' },
    { content: EXPRESS, filePath: 'file:///node_modules/@types/lab.d.ts' },
  ])

type Pal = { bg: string; fg: string; dim: string; kw: string; str: string; num: string; type: string; line: string; sel: string; cursor?: string }
const theme = (name: string, base: 'vs' | 'vs-dark', p: Pal) =>
  monaco.editor.defineTheme(name, {
    base, inherit: true,
    rules: [
      { token: '', foreground: p.fg }, { token: 'comment', foreground: p.dim, fontStyle: 'italic' },
      { token: 'keyword', foreground: p.kw }, { token: 'string', foreground: p.str }, { token: 'regexp', foreground: p.num },
      { token: 'number', foreground: p.num }, { token: 'type', foreground: p.type }, { token: 'delimiter', foreground: p.fg },
      { token: 'tag', foreground: p.type }, { token: 'invalid', foreground: p.fg },
    ],
    colors: {
      'editor.background': '#' + p.bg, 'editor.foreground': '#' + p.fg, 'editorLineNumber.foreground': '#' + p.dim,
      'editorLineNumber.activeForeground': '#' + p.fg, 'editor.lineHighlightBackground': '#' + p.line, 'editor.lineHighlightBorder': '#00000000',
      'editor.selectionBackground': '#' + p.sel, 'editorCursor.foreground': '#' + (p.cursor ?? 'ff7a2f'), 'editorWidget.background': '#' + p.line,
      'scrollbar.shadow': '#00000000',
    },
  })
theme('hoian', 'vs-dark', { bg: '241712', fg: 'f3dfc8', dim: '8d6f5c', kw: 'ff8552', str: 'ffd27a', num: 'ff5d73', type: 'e7a3c8', line: '30201a', sel: '5c3022' })
theme('rung', 'vs-dark', { bg: '17211c', fg: 'd9e6da', dim: '688070', kw: '8fd694', str: 'e4d98a', num: 'f0a868', type: '86c9c0', line: '1f2c25', sel: '2f4d3c' })
theme('bien', 'vs-dark', { bg: '0f2029', fg: 'd8e8ee', dim: '5d7f8e', kw: 'ff8f7a', str: '8fe0c0', num: 'ffd28a', type: '7cc4ff', line: '16303c', sel: '1f4c5e' })

const mix = (a: string, b: string, k: number) =>
  [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
/** Màu code đã mua, hoặc màu lấy từ chủ đề của trang */
export function paintEditor(editorTheme: string, skin: string, mode: 'dark' | 'light') {
  if (editorTheme === 'default') {
    const v = skinColors(skin, mode, ['panel', 'raise', 'ink', 'mute', 'brand', 'kw', 'str', 'num', 'type'])
    const hex = (c: string) => c.slice(1)
    theme('trang', mode === 'dark' ? 'vs-dark' : 'vs', {
      bg: hex(v.panel), fg: hex(v.ink), dim: mix(v.mute, v.panel, 0.25), kw: hex(v.kw), str: hex(v.str), num: hex(v.num), type: hex(v.type),
      line: mix(v.panel, v.raise, 0.5), sel: mix(v.panel, v.brand, 0.25), cursor: hex(v.brand),
    })
  }
  monaco.editor.setTheme(editorTheme === 'default' ? 'trang' : editorTheme)
}

export const languageOf = (k: Kind) => (k === 'ts' || k === 'tsx' || k === 'express-ts' ? 'typescript' : k === 'python' || k === 'java' || k === 'yaml' || k === 'dockerfile' || k === 'shell' ? k : k === 'sql' ? 'pgsql' : k === 'nginx' ? 'nginx' : k === 'system' ? 'yaml' : 'javascript')
export const extOf: Record<Kind, string> = { js: 'js', dom: 'js', express: 'js', ts: 'ts', 'express-ts': 'ts', jsx: 'jsx', tsx: 'tsx', python: 'py', java: 'java', yaml: 'yaml', dockerfile: 'dockerfile', sql: 'sql', nginx: 'conf', shell: 'sh', system: 'yaml' }

monaco.languages.register({ id: 'nginx' })
monaco.languages.setMonarchTokensProvider('nginx', {
  tokenizer: {
    root: [
      [/#.*$/, 'comment'], [/"[^"]*"|'[^']*'/, 'string'], [/\$\w+/, 'type'], [/https?:\/\/[^\s;]+/, 'string'],
      [/(^\s*|[{;]\s*)([a-z_0-9]+)/, ['', 'keyword']], [/\b\d+\w?\b/, 'number'], [/[{};]/, 'delimiter'],
    ],
  },
})
monaco.languages.setLanguageConfiguration('nginx', { comments: { lineComment: '#' }, brackets: [['{', '}']], autoClosingPairs: [{ open: '{', close: '}' }, { open: '"', close: '"' }] })

let seq = 0
type Msg = string | { messageText: string; next?: Msg[] }
const flat = (m: Msg): string => (typeof m === 'string' ? m : [m.messageText, ...(m.next ?? []).map(flat)].join(' '))

/** Chấm kiểu: ghép code người học với phần @@types, rồi gán từng lỗi về đúng mục kiểm tra. */
export async function checkTypes(code: string, types: string): Promise<TestResult[]> {
  const uri = monaco.Uri.parse(`file:///cham-${++seq}.ts`)
  const model = monaco.editor.createModel(`${code}\n${types}\n${TYPE_PRELUDE}\nexport {}\n`, 'typescript', uri)
  try {
    const worker = await (await monaco.typescript.getTypeScriptWorker())(uri)
    const [syn, sem] = await Promise.all([
      worker.getSyntacticDiagnostics(uri.toString()), worker.getSemanticDiagnostics(uri.toString()),
    ])
    const errors = [...syn, ...sem]
      .filter((d) => d.category === 1)
      .map((d) => ({ line: model.getPositionAt(d.start ?? 0).lineNumber, text: flat(d.messageText as Msg) }))
    const userLines = code.split('\n').length
    const mine = errors.filter((e) => e.line <= userLines)
    const results: TestResult[] = [{
      name: 'Code không có lỗi kiểu', ok: !mine.length,
      message: mine.slice(0, 3).map((e) => `Dòng ${e.line}: ${e.text}`).join('\n') || undefined,
    }]
    let group: TestResult | null = null
    types.split('\n').forEach((line, i) => {
      const title = line.match(/^\/\/ (?!@)(.+)/)?.[1]
      if (title) results.push((group = { name: `Kiểu: ${title}`, ok: true }))
      if (group && errors.some((e) => e.line === userLines + 1 + i)) {
        group.ok = false
        group.message = 'Kiểu chưa khớp yêu cầu. Rê chuột lên tên biến hoặc type trong trình soạn thảo để xem TypeScript đang hiểu nó là gì.'
      }
    })
    return results
  } finally {
    model.dispose()
  }
}
export { monaco }
