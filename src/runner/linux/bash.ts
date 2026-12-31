/** Phần bash vừa đủ dùng: ống dẫn, chuyển hướng, heredoc, biến, $(...), if, for, && và || */
export type Part = { text: string; quoted: boolean } | { var: string; quoted: boolean } | { cmd: Script; quoted: boolean }
export type Word = Part[]
export interface Redirect { op: '>' | '>>' | '<' | '2>' | '&>' | '2>&1' | '>&2' | '<<<'; to: Word }
export type Node =
  | { type: 'simple'; assign: [string, Word][]; words: Word[]; redirects: Redirect[]; heredoc?: Word; background?: boolean }
  | { type: 'pipe'; parts: Node[]; not: boolean }
  | { type: 'and' | 'or'; a: Node; b: Node }
  | { type: 'if'; cases: { when: Script; then: Script }[]; otherwise?: Script }
  | { type: 'for'; name: string; list: Word[]; body: Script }
  | { type: 'group'; body: Script; sub: boolean; redirects: Redirect[] }
export interface Statement { node: Node; source: string; line: number }
export type Script = Statement[]

export class ShellSyntaxError extends Error {
  line: number
  constructor(message: string, line: number) {
    super(message)
    this.line = line
  }
}

type Token = { op: string; at: number; end: number } | { word: Word; raw: string; at: number; end: number; heredoc?: Word }
const isOp = (t: Token | undefined, ...ops: string[]): t is Extract<Token, { op: string }> => !!t && 'op' in t && ops.includes(t.op)

export function parseBash(src: string): Script {
  const lineAt = (i: number) => src.slice(0, i).split('\n').length
  const fail = (message: string, at: number): never => {
    throw new ShellSyntaxError(message, lineAt(at))
  }
  const tokens: Token[] = []
  let i = 0
  let waiting: { token: { heredoc?: Word }; end: string; raw: boolean; strip: boolean }[] = []

  /** Đọc phần đứng sau dấu $ */
  const dollar = (quoted: boolean): Part => {
    if (src[i + 1] === '(') {
      let depth = 1
      const from = (i += 2)
      while (i < src.length && depth) {
        if (src[i] === "'") { i++; while (i < src.length && src[i] !== "'") i++ }
        if (src[i] === '(') depth++
        if (src[i] === ')') depth--
        i++
      }
      if (depth) fail('Thiếu dấu ) để đóng $(', from)
      return { cmd: parseBash(src.slice(from, i - 1)), quoted }
    }
    const m = src.slice(i).match(/^\$(?:\{([^}]+)\}|(\w+|[?$!@#*]))/)
    if (!m) { i++; return { text: '$', quoted } }
    i += m[0].length
    return { var: m[1] ?? m[2], quoted }
  }
  const expand = (text: string): Word => {
    const save = [src, i] as const
    const out: Word = []
    let t = ''
    src = text
    i = 0
    while (i < src.length) {
      if (src[i] === '\\' && /[$`\\]/.test(src[i + 1] ?? '')) { t += src[i + 1]; i += 2 }
      else if (src[i] === '$') { if (t) out.push({ text: t, quoted: true }); t = ''; out.push(dollar(true)) }
      else t += src[i++]
    }
    if (t || !out.length) out.push({ text: t, quoted: true })
    ;[src, i] = save
    return out
  }

  while (i < src.length) {
    const c = src[i]
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue }
    if (c === '\\' && src[i + 1] === '\n') { i += 2; continue }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (c === '\n') {
      tokens.push({ op: '\n', at: i, end: ++i })
      for (const w of waiting) {
        const lines: string[] = []
        for (;;) {
          if (i >= src.length) fail(`Heredoc chưa đóng. Cần một dòng chỉ có chữ ${w.end} ở cuối.`, src.length)
          const nl = src.indexOf('\n', i)
          const stop = nl < 0 ? src.length : nl
          let line = src.slice(i, stop).replace(/\r$/, '')
          i = Math.min(src.length, stop + 1)
          if (w.strip) line = line.replace(/^\t+/, '')
          if (line === w.end) break
          lines.push(line)
          if (nl < 0) fail(`Heredoc chưa đóng. Cần một dòng chỉ có chữ ${w.end} ở cuối.`, src.length)
        }
        const text = lines.length ? lines.join('\n') + '\n' : ''
        w.token.heredoc = w.raw ? [{ text, quoted: true }] : expand(text)
      }
      waiting = []
      continue
    }
    const op = src.slice(i).match(/^(&&|\|\||;;|2>&1|&>|>&2|1>&2|2>|<<<|<<-?|>>|[;&|()<>]|1>)/)?.[0]
    if (op) {
      const at = i
      i += op.length
      if (op === '<<' || op === '<<-') {
        const m = src.slice(i).match(/^\s*(['"]?)(\w+)\1/)
        if (!m) fail('Sau << phải là một từ đánh dấu, ví dụ EOF', at)
        i += m![0].length
        const token: Token = { op: '<<', at, end: i }
        tokens.push(token)
        waiting.push({ token: token as { heredoc?: Word }, end: m![2], raw: !!m![1], strip: op === '<<-' })
      } else tokens.push({ op: op === '1>' ? '>' : op === '1>&2' ? '>&2' : op, at, end: i })
      continue
    }
    const at = i
    const word: Word = []
    let t = ''
    const flush = () => { if (t) word.push({ text: t, quoted: false }); t = '' }
    while (i < src.length && !/[\s;&|()<>]/.test(src[i])) {
      const ch = src[i]
      if (ch === "'") {
        const end = src.indexOf("'", i + 1)
        if (end < 0) fail("Thiếu dấu nháy đơn để đóng chuỗi", i)
        flush()
        word.push({ text: src.slice(i + 1, end), quoted: true })
        i = end + 1
      } else if (ch === '"') {
        flush()
        i++
        let s = ''
        const start = i
        let any = false
        while (src[i] !== '"') {
          if (i >= src.length) fail('Thiếu dấu nháy kép để đóng chuỗi', start - 1)
          if (src[i] === '\\' && /["$`\\\n]/.test(src[i + 1])) { if (src[i + 1] !== '\n') s += src[i + 1]; i += 2 }
          else if (src[i] === '$') { if (s) word.push({ text: s, quoted: true }); s = ''; any = true; word.push(dollar(true)) }
          else s += src[i++]
        }
        i++
        if (s || !any) word.push({ text: s, quoted: true })
      } else if (ch === '\\') { t += src[i + 1] === '\n' ? '' : (src[i + 1] ?? ''); i += 2 }
      else if (ch === '$') { flush(); word.push(dollar(false)) }
      else { t += ch; i++ }
    }
    flush()
    tokens.push({ word, raw: src.slice(at, i), at, end: i })
  }
  if (waiting.length) fail(`Heredoc chưa đóng. Cần một dòng chỉ có chữ ${waiting[0].end} ở cuối.`, src.length)

  let p = 0
  const raw = (t: Token | undefined) => (t && 'raw' in t ? t.raw : undefined)
  const skip = () => { while (isOp(tokens[p], '\n', ';')) p++ }
  const expectWord = (w: string) => {
    if (raw(tokens[p]) !== w) fail(`Thiếu "${w}"`, tokens[p]?.at ?? src.length)
    p++
  }
  const script = (...stops: string[]): Script => {
    const out: Script = []
    for (skip(); p < tokens.length; skip()) {
      const t = tokens[p]
      if (stops.includes(raw(t) ?? '') || (isOp(t, ')') && stops.includes(')'))) return out
      const from = t.at
      const node = list()
      if (isOp(tokens[p], '&')) { p++; if (node.type === 'pipe' && node.parts[0].type === 'simple') node.parts[0].background = true }
      out.push({ node, source: src.slice(from, tokens[p - 1].end), line: lineAt(from) })
      if (tokens[p] && !isOp(tokens[p], '\n', ';') && !stops.includes(raw(tokens[p]) ?? '') && !(isOp(tokens[p], ')') && stops.includes(')')) && !isOp(tokens[p - 1], '&')) fail(`Không hiểu "${raw(tokens[p]) ?? (tokens[p] as { op: string }).op}" ở đây`, tokens[p].at)
    }
    if (stops.length) fail(`Thiếu "${stops.at(-1)}" ở cuối`, src.length)
    return out
  }
  const list = (): Node => {
    let a = pipe()
    while (isOp(tokens[p], '&&', '||')) {
      const type = (tokens[p++] as { op: string }).op === '&&' ? 'and' : 'or'
      while (isOp(tokens[p], '\n')) p++
      a = { type, a, b: pipe() }
    }
    return a
  }
  const pipe = (): Node => {
    const not = raw(tokens[p]) === '!'
    if (not) p++
    const parts = [command()]
    while (isOp(tokens[p], '|')) {
      p++
      while (isOp(tokens[p], '\n')) p++
      parts.push(command())
    }
    return { type: 'pipe', parts, not }
  }
  const redirects = (into: Redirect[], onDoc?: (w: Word) => void) => {
    const t = tokens[p]
    if (isOp(t, '<<')) { onDoc?.((t as { heredoc?: Word }).heredoc!); p++; return true }
    if (isOp(t, '2>&1', '>&2')) { into.push({ op: t.op as '2>&1', to: [] }); p++; return true }
    if (isOp(t, '>', '>>', '<', '2>', '&>', '<<<')) {
      const to = tokens[++p]
      if (!to || !('word' in to)) fail(`Sau ${t.op} phải là tên file`, t.at)
      into.push({ op: t.op as '>', to: (to as { word: Word }).word })
      p++
      return true
    }
    return false
  }
  const command = (): Node => {
    const t = tokens[p]
    if (!t || isOp(t, '\n', ';', '|', '&&', '||', ')', '&')) fail(`Thiếu lệnh${t && 'op' in t && t.op !== '\n' ? ` trước "${t.op}"` : ''}`, t?.at ?? src.length)
    const w = raw(t)
    if (isOp(t, '(') || w === '{') {
      p++
      const body = script(w === '{' ? '}' : ')')
      p++
      const r: Redirect[] = []
      while (redirects(r));
      return { type: 'group', body, sub: w !== '{', redirects: r }
    }
    if (w === 'if') {
      const cases: { when: Script; then: Script }[] = []
      let otherwise: Script | undefined
      do {
        p++
        const when = script('then')
        expectWord('then')
        cases.push({ when, then: script('elif', 'else', 'fi') })
      } while (raw(tokens[p]) === 'elif')
      if (raw(tokens[p]) === 'else') { p++; otherwise = script('fi') }
      expectWord('fi')
      return { type: 'if', cases, otherwise }
    }
    if (w === 'for') {
      const name = raw(tokens[++p])!
      p++
      expectWord('in')
      const items: Word[] = []
      while (tokens[p] && 'word' in tokens[p]) items.push((tokens[p++] as { word: Word }).word)
      skip()
      expectWord('do')
      const body = script('done')
      expectWord('done')
      return { type: 'for', name, list: items, body }
    }
    if (w === 'while' || w === 'function' || w === 'case') fail(`Máy giả lập chưa hiểu "${w}"`, t.at)
    const cmd: Extract<Node, { type: 'simple' }> = { type: 'simple', assign: [], words: [], redirects: [] }
    while (tokens[p]) {
      if (redirects(cmd.redirects, (d) => (cmd.heredoc = d))) continue
      const x = tokens[p]
      if (!('word' in x)) break
      const m = !cmd.words.length && x.raw.match(/^([A-Za-z_]\w*)=/)
      if (m) {
        const [first, ...rest] = x.word
        const head = 'text' in first ? first.text.slice(m[0].length) : ''
        cmd.assign.push([m[1], [...(head ? [{ text: head, quoted: false }] : []), ...rest]])
      } else cmd.words.push(x.word)
      p++
    }
    return cmd
  }
  return script()
}
