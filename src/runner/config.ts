import { parseAllDocuments } from 'yaml'
import type { Kind } from '../lib/types.ts'
import { report, systemGlobals } from '../system/engine.ts'
import { readNginx, showNginx } from './linux/index.ts'

/** Đọc file cấu hình của người học thành object để bài chấm kiểm tra. Sai cú pháp thì ném lỗi có kèm số dòng. */
export function readConfig(kind: Kind, source: string, setup = ''): Record<string, unknown> {
  if (kind === 'nginx') return readNginx(source, setup)
  if (kind === 'system') return systemGlobals(source, setup)
  if (kind === 'dockerfile') return { docker: readDockerfile(source) }
  const docs = readYaml(source)
  return { config: docs[0], docs }
}

/** Những gì hiện ra ở Console khi bấm Đọc thử */
export function showConfig(read: Record<string, unknown>): string {
  if (read.docker) {
    const { stages } = read.docker as Dockerfile
    return stages.map((s, i) => [
      `Stage ${i + 1}${s.name ? ` "${s.name}"` : ''}, từ image ${s.image}`,
      ...s.steps.map((x) => `  dòng ${String(x.line).padStart(2)}  ${x.cmd.padEnd(11)} ${x.args}`),
    ].join('\n')).join('\n\n')
  }
  if (read.nginx) return showNginx(read.nginx as Parameters<typeof showNginx>[0])
  if (read.so) {
    const { so } = read as ReturnType<typeof systemGlobals>
    return report(so, so.board)
  }
  const docs = read.docs as unknown[]
  return docs.map((d, i) => `${docs.length > 1 ? `Tài liệu ${i + 1}: ` : ''}${JSON.stringify(d, null, 2)}`).join('\n\n')
}

const fail = (line: number, message: string): never => {
  const e = new SyntaxError(message) as SyntaxError & { line: number }
  e.line = line
  throw e
}

const YAML_ERRORS: [RegExp, string][] = [
  [/tab/i, 'YAML không nhận phím Tab để thụt dòng. Dùng dấu cách.'],
  [/must be unique/i, 'Khóa này bị viết hai lần trong cùng một object.'],
  [/indent|same column|start at/i, 'Thụt dòng chưa đều. Các khóa cùng cấp phải thẳng cột với nhau.'],
  [/implicit key|nested mapping/i, 'Dòng này không đọc được thành cặp khóa: giá trị. Kiểm tra dấu hai chấm, dấu cách sau nó và cách thụt dòng.'],
  [/missing closing|unterminated/i, 'Thiếu dấu đóng nháy hoặc đóng ngoặc.'],
]

function readYaml(source: string): unknown[] {
  const docs = parseAllDocuments(source)
  if (!('length' in docs)) return [null]
  return docs.map((d) => {
    const e = d.errors[0]
    if (e) fail(e.linePos?.[0].line ?? 1, YAML_ERRORS.find(([re]) => re.test(e.message))?.[1] ?? e.message.split('\n')[0])
    return d.toJS()
  })
}

interface Step {
  cmd: string
  args: string
  line: number
  /** Các cờ như --from=build */
  flags: Record<string, string>
  /** Phần còn lại sau khi bỏ cờ, tách theo dấu cách */
  words: string[]
  /** Có khi viết dạng mảng JSON: CMD ["node", "server.js"] */
  exec?: string[]
}
interface Stage {
  image: string
  name: string
  steps: Step[]
  all: (cmd: string) => Step[]
  one: (cmd: string) => Step | undefined
}
interface Dockerfile {
  stages: Stage[]
  last: Stage
  stage: (name: string) => Stage | undefined
}

const KNOWN = ['FROM', 'RUN', 'CMD', 'LABEL', 'EXPOSE', 'ENV', 'ADD', 'COPY', 'ENTRYPOINT', 'VOLUME', 'USER', 'WORKDIR', 'ARG', 'ONBUILD', 'STOPSIGNAL', 'HEALTHCHECK', 'SHELL']

export function readDockerfile(source: string): Dockerfile {
  const stages: Stage[] = []
  const lines = source.replace(/\r/g, '').split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim() || /^\s*#/.test(lines[i])) continue
    const line = i + 1
    let text = lines[i].trim()
    while (text.endsWith('\\') && i + 1 < lines.length) {
      const more = lines[++i].trim()
      if (!more.startsWith('#')) text = text.slice(0, -1).trimEnd() + ' ' + more
    }
    const [, word, rest] = text.match(/^(\S+)\s*(.*)$/)!
    const cmd = word.toUpperCase()
    if (!KNOWN.includes(cmd)) fail(line, `Docker không có lệnh ${word}. Mỗi dòng phải bắt đầu bằng một lệnh như FROM, COPY, RUN.`)
    if (!rest) fail(line, `Lệnh ${cmd} cần có phần đi sau.`)
    const flags: Record<string, string> = {}
    let body = rest
    for (let m; (m = body.match(/^--([\w-]+)(?:=(\S+))?\s*/)); body = body.slice(m[0].length)) flags[m[1]] = m[2] ?? 'true'
    const step: Step = { cmd, args: rest, line, flags, words: body.split(/\s+/).filter(Boolean) }
    const json = body.replace(/^CMD\s+/i, '')
    if (json.startsWith('[') && cmd !== 'RUN') {
      try {
        step.exec = JSON.parse(json)
      } catch {
        fail(line, 'Dạng mảng của Docker là JSON: phải dùng nháy kép và ngăn cách bằng dấu phẩy, ví dụ ["node", "server.js"].')
      }
    }
    if (cmd === 'FROM') {
      const as = step.words.findIndex((w) => w.toLowerCase() === 'as')
      const steps: Step[] = []
      stages.push({
        image: step.words[0], name: as > 0 ? (step.words[as + 1] ?? '') : '', steps,
        all: (c) => steps.filter((s) => s.cmd === c), one: (c) => steps.findLast((s) => s.cmd === c),
      })
      continue
    }
    if (!stages.length) {
      if (cmd === 'ARG') continue
      fail(line, 'Lệnh đầu tiên phải là FROM, để Docker biết bắt đầu từ image nào.')
    }
    if (cmd === 'COPY' || cmd === 'ADD') {
      const parts = step.exec ?? step.words
      if (parts.length < 2) fail(line, `${cmd} cần ít nhất hai phần: nguồn và đích.`)
      if (parts.length > 2 && !/[/.]$/.test(parts.at(-1)!)) fail(line, `${cmd} nhiều file thì đích phải là thư mục và kết thúc bằng dấu /.`)
      const from = flags.from
      if (from && !/[/:]/.test(from) && !stages.slice(0, -1).some((s, n) => s.name === from || String(n) === from)) fail(line, `Không có stage nào tên "${from}" ở phía trên.`)
    }
    stages.at(-1)!.steps.push(step)
  }
  if (!stages.length) fail(1, 'Dockerfile đang trống. Bắt đầu bằng lệnh FROM.')
  return { stages, last: stages.at(-1)!, stage: (name) => stages.find((s) => s.name === name) }
}
