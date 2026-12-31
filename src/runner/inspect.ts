/** In giá trị ra chuỗi theo kiểu console của Node.js. */
export function inspect(v: unknown, depth = 0, seen: unknown[] = [], top = false): string {
  if (typeof v === 'string') return top ? v : quote(v)
  if (typeof v === 'bigint') return `${v}n`
  if (typeof v === 'symbol') return v.toString()
  if (Object.is(v, -0)) return '-0'
  if (typeof v === 'function') {
    const isClass = /^class\b/.test(Function.prototype.toString.call(v))
    return isClass ? `[class ${v.name || '(anonymous)'}]` : `[Function: ${v.name || '(anonymous)'}]`
  }
  if (v === null || typeof v !== 'object') return String(v)
  if (seen.includes(v)) return '[Circular]'
  if (v instanceof Error) {
    const extra = Object.keys(v).filter((k) => k !== 'stack')
    return `${v.name}: ${v.message}` + (extra.length ? ' ' + braces(extra.map((k) => `${k}: ${inspect((v as never)[k], depth + 1, [...seen, v])}`), depth) : '')
  }
  if (v instanceof Date) return isNaN(+v) ? 'Invalid Date' : v.toISOString()
  if (v instanceof RegExp) return String(v)
  if (v instanceof Promise) return 'Promise { … }'
  if (typeof Node !== 'undefined' && v instanceof Node) return v instanceof Element ? v.outerHTML.slice(0, 200) : String(v)
  if (depth > 4) return Array.isArray(v) ? '[Array]' : '[Object]'
  const s = [...seen, v]
  const go = (x: unknown) => inspect(x, depth + 1, s)
  if (Array.isArray(v)) {
    const items = Array.from({ length: Math.min(v.length, 100) }, (_, i) => (i in v ? go(v[i]) : '<trống>'))
    if (v.length > 100) items.push(`… còn ${v.length - 100} phần tử`)
    return braces(items, depth, '[', ']')
  }
  if (v instanceof Map) return `Map(${v.size}) ` + braces([...v].map(([k, x]) => `${go(k)} => ${go(x)}`), depth)
  if (v instanceof Set) return `Set(${v.size}) ` + braces([...v].map(go), depth)
  const proto = Object.getPrototypeOf(v)
  const name = proto && proto !== Object.prototype ? proto.constructor?.name : ''
  const entries = Reflect.ownKeys(v)
    .filter((k) => Object.prototype.propertyIsEnumerable.call(v, k))
    .map((k) => {
      const label = typeof k === 'symbol' ? `[${k.toString()}]` : /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(k) ? k : quote(k)
      const d = Object.getOwnPropertyDescriptor(v, k)!
      return `${label}: ${d.get ? '[Getter]' : go(d.value)}`
    })
  return (name ? name + ' ' : '') + braces(entries, depth)
}

const quote = (s: string) =>
  !s.includes("'") ? `'${s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n')}'` : JSON.stringify(s)

function braces(items: string[], depth: number, a = '{', b = '}') {
  if (!items.length) return a + b
  const pad = a === '[' ? '' : ' '
  const one = a + ' ' + items.join(', ') + ' ' + b
  if (one.length <= 72 && !one.includes('\n')) return a === '[' ? `[${pad}${items.join(', ')}${pad}]` : one
  const ind = '  '.repeat(depth + 1)
  return `${a}\n${items.map((i) => ind + i).join(',\n')}\n${'  '.repeat(depth)}${b}`
}

export const format = (args: unknown[]) => args.map((a) => inspect(a, 0, [], true)).join(' ')
