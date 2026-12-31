import type { CodeError, ExecResult } from './exec.ts'

/** Lớp chấm được ghép vào sau code người học, vì trình biên dịch chỉ nhận một file. */
const CLASS = 'Cham__'

const HARNESS = String.raw`
class ${CLASS} {
  interface Viec { void lam() throws Throwable; }
  static class Sai extends RuntimeException {
    String nhan, mong, nhanDuoc;
    Sai(String nhan, String mong, String nhanDuoc) { super("sai"); this.nhan = nhan; this.mong = mong; this.nhanDuoc = nhanDuoc; }
  }
  static class Thoat extends RuntimeException { Thoat() { super("thoat"); } }

  static java.io.InputStream in = System.in;
  static final java.io.PrintStream goc = System.out;
  static final java.util.List<String> ten = new java.util.ArrayList<>();
  static final java.util.List<Viec> viec = new java.util.ArrayList<>();
  static final String source = %SOURCE%;

  static void exit(int ma) { throw new Thoat(); }
  // Không dùng \\u0001, \\u0002: javac dùng hai ký tự đó khi nối chuỗi và TeaVM sẽ không biên dịch được
  static void gui(String... phan) { goc.print("\u0003" + String.join("\u0004", phan) + "\u0003"); goc.flush(); }
  static String moTa(Throwable t) {
    String s = t.toString();
    int hai = s.indexOf(':');
    String lop = hai < 0 ? s : s.substring(0, hai);
    return lop.substring(lop.lastIndexOf('.') + 1) + (hai < 0 ? "" : s.substring(hai));
  }
  static String hien(Object x) {
    if (x instanceof String s) return "\"" + s + "\"";
    if (x instanceof Character c) return "'" + c + "'";
    if (x instanceof int[] a) return java.util.Arrays.toString(a);
    if (x instanceof long[] a) return java.util.Arrays.toString(a);
    if (x instanceof double[] a) return java.util.Arrays.toString(a);
    if (x instanceof char[] a) return java.util.Arrays.toString(a);
    if (x instanceof boolean[] a) return java.util.Arrays.toString(a);
    if (x instanceof Object[] a) return hien(java.util.Arrays.asList(a));
    if (x instanceof java.util.List<?> l) {
      java.util.List<String> p = new java.util.ArrayList<>();
      for (Object o : l) p.add(hien(o));
      return "[" + String.join(", ", p) + "]";
    }
    return String.valueOf(x);
  }
  static boolean bang(Object a, Object b) {
    if (a instanceof Number m && b instanceof Number n) {
      if (m instanceof Double || m instanceof Float || n instanceof Double || n instanceof Float)
        return m.doubleValue() == n.doubleValue() || Math.abs(m.doubleValue() - n.doubleValue()) < 1e-9;
      if (m instanceof Integer || m instanceof Long || m instanceof Short || m instanceof Byte) return m.longValue() == n.longValue();
    }
    return java.util.Objects.deepEquals(a, b);
  }
  static class KyVong {
    final Object x; final String nhan;
    KyVong(Object x, String nhan) { this.x = x; this.nhan = nhan; }
    void xet(boolean dung, String mong) { if (!dung) throw new Sai(nhan, mong, hien(x)); }
    void toBe(Object y) { xet(bang(x, y), hien(y)); }
    void toBeCloseTo(double y) { xet(x instanceof Number n && Math.abs(n.doubleValue() - y) <= 0.005, "xấp xỉ " + y); }
    void toContain(Object y) {
      boolean co = x instanceof String s ? s.contains(String.valueOf(y)) : x instanceof java.util.Collection<?> c && c.contains(y);
      xet(co, "có chứa " + hien(y));
    }
  }
  static void test(String t, Viec v) { ten.add(t); viec.add(v); }
  static KyVong expect(Object x) { return new KyVong(x, ""); }
  static KyVong expect(Object x, String nhan) { return new KyVong(x, nhan); }
  static void expectError(Viec v) { expectError(v, ""); }
  static void expectError(Viec v, String chu) {
    try { v.lam(); }
    catch (Throwable t) { new KyVong(moTa(t), "lỗi được ném ra").toContain(chu); return; }
    throw new Sai("lỗi được ném ra", chu.isEmpty() ? "có lỗi" : "lỗi có chứa " + hien(chu), "không có lỗi nào");
  }
  static String run(Object... dong) throws Throwable {
    java.util.List<String> p = new java.util.ArrayList<>();
    for (Object d : dong) p.add(String.valueOf(d));
    java.io.PrintStream cu = System.out;
    java.io.ByteArrayOutputStream ra = new java.io.ByteArrayOutputStream();
    in = new java.io.ByteArrayInputStream(String.join("\n", p).getBytes("UTF-8"));
    System.setOut(new java.io.PrintStream(ra, true));
    try { chinh(); } catch (Thoat t) { } finally { System.out.flush(); System.setOut(cu); }
    return ra.toString("UTF-8").stripTrailing();
  }
  static void chinh() throws Throwable { %MAIN% }
  static void dangKy() throws Throwable {
%TESTS%
  }
  public static void main(String[] args) {
    if (!%HAS_TESTS%) {
      try { chinh(); } catch (Thoat t) { } catch (Throwable t) { gui("loi", moTa(t)); }
      return;
    }
    try { dangKy(); } catch (Throwable t) { gui("loi", moTa(t)); return; }
    for (String t : ten) gui("ten", t);
    for (Viec v : viec) {
      try { v.lam(); gui("dat"); }
      catch (Sai s) { gui("sai", s.nhan, s.mong, s.nhanDuoc); }
      catch (Thoat t) { gui("hong", "Chương trình gọi System.exit"); }
      catch (Throwable t) { gui("hong", moTa(t)); }
    }
  }
}
`

/** expect(f(1)) thành expect(f(1), "f(1)") để hiện biểu thức trong kết quả chấm */
function label(tests: string) {
  let out = ''
  let at = 0
  for (const m of tests.matchAll(/\bexpect\(/g)) {
    const start = m.index + m[0].length
    if (start < at) continue
    let depth = 1
    let quote = ''
    let comma = false
    let i = start
    for (; i < tests.length && depth; i++) {
      const c = tests[i]
      if (quote) {
        if (c === '\\') i++
        else if (c === quote) quote = ''
      } else if (c === '"' || c === "'") quote = c
      else if ('([{'.includes(c)) depth++
      else if (')]}'.includes(c)) depth--
      else if (c === ',' && depth === 1) comma = true
    }
    const end = i - 1
    out += tests.slice(at, end) + (comma ? '' : ', ' + str(tests.slice(start, end)))
    at = end
  }
  return out + tests.slice(at)
}
const str = (s: string) => JSON.stringify(s).replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))

export interface JavaProgram {
  source: string
  mainClass: string
  userLines: number
}

export function buildJava(code: string, tests = ''): JavaProgram | CodeError {
  const main = code.match(/\bstatic\s+(?:final\s+)?void\s+main\s*\(\s*(\))?/)
  if (!main && !tests) {
    return { message: 'Chưa có hàm main nên chưa biết chạy từ đâu.', tip: 'Thêm public static void main(String[] args) { ... } vào trong lớp Main.' }
  }
  const owner = /\bclass\s+Main\b/.test(code) ? 'Main' : [...code.slice(0, main?.index ?? 0).matchAll(/\b(?:class|record|enum|interface)\s+(\w+)/g)].at(-1)?.[1]
  // File luôn tên là Main.java nên lớp public tên khác sẽ không biên dịch được, bỏ chữ public đi cùng số dòng
  const user = code
    .replace(/^public (?=(?:final |abstract |sealed )*(?:class|record|interface|enum)\s+(?!Main\b))/gm, '')
    .replace(/\bSystem\.in\b/g, `${CLASS}.in`)
    .replace(/\bSystem\.exit\b/g, `${CLASS}.exit`)
  const imports = tests.match(/^import .+;$/gm) ?? []
  const body = label(tests.replace(/^import .+;$/gm, ''))
  const fill: Record<string, string> = {
    SOURCE: str(code), TESTS: body, HAS_TESTS: String(!!tests),
    MAIN: main && owner ? `${owner}.main(${main[1] ? '' : 'new String[0]'});` : 'throw new IllegalStateException("Chưa có hàm main");',
  }
  return {
    source: `${imports.join('')}${user}\n${HARNESS.replace(/%([A-Z_]+)%/g, (_, k) => fill[k])}`,
    mainClass: CLASS, userLines: code.split('\n').length,
  }
}

const TIPS: [RegExp, string][] = [
  [/';' expected/, 'Thiếu dấu chấm phẩy ở cuối câu lệnh này hoặc câu lệnh ngay trước nó.'],
  [/reached end of file/, 'Có vẻ thiếu dấu } để đóng một khối. Đếm lại số ngoặc mở và đóng.'],
  [/cannot find symbol/, 'Java không biết cái tên này. Kiểm tra chính tả, chữ hoa chữ thường, và xem đã khai báo hoặc import chưa.'],
  [/incompatible types: possible lossy/, 'Đổi từ kiểu rộng sang kiểu hẹp có thể mất dữ liệu nên phải ép kiểu, ví dụ (int) x.'],
  [/incompatible types/, 'Giá trị không khớp với kiểu đã khai báo. So kiểu ở hai bên dấu bằng.'],
  [/missing return statement/, 'Có đường chạy không trả về gì. Mọi nhánh của phương thức đều phải return.'],
  [/might not have been initialized/, 'Biến này có thể chưa có giá trị. Gán giá trị ban đầu khi khai báo.'],
  [/unreported exception/, 'Dòng này có thể ném checked exception. Bọc trong try/catch hoặc thêm throws vào phương thức.'],
  [/unclosed string literal/, 'Chuỗi này thiếu dấu " ở cuối.'],
  [/non-static .* cannot be referenced/, 'Phương thức static không gọi thẳng thành phần của đối tượng được. Tạo đối tượng bằng new trước, hoặc thêm static.'],
  [/NoSuchElementException/, 'Scanner không còn gì để đọc. Mở thẻ Đầu vào và viết mỗi lần nhập trên một dòng.'],
  [/InputMismatchException|NumberFormatException/, 'Dữ liệu nhập không đổi thành số được.'],
  [/^ArithmeticException/, 'Phép chia có số chia bằng 0. Kiểm tra số chia trước khi tính.'],
  [/^NullPointerException/, 'Bạn đang dùng một biến có giá trị null. Kiểm tra xem nó đã được gán đối tượng chưa.'],
  [/^(Array)?IndexOutOfBounds/, 'Vị trí này nằm ngoài mảng hoặc danh sách. Phần tử đầu ở vị trí 0, phần tử cuối ở độ dài trừ 1.'],
  [/^StackOverflowError/, 'Phương thức tự gọi lại chính nó mãi. Đệ quy cần một điều kiện dừng.'],
]
const withTip = (message: string, line?: number): CodeError => ({ message, line, tip: TIPS.find(([re]) => re.test(message))?.[1] })

/** Những lỗi này làm dừng hẳn chương trình WebAssembly nên try/catch trong Java không thấy được */
const trap = (msg: string) =>
  /null pointer/.test(msg) ? 'NullPointerException'
  : /element access out of bounds/.test(msg) ? 'ArrayIndexOutOfBoundsException'
  : /illegal cast/.test(msg) ? 'ClassCastException'
  : /call stack/.test(msg) ? 'StackOverflowError' : msg

export function readJava(p: JavaProgram, r: { ok: boolean; stdout: string; stderr: string; generateMs?: number }, onLog: (text: string) => void): ExecResult {
  if (!r.ok && r.generateMs === undefined) {
    const m = r.stderr.match(/Main\.java:(\d+): ([\s\S]*?)(?=\nMain\.java:|$)/)
    if (!m) return { tests: [], error: { message: r.stderr || 'Không biên dịch được.' } }
    const line = Number(m[1])
    if (line <= p.userLines) return { tests: [], error: withTip(m[2], line) }
    return { tests: [], error: { message: m[2], tip: 'Bài chấm không gọi được code của bạn. Đối chiếu tên lớp, tên phương thức và kiểu tham số với đề bài.' } }
  }
  const text: string[] = []
  const records: string[][] = []
  r.stdout.split('\u0003').forEach((s, i) => (i % 2 ? records.push(s.split('\u0004')) : text.push(s)))
  const printed = text.join('').replace(/\n$/, '')
  if (printed) printed.split('\n').forEach(onLog)

  const failed = records.find((x) => x[0] === 'loi')
  if (failed) return { tests: [], error: withTip(failed[1]) }
  const names = records.filter((x) => x[0] === 'ten').map((x) => x[1])
  if (!r.ok && !names.length) return { tests: [], error: withTip(trap(r.stderr)) }
  const done = records.filter((x) => x[0] !== 'ten')
  return {
    tests: names.map((name, i) => {
      const [kind, a, b, c] = done[i] ?? []
      if (kind === 'dat') return { name, ok: true }
      if (kind === 'sai') return { name, ok: false, expr: a || undefined, expected: b, received: c }
      if (kind === 'hong') return { name, ok: false, message: a }
      return { name, ok: false, message: i === done.length ? trap(r.stderr) : 'Chưa chạy, vì bài kiểm tra phía trên làm chương trình dừng hẳn.' }
    }),
  }
}
