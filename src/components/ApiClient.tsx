import { useState } from 'react'
import { Send } from 'lucide-react'
import type { ApiReply, WorkerRunner } from '../runner/client.ts'
import { statusText } from '../runner/express.ts'
import { highlight } from './Markdown.tsx'

/** Gửi request tới server vừa chạy, giống một Postman rút gọn. */
export default function ApiClient({ runner, ensure }: { runner: WorkerRunner; ensure: () => Promise<void> }) {
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('/')
  const [headers, setHeaders] = useState('')
  const [body, setBody] = useState('{\n  \n}')
  const [reply, setReply] = useState<ApiReply | null>(null)
  const [busy, setBusy] = useState(false)
  const hasBody = method !== 'GET' && method !== 'DELETE'

  const send = async () => {
    setBusy(true)
    try {
      await ask()
    } finally {
      setBusy(false)
    }
  }
  const ask = async () => {
    await ensure()
    const h = Object.fromEntries(headers.split('\n').filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
    setReply(await runner.request({ method, url: url.trim() || '/', headers: h, body: hasBody ? body : undefined }))
  }
  const field = 'w-full rounded-lg border border-line bg-bg px-3 py-2 font-mono text-[13px] outline-none focus:border-brand'
  const res = reply && 'res' in reply ? reply.res : null
  // Server có thể ghi Content-Type là JSON mà gửi về thứ không phải JSON
  let pretty = res?.text
  let json = false
  if (res?.text && /json/.test(res.headers['content-type'] ?? ''))
    try {
      pretty = JSON.stringify(JSON.parse(res.text), null, 2)
      json = true
    } catch { /* giữ nguyên chữ server gửi */ }

  return (
    <div className="grid gap-4 p-4 lg:grid-cols-2">
      <form className="grid content-start gap-2" onSubmit={(e) => { e.preventDefault(); void send() }}>
        <div className="flex gap-2">
          <select aria-label="Phương thức" className={`${field} !w-28 shrink-0 font-bold`} value={method} onChange={(e) => setMethod(e.target.value)}>
            {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m}>{m}</option>)}
          </select>
          <input aria-label="Đường dẫn" className={field} value={url} onChange={(e) => setUrl(e.target.value)} spellCheck={false} />
          <button className="btn btn-brand shrink-0" disabled={busy}><Send size={15} />Gửi</button>
        </div>
        <label className="text-sm text-mute">Header, mỗi dòng một cặp
          <textarea className={`${field} mt-1 text-ink`} rows={2} placeholder="Authorization: Bearer ..." value={headers} onChange={(e) => setHeaders(e.target.value)} spellCheck={false} />
        </label>
        {hasBody && (
          <label className="text-sm text-mute">Body dạng JSON
            <textarea className={`${field} mt-1 text-ink`} rows={4} value={body} onChange={(e) => setBody(e.target.value)} spellCheck={false} />
          </label>
        )}
      </form>
      <div className="min-w-0" aria-live="polite">
        {!reply && <p className="text-mute">Phản hồi của server hiện ở đây. Dữ liệu được giữ giữa các lần gửi, cho tới khi bạn bấm Chạy lại.</p>}
        {reply && 'error' in reply && <p className="text-hard">{reply.error}</p>}
        {res && (
          <>
            <p className="mb-2 flex flex-wrap items-center gap-3 text-sm">
              <b className={res.status < 300 ? 'text-ok' : res.status < 400 ? 'text-gem' : 'text-hard'}>{res.status} {statusText(res.status)}</b>
              <span className="text-mute">{Math.max(1, Math.round((reply as { ms: number }).ms))} ms</span>
              <span className="text-mute">{new Blob([res.text]).size} byte</span>
            </p>
            {pretty && <pre className="code max-h-72 overflow-auto rounded-lg bg-bg"><code dangerouslySetInnerHTML={{ __html: highlight(pretty, json ? 'json' : 'text') }} /></pre>}
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer text-mute">Header phản hồi</summary>
              <pre className="code">{Object.entries(res.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}</pre>
            </details>
          </>
        )}
      </div>
    </div>
  )
}
