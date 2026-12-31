import { useMemo, useState } from 'react'
import { marked } from 'marked'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import java from 'highlight.js/lib/languages/java'
import python from 'highlight.js/lib/languages/python'
import json from 'highlight.js/lib/languages/json'
import yaml from 'highlight.js/lib/languages/yaml'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import bash from 'highlight.js/lib/languages/bash'
import sql from 'highlight.js/lib/languages/sql'
import nginx from 'highlight.js/lib/languages/nginx'
import ini from 'highlight.js/lib/languages/ini'
import { Play } from 'lucide-react'
import { GridView } from './Results.tsx'
import { createRunner, type CodeRunner, type LogLine } from '../runner/client.ts'
import type { Kind } from '../lib/types.ts'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('json', json)
hljs.registerLanguage('python', python)
hljs.registerLanguage('java', java)
hljs.registerLanguage('yaml', yaml)
hljs.registerLanguage('dockerfile', dockerfile)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('nginx', nginx)
hljs.registerLanguage('ini', ini)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
export const highlight = (code: string, lang = 'js') => {
  const name = { js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', html: 'xml', json: 'json', python: 'python', py: 'python', java: 'java', yaml: 'yaml', dockerfile: 'dockerfile', sh: 'bash', conf: 'nginx', bash: 'bash', shell: 'bash', sql: 'sql', nginx: 'nginx', ini: 'ini' }[lang]
  return name ? hljs.highlight(code, { language: name }).value : esc(code)
}

/** Mỗi ngôn ngữ một bộ chạy, dùng chung cho mọi ví dụ */
const runners: Partial<Record<Kind, CodeRunner>> = {}

export function CodeBlock({ code, info = 'js' }: { code: string; info?: string }) {
  const [lang, run] = info.split(' ')
  const [out, setOut] = useState<LogLine[] | null>(null)
  const start = async () => {
    const lines: LogLine[] = []
    setOut([])
    const kind = lang as Kind
    const runner = (runners[kind] ??= createRunner(kind))
    const push = (l: LogLine) => {
      lines.push(l)
      setOut([...lines])
    }
    const r = await runner.run({ code, kind, onLog: push })
    if (r.error) push({ level: 'error', text: r.error.message })
  }
  return (
    <div className="mb-4 overflow-hidden rounded-lg border border-line bg-bg">
      <pre className="code"><code dangerouslySetInnerHTML={{ __html: highlight(code, lang) }} /></pre>
      {run && (
        <div className="border-t border-line">
          <button className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm font-semibold text-ok hover:bg-raise" onClick={start}>
            <Play size={14} className="fill-current" />{out ? 'Chạy lại' : 'Chạy thử ví dụ'}
          </button>
          {out && out.length > 0 && (
            <pre className="code border-t border-line" aria-live="polite">
              {out.map((l, i) => l.grid ? <GridView key={i} grid={l.grid} /> : <div key={i} className={l.level === 'error' ? 'text-hard' : ''}>{l.text || ' '}</div>)}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}

export default function Markdown({ text }: { text: string }) {
  const parts = useMemo(() => marked.lexer(text).map((t) => (t.type === 'code' ? { code: t.text as string, info: t.lang as string } : { html: marked.parser([t]) })), [text])
  return (
    <div className="prose">
      {parts.map((p, i) =>
        p.html === undefined ? <CodeBlock key={i} code={p.code!} info={p.info} /> : <div key={i} dangerouslySetInnerHTML={{ __html: p.html }} />,
      )}
    </div>
  )
}
