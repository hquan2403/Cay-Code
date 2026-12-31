import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Database, Eye, Globe, ListChecks, Keyboard, Loader, Minus, Play, Plus, RotateCcw, Send, Terminal } from 'lucide-react'
import { isConfig, type CodeLesson, type Kind } from '../lib/types.ts'
import { checkTypes, extOf } from '../lib/monaco.ts'
import { createRunner, ShellRunner, WorkerRunner, type CodeRunner, type LogLine } from '../runner/client.ts'
import type { TableInfo } from '../runner/sql.ts'
import { readBoard } from '../system/engine.ts'
import type { CodeError, ExecResult } from '../runner/exec.ts'
import { acceptedCode, useStore } from '../store.ts'
import Editor, { type EditorHandle } from './Editor.tsx'
import Preview, { type PreviewHandle } from './Preview.tsx'
import ApiClient from './ApiClient.tsx'
import Split from './Split.tsx'
import { ConsoleView, GridView, TerminalView, TestResults } from './Results.tsx'

const Builder = lazy(() => import('./system/Builder.tsx'))

type Tab = 'preview' | 'data' | 'api' | 'input' | 'tests' | 'console'
interface Props {
  id: string
  kind: Kind
  starter: string
  html?: string
  setup?: string
  lesson?: CodeLesson
  onResult?: (r: ExecResult, code: string) => void
  onReset?: () => void
}

/** Trình soạn thảo, nút Chạy và Nộp bài, khung kết quả. Dùng chung cho bài học và sandbox. */
export default function Lab({ id, kind, starter, html, setup = '', lesson, onResult, onReset }: Props) {
  const isPreview = kind === 'dom' || kind === 'jsx' || kind === 'tsx'
  const isApi = kind.startsWith('express')
  const hasInput = kind === 'python' || kind === 'java'
  const isShell = kind === 'shell'
  const isSystem = kind === 'system'
  const board = useMemo(() => (isSystem ? readBoard(setup) : null), [isSystem, setup])
  const [tables, setTables] = useState<TableInfo[] | null>(null)
  const [table, setTable] = useState('')
  const [prompt, setPrompt] = useState('')
  const [input, setInput] = useState(lesson?.input ?? '')
  const [status, setStatus] = useState('')
  const draft = useStore((s) => s.draft)
  const fontSize = useStore((s) => s.fontSize)
  const setStore = useStore((s) => s.set)
  // Dự án: viết tiếp trên code đã nộp đạt ở bước trước, chưa có thì dùng code mẫu
  const [carried] = useState(() => acceptedCode(lesson?.from))
  const base = carried ?? starter
  const [initial] = useState(() => useStore.getState().drafts[id] ?? base)
  const [note, setNote] = useState<'mine' | 'sample' | null>(() => (!lesson?.from || useStore.getState().drafts[id] ? null : carried ? 'mine' : 'sample'))
  const code = useRef(initial)
  const editor = useRef<EditorHandle>(null)
  const preview = useRef<PreviewHandle>(null)
  const [runner, setRunner] = useState<CodeRunner | null>(null)
  const [tab, setTab] = useState<Tab>(isPreview ? 'preview' : lesson ? 'tests' : 'console')
  const [logs, setLogs] = useState<LogLine[]>([])
  const [error, setError] = useState<CodeError>()
  const [result, setResult] = useState<{ n: number; r: ExecResult } | null>(null)
  const [busy, setBusy] = useState<'run' | 'submit' | null>(null)
  const served = useRef<string | null>(null)
  const timers = useRef({ save: 0, live: 0 })
  const lock = useRef(false)
  const touched = useRef(false)
  // Số thứ tự lần chạy: kết quả của lần cũ, hoặc về sau khi đã rời trang, thì bỏ đi
  const turn = useRef(0)

  useEffect(() => {
    if (isPreview) return
    const r = createRunner(kind)
    setRunner(r)
    if (r instanceof ShellRunner) void r.open(setup).then(setPrompt)
    // Cho xem trước các bảng của đề, khỏi phải bấm Chạy mới biết có gì
    if (kind === 'sql' && setup) void r.run({ code: 'select 1', kind, setup, onLog: () => {}, onTables: setTables })
    return () => r.dispose()
  }, [isPreview, kind, setup])

  // Bài Express có database: mở riêng một PostgreSQL để xem bảng, chỉ khi người học vào thẻ Dữ liệu
  const peek = isApi && !!setup && tab === 'data'
  useEffect(() => {
    if (!peek) return
    const r = createRunner('sql')
    void r.run({ code: 'select 1', kind: 'sql', setup, onLog: () => {}, onTables: setTables })
    return () => r.dispose()
  }, [peek, setup])

  const exec = async (tests?: string): Promise<ExecResult> => {
    const src = code.current
    setLogs([])
    setError(undefined)
    if (isPreview) return preview.current!.run({ code: src, tests, html, kind, server: acceptedCode(lesson?.serverFrom) || lesson?.server, testServer: tests && lesson?.server })
    served.current = src
    setStatus('')
    // Khi chấm thì dùng dữ liệu nhập của đề bài, không dùng dữ liệu người học đang thử
    const r = await runner!.run({ code: src, tests, kind, setup, onTables: setTables, input: tests ? lesson?.input : input, onStatus: setStatus, onLog: (l) => setLogs((x) => (x.length < 500 ? [...x, l] : x)) })
    if (runner instanceof ShellRunner) setPrompt(await runner.open(setup))
    return r
  }

  const run = async (quiet = false) => {
    if (lock.current || (!isPreview && !runner)) return
    if (!quiet) {
      setBusy('run')
      setTab(isPreview ? 'preview' : isApi && tab === 'api' ? 'api' : 'console')
    }
    const mine = ++turn.current
    const r = await exec()
    if (mine !== turn.current) return
    if (r.error) setError(r.error)
    if (!quiet && r.error && isApi) setTab('console')
    setBusy(null)
  }

  const submit = async () => {
    if (!lesson || lock.current || (!isPreview && !runner)) return
    lock.current = true
    clearTimeout(timers.current.live)
    setBusy('submit')
    const src = code.current
    const mine = ++turn.current
    let r: ExecResult
    try {
      r = await exec(lesson.tests)
      if (!r.error && lesson.types) r = { tests: [...r.tests, ...(await checkTypes(src, lesson.types))] }
    } catch (e) {
      r = { tests: [], error: { message: `Không chấm được: ${(e as Error).message}` } }
    }
    // Server đang chạy trong worker đã bị bài chấm thay đổi dữ liệu, lần gọi API tới sẽ khởi động lại
    served.current = null
    lock.current = false
    if (mine !== turn.current) return
    setBusy(null)
    setResult((x) => ({ n: (x?.n ?? 0) + 1, r }))
    setTab('tests')
    if (r.error) setError(r.error)
    onResult?.(r, src)
  }

  // Bài có giao diện: tự vẽ lại khi ngừng gõ
  useEffect(() => {
    const t = timers.current
    if (isPreview) t.live = window.setTimeout(() => void run(true), 200)
    return () => {
      clearTimeout(t.live)
      clearTimeout(t.save)
      turn.current++
      if (touched.current) draft(id, code.current === base ? null : code.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const change = (v: string) => {
    code.current = v
    touched.current = true
    setNote(null)
    const t = timers.current
    clearTimeout(t.save)
    t.save = window.setTimeout(() => draft(id, v === base ? null : v), 500)
    if (isPreview) {
      clearTimeout(t.live)
      t.live = window.setTimeout(() => void run(true), 700)
    }
  }
  const reset = () => {
    if (code.current !== base && !confirm('Xóa code của bạn và quay về code ban đầu?')) return
    editor.current?.setValue(base)
    draft(id, null)
    onReset?.()
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.defaultPrevented || document.querySelector('[role=dialog]')) return
      if (e.key === 'Enter' && lesson) { e.preventDefault(); void submit() }
      if (e.key === "'") { e.preventDefault(); void run() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const goto = (line: number) => editor.current?.goto(line)
  const tabs: [Tab, string, typeof Eye][] = [
    ...(isPreview ? [['preview', 'Xem trước', Eye] as [Tab, string, typeof Eye]] : []),
    ...(lesson ? [['tests', 'Kết quả', ListChecks] as [Tab, string, typeof Eye]] : []),
    ['console', isShell ? 'Terminal' : 'Console', Terminal],
    ...(kind === 'sql' || (isApi && setup) ? [['data', 'Dữ liệu', Database] as [Tab, string, typeof Eye]] : []),
    ...(hasInput ? [['input', 'Đầu vào', Keyboard] as [Tab, string, typeof Eye]] : []),
    ...(isApi ? [['api', 'API', Globe] as [Tab, string, typeof Eye]] : []),
  ]
  const shownTable = tables?.find((t) => t.name === table) ?? tables?.[0]
  const tool = 'grid size-8 place-items-center rounded-md text-mute hover:bg-raise hover:text-ink'

  const top = (
    <section className="panel flex h-full flex-col overflow-hidden max-md:h-[60vh]" aria-label="Trình soạn thảo">
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-line pl-4 pr-2">
        <span className="mr-auto truncate font-mono text-[13px] text-mute">{lesson?.file || (kind === 'dockerfile' ? 'Dockerfile' : isSystem ? 'Sơ đồ' : `${isApi ? 'server' : isPreview && kind !== 'dom' ? 'App' : kind === 'sql' ? 'truy-van' : kind === 'nginx' ? 'nginx' : isShell ? 'lenh' : kind === 'java' ? 'Main' : 'main'}.${extOf[kind]}`)}</span>
        {!isSystem && <>
          <button className={`${tool} max-lg:hidden`} aria-label="Chữ nhỏ hơn" onClick={() => setStore({ fontSize: Math.max(11, fontSize - 1) })}><Minus size={15} /></button>
          <button className={`${tool} max-lg:hidden`} aria-label="Chữ to hơn" onClick={() => setStore({ fontSize: Math.min(22, fontSize + 1) })}><Plus size={15} /></button>
        </>}
        <button className={tool} aria-label="Viết lại từ đầu" title="Viết lại từ đầu" onClick={reset}><RotateCcw size={16} /></button>
        <button className="btn btn-quiet ml-1 !min-h-8" onClick={() => void run()} disabled={!!busy} title="Ctrl + '">
          {busy === 'run' ? <Loader size={15} className="animate-spin" /> : <Play size={14} className="fill-current" />}{isConfig(kind) ? 'Đọc thử' : isSystem ? 'Chạy hết' : 'Chạy'}
        </button>
        {lesson && (
          <button className="btn !min-h-8 bg-ok text-white dark:text-[#04210e] hover:brightness-110" onClick={() => void submit()} disabled={!!busy} title="Ctrl + Enter">
            {busy === 'submit' ? <Loader size={15} className="animate-spin" /> : <Send size={14} />}Nộp bài
          </button>
        )}
      </div>
      {note && (
        <p className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-brand/10 px-4 py-2 text-sm">
          {note === 'mine' ? 'Đây là code bạn đã nộp ở bước trước. Viết tiếp nhé.' : 'Bạn chưa nộp bước trước nên đây là code mẫu của bước đó.'}
          {note === 'mine' && <button className="font-semibold underline underline-offset-2" onClick={() => editor.current?.setValue(starter)}>Dùng code mẫu</button>}
        </p>
      )}
      <div className="min-h-0 flex-1">
        {board ? <Suspense fallback={<p className="p-4 text-mute">Đang mở sơ đồ...</p>}><Builder ref={editor} value={initial} board={board} onChange={change} /></Suspense> : <Editor ref={editor} id={id} kind={kind} value={initial} onChange={change} onRun={() => void run()} onSubmit={lesson && (() => void submit())} errorLine={error?.line} />}
      </div>
    </section>
  )
  const bottom = (
    <section className="panel flex h-full flex-col overflow-hidden max-md:min-h-[420px]" aria-label="Kết quả">
      <div className="flex h-10 shrink-0 items-stretch border-b border-line px-2" role="tablist">
        {tabs.map(([t, label, Icon]) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative flex items-center gap-1.5 px-3 text-sm font-medium ${tab === t ? 'text-ink' : 'text-mute hover:text-ink'}`}>
            <Icon size={15} />{label}
            {t === 'console' && (error || logs.length > 0) && tab !== 'console' && <span className={`size-1.5 rounded-full ${error ? 'bg-hard' : 'bg-gem'}`} />}
            {tab === t && <motion.span layoutId={`tab-${id}`} className="absolute inset-x-3 bottom-0 h-0.5 bg-brand" />}
          </button>
        ))}
      </div>
      <div className="relative min-h-0 flex-1 overflow-y-auto">
        {isPreview && (
          <div className={`absolute inset-0 ${tab === 'preview' ? '' : 'invisible'}`}>
            <Preview ref={preview} onLog={(l) => setLogs((x) => [...x.slice(-400), l])} onRuntimeError={setError} onStealFocus={() => editor.current?.focus()} />
            {error && tab === 'preview' && <div className="absolute inset-x-3 bottom-3 rounded-lg bg-panel shadow-xl"><ConsoleView logs={[]} error={error} onGoto={goto} /></div>}
          </div>
        )}
        {tab === 'input' && (
          <label className="flex h-full flex-col gap-2 p-4 text-sm text-mute">
            {kind === 'python' ? 'Mỗi lần input() đọc một dòng ở đây.' : 'Scanner đọc dữ liệu ở đây.'}
            <textarea className="min-h-24 flex-1 resize-none rounded-lg border border-line bg-bg p-3 font-mono text-[13px] text-ink outline-none focus:border-brand" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
          </label>
        )}
        {tab === 'console' && busy && status && !logs.length ? <p className="flex items-center gap-2 p-4 text-mute"><Loader size={16} className="animate-spin" />{status} Lần đầu có thể mất vài giây.</p> : tab === 'console' && (isShell && prompt ? (
          <TerminalView logs={logs} error={error} onGoto={goto} prompt={prompt} type={(line) => {
            if (line === 'clear') return setLogs([])
            setPrompt((runner as ShellRunner).type(line, (l) => setLogs((x) => [...x.slice(-500), l])))
          }} />
        ) : <ConsoleView logs={logs} error={error} onGoto={goto} />)}
        {tab === 'data' && (!tables ? <p className="flex items-center gap-2 p-4 text-mute"><Loader size={16} className="animate-spin" />Đang mở PostgreSQL...</p> : !tables.length ? <p className="p-4 text-mute">Chưa có bảng nào. Chạy lệnh create table rồi xem lại ở đây.</p> : (
          <div className="p-3">
            {isApi && <p className="mb-3 text-sm text-mute">Dữ liệu lúc server vừa bật. Mỗi lần bấm Chạy hoặc Nộp bài thì database trở về đúng như thế này.</p>}
            <div className="mb-2 flex flex-wrap gap-1.5">{tables.map((t) => <button key={t.name} aria-pressed={(shownTable?.name) === t.name} className={`btn !min-h-8 font-mono !text-[13px] ${shownTable?.name === t.name ? 'btn-brand' : 'btn-quiet'}`} onClick={() => setTable(t.name)}>{t.name}</button>)}</div>
            {shownTable && <GridView grid={shownTable} types={shownTable.types} marks={shownTable.marks} />}
          </div>
        ))}
        {tab === 'tests' && (result ? <TestResults key={result.n} result={result.r} onGoto={goto} /> : (
          <p className="p-4 text-mute">{isConfig(kind) ? <>Bấm <b className="text-ink">Đọc thử</b> để xem máy hiểu file này ra sao,</> : isSystem ? <>Bấm một request dưới sơ đồ để xem nó đi qua đâu,</> : <>Bấm <b className="text-ink">Chạy</b> để xem code in ra gì,</>} {isShell && <>gõ thử từng lệnh ở thẻ <b className="text-ink">Terminal</b>, </>}bấm <b className="text-ink">Nộp bài</b> để chấm. Phím tắt: Ctrl + ' và Ctrl + Enter.</p>
        ))}
        {isApi && runner instanceof WorkerRunner && <div className={tab === 'api' ? '' : 'hidden'}><ApiClient runner={runner} ensure={async () => { if (served.current === null) await run(true) }} /></div>}
      </div>
    </section>
  )
  return <Split key={isSystem ? 'so' : 'code'} id={isSystem ? 'lab-so' : 'lab'} dir="col" a={top} b={bottom} initial={isSystem ? 0.74 : 0.58} />
}
