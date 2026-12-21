/* CliPage マクロ実行ランタイム（Web Worker 内で動く）
 *
 * 本体（CliPage または書き出したブックの index.html）から次を受け取り、
 *   { type:'run', engineSrc, book, modules, entry, form, pyodideURL }
 * ユーザーのマクロ（JS／Python）を実行して、変更したシートと副作用を返す。
 *
 * - 表の操作は同期API（sheet.range('A1').value = 1 など）。Excelの Range に寄せている。
 * - 関数の計算は本体と同じエンジンのソースをそのまま使う（engineSrc）。
 * - msgBox / inputBox / confirmBox は本体に頼んで表示する（await で結果を待てる）。
 * - Worker なので、本体のデータや画面には直接触れない。無限ループは本体が止める。
 * - JS マクロは通常の Worker、Python マクロは module Worker で動く（同じこのファイル）。
 */
(function () {
  'use strict';

  // ---------- 関数エンジン（本体と同じソースを関数スコープに閉じ込めて使う） ----------
  let E = null;
  function loadEngine(src) {
    // 本体の関数群は `sheet` `tabs` を外側の変数として参照する。ここでは閉じた関数内の変数にする。
    const factory = (0, eval)('(function(){' + src + '\n;return {' +
      'setSheet:function(s){sheet=s;},setTabs:function(t){tabs=t;},' +
      'display:sheetDisplayValue,isFormula:isSheetFormulaText,fmt:formatSheetNumber,' +
      'refToRC:sheetRefToRC,colName:colName,serialize:serializeDelimited,parse:parseDelimited,' +
      'shift:shiftFormulaRefs};})');
    E = factory();
  }

  // ---------- ブック（シート群）のデータ ----------
  const book = { sheets: [], activeId: null, selection: null };
  const effects = { activate: null, select: null, form: { set: {}, close: false, touched: false }, showForms: [] };

  function sheetData(id) { return book.sheets.find((s) => s.id === id); }
  function sheetDataByName(name) {
    const n = String(name);
    return book.sheets.find((s) => s.name === n) ||
      book.sheets.find((s) => s.name.toLowerCase() === n.toLowerCase()) || null;
  }
  function ensureSize(sd, rows, cols) {
    while (sd.rows.length < rows) sd.rows.push([]);
    const width = Math.max(cols, ...sd.rows.map((r) => r.length));
    sd.rows.forEach((r) => { while (r.length < width) r.push(''); });
  }
  function engineFor(sd) {
    E.setTabs(book.sheets.map((s) => ({ id: s.id, title: s.name, fileName: s.fileName, rows: s.rows })));
    E.setSheet({ tabId: sd.id, rows: sd.rows, cols: Math.max(1, ...sd.rows.map((r) => r.length)),
      delim: sd.delim, selR: 0, selC: 0, trailingNewline: false });
  }
  function rawAt(sd, r, c) { return (sd.rows[r] && sd.rows[r][c] != null) ? String(sd.rows[r][c]) : ''; }
  function displayAt(sd, r, c) {
    const raw = rawAt(sd, r, c);
    if (!E.isFormula(raw)) return raw;
    engineFor(sd);
    return String(E.display(r, c));
  }
  // セルの値：数値らしい文字列は数値に（先頭0の "001" などは文字列のまま）
  function toValue(s) {
    if (s === '' || s == null) return '';
    const t = String(s);
    if (/^(TRUE|FALSE)$/i.test(t)) return t.toUpperCase() === 'TRUE';
    if (/^[-+]?0\d/.test(t.trim())) return t;
    const n = Number(t.replace(/,/g, ''));
    return t.trim() !== '' && Number.isFinite(n) && /^[-+\d.,eE\s]+$/.test(t) ? n : t;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fromJs(v) {
    // Python からの値（PyProxy）は JS に変換してから扱う
    if (v && typeof v === 'object' && typeof v.toJs === 'function') {
      const js = v.toJs({ create_proxies: false, dict_converter: Object.fromEntries });
      try { v.destroy(); } catch (_) {}
      return js;
    }
    return v;
  }
  function toCellText(v) {
    v = fromJs(v);
    if (v == null) return '';
    if (typeof v === 'number') return Number.isFinite(v) ? E.fmt(v) : '#NUM!';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (v instanceof Date) {
      return v.getFullYear() + '/' + pad2(v.getMonth() + 1) + '/' + pad2(v.getDate()) +
        (v.getHours() || v.getMinutes() ? ' ' + pad2(v.getHours()) + ':' + pad2(v.getMinutes()) : '');
    }
    return String(v);
  }
  function touch(sd) { sd.dirty = true; }

  // A1 / A1:C3 / A:A / 1:1 を 0始まりの範囲に
  function parseAddress(addr) {
    const a = String(addr).replace(/\$/g, '').trim().toUpperCase();
    let m = a.match(/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/);
    if (m) {
      const p = E.refToRC(m[1] + m[2]);
      const q = m[3] ? E.refToRC(m[3] + m[4]) : p;
      return { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) };
    }
    m = a.match(/^([A-Z]+):([A-Z]+)$/);
    if (m) {
      const p = E.refToRC(m[1] + '1').c, q = E.refToRC(m[2] + '1').c;
      return { r1: 0, c1: Math.min(p, q), r2: -1, c2: Math.max(p, q) }; // r2=-1: 使用範囲の最終行
    }
    m = a.match(/^(\d+):(\d+)$/);
    if (m) {
      const p = Number(m[1]) - 1, q = Number(m[2]) - 1;
      return { r1: Math.min(p, q), c1: 0, r2: Math.max(p, q), c2: -1 };
    }
    throw new Error('セル番地を読めません: ' + addr);
  }
  // R1C1形式（Excel の FormulaR1C1）⇔ A1形式。r,c は式を置くセル（0始まり）
  function mapOutsideStrings(f, fn) {
    return String(f).split(/("(?:[^"]|"")*")/).map((part, i) => (i % 2 ? part : fn(part))).join('');
  }
  function r1c1ToA1(f, r, c) {
    return mapOutsideStrings(f, (p) => p.replace(/(^|[^A-Za-z0-9_.$\]])R(\[-?\d+\]|\d+)?C(\[-?\d+\]|\d+)?(?![A-Za-z0-9_(])/g,
      (m, pre, rp, cp) => {
        const part = (spec, cur) => {
          if (spec == null) return { n: cur, abs: false };
          if (spec[0] === '[') return { n: cur + Number(spec.slice(1, -1)), abs: false };
          return { n: Number(spec) - 1, abs: true };
        };
        const R = part(rp, r), C = part(cp, c);
        if (R.n < 0 || C.n < 0) return pre + '#REF!';
        return pre + (C.abs ? '$' : '') + E.colName(C.n) + (R.abs ? '$' : '') + (R.n + 1);
      }));
  }
  function a1ToR1C1(f, r, c) {
    return mapOutsideStrings(f, (p) => p.replace(/(^|[^A-Za-z0-9_.])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/g,
      (m, pre, ca, col, ra, row) => {
        const cc = E.refToRC(col + '1').c, rr = Number(row) - 1;
        const rs = ra ? 'R' + (rr + 1) : (rr === r ? 'R' : 'R[' + (rr - r) + ']');
        const cs = ca ? 'C' + (cc + 1) : (cc === c ? 'C' : 'C[' + (cc - c) + ']');
        return pre + rs + cs;
      }));
  }
  function colIndex(col) {
    if (typeof col === 'number') return col - 1;
    return E.refToRC(String(col).toUpperCase() + '1').c;
  }

  // ---------- Range（Excel の Range 風） ----------
  class Range {
    constructor(sd, r1, c1, r2, c2) {
      if (r1 < 0 || c1 < 0) throw new Error('範囲が表の外です（行・列は1から）');
      this._s = sd;
      this._r1 = r1; this._c1 = c1;
      this._r2 = r2 < 0 ? Math.max(r1, usedRows(sd) - 1) : r2;
      this._c2 = c2 < 0 ? Math.max(c1, usedCols(sd) - 1) : c2;
    }
    get sheet() { return wrapSheet(this._s); }
    get address() {
      const a = E.colName(this._c1) + (this._r1 + 1);
      return this.count === 1 ? a : a + ':' + E.colName(this._c2) + (this._r2 + 1);
    }
    get row() { return this._r1 + 1; }
    get column() { return this._c1 + 1; }
    get rowCount() { return this._r2 - this._r1 + 1; }
    get columnCount() { return this._c2 - this._c1 + 1; }
    get count() { return this.rowCount * this.columnCount; }
    _grid(fn) {
      const out = [];
      for (let r = this._r1; r <= this._r2; r++) {
        const row = [];
        for (let c = this._c1; c <= this._c2; c++) row.push(fn(r, c));
        out.push(row);
      }
      return out;
    }
    _write(v, asFormula) {
      v = fromJs(v);
      const sd = this._s;
      ensureSize(sd, this._r2 + 1, this._c2 + 1);
      if (Array.isArray(v)) {
        const grid = Array.isArray(v[0]) ? v : (this.rowCount === 1 ? [v] : v.map((x) => [x]));
        const h = Array.isArray(v[0]) ? grid.length : grid.length;
        const w = Math.max(...grid.map((row) => row.length));
        // 単一セルに配列を入れたら、その大きさで書き込む（Excelの動的配列に近い）
        const rows = this.count === 1 ? h : this.rowCount;
        const cols = this.count === 1 ? w : this.columnCount;
        ensureSize(sd, this._r1 + rows, this._c1 + cols);
        for (let i = 0; i < rows; i++) {
          for (let j = 0; j < cols; j++) {
            const x = grid[i] && grid[i][j] !== undefined ? grid[i][j] : '';
            sd.rows[this._r1 + i][this._c1 + j] = toCellText(x);
          }
        }
      } else {
        const text = toCellText(v);
        for (let r = this._r1; r <= this._r2; r++) {
          for (let c = this._c1; c <= this._c2; c++) {
            // 範囲に関数を入れたら相対参照をずらす（Excel同様）
            sd.rows[r][c] = asFormula !== false && E.isFormula(text)
              ? E.shift(text, r - this._r1, c - this._c1) : text;
          }
        }
      }
      touch(sd);
    }
    get value() {
      if (this.count === 1) return toValue(displayAt(this._s, this._r1, this._c1));
      return this.values;
    }
    set value(v) { this._write(v); }
    get values() { return this._grid((r, c) => toValue(displayAt(this._s, r, c))); }
    set values(v) { this._write(v); }
    get text() {
      if (this.count === 1) return displayAt(this._s, this._r1, this._c1);
      return this._grid((r, c) => displayAt(this._s, r, c));
    }
    get formula() {
      if (this.count === 1) return rawAt(this._s, this._r1, this._c1);
      return this._grid((r, c) => rawAt(this._s, r, c));
    }
    set formula(v) { this._write(v); }
    get formulas() { return this._grid((r, c) => rawAt(this._s, r, c)); }
    set formulas(v) { this._write(v, false); }
    // 相対参照の式（記録したマクロが使う）。'=RC[-2]*RC[-1]' のように置いたセルからの位置で書く
    get formulaR1C1() {
      const f = rawAt(this._s, this._r1, this._c1);
      return E.isFormula(f) ? a1ToR1C1(f, this._r1, this._c1) : f;
    }
    set formulaR1C1(v) {
      v = fromJs(v);
      const sd = this._s;
      ensureSize(sd, this._r2 + 1, this._c2 + 1);
      const t = toCellText(v);
      for (let r = this._r1; r <= this._r2; r++) {
        for (let c = this._c1; c <= this._c2; c++) sd.rows[r][c] = E.isFormula(t) ? r1c1ToA1(t, r, c) : t;
      }
      touch(sd);
    }
    set formulasR1C1(v) {
      v = fromJs(v);
      const grid = Array.isArray(v) && Array.isArray(v[0]) ? v : [[v]];
      const sd = this._s;
      ensureSize(sd, this._r1 + grid.length, this._c1 + Math.max(...grid.map((x) => x.length)));
      grid.forEach((row, i) => row.forEach((x, j) => {
        const t = toCellText(x), r = this._r1 + i, c = this._c1 + j;
        sd.rows[r][c] = E.isFormula(t) ? r1c1ToA1(t, r, c) : t;
      }));
      touch(sd);
    }
    get hasFormula() { return E.isFormula(rawAt(this._s, this._r1, this._c1)); }
    cells(r, c) { return new Range(this._s, this._r1 + r - 1, this._c1 + c - 1, this._r1 + r - 1, this._c1 + c - 1); }
    offset(dr, dc) { return new Range(this._s, this._r1 + (dr || 0), this._c1 + (dc || 0), this._r2 + (dr || 0), this._c2 + (dc || 0)); }
    resize(h, w) { return new Range(this._s, this._r1, this._c1, this._r1 + (h || this.rowCount) - 1, this._c1 + (w || this.columnCount) - 1); }
    get entireRow() { return new Range(this._s, this._r1, 0, this._r2, -1); }
    get entireColumn() { return new Range(this._s, 0, this._c1, -1, this._c2); }
    clear() {
      for (let r = this._r1; r <= this._r2; r++) {
        if (!this._s.rows[r]) continue;
        for (let c = this._c1; c <= this._c2; c++) if (c < this._s.rows[r].length) this._s.rows[r][c] = '';
      }
      touch(this._s);
      return this;
    }
    clearContents() { return this.clear(); }
    forEach(fn) {
      for (let r = this._r1; r <= this._r2; r++) {
        for (let c = this._c1; c <= this._c2; c++) {
          fn(new Range(this._s, r, c, r, c), r + 1, c + 1);
        }
      }
    }
    *[Symbol.iterator]() {
      for (let r = this._r1; r <= this._r2; r++) {
        for (let c = this._c1; c <= this._c2; c++) yield new Range(this._s, r, c, r, c);
      }
    }
    find(what, opts) {
      const whole = opts && opts.whole;
      const q = String(what);
      for (let r = this._r1; r <= this._r2; r++) {
        for (let c = this._c1; c <= this._c2; c++) {
          const t = displayAt(this._s, r, c);
          if (whole ? t === q : t.includes(q)) return new Range(this._s, r, c, r, c);
        }
      }
      return null;
    }
    select() {
      const sel = { sheetId: this._s.id, r1: this._r1, c1: this._c1, r2: this._r2, c2: this._c2, r: this._r1, c: this._c1 };
      book.selection = sel;
      book.activeId = this._s.id;
      effects.select = sel;
      effects.activate = this._s.id;
      return this;
    }
    toString() { return this.address; }
    toJSON() { return this.value; }
  }
  function usedRows(sd) {
    for (let r = sd.rows.length - 1; r >= 0; r--) {
      if (sd.rows[r].some((v) => String(v ?? '') !== '')) return r + 1;
    }
    return 0;
  }
  function usedCols(sd) {
    let w = 0;
    sd.rows.forEach((row) => { for (let c = row.length - 1; c >= w; c--) { if (String(row[c] ?? '') !== '') { w = c + 1; break; } } });
    return w;
  }

  // ---------- Sheet ----------
  const sheetCache = new Map();
  function wrapSheet(sd) {
    if (!sheetCache.has(sd.id)) sheetCache.set(sd.id, new Sheet(sd));
    return sheetCache.get(sd.id);
  }
  class Sheet {
    constructor(sd) { this._s = sd; }
    get name() { return this._s.name; }
    range(addr) {
      const p = parseAddress(addr);
      return new Range(this._s, p.r1, p.c1, p.r2, p.c2);
    }
    cells(r, c) {
      if (r == null) return new Range(this._s, 0, 0, -1, -1);
      return new Range(this._s, r - 1, colIndex(c), r - 1, colIndex(c));
    }
    get usedRange() {
      const h = usedRows(this._s), w = usedCols(this._s);
      return new Range(this._s, 0, 0, Math.max(0, h - 1), Math.max(0, w - 1));
    }
    get lastRow() { return usedRows(this._s); }
    get lastColumn() { return usedCols(this._s); }
    get rowCount() { return this._s.rows.length; }
    get columnCount() { return Math.max(0, ...this._s.rows.map((r) => r.length)); }
    // 列の最終行（Excel の Cells(Rows.Count, 1).End(xlUp).Row 相当）
    lastRowIn(col) {
      const c = colIndex(col);
      for (let r = this._s.rows.length - 1; r >= 0; r--) if (rawAt(this._s, r, c) !== '') return r + 1;
      return 0;
    }
    appendRow(values) {
      values = fromJs(values);
      const r = usedRows(this._s);
      const arr = Array.isArray(values) ? values : [values];
      ensureSize(this._s, r + 1, arr.length);
      arr.forEach((v, c) => { this._s.rows[r][c] = toCellText(v); });
      touch(this._s);
      return new Range(this._s, r, 0, r, Math.max(0, arr.length - 1));
    }
    insertRows(at, count) {
      const n = count || 1, w = this.columnCount || 1;
      const rows = Array.from({ length: n }, () => Array(w).fill(''));
      this._s.rows.splice(Math.max(0, at - 1), 0, ...rows);
      touch(this._s);
    }
    deleteRows(at, count) { this._s.rows.splice(at - 1, count || 1); touch(this._s); }
    insertColumns(at, count) {
      const c = colIndex(at), n = count || 1;
      this._s.rows.forEach((row) => row.splice(c, 0, ...Array(n).fill('')));
      touch(this._s);
    }
    deleteColumns(at, count) {
      const c = colIndex(at), n = count || 1;
      this._s.rows.forEach((row) => row.splice(c, n));
      touch(this._s);
    }
    // 並べ替え：col は 1始まりの列番号か列名。header=true（既定）で1行目を固定
    sort(col, opts) {
      const o = Object.assign({ descending: false, header: true }, fromJs(opts) || {});
      const c = colIndex(col);
      const head = o.header ? this._s.rows.slice(0, 1) : [];
      const used = usedRows(this._s);
      const body = this._s.rows.slice(head.length, used);
      const rest = this._s.rows.slice(used);
      const keys = new Map();
      body.forEach((row, i) => keys.set(row, displayAt(this._s, head.length + i, c)));
      body.sort((a, b) => {
        const va = keys.get(a), vb = keys.get(b);
        const na = Number(va.replace(/,/g, '')), nb = Number(vb.replace(/,/g, ''));
        const cmp = va.trim() !== '' && vb.trim() !== '' && Number.isFinite(na) && Number.isFinite(nb)
          ? na - nb : va.localeCompare(vb, 'ja', { numeric: true });
        return o.descending ? -cmp : cmp;
      });
      this._s.rows = head.concat(body, rest);
      touch(this._s);
    }
    find(what, opts) { return this.usedRange.find(what, opts); }
    clear() { this._s.rows = [['']]; touch(this._s); }
    activate() {
      if (book.activeId !== this._s.id) {
        book.activeId = this._s.id;
        book.selection = { sheetId: this._s.id, r1: 0, c1: 0, r2: 0, c2: 0, r: 0, c: 0 };
      }
      effects.activate = this._s.id;
      return this;
    }
    // 関数はそのまま（=SUM(...)）の2次元配列
    get data() { return this._s.rows.slice(0, usedRows(this._s)).map((r) => r.slice()); }
    toString() { return this._s.name; }
  }

  // ---------- Book ----------
  const Book = {
    get sheets() { return book.sheets.map(wrapSheet); },
    get sheetNames() { return book.sheets.map((s) => s.name); },
    sheet(name) {
      if (typeof name === 'number') {
        const sd = book.sheets[name - 1];
        if (!sd) throw new Error('シートがありません: ' + name);
        return wrapSheet(sd);
      }
      const sd = sheetDataByName(name);
      if (!sd) throw new Error('シートがありません: ' + name);
      return wrapSheet(sd);
    },
    get activeSheet() { return wrapSheet(sheetData(book.activeId) || book.sheets[0]); },
    addSheet(name, data) {
      let base = String(name || 'Sheet' + (book.sheets.length + 1)), n = base, i = 2;
      while (sheetDataByName(n)) n = base + '_' + i++;
      const sd = { id: 'new_' + Math.random().toString(36).slice(2, 9), name: n, fileName: null,
        delim: ',', rows: [['']], added: true, dirty: true };
      book.sheets.push(sd);
      const data2 = fromJs(data);
      if (Array.isArray(data2) && data2.length) wrapSheet(sd).range('A1').value = data2;
      return wrapSheet(sd);
    }
  };

  // ---------- 本体とのやり取り ----------
  let reqSeq = 0;
  const pending = new Map();
  function changedSheets() {
    return book.sheets.filter((s) => s.dirty).map((s) => ({
      id: s.id, name: s.name, rows: s.rows, added: !!s.added, fileName: s.fileName
    }));
  }
  function stateForHost() {
    return { sheets: changedSheets(), activate: effects.activate, select: effects.select,
      form: effects.form.touched ? effects.form : null, showForms: effects.showForms.splice(0) };
  }
  function request(kind, payload) {
    return new Promise((resolve) => {
      const id = ++reqSeq;
      pending.set(id, resolve);
      postMessage({ type: 'request', id, kind, payload, state: stateForHost() });
    });
  }
  function fmtLog(args) {
    return args.map((a) => {
      a = fromJs(a);
      if (a instanceof Range) return a.address + ' = ' + JSON.stringify(a.value);
      if (a instanceof Sheet) return '[シート ' + a.name + ']';
      if (typeof a === 'string') return a;
      try { return JSON.stringify(a); } catch (_) { return String(a); }
    }).join(' ');
  }
  function log(level, args) { postMessage({ type: 'log', level, text: fmtLog(args) }); }

  const api = {
    book: Book,
    msgBox: (text, title) => request('msgBox', { text: fmtLog([text]), title: title ? String(title) : '' }),
    inputBox: (prompt, def, title) => request('inputBox', { text: String(prompt ?? ''), def: def == null ? '' : String(def), title: title ? String(title) : '' }),
    confirmBox: (text, title) => request('confirmBox', { text: String(text ?? ''), title: title ? String(title) : '' }),
    showForm: (name, values) => { effects.showForms.push({ name: String(name), values: fromJs(values) || {} }); },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    log: (...a) => log('log', a),
    print: (...a) => log('log', a),
    colName: (n) => E.colName(n - 1),
    colNumber: (s) => colIndex(s) + 1,
    today: () => { const d = new Date(); return d.getFullYear() + '/' + pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()); },
    now: () => new Date()
  };
  // console.* はイミディエイト欄へ
  const consoleProxy = {
    log: (...a) => log('log', a), info: (...a) => log('log', a),
    warn: (...a) => log('warn', a), error: (...a) => log('error', a), debug: (...a) => log('log', a)
  };

  // ---------- エラー位置（どのモジュールの何行目か） ----------
  const blobToModule = new Map();
  function errorLocation(err) {
    const stack = String((err && err.stack) || '');
    for (const [url, name] of blobToModule) {
      const i = stack.indexOf(url + ':');
      if (i >= 0) {
        const m = stack.slice(i + url.length + 1).match(/^(\d+)(?::(\d+))?/);
        if (m) return { module: name, line: Number(m[1]), col: m[2] ? Number(m[2]) : 0 };
      }
    }
    const py = stack.match(/File "([^"]+)", line (\d+)/g);
    if (py) {
      const last = py[py.length - 1].match(/File "([^"]+)", line (\d+)/);
      return { module: last[1], line: Number(last[2]), col: 0 };
    }
    return null;
  }
  function errorMessage(err) {
    if (!err) return 'エラー';
    if (err.type === 'PythonError' || /Traceback/.test(String(err.message))) {
      const lines = String(err.message).trim().split('\n');
      return lines[lines.length - 1];
    }
    return (err.name && err.name !== 'Error' ? err.name + ': ' : '') + (err.message || String(err));
  }

  // ---------- Python（Pyodide） ----------
  let pyodide = null;
  async function ensurePython(url) {
    if (pyodide) return pyodide;
    postMessage({ type: 'status', text: 'Python を読み込んでいます（初回は数秒〜数十秒かかります）…' });
    // Pyodide 314 以降は ES モジュールとして読み込む（このとき Worker も type:'module' で起動される）
    const mod = await import(url + 'pyodide.mjs');
    pyodide = await mod.loadPyodide({ indexURL: url });
    const g = pyodide.globals;
    // print は Python 標準のまま（標準出力→イミディエイト欄）にする
    for (const k of Object.keys(api)) if (k !== 'print') g.set(k, api[k]);
    g.set('sheet', Book.activeSheet);
    g.set('selection', currentSelection());
    g.set('activeCell', currentActiveCell());
    g.set('form', formApi);
    pyodide.setStdout({ batched: (s) => log('log', [s]) });
    pyodide.setStderr({ batched: (s) => log('error', [s]) });
    return pyodide;
  }

  // ---------- フォーム（実行元のフォーム） ----------
  let formApi = null;
  function makeFormApi(form) {
    if (!form) return null;
    const values = Object.assign({}, form.values || {});
    return {
      name: form.name,
      values,
      get(name) { return values[name]; },
      set(name, value) {
        values[name] = fromJs(value);
        effects.form.set[name] = values[name];
        effects.form.touched = true;
      },
      close() { effects.form.close = true; effects.form.touched = true; }
    };
  }
  function currentSelection() {
    const s = book.selection;
    const sd = s && sheetData(s.sheetId);
    if (!sd) return null;
    return new Range(sd, s.r1, s.c1, s.r2, s.c2);
  }
  function currentActiveCell() {
    const s = book.selection;
    const sd = s && sheetData(s.sheetId);
    if (!sd) return wrapSheet(sheetData(book.activeId) || book.sheets[0]).range('A1');
    const r = s.r != null ? s.r : s.r1, c = s.c != null ? s.c : s.c1;
    return new Range(sd, r, c, r, c);
  }

  // ---------- 実行 ----------
  async function run(msg) {
    loadEngine(msg.engineSrc);
    book.sheets = msg.book.sheets.map((s) => Object.assign({}, s, { dirty: false, added: false }));
    book.activeId = msg.book.activeId;
    book.selection = msg.book.selection || null;
    formApi = makeFormApi(msg.form);

    // ユーザーコードから見えるグローバル
    const g = self;
    Object.assign(g, api);
    g.book = Book;
    // sheet / activeSheet / selection / activeCell は select()・activate() に合わせて変わる
    const live = (name, get, set) => Object.defineProperty(g, name, { configurable: true, enumerable: true, get, set: set || (() => {}) });
    const setSheet = (v) => { if (v instanceof Sheet) v.activate(); };
    live('sheet', () => Book.activeSheet, setSheet);
    live('activeSheet', () => Book.activeSheet, setSheet);
    live('selection', currentSelection);
    live('activeCell', currentActiveCell);
    g.form = formApi;
    g.range = (a) => Book.activeSheet.range(a);
    g.cells = (r, c) => Book.activeSheet.cells(r, c);
    g.console = consoleProxy;

    const entry = msg.entry || {};
    const jsMods = msg.modules.filter((m) => m.lang === 'js');
    const pyMods = msg.modules.filter((m) => m.lang === 'py');
    const entryMod = msg.modules.find((m) => m.name === entry.module);
    const usePython = entry.lang === 'py' || (entryMod && entryMod.lang === 'py');

    // JSモジュールは1つずつ読み込む（構文エラーの行番号を取るため Blob URL 経由）
    for (const m of jsMods) {
      if (usePython && m.name !== entry.module) continue;
      const url = URL.createObjectURL(new Blob([m.code + '\n'], { type: 'text/javascript' }));
      blobToModule.set(url, m.name);
      try {
        importScripts(url);
      } catch (err) {
        // 構文エラーは行番号が取れないので、先頭から何行目で同じエラーになるかを調べる
        const syn = syntaxErrorAt(m.code);
        if (syn) throw Object.assign(new Error('SyntaxError: ' + syn.message), { loc: { module: m.name, line: syn.line, col: 0 } });
        const loc = errorLocation(err);
        throw Object.assign(new Error(errorMessage(err)), { loc: loc || { module: m.name, line: 0 } });
      }
    }

    if (usePython) {
      const py = await ensurePython(msg.pyodideURL);
      for (const m of pyMods) {
        await py.runPythonAsync(m.code, { filename: m.name });
      }
      if (entry.code) {
        let r = await py.runPythonAsync(entry.code, { filename: '<イミディエイト>' });
        if (r !== undefined && r !== null) {
          const v = fromJs(r);
          log('result', [v]);
        }
      } else if (entry.fn) {
        const fn = py.globals.get(entry.fn);
        if (!fn) throw new Error('関数が見つかりません: ' + entry.fn);
        let r = fn();
        if (r && typeof r.then === 'function') r = await r;
        if (r && r.destroy) r.destroy();
        fn.destroy && fn.destroy();
      }
      return;
    }

    if (entry.code) {
      // イミディエイト：式なら値を表示、文ならそのまま実行
      let result;
      try {
        result = (0, eval)('(' + entry.code + '\n)');
      } catch (e) {
        if (!(e instanceof SyntaxError)) throw e;
        result = (0, eval)(entry.code);
      }
      if (result && typeof result.then === 'function') result = await result;
      if (result !== undefined) log('result', [result]);
      return;
    }
    if (entry.fn) {
      const fn = self[entry.fn];
      if (typeof fn !== 'function') throw new Error('関数が見つかりません: ' + entry.fn);
      const r = fn();
      if (r && typeof r.then === 'function') await r;
    }
  }

  function syntaxErrorAt(code) {
    let full;
    try { new Function(code); return null; } catch (e) { if (!(e instanceof SyntaxError)) return null; full = e.message; }
    const lines = code.split('\n');
    for (let i = 1; i <= lines.length; i++) {
      try { new Function(lines.slice(0, i).join('\n')); } catch (e) {
        if (e.message === full) return { line: i, message: full };
      }
    }
    return { line: 0, message: full };
  }

  self.onmessage = async (ev) => {
    const msg = ev.data;
    if (msg.type === 'reply') {
      const res = pending.get(msg.id);
      pending.delete(msg.id);
      if (res) res(msg.value);
      return;
    }
    if (msg.type !== 'run') return;
    try {
      await run(msg);
      postMessage({ type: 'done', state: stateForHost() });
    } catch (err) {
      const e = fromJs(err) || err;
      postMessage({ type: 'error', message: errorMessage(e), loc: (err && err.loc) || errorLocation(err),
        state: stateForHost() });
    }
  };
  postMessage({ type: 'ready' });
})();
