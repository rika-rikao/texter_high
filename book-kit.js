/* CliPage ブック（表＋マクロ＋フォーム）の共通部品
 * CliPage 本体と、書き出したブックの index.html（単体で動く版）の両方で使う。
 *   BookKit.runMacro(...)  … Worker でマクロを実行（時間切れ・ダイアログ・途中反映）
 *   BookKit.dialog(...)    … msgBox / inputBox / confirmBox の画面
 *   BookKit.openForm(...)  … フォーム（UserForm 相当）をモーダル表示
 *   BookKit.zip(...)       … ZIP 作成
 *   BookKit.functionsIn(...) … モジュール内のマクロ（関数）名一覧
 */
(function (global) {
  'use strict';
  const BookKit = {};
  BookKit.PYODIDE_URL = 'https://cdn.jsdelivr.net/npm/pyodide@314.0.8/';
  BookKit.FORMAT = 'clipage-book';

  // ---------- スタイル（ダイアログ・フォーム用。両方のホストで共通） ----------
  const CSS = `
.bk-overlay{position:fixed;inset:0;z-index:5000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;
  padding:calc(16px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left))}
.bk-dialog{background:#fff;color:#222;border-radius:12px;min-width:min(300px,100%);max-width:min(520px,100%);max-height:100%;overflow:auto;
  box-shadow:0 18px 50px rgba(0,0,0,.35);font:15px/1.6 system-ui,-apple-system,"Segoe UI","Hiragino Sans","Noto Sans JP",sans-serif}
.bk-dialog h3{margin:0;padding:12px 16px;font-size:15px;border-bottom:1px solid #e5e5e5;background:#f6f7f9;border-radius:12px 12px 0 0}
.bk-dialog .bk-body{padding:14px 16px;white-space:pre-wrap;word-break:break-word}
.bk-dialog input{width:100%;box-sizing:border-box;margin-top:10px;padding:9px 10px;font-size:16px;border:1px solid #bbb;border-radius:8px}
.bk-dialog .bk-btns{display:flex;justify-content:flex-end;gap:8px;padding:0 16px 14px}
.bk-dialog button{min-width:84px;padding:8px 14px;font-size:15px;border-radius:8px;border:1px solid #aaa;background:#fff;color:#222;cursor:pointer}
.bk-dialog button.bk-primary{background:#2f6fde;border-color:#2f6fde;color:#fff}
.bk-dialog button:disabled{opacity:.45;cursor:default}
.bk-check{width:min(460px,100%);display:flex;flex-direction:column;overflow:hidden}
.bk-check h3,.bk-check .bk-btns{flex:none}
.bk-check .bk-body{white-space:normal;display:flex;flex-direction:column;gap:10px;min-height:0;flex:1}
.bk-quick{display:flex;gap:8px;flex:none}
.bk-dialog .bk-quick button{min-width:0;padding:5px 12px;font-size:13px}
.bk-list{overflow:auto;min-height:88px;border:1px solid #ddd;border-radius:8px}
.bk-row{display:flex;align-items:center;gap:10px;padding:8px 12px;min-height:44px;box-sizing:border-box;cursor:pointer}
.bk-row+.bk-row{border-top:1px solid #eee}
.bk-row span{min-width:0;overflow-wrap:anywhere;line-height:1.35}
.bk-row small{display:block;color:#666;font-size:12px}
.bk-dialog .bk-row input{width:20px;height:20px;margin:0;padding:0;flex:none;accent-color:#2f6fde}
.bk-name{flex:none;font-size:13px;color:#555}
.bk-dialog .bk-name input{margin-top:4px}
.bk-dialog.bk-wide{width:min(760px,100%);max-width:min(760px,100%);height:min(760px,100%);display:flex;flex-direction:column}
.bk-dialog.bk-wide .bk-body{flex:1;display:flex;flex-direction:column;gap:8px;min-height:0;white-space:normal}
.bk-dialog textarea{flex:1;min-height:220px;width:100%;box-sizing:border-box;resize:none;padding:10px;border:1px solid #bbb;border-radius:8px;
  font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#222;background:#fff}
@media (max-width:640px){.bk-dialog textarea{font-size:16px}}
.bk-form{background:#fff;border-radius:12px;width:min(560px,100%);height:min(640px,100%);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)}
.bk-form-head{display:flex;align-items:center;gap:8px;padding:8px 10px 8px 14px;background:#f6f7f9;border-bottom:1px solid #e3e3e3;font:600 14px system-ui,sans-serif;color:#222}
.bk-form-head span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bk-form-head button{border:0;background:transparent;font-size:18px;line-height:1;padding:6px 8px;cursor:pointer;color:#444}
.bk-form iframe{flex:1;border:0;width:100%;background:#fff}
.bk-form-status{font:12px system-ui,sans-serif;color:#666;padding:4px 12px;border-top:1px solid #eee;min-height:20px}
`;
  function injectCss() {
    if (document.getElementById('bk-style')) return;
    const st = document.createElement('style');
    st.id = 'bk-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  // ---------- ダイアログ（msgBox / inputBox / confirmBox） ----------
  BookKit.dialog = function (opts) {
    injectCss();
    return new Promise((resolve) => {
      const ov = document.createElement('div');
      ov.className = 'bk-overlay';
      const box = document.createElement('div');
      box.className = 'bk-dialog';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      const h = document.createElement('h3');
      h.textContent = opts.title || 'マクロ';
      const body = document.createElement('div');
      body.className = 'bk-body';
      body.textContent = opts.text || '';
      let input = null;
      if (opts.kind === 'inputBox') {
        input = document.createElement('input');
        input.value = opts.def || '';
        body.appendChild(input);
      }
      const btns = document.createElement('div');
      btns.className = 'bk-btns';
      const finish = (v) => { ov.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
      const ok = document.createElement('button');
      ok.type = 'button'; ok.className = 'bk-primary'; ok.textContent = 'OK';
      ok.onclick = () => finish(opts.kind === 'inputBox' ? input.value : opts.kind === 'confirmBox' ? true : undefined);
      if (opts.kind !== 'msgBox') {
        const cancel = document.createElement('button');
        cancel.type = 'button'; cancel.textContent = 'キャンセル';
        cancel.onclick = () => finish(opts.kind === 'inputBox' ? null : false);
        btns.appendChild(cancel);
      }
      btns.appendChild(ok);
      const onKey = (e) => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok.click(); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(opts.kind === 'inputBox' ? null : opts.kind === 'confirmBox' ? false : undefined); }
      };
      document.addEventListener('keydown', onKey, true);
      box.append(h, body, btns);
      ov.appendChild(box);
      document.body.appendChild(ov);
      (input || ok).focus();
      if (input) input.select();
    });
  };

  // チェックボックスの一覧から選ぶダイアログ（xlsx出力のタブ選択）
  // opts: { title, items:[{label,note}], state():[{checked,locked,note}], toggle(i,on), nameLabel, name, okText } → Promise<名前|null>
  BookKit.checkDialog = function (opts) {
    injectCss();
    return new Promise((resolve) => {
      const make = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        if (tag === 'button') e.type = 'button';
        return e;
      };
      const ov = make('div', 'bk-overlay');
      const box = make('div', 'bk-dialog bk-check');
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      const body = make('div', 'bk-body');
      const quick = make('div', 'bk-quick');
      const all = make('button', '', 'すべて選択');
      const none = make('button', '', 'すべて外す');
      quick.append(all, none);
      const listEl = make('div', 'bk-list');
      const rows = opts.items.map((item, i) => {
        const row = make('label', 'bk-row');
        const cb = make('input');
        cb.type = 'checkbox';
        const note = make('small');
        const text = make('span', '', item.label);
        text.appendChild(note);
        row.append(cb, text);
        cb.onchange = () => { opts.toggle(i, cb.checked); draw(); };
        listEl.appendChild(row);
        return { cb, note, item };
      });
      const nameRow = make('label', 'bk-name', opts.nameLabel);
      const name = make('input');
      name.value = opts.name;
      nameRow.appendChild(name);
      const btns = make('div', 'bk-btns');
      const cancel = make('button', '', 'キャンセル');
      const ok = make('button', 'bk-primary');
      btns.append(cancel, ok);
      const draw = () => {
        const st = opts.state();
        rows.forEach((r, i) => {
          r.cb.checked = st[i].checked;
          r.cb.disabled = st[i].locked;
          r.note.textContent = st[i].note || r.item.note || '';
        });
        const n = st.filter((x) => x.checked).length;
        ok.textContent = `${opts.okText}（${n}）`;
        ok.disabled = n === 0;
      };
      const setAll = (on) => { rows.forEach((_, i) => opts.toggle(i, on)); draw(); };
      all.onclick = () => setAll(true);
      none.onclick = () => setAll(false);
      const finish = (v) => { ov.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
      cancel.onclick = () => finish(null);
      ok.onclick = () => finish(name.value);
      const onKey = (e) => {
        if (e.isComposing) return;
        if (e.key === 'Escape') { e.preventDefault(); finish(null); }
        else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); ok.click(); }
      };
      document.addEventListener('keydown', onKey, true);
      body.append(quick, listEl, nameRow);
      box.append(make('h3', '', opts.title), body, btns);
      ov.appendChild(box);
      document.body.appendChild(ov);
      draw();
      ok.focus();
    });
  };

  // 複数行テキストのダイアログ（AI用の指示のコピー、回答の貼り付けなど）
  // opts: { title, text, value, placeholder, okText, copyText } → Promise<string|null>
  BookKit.textDialog = function (opts) {
    injectCss();
    return new Promise((resolve) => {
      const ov = document.createElement('div');
      ov.className = 'bk-overlay';
      const box = document.createElement('div');
      box.className = 'bk-dialog bk-wide';
      const h = document.createElement('h3');
      h.textContent = opts.title || '';
      const body = document.createElement('div');
      body.className = 'bk-body';
      if (opts.text) { const p = document.createElement('div'); p.textContent = opts.text; body.appendChild(p); }
      const ta = document.createElement('textarea');
      ta.value = opts.value || '';
      ta.placeholder = opts.placeholder || '';
      ta.spellcheck = false;
      body.appendChild(ta);
      const btns = document.createElement('div');
      btns.className = 'bk-btns';
      const finish = (v) => { ov.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
      const cancel = document.createElement('button');
      cancel.type = 'button'; cancel.textContent = '閉じる';
      cancel.onclick = () => finish(null);
      btns.appendChild(cancel);
      if (opts.copyText) {
        const copy = document.createElement('button');
        copy.type = 'button'; copy.textContent = opts.copyText;
        copy.onclick = async () => {
          let ok = false;
          try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (_) {
            ta.focus(); ta.select();
            try { ok = document.execCommand('copy'); } catch (__) {}
          }
          copy.textContent = ok ? 'コピーしました ✓' : '選択しました（手動でコピー）';
          setTimeout(() => { copy.textContent = opts.copyText; }, 1800);
        };
        btns.appendChild(copy);
      }
      if (opts.okText) {
        const ok = document.createElement('button');
        ok.type = 'button'; ok.className = 'bk-primary'; ok.textContent = opts.okText;
        ok.onclick = () => finish(ta.value);
        btns.appendChild(ok);
      }
      const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(null); } };
      document.addEventListener('keydown', onKey, true);
      box.append(h, body, btns);
      ov.appendChild(box);
      document.body.appendChild(ov);
      ta.focus();
      if (opts.selectFrom != null) {
        const i = ta.value.indexOf(opts.selectFrom);
        if (i >= 0) { ta.setSelectionRange(i, i + opts.selectFrom.length); ta.scrollTop = ta.scrollHeight; }
      }
    });
  };

  // ---------- マクロ実行 ----------
  // opts: { workerURL | workerSource, engineSrc, book, modules, entry, form, pyodideURL,
  //         timeoutMs, onLog(level,text), onStatus(text), onState(state, final) }
  // 戻り値: Promise<{ ok, error, loc }>
  BookKit.runMacro = function (opts) {
    return new Promise((resolve) => {
      let url = opts.workerURL;
      let revoke = null;
      if (!url) {
        url = URL.createObjectURL(new Blob([opts.workerSource], { type: 'text/javascript' }));
        revoke = url;
      }
      // Python（Pyodide）は ES モジュールとして読み込む必要があるため module Worker で起動
      const ent = opts.entry || {};
      const mod = (opts.modules || []).find((m) => m.name === ent.module);
      const python = ent.lang === 'py' || (!ent.code && mod && mod.lang === 'py') || (ent.code && ent.lang === 'py');
      const worker = python ? new Worker(url, { type: 'module' }) : new Worker(url);
      const limit = opts.timeoutMs || 15000;
      let timer = null;
      let finished = false;
      const arm = (ms) => { clearTimeout(timer); timer = setTimeout(onTimeout, ms || limit); };
      const done = (res) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        worker.terminate();
        if (revoke) URL.revokeObjectURL(revoke);
        resolve(res);
      };
      function onTimeout() {
        done({ ok: false, error: `${Math.round(limit / 1000)}秒以内に終わらなかったため止めました（無限ループの可能性）`, timeout: true });
      }
      worker.onerror = (e) => {
        e.preventDefault && e.preventDefault();
        done({ ok: false, error: e.message || 'マクロ実行環境のエラー' });
      };
      worker.onmessage = async (ev) => {
        const m = ev.data;
        if (finished) return;
        if (m.type === 'ready') {
          worker.postMessage({ type: 'run', engineSrc: opts.engineSrc, book: opts.book, modules: opts.modules,
            entry: opts.entry, form: opts.form || null, pyodideURL: opts.pyodideURL || BookKit.PYODIDE_URL });
          arm();
        } else if (m.type === 'log') {
          if (opts.onLog) opts.onLog(m.level, m.text);
        } else if (m.type === 'status') {
          if (opts.onStatus) opts.onStatus(m.text);
          arm(180000); // Python の読み込み中は長めに待つ
        } else if (m.type === 'request') {
          clearTimeout(timer); // ダイアログ表示中は時間切れにしない
          if (opts.onState) opts.onState(m.state, false);
          let value;
          try { value = await (opts.ui && opts.ui[m.kind] ? opts.ui[m.kind](m.payload) : BookKit.dialog(Object.assign({ kind: m.kind }, m.payload))); }
          catch (_) { value = null; }
          if (finished) return;
          worker.postMessage({ type: 'reply', id: m.id, value });
          arm();
        } else if (m.type === 'done') {
          if (opts.onState) opts.onState(m.state, true);
          done({ ok: true });
        } else if (m.type === 'error') {
          if (opts.onState) opts.onState(m.state, true);
          done({ ok: false, error: m.message, loc: m.loc });
        }
      };
    });
  };

  // モジュール内のマクロ名（引数なしで呼べるトップレベルの関数）
  BookKit.functionsIn = function (code, lang) {
    const out = [];
    const re = lang === 'py'
      ? /^(?:async\s+)?def\s+([^\s(]+)\s*\(\s*\)/gmu
      : /^(?:async\s+)?function\s*\*?\s*([^\s(]+)\s*\(\s*\)/gmu;
    let m;
    while ((m = re.exec(code)) !== null) if (!out.includes(m[1])) out.push(m[1]);
    return out;
  };
  BookKit.langOf = function (path) { return /\.py$/i.test(path) ? 'py' : 'js'; };
  // 'B2' / '売上!B2' / '\'売 上\'!$B$2' → { sheet: '売上' | null, r, c }（0始まり）
  BookKit.parseCellRef = function (ref) {
    const m = String(ref || '').trim().match(/^(?:'((?:[^']|'')+)'!|([^!]+)!)?\$?([A-Za-z]{1,3})\$?(\d+)$/);
    if (!m) return null;
    let c = 0;
    for (const ch of m[3].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
    return { sheet: m[1] ? m[1].replace(/''/g, "'") : (m[2] ? m[2].trim() : null), r: Number(m[4]) - 1, c: c - 1 };
  };

  // ---------- フォーム（UserForm 相当） ----------
  // フォームの HTML に差し込む連携スクリプト（sandbox の iframe 内で動く）
  const BRIDGE = `<script>(function(){
  function fields(){return Array.prototype.slice.call(document.querySelectorAll('input[name],select[name],textarea[name],output[name],input[id],select[id],textarea[id],output[id]'));}
  function key(el){return el.getAttribute('name')||el.id;}
  function collect(){var v={};fields().forEach(function(el){var k=key(el);if(!k)return;
    if(el.type==='checkbox'){v[k]=el.checked;}else if(el.type==='radio'){if(el.checked)v[k]=el.value;else if(!(k in v))v[k]='';}
    else if(el.tagName==='OUTPUT'){v[k]=el.textContent;}else if((el.type==='number'||el.type==='range')&&el.value!==''){v[k]=Number(el.value);}else{v[k]=el.value;}});return v;}
  function apply(vals){fields().forEach(function(el){var k=key(el);if(!k||!(k in vals))return;var x=vals[k];
    if(el.type==='checkbox'){el.checked=!!x;}else if(el.type==='radio'){el.checked=String(el.value)===String(x);}
    else if(el.tagName==='OUTPUT'){el.textContent=x==null?'':String(x);}
    else if(el.tagName==='SELECT'&&Array.isArray(x)){el.innerHTML='';x.forEach(function(o){var op=document.createElement('option');op.textContent=String(o);el.appendChild(op);});}
    else{el.value=x==null?'':String(x);}});}
  function send(m){m.__clipageForm=1;parent.postMessage(m,'*');}
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-macro],[data-close]');if(!b)return;e.preventDefault();
    if(b.hasAttribute('data-close')){send({type:'close'});return;}send({type:'macro',name:b.getAttribute('data-macro'),values:collect()});},true);
  /* セル連動：data-cell="B2" / "売上!B2"。入力欄は双方向、それ以外は表示のみ（data-cell-mode で変更） */
  function cellEls(){return Array.prototype.slice.call(document.querySelectorAll('[data-cell]'));}
  function isInput(el){return /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);}
  function mode(el){var m=el.getAttribute('data-cell-mode');return m||(isInput(el)?'both':'read');}
  function putCell(el,x){x=x==null?'':String(x);
    if(el.type==='checkbox'){el.checked=x==='TRUE'||x==='true'||x==='1';}
    else if(isInput(el)){if(document.activeElement!==el)el.value=x;}
    else if(document.activeElement!==el){el.textContent=x;}}
  function cellVal(el){if(el.type==='checkbox')return el.checked?'TRUE':'FALSE';return isInput(el)?el.value:el.textContent;}
  cellEls().forEach(function(el){if(!isInput(el)&&mode(el)==='both'){el.setAttribute('contenteditable','true');}});
  function writeBack(el){var ref=el.getAttribute('data-cell');if(!ref||mode(el)==='read')return;send({type:'cellWrite',ref:ref,value:cellVal(el)});}
  document.addEventListener('change',function(e){var el=e.target.closest&&e.target.closest('[data-cell]');if(el&&isInput(el))writeBack(el);},true);
  document.addEventListener('focusout',function(e){var el=e.target.closest&&e.target.closest('[data-cell]');if(el&&!isInput(el)&&mode(el)==='both')writeBack(el);},true);
  document.addEventListener('submit',function(e){e.preventDefault();var b=e.target.querySelector('[data-macro]');if(b)send({type:'macro',name:b.getAttribute('data-macro'),values:collect()});},true);
  window.addEventListener('message',function(e){var d=e.data||{};if(!d.__clipageHost)return;
    if(d.type==='set'){var vals=d.values||{};apply(vals);
      /* マクロが値を入れた入力欄がセル連動なら、セルにも書き戻す（Excel のリンクするセルと同じ） */
      cellEls().forEach(function(el){var k=key(el);if(k&&(k in vals)&&mode(el)!=='read')writeBack(el);});}
    if(d.type==='cells'){var v=d.values||{};cellEls().forEach(function(el){var k=el.getAttribute('data-cell');if(k in v)putCell(el,v[k]);});}});
  var refs=[];cellEls().forEach(function(el){var k=el.getAttribute('data-cell');if(refs.indexOf(k)<0)refs.push(k);});
  send({type:'ready',cells:refs});
})();<\/script>`;
  const BRIDGE_CSS = '<style>[data-macro],[data-close]{cursor:pointer}[data-cell][contenteditable]{outline:1px dashed rgba(47,111,222,.5);outline-offset:2px}</style>';
  // <link rel="stylesheet" href="x.css"> を中身に差し替え（sandbox 内では相対パスを読めないため）
  function inlineAssets(html, resolveText) {
    if (!resolveText) return html;
    return html.replace(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi, (tag) => {
      const m = tag.match(/href=["']([^"']+)["']/i);
      if (!m || /^(https?:|data:)/i.test(m[1])) return tag;
      const css = resolveText(m[1]);
      return css == null ? tag : '<style>' + css + '</style>';
    });
  }
  BookKit.formSrcdoc = function (html, resolveText) {
    let doc = inlineAssets(String(html || ''), resolveText);
    if (/<\/body>/i.test(doc)) doc = doc.replace(/<\/body>/i, BRIDGE_CSS + BRIDGE + '</body>');
    else doc += BRIDGE_CSS + BRIDGE;
    return doc;
  };
  // opts: { title, html, resolveText(path), values, onMacro(name, values) -> Promise<{set, close}> , onClose(),
  //         readCells(refs) -> {ref: 表示値}, writeCell(ref, value) }
  BookKit.openForm = function (opts) {
    injectCss();
    const ov = document.createElement('div');
    ov.className = 'bk-overlay bk-form-overlay';
    const box = document.createElement('div');
    box.className = 'bk-form';
    const head = document.createElement('div');
    head.className = 'bk-form-head';
    const ttl = document.createElement('span');
    ttl.textContent = opts.title || 'フォーム';
    const x = document.createElement('button');
    x.type = 'button'; x.textContent = '✕'; x.title = '閉じる';
    head.append(ttl, x);
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals');
    frame.title = opts.title || 'フォーム';
    frame.srcdoc = BookKit.formSrcdoc(opts.html, opts.resolveText);
    const status = document.createElement('div');
    status.className = 'bk-form-status';
    box.append(head, frame, status);
    ov.appendChild(box);
    document.body.appendChild(ov);
    let busy = false;
    let cellRefs = [];
    const post = (m) => { if (frame.contentWindow) frame.contentWindow.postMessage(Object.assign({ __clipageHost: 1 }, m), '*'); };
    const ctl = {
      set(values) { post({ type: 'set', values }); },
      // セルの値を読み直してフォームへ（マクロ実行・書き戻しの後）
      async refreshCells() {
        if (!cellRefs.length || !opts.readCells) return;
        try { post({ type: 'cells', values: await opts.readCells(cellRefs) }); } catch (_) {}
      },
      close() {
        if (!ov.isConnected) return;
        ov.remove();
        window.removeEventListener('message', onMsg);
        document.removeEventListener('keydown', onKey, true);
        if (opts.onClose) opts.onClose();
      },
      status(t) { status.textContent = t || ''; },
      get element() { return ov; }
    };
    const onMsg = async (e) => {
      if (e.source !== frame.contentWindow) return;
      const d = e.data || {};
      if (!d.__clipageForm) return;
      if (d.type === 'ready') {
        cellRefs = Array.isArray(d.cells) ? d.cells : [];
        await ctl.refreshCells();
        if (opts.values) ctl.set(opts.values);
        return;
      }
      if (d.type === 'cellWrite' && opts.writeCell) {
        try { await opts.writeCell(String(d.ref), d.value == null ? '' : String(d.value)); ctl.status(''); }
        catch (err) { ctl.status('書き込めません: ' + (err && err.message ? err.message : err)); }
        await ctl.refreshCells();
        return;
      }
      if (d.type === 'close') { ctl.close(); return; }
      if (d.type === 'macro' && d.name && !busy) {
        busy = true;
        ctl.status('実行中: ' + d.name + ' …');
        try {
          const fx = await opts.onMacro(d.name, d.values || {});
          ctl.status(fx && fx.error ? 'エラー: ' + fx.error : '');
          if (fx && fx.set && Object.keys(fx.set).length) ctl.set(fx.set);
          if (fx && fx.close) ctl.close();
          else await ctl.refreshCells();
        } finally { busy = false; }
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape' && document.querySelectorAll('.bk-overlay').length &&
          document.querySelectorAll('.bk-overlay')[document.querySelectorAll('.bk-overlay').length - 1] === ov) {
        e.preventDefault(); ctl.close();
      }
    };
    window.addEventListener('message', onMsg);
    document.addEventListener('keydown', onKey, true);
    x.onclick = () => ctl.close();
    return ctl;
  };

  // ---------- ZIP ----------
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  async function deflate(bytes) {
    if (!bytes.length || typeof CompressionStream === 'undefined') return { data: bytes, method: 0 };
    try {
      const cs = new CompressionStream('deflate-raw');
      const w = cs.writable.getWriter(); w.write(bytes); w.close();
      const out = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      return out.length < bytes.length ? { data: out, method: 8 } : { data: bytes, method: 0 };
    } catch (_) { return { data: bytes, method: 0 }; }
  }
  // files: [{ name, text } | { name, bytes }]
  BookKit.zip = async function (files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const d = new Date();
    const time = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
    const date = (((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
    for (const f of files) {
      const name = enc.encode(f.name);
      const raw = f.bytes ? new Uint8Array(f.bytes) : enc.encode(f.text || '');
      const crc = crc32(raw);
      const { data, method } = await deflate(raw);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, method, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, raw.length, true);
      lh.setUint16(26, name.length, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true); ch.setUint16(12, time, true);
      ch.setUint16(14, date, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true);
      ch.setUint32(24, raw.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    }
    const csize = central.reduce((s, p) => s + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, csize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  };
  BookKit.download = function (blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };

  // ---------- ブックのファイル一式 ----------
  // data: { title, sheets:[{name, path, delim, text, buttons}], macros:[{path, text}], forms:[{path, text}], others:[{path,text}] }
  // appHtml: 単体で動く index.html
  BookKit.bookFiles = function (data, appHtml) {
    const root = data.title ? data.title.replace(/[\\/:*?"<>|]+/g, '_') + '/' : '';
    const manifest = {
      format: BookKit.FORMAT, version: 1, title: data.title || '',
      sheets: data.sheets.map((s) => ({ name: s.name, path: s.path, delim: s.delim, buttons: s.buttons || [] })),
      macros: data.macros.map((m) => ({ path: m.path, lang: BookKit.langOf(m.path) })),
      forms: data.forms.map((f) => ({ path: f.path })),
      active: data.active || (data.sheets[0] && data.sheets[0].name) || ''
    };
    const files = [{ name: root + 'book.json', text: JSON.stringify(manifest, null, 2) }];
    data.sheets.forEach((s) => files.push({ name: root + s.path, text: s.text }));
    data.macros.forEach((m) => files.push({ name: root + m.path, text: m.text }));
    data.forms.forEach((f) => files.push({ name: root + f.path, text: f.text }));
    (data.others || []).forEach((o) => files.push({ name: root + o.path, text: o.text, bytes: o.bytes }));
    if (appHtml) files.push({ name: root + 'index.html', text: appHtml });
    return files;
  };
  // 単体版 index.html：テンプレートの差し込み口にデータと部品のソースを入れる
  function scriptSafe(s) { return String(s).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'); }
  BookKit.buildAppHtml = function (template, data, parts) {
    const json = JSON.stringify(data).replace(/</g, '\\u003c');
    return template
      .replace('/*__BOOK_DATA__*/{}', () => json)
      .replace('/*__ENGINE__*/', () => scriptSafe(parts.engine))
      .replace('/*__RUNTIME__*/', () => scriptSafe(parts.runtime))
      .replace('/*__KIT__*/', () => scriptSafe(parts.kit))
      .replace(/__BOOK_TITLE__/g, () => String(data.title || 'ブック').replace(/[<&"]/g, (c) => ({ '<': '&lt;', '&': '&amp;', '"': '&quot;' })[c]));
  };

  global.BookKit = BookKit;
})(typeof window !== 'undefined' ? window : self);
