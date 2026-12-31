import { inspect } from './inspect.ts'

export interface TestResult {
  name: string
  ok: boolean
  message?: string
  expr?: string
  expected?: string
  received?: string
}

class AssertionError extends Error {
  expected?: string
  received?: string
  expr?: string
}

const isObj = (x: unknown): x is Record<PropertyKey, unknown> => typeof x === 'object' && x !== null

// Như Vitest: object lồng bên trong cũng chỉ cần chứa đủ các trường được nêu
function matches(a: unknown, b: unknown): boolean {
  if (Array.isArray(b)) return Array.isArray(a) && a.length === b.length && b.every((x, i) => matches(a[i], x))
  if (!isObj(b) || b.__any || Object.getPrototypeOf(b) !== Object.prototype) return equals(a, b)
  return isObj(a) && Object.keys(b).every((k) => matches(a[k], b[k]))
}

export function equals(a: unknown, b: unknown, strict = false): boolean {
  if (isObj(b) && b.__any) return a !== null && a !== undefined && (Object(a) instanceof (b.__any as never))
  if (Object.is(a, b)) return true
  if (!isObj(a) || !isObj(b)) return false
  if (a instanceof Date && b instanceof Date) return +a === +b
  if (a instanceof RegExp && b instanceof RegExp) return String(a) === String(b)
  if (a instanceof Error && b instanceof Error) return a.message === b.message && a.name === b.name
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => equals(x, b[i], strict))
  if (a instanceof Map || b instanceof Map)
    return a instanceof Map && b instanceof Map && a.size === b.size && [...a].every(([k, v]) => b.has(k) && equals(v, b.get(k), strict))
  if (a instanceof Set || b instanceof Set)
    return a instanceof Set && b instanceof Set && a.size === b.size && [...a].every((x) => b.has(x) || [...b].some((y) => equals(x, y, strict)))
  if (strict && Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false
  const keys = (o: object) => Object.keys(o).filter((k) => strict || (o as never)[k] !== undefined)
  const ka = keys(a)
  return ka.length === keys(b).length && ka.every((k) => k in b && equals(a[k], b[k], strict))
}

export interface Mock {
  (...args: unknown[]): unknown
  calls: unknown[][]
}

export function fn(impl?: (...a: unknown[]) => unknown): Mock {
  const mock = function (this: unknown, ...args: unknown[]) {
    mock.calls.push(args)
    return impl?.apply(this, args)
  } as Mock
  mock.calls = []
  return mock
}

function matchers(received: unknown, expr: string | undefined, not: boolean) {
  const check = (pass: boolean, expected: string, shown = inspect(received)) => {
    if (pass !== not) return
    const e = new AssertionError(`Mong đợi ${not ? 'không ' : ''}${expected}, nhưng nhận được ${shown}`)
    e.expected = (not ? 'không phải ' : '') + expected
    e.received = shown
    e.expr = expr
    throw e
  }
  const mock = () => {
    if (!(received as Mock)?.calls) throw new Error('Matcher này cần một hàm giả fn()')
    return (received as Mock).calls
  }
  return {
    toBe: (x: unknown) => check(Object.is(received, x), inspect(x)),
    toEqual: (x: unknown) => check(equals(received, x), inspect(x)),
    toStrictEqual: (x: unknown) => check(equals(received, x, true), inspect(x)),
    toBeCloseTo: (x: number, d = 2) => check(Math.abs((received as number) - x) < 10 ** -d / 2, `xấp xỉ ${x}`),
    toBeTruthy: () => check(!!received, 'giá trị truthy'),
    toBeFalsy: () => check(!received, 'giá trị falsy'),
    toBeNull: () => check(received === null, 'null'),
    toBeUndefined: () => check(received === undefined, 'undefined'),
    toBeDefined: () => check(received !== undefined, 'một giá trị khác undefined'),
    toBeGreaterThan: (x: number) => check((received as number) > x, `lớn hơn ${x}`),
    toBeGreaterThanOrEqual: (x: number) => check((received as number) >= x, `từ ${x} trở lên`),
    toBeLessThanOrEqual: (x: number) => check((received as number) <= x, `từ ${x} trở xuống`),
    toBeLessThan: (x: number) => check((received as number) < x, `nhỏ hơn ${x}`),
    toBeInstanceOf: (c: { name: string }) => check(received instanceof (c as never), `một đối tượng ${c.name}`),
    toContain: (x: unknown) => check(!!(received as string)?.includes?.(x as string), `có chứa ${inspect(x)}`),
    toContainEqual: (x: unknown) => check(Array.isArray(received) && received.some((r) => equals(r, x)), `có chứa ${inspect(x)}`),
    toHaveLength: (n: number) => check((received as string)?.length === n, `có độ dài ${n}`),
    toHaveProperty: (k: string) => check(isObj(received) && k in received, `có thuộc tính '${k}'`),
    toMatch: (r: RegExp | string) =>
      check(typeof received === 'string' && (typeof r === 'string' ? received.includes(r) : r.test(received)), `khớp với ${r}`),
    toMatchObject: (x: Record<string, unknown>) =>
      check(matches(received, x), `có các trường ${inspect(x)}`),
    toThrow: (m?: string | RegExp | (new (...a: never[]) => Error)) => {
      let err: unknown
      let threw = false
      try {
        ;(received as () => void)()
      } catch (e) {
        threw = true
        err = e
      }
      const msg = err instanceof Error ? err.message : String(err)
      const ok =
        threw && (m === undefined || (typeof m === 'string' ? msg.includes(m) : m instanceof RegExp ? m.test(msg) : err instanceof m))
      check(ok, `ném lỗi${m === undefined ? '' : ' ' + (typeof m === 'function' ? m.name : inspect(m))}`, threw ? inspect(err) : 'không có lỗi nào')
    },
    toHaveBeenCalled: () => check(mock().length > 0, 'hàm được gọi', `${mock().length} lần gọi`),
    toHaveBeenCalledTimes: (n: number) => check(mock().length === n, `được gọi ${n} lần`, `${mock().length} lần gọi`),
    toHaveBeenCalledWith: (...a: unknown[]) =>
      check(mock().some((c) => equals(c, a)), `được gọi với (${a.map((x) => inspect(x)).join(', ')})`, `các lần gọi ${inspect(mock())}`),
    toBeInTheDocument: () => check(!!(received as Node)?.isConnected, 'phần tử có trên trang'),
    toHaveTextContent: (t: string | RegExp) => {
      const s = ((received as Element)?.textContent ?? '').replace(/\s+/g, ' ').trim()
      check(typeof t === 'string' ? s.includes(t) : t.test(s), `có nội dung ${inspect(t)}`, inspect(s))
    },
    toHaveValue: (x: unknown) => check((received as HTMLInputElement)?.value === x, inspect(x), inspect((received as HTMLInputElement)?.value)),
    toBeDisabled: () => check(!!(received as HTMLButtonElement)?.disabled, 'phần tử bị vô hiệu hóa', 'phần tử đang bật'),
    toBeChecked: () => check(!!(received as HTMLInputElement)?.checked, 'ô đã được tích', 'ô chưa được tích'),
  }
}

type Matchers = ReturnType<typeof matchers>
type AsyncMatchers = { [K in keyof Matchers]: (...a: Parameters<Matchers[K]>) => Promise<void> }

function awaited(p: unknown, expr: string | undefined, mode: 'resolves' | 'rejects', not = false): AsyncMatchers {
  return new Proxy({} as AsyncMatchers, {
    get: (_, key: keyof Matchers) => async (...a: never[]) => {
      let value: unknown
      let failed = false
      try {
        value = await (typeof p === 'function' ? p() : p)
      } catch (e) {
        failed = true
        value = e
      }
      if (failed !== (mode === 'rejects')) {
        const e = new AssertionError()
        e.expr = expr
        e.expected = mode === 'rejects' ? 'Promise bị reject' : 'Promise được resolve'
        e.received = failed ? `reject với ${inspect(value)}` : `resolve với ${inspect(value)}`
        e.message = `Mong đợi ${e.expected}, nhưng nhận được ${e.received}`
        throw e
      }
      const subject = key === 'toThrow' ? () => { throw value } : value
      ;(matchers(subject, expr, not)[key] as (...x: never[]) => void)(...a)
    },
  })
}

export function expect(received: unknown, expr?: string) {
  return {
    ...matchers(received, expr, false),
    not: matchers(received, expr, true),
    resolves: awaited(received, expr, 'resolves'),
    rejects: awaited(received, expr, 'rejects'),
  }
}
expect.any = (c: unknown) => ({ __any: c })

export function createSuite(timeout = 3000) {
  const cases: { name: string; run: () => unknown }[] = []
  return {
    test: (name: string, run: () => unknown) => void cases.push({ name, run }),
    async run(before?: () => unknown, after?: () => unknown) {
      const results: TestResult[] = []
      for (const c of cases) {
        try {
          await before?.()
          let timer: ReturnType<typeof setTimeout>
          await Promise.race([
            Promise.resolve().then(c.run),
            new Promise((_, no) => {
              timer = setTimeout(() => no(new Error(`Quá ${timeout / 1000} giây mà chưa xong. Có Promise nào không bao giờ hoàn thành không?`)), timeout)
            }),
          ]).finally(() => clearTimeout(timer))
          results.push({ name: c.name, ok: true })
        } catch (e) {
          const a = e as AssertionError
          // Lỗi của Testing Library in kèm cả cây DOM, chỉ giữ dòng đầu
          const message = a instanceof AssertionError ? a.message : describeError(e).split('\n')[0]
          results.push({ name: c.name, ok: false, message, expr: a?.expr, expected: a?.expected, received: a?.received })
        }
        await after?.()
      }
      return results
    },
  }
}

export function describeError(e: unknown): string {
  if (!(e instanceof Error)) return `Đã ném ra: ${inspect(e)}`
  return `${e.name}: ${e.message}`
}

/** Gợi ý tiếng Việt cho các lỗi người mới hay gặp. */
export function explainError(msg: string): string | undefined {
  const rules: [RegExp, (m: RegExpMatchArray) => string][] = [
    [/(\S+) is not defined/, (m) => `Chưa có biến hay hàm nào tên "${m[1]}". Kiểm tra chính tả, chữ hoa chữ thường, và xem bạn đã khai báo nó chưa.`],
    [/Assignment to constant variable/, () => 'Biến khai báo bằng const không gán lại được. Dùng let nếu giá trị cần thay đổi.'],
    [/Cannot read properties of (undefined|null) \(reading '(.+?)'\)/, (m) => `Bạn đang đọc .${m[2]} trên một giá trị ${m[1]}. Kiểm tra lại biến đứng trước dấu chấm, hoặc dùng ?. nếu nó có thể vắng mặt.`],
    [/(\S+) is not a function/, (m) => `"${m[1]}" không phải là hàm nên không gọi bằng () được. Kiểm tra tên và kiểu của nó.`],
    [/(\S+) is not iterable/, (m) => `"${m[1]}" không lặp được. for...of và ... chỉ dùng với mảng, chuỗi, Map, Set.`],
    [/Cannot access '(.+?)' before initialization/, (m) => `"${m[1]}" được dùng trước dòng khai báo. Đưa khai báo let/const lên trên.`],
    [/Maximum call stack/, () => 'Hàm tự gọi lại chính nó mãi. Đệ quy cần một điều kiện dừng.'],
    [/Unexpected token|Unexpected end|Unterminated/, () => 'Có vẻ thiếu hoặc thừa dấu ngoặc, dấu phẩy hay dấu nháy ở gần đây.'],
    [/Too many re-renders/, () => 'Bạn đang gọi setState ngay khi render. Đặt nó trong hàm xử lý sự kiện: onClick={() => setX(...)}.'],
    [/Unable to find|Found multiple/, () => 'Bài chấm không tìm được đúng phần tử trên giao diện. Đối chiếu chữ hiển thị, nhãn và loại thẻ với đề bài.'],
  ]
  for (const [re, f] of rules) {
    const m = msg.match(re)
    if (m) return f(m)
  }
}
