import type { CodeError, ExecResult } from './exec.ts'

/** Phần của Pyodide mà ta dùng. Trình duyệt và scripts/validate.ts đều chạy qua hàm runPython bên dưới. */
export interface Py {
  runPython: (code: string, o?: { globals?: unknown }) => unknown
  globals: { get: (name: string) => (...a: unknown[]) => unknown }
}

const HARNESS = String.raw`
import ast as _ast, io as _io, json as _json, sys as _sys, traceback as _tb

class _Sai(AssertionError):
    pass

class _Ra(_io.TextIOBase):
    """Gom chữ in ra, gửi đi từng dòng nếu có nơi nhận"""
    def __init__(self, gui=None):
        self.tat_ca, self.cho, self.gui = [], '', gui
    def writable(self):
        return True
    def write(self, s):
        self.tat_ca.append(s)
        if self.gui:
            *dong, self.cho = (self.cho + s).split('\n')
            for d in dong:
                self.gui(d)
        return len(s)
    def het(self):
        if self.gui and self.cho:
            self.gui(self.cho)
        self.cho = ''
    def chu(self):
        return ''.join(self.tat_ca).rstrip()

def _chay(ma, ns, nhap, ra):
    cu = _sys.stdin, _sys.stdout, _sys.stderr
    _sys.stdin, _sys.stdout, _sys.stderr = _io.StringIO(nhap), ra, ra
    try:
        exec(ma, ns)
    except SystemExit:
        pass
    finally:
        _sys.stdin, _sys.stdout, _sys.stderr = cu
        ra.het()

def _loi(e):
    dong = e.lineno if isinstance(e, SyntaxError) else None
    if dong is None:
        cac = [f.lineno for f in _tb.extract_tb(e.__traceback__) if f.filename == 'bai.py']
        dong = cac[-1] if cac else None
    chu = e.msg if isinstance(e, SyntaxError) else str(e)
    return {'message': type(e).__name__ + (': ' + chu if chu else ''), 'line': dong}

class _KyVong:
    def __init__(self, x, nhan):
        self._x, self._nhan = x, nhan
    def _xet(self, dung, mong, nhan_duoc=None):
        if not dung:
            e = _Sai()
            e.d = {'expr': self._nhan, 'expected': mong, 'received': repr(self._x) if nhan_duoc is None else nhan_duoc}
            raise e
    def toBe(self, y):
        self._xet(type(self._x) is type(y) and self._x == y or (self._x == y and not isinstance(self._x, bool) and not isinstance(y, bool)), repr(y))
    def toBeCloseTo(self, y, sai_so=0.005):
        self._xet(isinstance(self._x, (int, float)) and abs(self._x - y) <= sai_so, f'xấp xỉ {y}')
    def toContain(self, y):
        try:
            co = y in self._x
        except TypeError:
            co = False
        self._xet(co, f'có chứa {y!r}')

class _DoiExpect(_ast.NodeTransformer):
    """expect(f(1)) thành expect(f(1), 'f(1)') để hiện biểu thức trong kết quả chấm"""
    def visit_Call(self, n):
        self.generic_visit(n)
        if isinstance(n.func, _ast.Name) and n.func.id == 'expect' and len(n.args) == 1:
            n.args.append(_ast.copy_location(_ast.Constant(_ast.unparse(n.args[0])), n))
        return n

def _cham(code, tests, nhap, gui):
    ra = _Ra(gui)
    ns = {'__name__': '__main__'}
    try:
        ma = compile(code, 'bai.py', 'exec')
        _chay(ma, ns, nhap, ra)
    except BaseException as e:
        return _json.dumps({'tests': [], 'error': _loi(e)})
    if not tests:
        return _json.dumps({'tests': []})

    cac = []
    def test(ten):
        return lambda f: cac.append((ten, f))
    def run(*dong):
        r = _Ra()
        _chay(ma, {'__name__': '__main__'}, '\n'.join(map(str, dong)), r)
        return r.chu()
    def expectError(viec, loai=Exception, chu=''):
        try:
            viec()
        except loai as e:
            _KyVong(str(e), 'nội dung lỗi').toContain(chu)
            return
        except Exception as e:
            _KyVong(None, 'lỗi được ném ra')._xet(False, loai.__name__, type(e).__name__)
        _KyVong(None, 'lỗi được ném ra')._xet(False, loai.__name__, 'không có lỗi nào')
    ho_tro = {'test': test, 'run': run, 'expect': lambda x, nhan=None: _KyVong(x, nhan), 'expectError': expectError, 'output': ra.chu(), 'source': code}
    cay = _ast.fix_missing_locations(_DoiExpect().visit(_ast.parse(tests, 'cham.py')))
    exec(compile(cay, 'cham.py', 'exec'), {**ns, **ho_tro})

    kq = []
    for ten, f in cac:
        r = _Ra(gui)
        cu = _sys.stdout
        _sys.stdout = r
        try:
            f()
            kq.append({'name': ten, 'ok': True})
        except _Sai as e:
            kq.append({'name': ten, 'ok': False, **e.d})
        except BaseException as e:
            l = _loi(e)
            kq.append({'name': ten, 'ok': False, 'message': l['message'] + (f" (dòng {l['line']})" if l['line'] else '')})
        finally:
            _sys.stdout = cu
            r.het()
    return _json.dumps({'tests': kq})
`

const TIPS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^NameError: name '(.+?)' is not defined/, (m) => `Chưa có biến hay hàm nào tên "${m[1]}". Kiểm tra chính tả, chữ hoa chữ thường, và xem nó đã được tạo ở dòng phía trên chưa.`],
  [/^EOFError/, () => 'Code gọi input() nhưng không còn dữ liệu nhập. Mở thẻ Đầu vào và viết mỗi lần nhập trên một dòng.'],
  [/^IndentationError|^TabError/, () => 'Lề đầu dòng chưa đúng. Các dòng trong cùng một khối phải thụt vào bằng nhau, thường là 4 dấu cách.'],
  [/^SyntaxError: expected ':'/, () => 'Cuối dòng if, else, for, while, def, class cần có dấu hai chấm.'],
  [/^SyntaxError/, () => 'Có vẻ thiếu hoặc thừa dấu ngoặc, dấu nháy hay dấu hai chấm ở gần đây.'],
  [/^TypeError: can only concatenate str/, () => 'Không cộng chuỗi với số được. Đổi số thành chuỗi bằng str(...), hoặc dùng f"...{bien}...".'],
  [/^TypeError: unsupported operand type/, () => 'Hai giá trị này khác kiểu nên không tính với nhau được. Giá trị từ input() luôn là chuỗi, cần int(...) hoặc float(...) trước khi tính.'],
  [/^ValueError: invalid literal for int/, () => 'int(...) chỉ đổi được chuỗi toàn chữ số.'],
  [/^IndexError/, () => 'Vị trí này nằm ngoài danh sách. Phần tử đầu ở vị trí 0, phần tử cuối ở len(...) - 1.'],
  [/^KeyError/, () => 'Từ điển không có khóa này. Dùng .get(khóa) nếu khóa có thể vắng mặt.'],
  [/^ZeroDivisionError/, () => 'Phép chia có số chia bằng 0. Kiểm tra số chia trước khi tính.'],
  [/^RecursionError/, () => 'Hàm tự gọi lại chính nó mãi. Đệ quy cần một điều kiện dừng.'],
  [/^ModuleNotFoundError/, () => 'Ở đây chỉ có thư viện chuẩn của Python, không cài thêm gói ngoài được.'],
]
const tipOf = (msg: string) => {
  for (const [re, f] of TIPS) {
    const m = msg.match(re)
    if (m) return f(m)
  }
}

export function runPython(py: Py, o: { code: string; tests?: string; input?: string; onLog: (text: string) => void }): ExecResult {
  py.runPython(HARNESS)
  const r = JSON.parse(py.globals.get('_cham')(o.code, o.tests ?? '', o.input ?? '', o.onLog) as string) as ExecResult
  const nice = (e: CodeError): CodeError => ({ message: e.message, line: e.line ?? undefined, tip: tipOf(e.message) })
  return { tests: r.tests, error: r.error && nice(r.error) }
}
