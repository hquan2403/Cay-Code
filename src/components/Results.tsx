import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { ChevronRight, CircleCheck, CircleX, Lightbulb } from 'lucide-react'
import type { ExecResult, CodeError } from '../runner/exec.ts'
import type { LogLine } from '../runner/client.ts'
import type { Grid } from '../runner/sql.ts'
import { play } from '../lib/sound.ts'

export function ErrorBox({ error, onGoto }: { error: CodeError; onGoto?: (line: number) => void }) {
  return (
    <div role="alert" className="rounded-lg bg-hard/12 p-3.5">
      <pre className="whitespace-pre-wrap font-mono text-[13px] font-semibold text-hard">{error.message}</pre>
      {error.line && <button className="mt-1 text-sm font-semibold underline underline-offset-2" onClick={() => onGoto?.(error.line!)}>Tới dòng {error.line}</button>}
      {error.tip && <p className="mt-2 flex gap-2 text-sm"><Lightbulb size={17} className="mt-0.5 shrink-0 text-star" />{error.tip}</p>}
    </div>
  )
}

export function TestResults({ result, onGoto }: { result: ExecResult; onGoto: (line: number) => void }) {
  const { tests, error } = result
  const firstBad = tests.findIndex((t) => !t.ok)
  const [open, setOpen] = useState(firstBad)
  const ok = tests.filter((t) => t.ok).length
  useEffect(() => {
    if (error || firstBad >= 0) return play('fail')
    const ids = tests.map((_, i) => setTimeout(() => play('tick'), i * 90))
    return () => ids.forEach(clearTimeout)
  }, [tests, error, firstBad])

  if (error) return <div className="p-4"><h3 className="mb-3 text-lg font-bold text-hard">Code chưa chạy được</h3><ErrorBox error={error} onGoto={onGoto} /></div>
  const all = ok === tests.length
  return (
    <motion.div className="p-4" animate={all ? {} : { x: [0, -7, 7, -5, 5, 0] }} transition={{ duration: 0.4 }}>
      <h3 className={`mb-3 text-lg font-bold ${all ? 'text-ok' : 'text-hard'}`}>
        {all ? 'Đạt hết!' : 'Chưa đúng'} <span className="text-sm font-medium text-mute">{ok}/{tests.length} kiểm tra</span>
      </h3>
      <ul className="grid gap-1.5">
        {tests.map((t, i) => (
          <motion.li key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.09 }} className="overflow-hidden rounded-lg bg-bg">
            <button className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-medium" disabled={t.ok} aria-expanded={t.ok ? undefined : open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              {t.ok ? <CircleCheck size={18} className="shrink-0 text-ok" /> : <CircleX size={18} className="shrink-0 text-hard" />}
              <span className="flex-1">{t.name}</span>
              {!t.ok && <ChevronRight size={16} className={`text-mute transition-transform ${open === i ? 'rotate-90' : ''}`} />}
            </button>
            {!t.ok && open === i && (
              <div className="px-3 pb-3 pl-10 text-sm">
                {t.expected === undefined ? (
                  <pre className="whitespace-pre-wrap font-mono text-[13px] text-hard">{t.message}</pre>
                ) : (
                  <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
                    {t.expr && <><dt className="text-mute">Kiểm tra</dt><dd className="whitespace-pre-wrap font-mono text-[13px]">{t.expr}</dd></>}
                    <dt className="text-mute">Mong đợi</dt><dd className="whitespace-pre-wrap font-mono text-[13px] text-ok">{t.expected}</dd>
                    <dt className="text-mute">Nhận được</dt><dd className="whitespace-pre-wrap font-mono text-[13px] text-hard">{t.received}</dd>
                  </dl>
                )}
              </div>
            )}
          </motion.li>
        ))}
      </ul>
    </motion.div>
  )
}

const cell = (v: unknown) =>
  v === null ? <i className="text-mute">null</i> : typeof v === 'boolean' ? (v ? 'true' : 'false') : v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v)

/** Bảng dữ liệu: kết quả câu lệnh SQL và nội dung các bảng */
export function GridView({ grid, types, marks }: { grid: Grid; types?: string[]; marks?: string[] }) {
  return (
    <div className="my-1.5">
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="data w-full border-collapse font-mono text-[13px]">
          <thead className="bg-raise text-left">
            <tr>{grid.cols.map((c, i) => (
              <th key={i} className="whitespace-nowrap px-3 py-1.5 align-top font-semibold">
                {c}{types && <span className="block text-xs font-normal text-mute">{types[i]}{marks?.[i] && <span className="block text-brand">{marks[i]}</span>}</span>}
              </th>
            ))}</tr>
          </thead>
          <tbody>{grid.rows.map((r, i) => (
            <tr key={i} className="border-t border-line/70">{r.map((v, k) => <td key={k} className={`max-w-[48ch] whitespace-pre-wrap px-3 py-1 align-top ${typeof v === 'number' ? 'tabular-nums' : ''}`}>{cell(v)}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
      <p className="mt-1 px-1 text-[13px] text-mute">{grid.total} dòng{grid.rows.length < grid.total && `, đang hiện ${grid.rows.length} dòng đầu`}</p>
    </div>
  )
}

/** Terminal của máy giả lập: kết quả các lệnh đã chạy và một dòng để gõ tiếp */
export function TerminalView({ logs, error, onGoto, prompt, type }: { logs: LogLine[]; error?: CodeError; onGoto: (line: number) => void; prompt: string; type: (line: string) => void }) {
  const [line, setLine] = useState('')
  const [old, setOld] = useState<string[]>([])
  const [at, setAt] = useState(0)
  const end = useRef<HTMLFormElement>(null)
  // Chrome mới trả về Promise từ scrollIntoView, nên phải có ngoặc nhọn
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [logs])
  const cls = { log: '', info: 'font-semibold text-ok', warn: 'text-medium', error: 'text-hard' }
  return (
    <div className="min-h-full p-3 font-mono text-[13px]" onClick={() => !getSelection()?.toString() && end.current?.querySelector('input')?.focus({ preventScroll: true })}>
      {!logs.length && <p className="mb-2 font-sans text-mute">Gõ lệnh ở đây để thử, máy này là của riêng bạn. Bấm Chạy thì máy được dựng lại từ đầu rồi chạy cả file ở trên.</p>}
      {logs.map((l, i) => <pre key={i} className={`whitespace-pre-wrap leading-relaxed ${cls[l.level]}`}>{l.text || ' '}</pre>)}
      {error && <div className="my-3"><ErrorBox error={error} onGoto={onGoto} /></div>}
      <form ref={end} className="flex items-baseline gap-2" onSubmit={(e) => {
        e.preventDefault()
        if (line.trim()) setOld((o) => { setAt(o.length + 1); return [...o, line] })
        type(line.trim())
        setLine('')
      }}>
        <span className="shrink-0 font-semibold text-ok">{prompt}</span>
        <input className="min-w-0 flex-1 bg-transparent outline-none" aria-label="Gõ lệnh" value={line} onChange={(e) => setLine(e.target.value)} autoCapitalize="off" autoComplete="off" spellCheck={false} onKeyDown={(e) => {
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
          e.preventDefault()
          const n = Math.max(0, Math.min(old.length, at + (e.key === 'ArrowUp' ? -1 : 1)))
          setAt(n)
          setLine(old[n] ?? '')
        }} />
      </form>
    </div>
  )
}

export function ConsoleView({ logs, error, onGoto }: { logs: LogLine[]; error?: CodeError; onGoto: (line: number) => void }) {
  if (!logs.length && !error) return <p className="p-4 text-mute">Những gì code in ra hiện ở đây sau khi bấm Chạy.</p>
  const cls = { log: '', info: '', warn: 'text-medium', error: 'text-hard' }
  return (
    <div className="p-3" aria-live="polite">
      {logs.map((l, i) => l.grid ? <GridView key={i} grid={l.grid} /> : (
        <pre key={i} className={`whitespace-pre-wrap border-b border-line/60 px-1 py-1 font-mono text-[13px] ${cls[l.level]}`}>{l.text || ' '}</pre>
      ))}
      {error && <div className="mt-3"><ErrorBox error={error} onGoto={onGoto} /></div>}
    </div>
  )
}
