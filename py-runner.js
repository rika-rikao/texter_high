/* CliPage Python 実行（module Worker）
 *
 * .py タブを端末のブラウザ内の Python（Pyodide）で実行する。外部のサーバーでは実行しない。
 *   本体 → { type:'run', pyodideURL, packageURL, fontURL, files:[{path,bytes}], entry }
 *        → { type:'answer', value }            … ライブラリ追加の確認への返事
 *   → 本体 { type:'out', kind, text } / image / status / ask / input / done
 *
 * - 開いているタブは /work に置いてから実行し、変わったファイルだけを返す。
 * - 続けて実行しても前回の変数は残らない（Python 本体だけ使い回して起動を省く）。
 * - input() は同期的に待つ必要があるため、Service Worker が返事を預かる（sw.js の __py_input__）。
 */
const WORK = '/work';
let pyodide = null;
let runner = null;
let answer = null;

const post = (type, data) => postMessage(Object.assign({ type }, data));
const status = (text) => post('status', { text });

// ---------- 出力：少ないうちはすぐ送り、大量に出るときはまとめて送る ----------
const OUT_LIMIT = 1000000;
let buf = [], bufKind = 'out', bufLen = 0, windowStart = 0, windowCount = 0, total = 0;
function flush() {
  if (buf.length) post('out', { kind: bufKind, text: buf.join('') });
  buf = []; bufLen = 0;
}
function out(kind, text) {
  if (!text || total > OUT_LIMIT) return;
  total += text.length;
  if (kind !== bufKind) { flush(); bufKind = kind; }
  buf.push(text); bufLen += text.length;
  const now = performance.now();
  if (now - windowStart > 100) { windowStart = now; windowCount = 0; }
  if (windowCount++ < 20 || bufLen > 32768) flush();
  if (total > OUT_LIMIT) { flush(); post('out', { kind: 'note', text: '\n（出力が多すぎるため、これ以降は省略します）\n' }); }
}

function readInput() {
  flush();
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  post('input', { id });
  for (;;) {
    const x = new XMLHttpRequest();
    x.open('GET', './__py_input__?id=' + id, false);
    try { x.send(); } catch (_) { /* 下で判定 */ }
    if (x.getResponseHeader('x-clipage-input') !== '1') {
      post('inputEnd', {});
      throw new Error('この環境では input() を使えません（ページを一度開き直すと使えることがあります）');
    }
    if (x.status === 200) return JSON.parse(x.responseText);
  }
}

const PY = `
import sys, os, types, traceback, linecache, builtins, inspect, ast, time, gc, importlib.util
import _clipage
from pyodide.ffi import to_js
from pyodide.code import find_imports
WORK = ${JSON.stringify(WORK)}
sys.dont_write_bytecode = True
os.environ['MPLBACKEND'] = 'module://clipage_backend'
for _s in (sys.stdout, sys.stderr):
    _s.reconfigure(line_buffering=True, write_through=True, errors='replace')

def _input(prompt=''):
    sys.stdout.write(str(prompt)); sys.stdout.flush()
    return _clipage.input()
builtins.input = _input
_sleep = time.sleep
def _time_sleep(s):
    _clipage.flush(); _sleep(s)
time.sleep = _time_sleep

def scan(entry):
    """読み込むべきライブラリ名。開いている .py 同士の import は中もたどる"""
    roots = [os.path.dirname(os.path.join(WORK, entry)), WORK]
    todo, seen, names, text = [os.path.join(WORK, entry)], set(), set(), ''
    while todo:
        p = todo.pop()
        if p in seen: continue
        seen.add(p)
        src = open(p, encoding='utf-8').read(); text += src
        for name in find_imports(src):
            for r in roots:
                base = os.path.join(r, name)
                if os.path.isfile(base + '.py'): todo.append(base + '.py'); break
                if os.path.isdir(base):
                    todo += [os.path.join(d, f) for d, _, fs in os.walk(base) for f in fs if f.endswith('.py')]; break
            else: names.add(name)
    if 'pandas' in names and ('excel' in text or 'Excel' in text): names.add('openpyxl')
    return to_js(sorted(names))

def missing(names):
    out = []
    for n in names:
        if n in sys.modules or n in sys.builtin_module_names: continue
        try: found = importlib.util.find_spec(n)
        except Exception: found = None
        if found is None and n not in sys.stdlib_module_names: out.append(n)
    return to_js(out)

def _trim(exc, seen=None):
    seen = seen or set()
    if exc is None or id(exc) in seen: return
    seen.add(id(exc))
    tb = exc.__traceback__
    while tb and not tb.tb_frame.f_code.co_filename.startswith(WORK): tb = tb.tb_next
    exc.__traceback__ = tb
    _trim(exc.__cause__, seen); _trim(exc.__context__, seen)

async def run(entry):
    path = os.path.join(WORK, entry)
    folder = os.path.dirname(path)
    os.chdir(folder)
    linecache.clearcache(); importlib.invalidate_caches()
    for k, m in list(sys.modules.items()):
        f = getattr(m, '__file__', None) or ''
        if f.startswith(WORK + '/'): del sys.modules[k]
    old_path, old_main = sys.path[:], sys.modules.get('__main__')
    sys.path[:0] = [folder] if folder == WORK else [folder, WORK]
    sys.argv = [os.path.basename(path)]
    if 'matplotlib' in sys.modules or importlib.util.find_spec('matplotlib'):
        try:
            import matplotlib; matplotlib.rcdefaults(); matplotlib.use('module://clipage_backend')
            import matplotlib_fontja; matplotlib_fontja.japanize()
        except Exception: pass
    main = types.ModuleType('__main__')
    main.__file__ = path; main.__builtins__ = builtins
    sys.modules['__main__'] = main
    ok = True
    try:
        with open(path, encoding='utf-8') as f: src = f.read()
        code = compile(src, path, 'exec', flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT, dont_inherit=True)
        r = eval(code, main.__dict__)
        if inspect.iscoroutine(r): await r
    except SystemExit as e:
        if e.code not in (None, 0):
            ok = False; print(e.code if isinstance(e.code, str) else '終了コード %s' % e.code, file=sys.stderr)
    except BaseException as e:
        ok = False; _trim(e)
        traceback.print_exception(e)
        if isinstance(e, ModuleNotFoundError) and e.name and e.name.split('.')[0] in sys.stdlib_module_names:
            print('（%s は、ブラウザ内の Python では使えません）' % e.name, file=sys.stderr)
    finally:
        sys.stdout.flush(); sys.stderr.flush()
        if 'matplotlib.pyplot' in sys.modules: sys.modules['matplotlib.pyplot'].close('all')
        sys.path[:] = old_path
        sys.modules['__main__'] = old_main
        main.__dict__.clear()
        os.chdir('/'); gc.collect()
    return ok
`;

// plt.show() のとき、図をPNGにして結果欄へ送る
export const BACKEND = `
import io
from matplotlib.backends.backend_agg import FigureCanvasAgg as FigureCanvas, FigureManagerBase as FigureManager
def show(*args, **kwargs):
    import _clipage
    import matplotlib.pyplot as plt
    from pyodide.ffi import to_js
    for num in plt.get_fignums():
        b = io.BytesIO()
        plt.figure(num).savefig(b, format='png')
        _clipage.image(to_js(b.getvalue()))
    plt.close('all')
`;

async function ensurePython(msg) {
  if (pyodide) return;
  status('Python を準備しています（初回はダウンロードがあるため時間がかかります）…');
  const mod = await import(msg.pyodideURL + 'pyodide.mjs');
  const py = await mod.loadPyodide({ indexURL: msg.pyodideURL, packageBaseUrl: msg.packageURL });
  const writer = (kind) => {
    const dec = new TextDecoder();
    return { write: (b) => { out(kind, dec.decode(b, { stream: true })); return b.length; }, isatty: false };
  };
  py.setStdout(writer('out'));
  py.setStderr(writer('err'));
  py.setStdin({ stdin: () => readInput() + '\n' });
  py.registerJsModule('_clipage', { input: readInput, flush, image: (bytes) => { flush(); post('image', { bytes }); } });
  const site = py.runPython('import site; site.getsitepackages()[0]');
  py.FS.writeFile(site + '/clipage_backend.py', BACKEND);
  const ns = py.globals.get('dict')();
  py.runPython(PY, { globals: ns });
  runner = { scan: ns.get('scan'), missing: ns.get('missing'), run: ns.get('run') };
  // 実行するコードから、保存済みの他の文書へ触れられないようにする
  for (const k of ['indexedDB', 'caches', 'Worker', 'BroadcastChannel']) {
    try { Object.defineProperty(self, k, { value: undefined, configurable: false }); } catch (_) {}
  }
  pyodide = py;
}

const PYPI_NAME = { docx: 'python-docx', pptx: 'python-pptx', dateutil: 'python-dateutil', dotenv: 'python-dotenv', fitz: 'pymupdf' };
async function loadLibraries(msg) {
  const names = runner.scan(msg.entry);
  let failed = '';
  const quiet = { messageCallback: (m) => { if (/^Loading /.test(m)) status('ライブラリを読み込んでいます：' + m.slice(8)); }, errorCallback: (m) => { failed = m; } };
  const check = () => { if (failed) throw new Error('ライブラリを読み込めませんでした：' + failed.trim().split('\n')[0]); };
  await pyodide.loadPackagesFromImports(names.map((n) => 'import ' + n).join('\n'), quiet);
  check();
  const lack = runner.missing(names);
  if (lack.length) {
    const pkgs = lack.map((n) => PYPI_NAME[n] || n);
    const yes = await new Promise((resolve) => { answer = resolve; post('ask', { packages: pkgs }); });
    if (yes) {
      await pyodide.loadPackage('micropip', quiet);
      check();
      const micropip = pyodide.pyimport('micropip');
      for (const p of pkgs) {
        status('ライブラリを読み込んでいます：' + p);
        try { await micropip.install(p); }
        catch (e) { out('err', `${p} を読み込めませんでした：${String(e.message).trim().split('\n').pop()}\n`); }
      }
    }
  }
  if (names.includes('matplotlib') || pyodide.loadedPackages.matplotlib) {
    try { await pyodide.loadPackage(msg.fontURL, quiet); } catch (_) { /* 日本語が□になるだけなので続ける */ }
  }
}

const mkdirs = (path) => { if (path && !pyodide.FS.analyzePath(path).exists) pyodide.FS.mkdirTree(path); };
function walk(dir, fn) {
  const FS = pyodide.FS;
  for (const n of FS.readdir(dir)) {
    if (n === '.' || n === '..') continue;
    const p = dir + '/' + n, st = FS.stat(p);
    if (FS.isDir(st.mode)) { walk(p, fn); fn(p, null); } else fn(p, st);
  }
}

async function run(msg) {
  total = 0; buf = []; bufLen = 0;
  await ensurePython(msg);
  const FS = pyodide.FS;
  mkdirs(WORK);
  walk(WORK, (p, st) => (st ? FS.unlink(p) : FS.rmdir(p)));
  for (const f of msg.files) {
    const p = WORK + '/' + f.path;
    try {
      mkdirs(p.slice(0, p.lastIndexOf('/')));
      FS.writeFile(p, f.bytes);
      FS.utime(p, 1000, 1000); // 実行後、時刻が変わったものを「書き換えられた」と見なす
    } catch (_) { out('note', `（${f.path} は渡せませんでした）\n`); }
    f.bytes = null;
  }
  await loadLibraries(msg);
  status('');
  post('start', {});
  const t = performance.now();
  const ok = await runner.run(msg.entry);
  const ms = performance.now() - t;
  flush();
  const files = [];
  walk(WORK, (p, st) => {
    if (st && new Date(st.mtime).getTime() !== 1000) files.push({ path: p.slice(WORK.length + 1), bytes: FS.readFile(p) });
  });
  post('done', { ok, ms, files });
}

self.onmessage = async (ev) => {
  const msg = ev.data;
  if (msg.type === 'answer') { if (answer) { answer(msg.value); answer = null; } return; }
  if (msg.type !== 'run') return;
  try { await run(msg); }
  catch (e) {
    flush();
    const offline = !pyodide || /fetch|network|load|ライブラリ/i.test(String(e && e.message));
    post('done', { ok: false, fatal: true, files: [], error: (offline ? '読み込みに失敗しました。通信状態を確認して、もう一度実行してください。\n' : '') + String((e && e.message) || e) });
  }
};
