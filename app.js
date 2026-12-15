(() => {
  'use strict';

  const MAX_HISTORY = 100;
  const DB_NAME = 'JotaPWAEditorDB';
  const DB_VERSION = 2;

  const MOZC_RAW_BASE = 'https://raw.githubusercontent.com/google/mozc/master/src/data/dictionary_oss/';
  const MOZC_FILES_LITE = ['dictionary00.txt'];
  const MOZC_FILES_FULL = [
    'dictionary00.txt', 'dictionary01.txt', 'dictionary02.txt', 'dictionary03.txt', 'dictionary04.txt',
    'dictionary05.txt', 'dictionary06.txt', 'dictionary07.txt', 'dictionary08.txt', 'dictionary09.txt'
  ];

  // DOM要素
  const editor = document.getElementById('editor');
  const editorHighlight = document.getElementById('editorHighlight');
  const tabBarWrapper = document.getElementById('tabBarWrapper');
  const tabBar = document.getElementById('tabBar');
  const mainToolbar = document.getElementById('mainToolbar');
  const btnNewTab = document.getElementById('btnNewTab');
  const btnUndo = document.getElementById('btnUndo');
  const btnRedo = document.getElementById('btnRedo');
  const btnSelectLock = document.getElementById('btnSelectLock');
  const btnSelectAll = document.getElementById('btnSelectAll');
  const btnMoveLeft = document.getElementById('btnMoveLeft');
  const btnMoveUp = document.getElementById('btnMoveUp');
  const btnMoveDown = document.getElementById('btnMoveDown');
  const btnMoveRight = document.getElementById('btnMoveRight');
  const btnTop = document.getElementById('btnTop');
  const btnBottom = document.getElementById('btnBottom');
  const btnWrapToggle = document.getElementById('btnWrapToggle');
  const btnFormatIndent = document.getElementById('btnFormatIndent');
  const btnSearchToggle = document.getElementById('btnSearchToggle');
  const btnSaveModal = document.getElementById('btnSaveModal');
  const btnTheme = document.getElementById('btnTheme');

  // 検索・置換UI
  const searchPanel = document.getElementById('searchPanel');
  const searchInput = document.getElementById('searchInput');
  const replaceInput = document.getElementById('replaceInput');
  const searchCount = document.getElementById('searchCount');
  const btnFindPrev = document.getElementById('btnFindPrev');
  const btnFindNext = document.getElementById('btnFindNext');
  const btnCaseSensitive = document.getElementById('btnCaseSensitive');
  const btnRegex = document.getElementById('btnRegex');
  const btnCloseSearch = document.getElementById('btnCloseSearch');
  const btnReplaceOne = document.getElementById('btnReplaceOne');
  const btnReplaceAll = document.getElementById('btnReplaceAll');

  // 高速スクロールUI
  const fastScrollTrack = document.getElementById('fastScrollTrack');
  const fastScrollThumb = document.getElementById('fastScrollThumb');
  const fastScrollTooltip = document.getElementById('fastScrollTooltip');

  // コンテキストメニューUI（エディタ用＆タブ欄用）
  const contextMenu = document.getElementById('contextMenu');
  const ctxToggleSelectLock = document.getElementById('ctxToggleSelectLock');
  const transformSubmenu = document.getElementById('transformSubmenu');
  const tabContextMenu = document.getElementById('tabContextMenu');
  const tabCtxRename = document.getElementById('tabCtxRename');
  const tabCtxSave = document.getElementById('tabCtxSave');
  const tabCtxClose = document.getElementById('tabCtxClose');

  // タブ名変更モーダルUI
  const renameTabModal = document.getElementById('renameTabModal');
  const btnCloseRenameModal = document.getElementById('btnCloseRenameModal');
  const renameTabInput = document.getElementById('renameTabInput');
  const btnRenameResetAuto = document.getElementById('btnRenameResetAuto');
  const btnRenameApply = document.getElementById('btnRenameApply');

  // IME・Mozc変換モーダルUI
  const imeModal = document.getElementById('imeModal');
  const btnCloseImeModal = document.getElementById('btnCloseImeModal');
  const imeInput = document.getElementById('imeInput');
  const imeStatusLabel = document.getElementById('imeStatusLabel');
  const imeSegments = document.getElementById('imeSegments');
  const mozcSettingsBox = document.getElementById('mozcSettingsBox');
  const mozcDictBadge = document.getElementById('mozcDictBadge');
  const btnFetchMozcLite = document.getElementById('btnFetchMozcLite');
  const btnFetchMozcFull = document.getElementById('btnFetchMozcFull');
  const mozcFileInput = document.getElementById('mozcFileInput');
  const btnClearMozc = document.getElementById('btnClearMozc');
  const mozcProgress = document.getElementById('mozcProgress');
  const btnImeConvertMozc = document.getElementById('btnImeConvertMozc');
  const btnImeConvertOnline = document.getElementById('btnImeConvertOnline');
  const btnImeApply = document.getElementById('btnImeApply');

  // ステータスバー
  const statusCursor = document.getElementById('statusCursor');
  const statusSelection = document.getElementById('statusSelection');
  const statusLength = document.getElementById('statusLength');
  const statusWrap = document.getElementById('statusWrap');
  const statusLang = document.getElementById('statusLang');

  // 保存モーダルUI
  const saveModal = document.getElementById('saveModal');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const modeSingle = document.getElementById('modeSingle');
  const modeZip = document.getElementById('modeZip');
  const singleSaveView = document.getElementById('singleSaveView');
  const zipSaveView = document.getElementById('zipSaveView');
  const singleFilename = document.getElementById('singleFilename');
  const extSuggestions = document.getElementById('extSuggestions');
  const btnDownloadSingle = document.getElementById('btnDownloadSingle');
  const zipFilename = document.getElementById('zipFilename');
  const zipTabList = document.getElementById('zipTabList');
  const btnZipSelectAll = document.getElementById('btnZipSelectAll');
  const btnZipDeselectAll = document.getElementById('btnZipDeselectAll');
  const btnDownloadZip = document.getElementById('btnDownloadZip');

  // アプリ状態
  let db = null;
  let tabs = [];
  let activeTabId = null;
  let tabCounter = 1;
  let isWordWrap = true;

  // Mozc辞書状態
  let mozcMeta = { totalWords: 0, totalReadings: 0, updatedAt: 0 };
  const mozcBucketCache = new Map();

  // 選択ロック用状態
  let isSelectLocked = false;
  let selectAnchor = null;
  let selectFocus = null;
  let pendingSelectionSnapshot = null;

  // スクロール連動選択用
  let lastScrollTop = 0;
  let scrollDeltaAcc = 0;
  let suppressScrollSelection = false;

  // コンテキストメニュー基準座標＆長押し検出
  let lastContextPoint = { x: 0, y: 0 };
  let lastTabContextPoint = { x: 0, y: 0 };
  let contextTargetTabId = null;
  let renameTargetTabId = null;
  let longPressTimer = null;
  let tabLongPressTimer = null;
  let touchStartPos = { x: 0, y: 0 };
  let tabTouchStartPos = { x: 0, y: 0 };
  let imeTargetRange = { start: 0, end: 0 };

  // 検索状態
  let searchCaseSensitive = false;
  let searchUseRegex = false;
  let searchMatches = [];
  let currentMatchIdx = -1;

  // 入力・保存制御用
  let isComposing = false;
  let lastSnapshotTime = 0;
  let saveTimer = null;
  let isDraggingScroll = false;

  // ==========================================
  // 1. IndexedDB 永続化 (v2: state + mozcDict)
  // ==========================================
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains('state')) {
          database.createObjectStore('state', { keyPath: 'key' });
        }
        if (!database.objectStoreNames.contains('mozcDict')) {
          database.createObjectStore('mozcDict', { keyPath: 'prefix' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function loadWorkspace() {
    try {
      db = await openDB();
      const tx = db.transaction('state', 'readonly');
      const store = tx.objectStore('state');

      const [data, metaData] = await Promise.all([
        new Promise((res) => {
          const req = store.get('workspace');
          req.onsuccess = () => res(req.result ? req.result.value : null);
          req.onerror = () => res(null);
        }),
        new Promise((res) => {
          const req = store.get('mozcMeta');
          req.onsuccess = () => res(req.result ? req.result.value : null);
          req.onerror = () => res(null);
        })
      ]);

      if (metaData) {
        mozcMeta = metaData;
      }

      if (data && Array.isArray(data.tabs) && data.tabs.length > 0) {
        tabs = data.tabs;
        activeTabId = data.activeTabId || tabs[0].id;
        tabCounter = data.tabCounter || tabs.length + 1;
        return;
      }
    } catch (err) {
      console.warn('IndexedDB load failed, trying localStorage fallback:', err);
    }

    try {
      const ls = localStorage.getItem('jota_pwa_workspace');
      if (ls) {
        const parsed = JSON.parse(ls);
        if (parsed && Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
          tabs = parsed.tabs;
          activeTabId = parsed.activeTabId || tabs[0].id;
          tabCounter = parsed.tabCounter || tabs.length + 1;
          return;
        }
      }
    } catch (e) {}

    const firstTab = createTabObject('メモ 1', '');
    tabs = [firstTab];
    activeTabId = firstTab.id;
  }

  function saveWorkspaceImmediate() {
    const activeTab = getActiveTab();
    if (activeTab) {
      activeTab.content = editor.value;
      activeTab.selectionStart = editor.selectionStart;
      activeTab.selectionEnd = editor.selectionEnd;
      activeTab.scrollTop = editor.scrollTop;
    }

    const payload = {
      key: 'workspace',
      value: {
        tabs,
        activeTabId,
        tabCounter,
        updatedAt: Date.now()
      }
    };

    if (db) {
      try {
        const tx = db.transaction('state', 'readwrite');
        tx.objectStore('state').put(payload);
      } catch (e) {
        console.warn('IndexedDB save failed:', e);
      }
    }
    try {
      localStorage.setItem('jota_pwa_workspace', JSON.stringify(payload.value));
    } catch (e) {}
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveWorkspaceImmediate, 300);
  }

  // ==========================================
  // 2. Mozc オフライン辞書エンジン (TSV取込 + DP文節変換)
  // ==========================================
  function updateMozcBadge() {
    if (mozcMeta && mozcMeta.totalWords > 0) {
      mozcDictBadge.textContent = `登録済 (${mozcMeta.totalWords.toLocaleString()}語)`;
    } else {
      mozcDictBadge.textContent = '未登録';
    }
  }

  function parseMozcRawTextIntoBuckets(rawText, buckets) {
    let pos = 0;
    const len = rawText.length;
    while (pos < len) {
      let nl = rawText.indexOf('\n', pos);
      if (nl === -1) nl = len;
      let lineEnd = nl;
      if (lineEnd > pos && rawText.charCodeAt(lineEnd - 1) === 13) lineEnd--;

      if (lineEnd > pos && rawText.charCodeAt(pos) !== 35) {
        const t1 = rawText.indexOf('\t', pos);
        if (t1 !== -1 && t1 < lineEnd) {
          const t2 = rawText.indexOf('\t', t1 + 1);
          const t3 = t2 !== -1 ? rawText.indexOf('\t', t2 + 1) : -1;
          const t4 = t3 !== -1 ? rawText.indexOf('\t', t3 + 1) : -1;
          if (t4 !== -1 && t4 < lineEnd) {
            const yomi = rawText.slice(pos, t1);
            const costStr = rawText.slice(t3 + 1, t4);
            const word = rawText.slice(t4 + 1, lineEnd);
            const cost = parseInt(costStr, 10);

            if (yomi && word && !Number.isNaN(cost) && yomi.length <= 24) {
              const prefix = yomi.charAt(0);
              let prefixMap = buckets.get(prefix);
              if (!prefixMap) {
                prefixMap = new Map();
                buckets.set(prefix, prefixMap);
              }
              let wordMap = prefixMap.get(yomi);
              if (!wordMap) {
                wordMap = new Map();
                prefixMap.set(yomi, wordMap);
              }
              const prevCost = wordMap.get(word);
              if (prevCost === undefined || cost < prevCost) {
                wordMap.set(word, cost);
              }
            }
          }
        }
      }
      pos = nl + 1;
    }
  }

  async function saveMozcBucketsToDB(buckets) {
    if (!db) db = await openDB();
    mozcBucketCache.clear();

    await new Promise((resolve, reject) => {
      const tx = db.transaction('mozcDict', 'readwrite');
      tx.objectStore('mozcDict').clear();
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });

    let totalReadings = 0;
    let totalWords = 0;

    const records = [];
    for (const [prefix, prefixMap] of buckets.entries()) {
      const entries = {};
      for (const [yomi, wordMap] of prefixMap.entries()) {
        const sorted = Array.from(wordMap.entries())
          .sort((a, b) => a[1] - b[1])
          .slice(0, 12);
        entries[yomi] = sorted;
        totalReadings++;
        totalWords += sorted.length;
      }
      records.push({ prefix, entries });
    }

    await new Promise((resolve, reject) => {
      const tx = db.transaction(['mozcDict', 'state'], 'readwrite');
      const dictStore = tx.objectStore('mozcDict');
      for (const rec of records) {
        dictStore.put(rec);
      }
      mozcMeta = { totalWords, totalReadings, updatedAt: Date.now() };
      tx.objectStore('state').put({ key: 'mozcMeta', value: mozcMeta });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });

    updateMozcBadge();
  }

  async function importMozcFromUrls(fileList) {
    mozcProgress.classList.remove('hidden');
    const buckets = new Map();
    try {
      for (let i = 0; i < fileList.length; i++) {
        const fname = fileList[i];
        mozcProgress.textContent = `辞書を取得中 (${i + 1}/${fileList.length}): ${fname}...`;
        const res = await fetch(MOZC_RAW_BASE + fname);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        mozcProgress.textContent = `解析中 (${i + 1}/${fileList.length}): ${fname}...`;
        parseMozcRawTextIntoBuckets(text, buckets);
      }
      mozcProgress.textContent = 'IndexedDBへ保存中...';
      await saveMozcBucketsToDB(buckets);
      mozcProgress.textContent = `完了！ ${mozcMeta.totalWords.toLocaleString()}語 をオフライン保存しました。`;
      loadImeCandidatesMozc(imeInput.value);
    } catch (err) {
      mozcProgress.textContent = `取得に失敗しました (${err.message})。オフラインまたは通信環境をご確認ください。`;
    }
  }

  async function importMozcFromLocalFiles(files) {
    if (!files || files.length === 0) return;
    mozcProgress.classList.remove('hidden');
    const buckets = new Map();
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        mozcProgress.textContent = `読込中 (${i + 1}/${files.length}): ${file.name}...`;
        const text = await file.text();
        parseMozcRawTextIntoBuckets(text, buckets);
      }
      mozcProgress.textContent = 'IndexedDBへ保存中...';
      await saveMozcBucketsToDB(buckets);
      mozcProgress.textContent = `完了！ ${mozcMeta.totalWords.toLocaleString()}語 をオフライン保存しました。`;
      loadImeCandidatesMozc(imeInput.value);
    } catch (err) {
      mozcProgress.textContent = `読込エラー: ${err.message}`;
    }
  }

  async function clearMozcDictionary() {
    if (!confirm('保存済みのMozcオフライン辞書を削除しますか？')) return;
    if (!db) db = await openDB();
    mozcBucketCache.clear();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(['mozcDict', 'state'], 'readwrite');
      tx.objectStore('mozcDict').clear();
      mozcMeta = { totalWords: 0, totalReadings: 0, updatedAt: 0 };
      tx.objectStore('state').put({ key: 'mozcMeta', value: mozcMeta });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    updateMozcBadge();
    mozcProgress.classList.remove('hidden');
    mozcProgress.textContent = '辞書を削除しました。';
  }

  async function loadPrefixBucketsForText(text) {
    if (!db) db = await openDB();
    const needed = new Set();
    for (let i = 0; i < text.length; i++) {
      const ch = text.charAt(i);
      if (!mozcBucketCache.has(ch)) needed.add(ch);
    }
    if (needed.size === 0) return;

    await new Promise((resolve) => {
      const tx = db.transaction('mozcDict', 'readonly');
      const store = tx.objectStore('mozcDict');
      let pending = needed.size;
      for (const prefix of needed) {
        const req = store.get(prefix);
        req.onsuccess = () => {
          mozcBucketCache.set(prefix, req.result ? req.result.entries : {});
          if (--pending === 0) resolve();
        };
        req.onerror = () => {
          mozcBucketCache.set(prefix, {});
          if (--pending === 0) resolve();
        };
      }
    });
  }

  function lookupMozcReading(yomi) {
    if (!yomi) return null;
    const entries = mozcBucketCache.get(yomi.charAt(0));
    if (!entries) return null;
    return entries[yomi] || null;
  }

  async function convertWithMozc(rawText) {
    const normalized = romajiToHiragana(rawText).replace(/[\u30a1-\u30f6]/g, (s) =>
      String.fromCharCode(s.charCodeAt(0) - 0x60)
    );
    const target = normalized.slice(0, 200);
    await loadPrefixBucketsForText(target);

    const n = target.length;
    const dp = new Float64Array(n + 1).fill(Infinity);
    const back = new Array(n + 1).fill(null);
    dp[0] = 0;

    const SEG_PENALTY = 4600;
    const isHiragana = (ch) => /^[\u3041-\u3096ー]$/.test(ch);

    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(dp[i])) continue;

      const ch = target.charAt(i);
      const fallbackCost = isHiragana(ch) ? 14000 : 800;
      if (dp[i] + fallbackCost < dp[i + 1]) {
        dp[i + 1] = dp[i] + fallbackCost;
        back[i + 1] = {
          prev: i,
          yomi: ch,
          candidates: [ch],
          isLiteral: !isHiragana(ch)
        };
      }

      const maxLen = Math.min(24, n - i);
      for (let len = 1; len <= maxLen; len++) {
        const sub = target.slice(i, i + len);
        const hits = lookupMozcReading(sub);
        if (hits && hits.length > 0) {
          const bestCost = hits[0][1];
          const nextCost = dp[i] + bestCost + SEG_PENALTY;
          if (nextCost < dp[i + len]) {
            dp[i + len] = nextCost;
            const candWords = hits.map((h) => h[0]);
            if (!candWords.includes(sub)) candWords.push(sub);
            back[i + len] = {
              prev: i,
              yomi: sub,
              candidates: candWords,
              isLiteral: false
            };
          }
        }
      }
    }

    const rawSegments = [];
    let cur = n;
    while (cur > 0 && back[cur]) {
      rawSegments.push(back[cur]);
      cur = back[cur].prev;
    }
    rawSegments.reverse();

    const merged = [];
    for (const seg of rawSegments) {
      const last = merged[merged.length - 1];
      if (seg.isLiteral && last && last.isLiteral) {
        last.yomi += seg.yomi;
        last.candidates = [last.yomi];
      } else {
        merged.push({ ...seg });
      }
    }
    return merged;
  }

  function renderImeSegmentUI(segments) {
    imeSegments.innerHTML = '';
    if (!segments || segments.length === 0) return;

    const chosen = segments.map((seg) => seg.candidates[0]);
    imeInput.value = chosen.join('');

    segments.forEach((seg, segIdx) => {
      const row = document.createElement('div');
      row.className = 'ime-segment-row';

      seg.candidates.slice(0, 10).forEach((cand, candIdx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ime-cand-btn' + (candIdx === 0 ? ' selected' : '');
        b.textContent = cand;
        b.addEventListener('click', () => {
          row.querySelectorAll('.ime-cand-btn').forEach((x) => x.classList.remove('selected'));
          b.classList.add('selected');
          chosen[segIdx] = cand;
          imeInput.value = chosen.join('');
        });
        row.appendChild(b);
      });
      imeSegments.appendChild(row);
    });
  }

  async function loadImeCandidatesMozc(text) {
    imeSegments.innerHTML = '';
    if (!text.trim()) {
      imeStatusLabel.textContent = 'テキストを入力してから変換してください。';
      return;
    }
    if (!mozcMeta || mozcMeta.totalWords === 0) {
      imeStatusLabel.textContent = 'Mozcオフライン辞書が未登録です。下の「Mozcオフライン辞書設定」から辞書を取得・読込するか、オンライン候補をご利用ください。';
      mozcSettingsBox.open = true;
      return;
    }

    imeStatusLabel.textContent = 'Mozcオフライン辞書で変換中...';
    const segments = await convertWithMozc(text);
    imeStatusLabel.textContent = 'Mozcオフライン変換候補（文節ごとに選択可）';
    renderImeSegmentUI(segments);
  }

  function fetchOnlineKanjiCandidates(text) {
    return new Promise((resolve, reject) => {
      const cbName = 'jotaImeCb_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      const script = document.createElement('script');
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('timeout'));
      }, 2800);

      function cleanup() {
        clearTimeout(timer);
        delete window[cbName];
        if (script.parentNode) script.parentNode.removeChild(script);
      }

      window[cbName] = (data) => {
        cleanup();
        resolve(data);
      };

      script.onerror = () => {
        cleanup();
        reject(new Error('network error'));
      };

      const hira = romajiToHiragana(text).replace(/[\u30a1-\u30f6]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0x60));
      script.src = `https://www.google.com/transliterate?langpair=ja-Hira|ja&text=${encodeURIComponent(hira)}&jsonp=${cbName}`;
      document.body.appendChild(script);
    });
  }

  async function loadImeCandidatesOnline(text) {
    imeSegments.innerHTML = '';
    if (!text.trim()) return;
    imeStatusLabel.textContent = 'オンライン変換候補を取得中...';
    try {
      const result = await fetchOnlineKanjiCandidates(text);
      if (!Array.isArray(result) || result.length === 0) {
        imeStatusLabel.textContent = 'オンライン候補が見つかりませんでした。';
        return;
      }
      imeStatusLabel.textContent = 'オンライン変換候補（文節ごとに選択可）';
      const formatted = result.map((seg) => ({
        yomi: seg[0],
        candidates: (seg[1] && seg[1].length > 0) ? seg[1] : [seg[0]]
      }));
      renderImeSegmentUI(formatted);
    } catch (_) {
      imeStatusLabel.textContent = 'オフラインのためオンライン候補を取得できませんでした。Mozcオフライン辞書をご利用ください。';
    }
  }

  // ==========================================
  // 3. 括弧ペア色分け＆背面ハイライト同期
  // ==========================================
  const OPEN_BRACKETS = { '(': ')', '{': '}', '[': ']' };
  const CLOSE_BRACKETS = { ')': '(', '}': '{', ']': '[' };

  function escapeHtmlChar(ch) {
    if (ch === '&') return '&amp;';
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    return ch;
  }

  function syncHighlightScroll() {
    editorHighlight.scrollTop = editor.scrollTop;
    editorHighlight.scrollLeft = editor.scrollLeft;
  }

  function renderHighlight() {
    const text = editor.value;
    const len = text.length;

    const stack = [];
    const bracketInfo = new Map();
    for (let i = 0; i < len; i++) {
      const ch = text[i];
      if (OPEN_BRACKETS[ch]) {
        const depth = stack.length;
        stack.push({ char: ch, index: i, depth });
        bracketInfo.set(i, { depth, matchIndex: -1 });
      } else if (CLOSE_BRACKETS[ch]) {
        const expectedOpen = CLOSE_BRACKETS[ch];
        let foundIdx = -1;
        for (let s = stack.length - 1; s >= 0; s--) {
          if (stack[s].char === expectedOpen) {
            foundIdx = s;
            break;
          }
        }
        if (foundIdx !== -1) {
          const openItem = stack[foundIdx];
          stack.length = foundIdx;
          bracketInfo.set(openItem.index, { depth: openItem.depth, matchIndex: i });
          bracketInfo.set(i, { depth: openItem.depth, matchIndex: openItem.index });
        } else {
          bracketInfo.set(i, { depth: -1, matchIndex: -1 });
        }
      }
    }

    const caret = isSelectLocked && selectFocus !== null ? selectFocus : editor.selectionEnd;
    const activePairSet = new Set();
    for (const idx of [caret - 1, caret]) {
      if (idx >= 0 && idx < len && bracketInfo.has(idx)) {
        const info = bracketInfo.get(idx);
        if (info.matchIndex !== -1) {
          activePairSet.add(idx);
          activePairSet.add(info.matchIndex);
          break;
        }
      }
    }

    let searchHitMap = null;
    if (!searchPanel.classList.contains('hidden') && searchMatches.length > 0) {
      searchHitMap = new Uint8Array(len);
      for (const m of searchMatches) {
        for (let k = m.start; k < m.end && k < len; k++) {
          searchHitMap[k] = 1;
        }
      }
    }

    const out = [];
    let inSearchHit = false;

    for (let i = 0; i < len; i++) {
      const hit = searchHitMap ? searchHitMap[i] === 1 : false;
      if (hit && !inSearchHit) {
        out.push('<span class="hl-search">');
        inSearchHit = true;
      } else if (!hit && inSearchHit) {
        out.push('</span>');
        inSearchHit = false;
      }

      const ch = text[i];
      if (bracketInfo.has(i)) {
        const info = bracketInfo.get(i);
        const classes = [];
        if (info.matchIndex === -1) {
          classes.push('brk-unmatched');
        } else {
          classes.push('brk-' + (info.depth % 6));
          if (activePairSet.has(i)) classes.push('brk-match');
        }
        out.push(`<span class="${classes.join(' ')}">${escapeHtmlChar(ch)}</span>`);
      } else {
        out.push(escapeHtmlChar(ch));
      }
    }
    if (inSearchHit) out.push('</span>');
    out.push('\u200b');

    editorHighlight.innerHTML = out.join('');
    syncHighlightScroll();
  }

  // ==========================================
  // 4. タブ管理（手動リネーム対応）
  // ==========================================
  function createTabObject(title, content = '') {
    return {
      id: 'tab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      title,
      isCustomTitle: false,
      content,
      selectionStart: 0,
      selectionEnd: 0,
      scrollTop: 0,
      undoStack: [],
      redoStack: []
    };
  }

  function getActiveTab() {
    return tabs.find((t) => t.id === activeTabId) || tabs[0];
  }

  function deriveTabTitle(tab) {
    if (!tab.content) return tab.title;
    const firstLine = tab.content.split(/\r?\n/)[0].trim();
    if (!firstLine) return tab.title;
    return firstLine.slice(0, 18) + (firstLine.length > 18 ? '…' : '');
  }

  function getTabDisplayTitle(tab) {
    if (tab.isCustomTitle && tab.title) return tab.title;
    return tab.content.trim() ? deriveTabTitle(tab) : tab.title;
  }

  function renderTabs() {
    tabBar.innerHTML = '';
    tabs.forEach((tab) => {
      const el = document.createElement('div');
      el.className = 'tab-item' + (tab.id === activeTabId ? ' active' : '');
      el.role = 'tab';
      el.dataset.tabId = tab.id;

      const displayTitle = getTabDisplayTitle(tab);
      const titleSpan = document.createElement('span');
      titleSpan.className = 'tab-title';
      titleSpan.textContent = displayTitle;
      titleSpan.title = displayTitle;

      const closeBtn = document.createElement('span');
      closeBtn.className = 'tab-close';
      closeBtn.textContent = '×';
      closeBtn.title = 'タブを閉じる';
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTab(tab.id);
      });

      el.appendChild(titleSpan);
      el.appendChild(closeBtn);
      el.addEventListener('click', () => switchTab(tab.id));
      tabBar.appendChild(el);
    });

    const activeEl = tabBar.querySelector('.tab-item.active');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }

  function switchTab(id) {
    const prev = getActiveTab();
    if (prev) {
      prev.content = editor.value;
      prev.selectionStart = editor.selectionStart;
      prev.selectionEnd = editor.selectionEnd;
      prev.scrollTop = editor.scrollTop;
    }

    activeTabId = id;
    const next = getActiveTab();
    if (!next) return;

    suppressScrollSelection = true;
    editor.value = next.content;
    editor.setSelectionRange(next.selectionStart || 0, next.selectionEnd || 0);
    editor.scrollTop = next.scrollTop || 0;
    lastScrollTop = editor.scrollTop;
    scrollDeltaAcc = 0;
    setTimeout(() => { suppressScrollSelection = false; }, 50);

    resetSelectLock();
    renderTabs();
    updateHistoryButtons();
    if (!searchPanel.classList.contains('hidden')) {
      runSearch(false);
    }
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    scheduleSave();
  }

  function addNewTab() {
    const newTab = createTabObject(`メモ ${tabCounter++}`, '');
    tabs.push(newTab);
    switchTab(newTab.id);
  }

  function closeTab(id) {
    const idx = tabs.findIndex((t) => t.id === id);
    if (idx === -1) return;

    const target = tabs[idx];
    const currentText = id === activeTabId ? editor.value : target.content;
    if (currentText.length > 0) {
      if (!confirm(`「${getTabDisplayTitle(target)}」を閉じますか？`)) return;
    }

    if (tabs.length === 1) {
      const fresh = createTabObject(`メモ ${tabCounter++}`, '');
      tabs = [fresh];
      activeTabId = fresh.id;
      editor.value = '';
      switchTab(fresh.id);
      return;
    }

    tabs.splice(idx, 1);
    if (activeTabId === id) {
      const nextIdx = Math.min(idx, tabs.length - 1);
      activeTabId = tabs[nextIdx].id;
      const next = getActiveTab();
      suppressScrollSelection = true;
      editor.value = next.content;
      editor.setSelectionRange(next.selectionStart || 0, next.selectionEnd || 0);
      editor.scrollTop = next.scrollTop || 0;
      lastScrollTop = editor.scrollTop;
      setTimeout(() => { suppressScrollSelection = false; }, 50);
    }

    renderTabs();
    updateHistoryButtons();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    scheduleSave();
  }

  function openRenameModal(tabId) {
    renameTargetTabId = tabId || activeTabId;
    const target = tabs.find((t) => t.id === renameTargetTabId);
    if (!target) return;

    renameTabInput.value = getTabDisplayTitle(target);
    renameTabModal.classList.remove('hidden');
    setTimeout(() => {
      renameTabInput.focus();
      renameTabInput.select();
    }, 50);
  }

  function applyTabRename() {
    const target = tabs.find((t) => t.id === renameTargetTabId);
    const nextName = renameTabInput.value.trim();
    if (target && nextName) {
      target.title = nextName;
      target.isCustomTitle = true;
      renderTabs();
      saveWorkspaceImmediate();
    }
    renameTabModal.classList.add('hidden');
  }

  function resetTabRenameAuto() {
    const target = tabs.find((t) => t.id === renameTargetTabId);
    if (target) {
      target.isCustomTitle = false;
      if (!target.title || target.title.trim() === '') {
        target.title = `メモ ${tabCounter++}`;
      }
      renderTabs();
      saveWorkspaceImmediate();
    }
    renameTabModal.classList.add('hidden');
  }

  // ==========================================
  // 5. Undo / Redo (最大100回)
  // ==========================================
  function pushUndoSnapshot(force = false) {
    const tab = getActiveTab();
    if (!tab) return;

    const now = Date.now();
    const currentState = {
      value: editor.value,
      start: editor.selectionStart,
      end: editor.selectionEnd
    };

    const top = tab.undoStack[tab.undoStack.length - 1];
    if (top && top.value === currentState.value) return;

    if (!force && top && now - lastSnapshotTime < 450 && Math.abs(currentState.value.length - top.value.length) <= 2) {
      lastSnapshotTime = now;
      return;
    }

    tab.undoStack.push(currentState);
    if (tab.undoStack.length > MAX_HISTORY) {
      tab.undoStack.shift();
    }
    tab.redoStack = [];
    lastSnapshotTime = now;
    updateHistoryButtons();
  }

  function performUndo(keepButtonFocus = false) {
    const tab = getActiveTab();
    if (!tab || tab.undoStack.length === 0) return;

    tab.redoStack.push({
      value: editor.value,
      start: editor.selectionStart,
      end: editor.selectionEnd
    });
    if (tab.redoStack.length > MAX_HISTORY) tab.redoStack.shift();

    const prev = tab.undoStack.pop();
    editor.value = prev.value;
    if (!keepButtonFocus) editor.focus();
    editor.setSelectionRange(prev.start, prev.end);
    tab.content = prev.value;

    updateHistoryButtons();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    scheduleSave();
  }

  function performRedo(keepButtonFocus = false) {
    const tab = getActiveTab();
    if (!tab || tab.redoStack.length === 0) return;

    tab.undoStack.push({
      value: editor.value,
      start: editor.selectionStart,
      end: editor.selectionEnd
    });
    if (tab.undoStack.length > MAX_HISTORY) tab.undoStack.shift();

    const next = tab.redoStack.pop();
    editor.value = next.value;
    if (!keepButtonFocus) editor.focus();
    editor.setSelectionRange(next.start, next.end);
    tab.content = next.value;

    updateHistoryButtons();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    scheduleSave();
  }

  function updateHistoryButtons() {
    const tab = getActiveTab();
    btnUndo.disabled = !tab || tab.undoStack.length === 0;
    btnRedo.disabled = !tab || tab.redoStack.length === 0;
  }

  // ==========================================
  // 6. 選択ロック・上下左右移動・スクロール連動
  // ==========================================
  function toggleSelectLock() {
    const snap = pendingSelectionSnapshot;
    pendingSelectionSnapshot = null;

    const start = snap ? snap.start : editor.selectionStart;
    const end = snap ? snap.end : editor.selectionEnd;
    const dir = snap ? snap.dir : (editor.selectionDirection || 'forward');
    const savedScroll = snap ? snap.scrollTop : editor.scrollTop;

    isSelectLocked = !isSelectLocked;
    btnSelectLock.classList.toggle('active', isSelectLocked);
    editor.classList.toggle('select-locked', isSelectLocked);

    if (isSelectLocked) {
      if (dir === 'backward') {
        selectAnchor = end;
        selectFocus = start;
      } else {
        selectAnchor = start;
        selectFocus = end;
      }
      lastScrollTop = savedScroll;
      scrollDeltaAcc = 0;
    } else {
      selectAnchor = null;
      selectFocus = null;
      scrollDeltaAcc = 0;
    }

    btnSelectLock.blur();
    suppressScrollSelection = true;
    editor.focus({ preventScroll: true });
    editor.setSelectionRange(start, end, dir);
    editor.scrollTop = savedScroll;
    syncHighlightScroll();

    requestAnimationFrame(() => {
      editor.setSelectionRange(start, end, dir);
      editor.scrollTop = savedScroll;
      syncHighlightScroll();
      suppressScrollSelection = false;
      renderHighlight();
      updateStatusBar();
    });
  }

  function resetSelectLock() {
    isSelectLocked = false;
    selectAnchor = null;
    selectFocus = null;
    scrollDeltaAcc = 0;
    btnSelectLock.classList.remove('active');
    editor.classList.remove('select-locked');
  }

  function applyLockRange(newFocus, preserveScroll = false) {
    if (!isSelectLocked || selectAnchor === null) return;
    const clamped = Math.max(0, Math.min(editor.value.length, newFocus));
    selectFocus = clamped;
    const start = Math.min(selectAnchor, selectFocus);
    const end = Math.max(selectAnchor, selectFocus);
    const dir = selectFocus < selectAnchor ? 'backward' : 'forward';

    const savedScroll = editor.scrollTop;
    editor.setSelectionRange(start, end, dir);
    if (preserveScroll) {
      editor.scrollTop = savedScroll;
      syncHighlightScroll();
    }
  }

  function getLineAndCol(text, pos) {
    const clamped = Math.max(0, Math.min(text.length, pos));
    const lines = text.slice(0, clamped).split('\n');
    return {
      lineIdx: lines.length - 1,
      col: lines[lines.length - 1].length
    };
  }

  function getOffsetFromLineCol(text, targetLineIdx, targetCol) {
    const lines = text.split('\n');
    const clampedLine = Math.max(0, Math.min(lines.length - 1, targetLineIdx));
    let offset = 0;
    for (let i = 0; i < clampedLine; i++) {
      offset += lines[i].length + 1;
    }
    offset += Math.min(targetCol, lines[clampedLine].length);
    return offset;
  }

  function ensureCaretVisible(pos) {
    const text = editor.value;
    const { lineIdx } = getLineAndCol(text, pos);
    const totalLines = Math.max(1, text.split('\n').length);
    const lineHeight = parseFloat(getComputedStyle(editor).lineHeight) || 23.25;
    const approxY = lineIdx * lineHeight;

    suppressScrollSelection = true;
    if (approxY < editor.scrollTop + lineHeight) {
      editor.scrollTop = Math.max(0, approxY - lineHeight);
    } else if (approxY > editor.scrollTop + editor.clientHeight - lineHeight * 2) {
      const maxTop = Math.max(0, totalLines * lineHeight - editor.clientHeight + 40);
      editor.scrollTop = Math.min(maxTop, approxY - editor.clientHeight + lineHeight * 2.5);
    }
    lastScrollTop = editor.scrollTop;
    syncHighlightScroll();
    updateFastScrollbar();
    setTimeout(() => { suppressScrollSelection = false; }, 30);
  }

  function moveCaret(direction, lineStep = 1, preserveScroll = false) {
    const text = editor.value;
    const currentFocus = isSelectLocked && selectFocus !== null
      ? selectFocus
      : (editor.selectionDirection === 'backward' ? editor.selectionStart : editor.selectionEnd);

    let newPos = currentFocus;
    if (direction === 'left') {
      newPos = Math.max(0, currentFocus - 1);
    } else if (direction === 'right') {
      newPos = Math.min(text.length, currentFocus + 1);
    } else if (direction === 'up') {
      const { lineIdx, col } = getLineAndCol(text, currentFocus);
      newPos = lineIdx === 0 ? 0 : getOffsetFromLineCol(text, lineIdx - lineStep, col);
    } else if (direction === 'down') {
      const { lineIdx, col } = getLineAndCol(text, currentFocus);
      const totalLines = text.split('\n').length;
      newPos = lineIdx >= totalLines - 1 ? text.length : getOffsetFromLineCol(text, lineIdx + lineStep, col);
    } else if (direction === 'home') {
      const { lineIdx } = getLineAndCol(text, currentFocus);
      newPos = getOffsetFromLineCol(text, lineIdx, 0);
    } else if (direction === 'end') {
      const { lineIdx } = getLineAndCol(text, currentFocus);
      const lines = text.split('\n');
      newPos = getOffsetFromLineCol(text, lineIdx, lines[lineIdx].length);
    }

    if (isSelectLocked && selectAnchor !== null) {
      applyLockRange(newPos, preserveScroll);
    } else {
      const savedScroll = editor.scrollTop;
      editor.setSelectionRange(newPos, newPos);
      if (preserveScroll) editor.scrollTop = savedScroll;
    }

    if (!preserveScroll) {
      ensureCaretVisible(newPos);
    }
    renderHighlight();
    updateStatusBar();
  }

  function handleScrollSelectionSync() {
    const currentTop = editor.scrollTop;
    const deltaY = currentTop - lastScrollTop;
    lastScrollTop = currentTop;

    if (suppressScrollSelection || !isSelectLocked || selectAnchor === null) {
      scrollDeltaAcc = 0;
      return;
    }

    const lineHeight = parseFloat(getComputedStyle(editor).lineHeight) || 23.25;
    scrollDeltaAcc += deltaY;
    const lineDiff = Math.trunc(scrollDeltaAcc / lineHeight);

    if (lineDiff !== 0) {
      scrollDeltaAcc -= lineDiff * lineHeight;
      if (lineDiff > 0) {
        moveCaret('down', lineDiff, true);
      } else {
        moveCaret('up', Math.abs(lineDiff), true);
      }
    }
  }

  function selectAllText() {
    editor.setSelectionRange(0, editor.value.length, 'forward');
    if (isSelectLocked) {
      selectAnchor = 0;
      selectFocus = editor.value.length;
    }
    renderHighlight();
    updateStatusBar();
  }

  function jumpToTop() {
    suppressScrollSelection = true;
    if (isSelectLocked && selectAnchor !== null) {
      applyLockRange(0, false);
    } else {
      editor.setSelectionRange(0, 0);
    }
    editor.scrollTop = 0;
    lastScrollTop = 0;
    scrollDeltaAcc = 0;
    syncHighlightScroll();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    setTimeout(() => { suppressScrollSelection = false; }, 50);
  }

  function jumpToBottom() {
    suppressScrollSelection = true;
    const len = editor.value.length;
    if (isSelectLocked && selectAnchor !== null) {
      applyLockRange(len, false);
    } else {
      editor.setSelectionRange(len, len);
    }
    editor.scrollTop = editor.scrollHeight;
    lastScrollTop = editor.scrollTop;
    scrollDeltaAcc = 0;
    syncHighlightScroll();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    setTimeout(() => { suppressScrollSelection = false; }, 50);
  }

  // ==========================================
  // 7. 高速スクロールバー＆折返し設定
  // ==========================================
  function updateFastScrollbar() {
    const scrollHeight = editor.scrollHeight;
    const clientHeight = editor.clientHeight;
    const trackHeight = fastScrollTrack.clientHeight;

    if (scrollHeight <= clientHeight) {
      fastScrollThumb.style.display = 'none';
      return;
    }

    fastScrollThumb.style.display = 'block';
    const ratio = clientHeight / scrollHeight;
    const thumbHeight = Math.max(32, Math.floor(trackHeight * ratio));
    const maxScrollTop = scrollHeight - clientHeight;
    const scrollRatio = maxScrollTop > 0 ? editor.scrollTop / maxScrollTop : 0;
    const maxThumbTop = trackHeight - thumbHeight;
    const thumbTop = Math.floor(scrollRatio * maxThumbTop);

    fastScrollThumb.style.height = thumbHeight + 'px';
    fastScrollThumb.style.top = thumbTop + 'px';
  }

  function handleFastScrollPointer(clientY) {
    const rect = fastScrollTrack.getBoundingClientRect();
    const thumbHeight = fastScrollThumb.offsetHeight || 32;
    const usableTrack = Math.max(1, rect.height - thumbHeight);
    const offsetY = clientY - rect.top - thumbHeight / 2;
    const ratio = Math.min(1, Math.max(0, offsetY / usableTrack));

    const maxScrollTop = editor.scrollHeight - editor.clientHeight;
    editor.scrollTop = ratio * maxScrollTop;
    syncHighlightScroll();
    handleScrollSelectionSync();
    updateFastScrollbar();

    const totalLines = editor.value.split('\n').length;
    const approxLine = Math.max(1, Math.round(ratio * (totalLines - 1)) + 1);
    const pct = Math.round(ratio * 100);
    fastScrollTooltip.textContent = `${pct}% (${approxLine}/${totalLines}行)`;
    fastScrollTooltip.classList.remove('hidden');
  }

  fastScrollTrack.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    isDraggingScroll = true;
    fastScrollTrack.classList.add('dragging');
    fastScrollTrack.setPointerCapture(e.pointerId);
    handleFastScrollPointer(e.clientY);
  });

  fastScrollTrack.addEventListener('pointermove', (e) => {
    if (!isDraggingScroll) return;
    handleFastScrollPointer(e.clientY);
  });

  const endFastScroll = (e) => {
    if (!isDraggingScroll) return;
    isDraggingScroll = false;
    fastScrollTrack.classList.remove('dragging');
    fastScrollTooltip.classList.add('hidden');
    if (e.pointerId !== undefined) {
      try { fastScrollTrack.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    scheduleSave();
  };
  fastScrollTrack.addEventListener('pointerup', endFastScroll);
  fastScrollTrack.addEventListener('pointercancel', endFastScroll);

  function applyWordWrapUI() {
    editor.classList.toggle('no-wrap', !isWordWrap);
    editorHighlight.classList.toggle('no-wrap', !isWordWrap);
    btnWrapToggle.classList.toggle('active', isWordWrap);
    statusWrap.textContent = isWordWrap ? '折返:ON' : '折返:OFF';
    syncHighlightScroll();
    updateFastScrollbar();
  }

  function toggleWordWrap() {
    isWordWrap = !isWordWrap;
    localStorage.setItem('jota_pwa_wrap', isWordWrap ? '1' : '0');
    applyWordWrapUI();
  }

  // ==========================================
  // 8. プログラミング判定＆行頭揃え (オートインデント・一括整形)
  // ==========================================
  const CODE_EXTS = new Set(['js', 'ts', 'html', 'css', 'json', 'py', 'sh', 'sql', 'yaml', 'xml', 'java', 'c', 'go', 'rs']);

  function isProgrammingContent() {
    const detected = detectLanguageAndExt(editor.value);
    return CODE_EXTS.has(detected.ext) ? detected.ext : null;
  }

  function formatIndentation(onlySelection = false) {
    const ext = isProgrammingContent();
    const text = editor.value;
    const hasSelection = onlySelection && editor.selectionEnd > editor.selectionStart;

    let startLine = 0;
    let endLine = text.split('\n').length - 1;
    if (hasSelection) {
      startLine = getLineAndCol(text, editor.selectionStart).lineIdx;
      endLine = getLineAndCol(text, editor.selectionEnd).lineIdx;
    }

    const lines = text.split('\n');
    let indentLevel = 0;
    const indentUnit = '  ';
    const isMarkup = ext === 'html' || ext === 'xml';
    const isPythonLike = ext === 'py' || ext === 'yaml';

    if (hasSelection && startLine > 0) {
      const prevLeading = (lines[startLine - 1].match(/^[ \t]*/) || [''])[0].replace(/\t/g, indentUnit);
      indentLevel = Math.floor(prevLeading.length / indentUnit.length);
    }

    pushUndoSnapshot(true);

    for (let i = startLine; i <= endLine; i++) {
      const raw = lines[i];
      const trimmed = raw.trim();
      if (!trimmed) {
        lines[i] = '';
        continue;
      }

      if (isMarkup) {
        if (/^<\/[a-zA-Z0-9:_-]+>/.test(trimmed)) {
          indentLevel = Math.max(0, indentLevel - 1);
        }
        lines[i] = indentUnit.repeat(indentLevel) + trimmed;
        const opens = (trimmed.match(/<[a-zA-Z0-9:_-]+(?:\s[^>]*)?(?<!\/)>/g) || []).filter(
          (tag) => !/^<(br|hr|img|input|meta|link|area|base|col|embed|param|source|track|wbr)\b/i.test(tag)
        ).length;
        const closes = (trimmed.match(/<\/[a-zA-Z0-9:_-]+>/g) || []).length;
        const startsWithClose = /^<\/[a-zA-Z0-9:_-]+>/.test(trimmed) ? 1 : 0;
        indentLevel = Math.max(0, indentLevel + opens - (closes - startsWithClose));
      } else if (isPythonLike) {
        const leadingSpaces = (raw.match(/^[ \t]*/) || [''])[0].replace(/\t/g, indentUnit).length;
        const normalizedLevel = Math.round(leadingSpaces / 2);
        lines[i] = indentUnit.repeat(normalizedLevel) + trimmed;
      } else {
        const startsWithClose = /^[}\])]/.test(trimmed);
        if (startsWithClose) {
          indentLevel = Math.max(0, indentLevel - 1);
        }

        lines[i] = indentUnit.repeat(indentLevel) + trimmed;

        let delta = 0;
        let inSingle = false;
        let inDouble = false;
        let inBacktick = false;
        for (let c = 0; c < trimmed.length; c++) {
          const ch = trimmed[c];
          const prev = c > 0 ? trimmed[c - 1] : '';
          if (ch === "'" && !inDouble && !inBacktick && prev !== '\\') inSingle = !inSingle;
          else if (ch === '"' && !inSingle && !inBacktick && prev !== '\\') inDouble = !inDouble;
          else if (ch === '`' && !inSingle && !inDouble && prev !== '\\') inBacktick = !inBacktick;
          else if (!inSingle && !inDouble && !inBacktick) {
            if (ch === '{' || ch === '[' || ch === '(') delta++;
            else if (ch === '}' || ch === ']' || ch === ')') {
              if (!(c === 0 && startsWithClose)) delta--;
            }
          }
        }
        indentLevel = Math.max(0, indentLevel + delta);
      }
    }

    const savedScroll = editor.scrollTop;
    const formatted = lines.join('\n');
    editor.value = formatted;
    getActiveTab().content = formatted;
    editor.scrollTop = savedScroll;
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    scheduleSave();
  }

  // ==========================================
  // 9. コンテキストメニュー（エディタ＆タブ欄・絶対に画面外に出さない）
  // ==========================================
  function repositionMenu(menuEl, x, y) {
    const vv = window.visualViewport;
    const vpLeft = vv ? vv.offsetLeft : 0;
    const vpTop = vv ? vv.offsetTop : 0;
    const vpWidth = vv ? vv.width : window.innerWidth;
    const vpHeight = vv ? vv.height : window.innerHeight;
    const pad = 8;

    menuEl.style.maxHeight = Math.max(120, vpHeight - pad * 2) + 'px';
    menuEl.style.maxWidth = Math.max(160, vpWidth - pad * 2) + 'px';

    const rect = menuEl.getBoundingClientRect();
    const minX = vpLeft + pad;
    const maxX = Math.max(minX, vpLeft + vpWidth - rect.width - pad);
    const minY = vpTop + pad;
    const maxY = Math.max(minY, vpTop + vpHeight - rect.height - pad);

    const clampedX = Math.min(Math.max(x, minX), maxX);
    const clampedY = Math.min(Math.max(y, minY), maxY);

    menuEl.style.left = clampedX + 'px';
    menuEl.style.top = clampedY + 'px';
  }

  function showContextMenu(x, y) {
    hideTabContextMenu();
    lastContextPoint = { x, y };

    pendingSelectionSnapshot = {
      start: editor.selectionStart,
      end: editor.selectionEnd,
      dir: editor.selectionDirection || 'forward',
      scrollTop: editor.scrollTop
    };

    ctxToggleSelectLock.textContent = isSelectLocked ? '選択中解除🔓️' : '選択中🔒️';
    ctxToggleSelectLock.disabled = false;

    const hasSelection = editor.selectionEnd > editor.selectionStart;
    contextMenu.querySelectorAll('[data-action]').forEach((btn) => {
      const act = btn.dataset.action;
      if (['copy', 'cut', 'toggleTransform', 'delete', 'setSearch', 'setReplaceFrom', 'setReplaceTo'].includes(act)) {
        btn.disabled = !hasSelection;
      }
    });

    transformSubmenu.classList.add('hidden');
    contextMenu.classList.remove('hidden');
    repositionMenu(contextMenu, x, y);
  }

  function hideContextMenu() {
    contextMenu.classList.add('hidden');
    transformSubmenu.classList.add('hidden');
  }

  function showTabContextMenu(x, y, targetTabId) {
    hideContextMenu();
    lastTabContextPoint = { x, y };
    contextTargetTabId = targetTabId || null;

    const effectiveTab = tabs.find((t) => t.id === (contextTargetTabId || activeTabId)) || getActiveTab();
    const label = effectiveTab ? getTabDisplayTitle(effectiveTab) : '';

    if (contextTargetTabId) {
      tabCtxRename.textContent = `✏️ 「${label}」の名前を変更`;
      tabCtxSave.textContent = `💾 「${label}」を保存`;
      tabCtxClose.disabled = false;
    } else {
      tabCtxRename.textContent = '✏️ 現在のタブ名を変更';
      tabCtxSave.textContent = '💾 現在のタブを保存';
      tabCtxClose.disabled = true;
    }

    tabContextMenu.classList.remove('hidden');
    repositionMenu(tabContextMenu, x, y);
  }

  function hideTabContextMenu() {
    tabContextMenu.classList.add('hidden');
  }

  function replaceSelectionText(newText) {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    pushUndoSnapshot(true);

    const savedScroll = editor.scrollTop;
    editor.value = editor.value.slice(0, start) + newText + editor.value.slice(end);
    const nextPos = start + newText.length;

    if (newText.length > 0 && isSelectLocked) {
      selectAnchor = start;
      selectFocus = nextPos;
      editor.setSelectionRange(start, nextPos);
    } else {
      editor.setSelectionRange(nextPos, nextPos);
      if (isSelectLocked) {
        selectAnchor = nextPos;
        selectFocus = nextPos;
      }
    }

    editor.scrollTop = savedScroll;
    getActiveTab().content = editor.value;
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    scheduleSave();
  }

  function romajiToHiragana(str) {
    const table = {
      ltsu: 'っ', xtsu: 'っ', sha: 'しゃ', shi: 'し', shu: 'しゅ', she: 'しぇ', sho: 'しょ',
      cha: 'ちゃ', chi: 'ち', chu: 'ちゅ', che: 'ちぇ', cho: 'ちょ',
      tsu: 'つ', kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
      gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
      nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
      hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
      bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
      pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
      mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
      rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
      ja: 'じゃ', ji: 'じ', ju: 'じゅ', je: 'じぇ', jo: 'じょ',
      jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
      fa: 'ふぁ', fi: 'ふぃ', fu: 'ふ', fe: 'ふぇ', fo: 'ふぉ',
      ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
      sa: 'さ', si: 'し', su: 'す', se: 'せ', so: 'そ',
      ta: 'た', ti: 'ち', tu: 'つ', te: 'て', to: 'と',
      na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
      ha: 'は', hi: 'ひ', hu: 'ふ', he: 'へ', ho: 'ほ',
      ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
      ya: 'や', yu: 'ゆ', yo: 'よ',
      ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
      wa: 'わ', wi: 'うぃ', we: 'うぇ', wo: 'を', nn: 'ん', "n'": 'ん',
      ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
      za: 'ざ', zi: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
      da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
      ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
      pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
      xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ',
      la: 'ぁ', li: 'ぃ', lu: 'ぅ', le: 'ぇ', lo: 'ぉ',
      xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', lya: 'ゃ', lyu: 'ゅ', lyo: 'ょ',
      a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お', '-': 'ー'
    };

    const s = str;
    let res = '';
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (!/[a-zA-Z'-]/.test(ch)) {
        res += ch;
        i++;
        continue;
      }
      const lower = s.slice(i, i + 4).toLowerCase();
      if (i + 1 < s.length && lower[0] === lower[1] && /[bcdfghjklmpqrstvwxyz]/.test(lower[0]) && lower[0] !== 'n') {
        res += 'っ';
        i++;
        continue;
      }
      if (lower[0] === 'n' && i + 1 < s.length && /[a-zA-Z]/.test(s[i + 1]) && !/[aiueoyn']/.test(lower[1])) {
        res += 'ん';
        i++;
        continue;
      }
      let matched = false;
      for (let len = 4; len >= 1; len--) {
        const sub = lower.slice(0, len);
        if (table[sub]) {
          res += table[sub];
          i += len;
          matched = true;
          break;
        }
      }
      if (!matched) {
        res += ch;
        i++;
      }
    }
    return res.replace(/n$/, 'ん');
  }

  function openImeModal() {
    imeTargetRange = { start: editor.selectionStart, end: editor.selectionEnd };
    const selected = editor.value.slice(imeTargetRange.start, imeTargetRange.end);
    imeInput.value = selected;
    mozcProgress.classList.add('hidden');
    updateMozcBadge();
    imeModal.classList.remove('hidden');

    if (mozcMeta && mozcMeta.totalWords > 0) {
      mozcSettingsBox.open = false;
      loadImeCandidatesMozc(selected);
    } else {
      mozcSettingsBox.open = true;
      imeSegments.innerHTML = '';
      imeStatusLabel.textContent = 'オフライン変換を行うにはMozc辞書を取得または読み込んでください（オンライン候補ボタンも利用できます）。';
    }

    setTimeout(() => {
      imeInput.focus();
      imeInput.select();
    }, 50);
  }

  function applyTextTransform(type) {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    if (end <= start) return;

    if (type === 'ime') {
      hideContextMenu();
      openImeModal();
      return;
    }

    const selected = editor.value.slice(start, end);
    let converted = selected;

    switch (type) {
      case 'romaji2hira':
        converted = romajiToHiragana(selected);
        break;
      case 'upper':
        converted = selected.toUpperCase();
        break;
      case 'lower':
        converted = selected.toLowerCase();
        break;
      case 'halfwidth':
        converted = selected
          .replace(/[！-～]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
          .replace(/　/g, ' ');
        break;
      case 'fullwidth':
        converted = selected
          .replace(/[!-~]/g, (s) => String.fromCharCode(s.charCodeAt(0) + 0xfee0))
          .replace(/ /g, '　');
        break;
      case 'katakana':
        converted = selected.replace(/[\u3041-\u3096]/g, (s) => String.fromCharCode(s.charCodeAt(0) + 0x60));
        break;
      case 'hiragana':
        converted = selected.replace(/[\u30a1-\u30f6]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0x60));
        break;
      case 'trim':
        converted = selected.split(/\r?\n/).map((line) => line.trim()).join('\n');
        break;
    }

    replaceSelectionText(converted);
    hideContextMenu();
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }

  contextMenu.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;

    if (btn.dataset.transform) {
      applyTextTransform(btn.dataset.transform);
      return;
    }

    const action = btn.dataset.action;
    const snap = pendingSelectionSnapshot;
    const selStart = snap ? snap.start : editor.selectionStart;
    const selEnd = snap ? snap.end : editor.selectionEnd;
    const selectedText = editor.value.slice(selStart, selEnd);

    switch (action) {
      case 'toggleSelectLock':
        hideContextMenu();
        toggleSelectLock();
        break;
      case 'copy':
        if (selectedText) await copyToClipboard(selectedText);
        hideContextMenu();
        break;
      case 'cut':
        if (selectedText) {
          await copyToClipboard(selectedText);
          editor.setSelectionRange(selStart, selEnd);
          replaceSelectionText('');
        }
        hideContextMenu();
        break;
      case 'paste':
        try {
          const clipText = await navigator.clipboard.readText();
          editor.setSelectionRange(selStart, selEnd);
          replaceSelectionText(clipText);
        } catch (_) {
          alert('ブラウザの権限設定により貼り付けを読み取れませんでした。Ctrl+V / 端末の貼り付け機能をご利用ください。');
        }
        hideContextMenu();
        break;
      case 'toggleTransform':
        transformSubmenu.classList.toggle('hidden');
        repositionMenu(contextMenu, lastContextPoint.x, lastContextPoint.y);
        break;
      case 'formatIndent':
        editor.setSelectionRange(selStart, selEnd);
        formatIndentation(true);
        hideContextMenu();
        break;
      case 'delete':
        if (selectedText) {
          editor.setSelectionRange(selStart, selEnd);
          replaceSelectionText('');
        }
        hideContextMenu();
        break;
      case 'setSearch':
      case 'setReplaceFrom':
        if (selectedText) {
          searchPanel.classList.remove('hidden');
          btnSearchToggle.classList.add('active');
          searchInput.value = selectedText;
          runSearch(true);
        }
        hideContextMenu();
        break;
      case 'setReplaceTo':
        if (selectedText) {
          searchPanel.classList.remove('hidden');
          btnSearchToggle.classList.add('active');
          replaceInput.value = selectedText;
          replaceInput.focus();
        }
        hideContextMenu();
        break;
    }
  });

  // タブ欄用コンテキストメニュー操作
  tabContextMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;

    const action = btn.dataset.tabAction;
    hideTabContextMenu();

    switch (action) {
      case 'newTab':
        addNewTab();
        break;
      case 'renameTab':
        openRenameModal(contextTargetTabId || activeTabId);
        break;
      case 'saveTab':
        if (contextTargetTabId && contextTargetTabId !== activeTabId) {
          switchTab(contextTargetTabId);
        }
        openSaveModal('single');
        break;
      case 'saveZip':
        openSaveModal('zip');
        break;
      case 'closeTab':
        if (contextTargetTabId) {
          closeTab(contextTargetTabId);
        }
        break;
    }
  });

  // タブ名変更モーダル操作
  btnCloseRenameModal.addEventListener('click', () => renameTabModal.classList.add('hidden'));
  renameTabModal.addEventListener('click', (e) => {
    if (e.target === renameTabModal) renameTabModal.classList.add('hidden');
  });
  btnRenameApply.addEventListener('click', applyTabRename);
  btnRenameResetAuto.addEventListener('click', resetTabRenameAuto);
  renameTabInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyTabRename();
    } else if (e.key === 'Escape') {
      renameTabModal.classList.add('hidden');
    }
  });

  // タブ欄：右クリック＆長押し検出
  tabBarWrapper.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const tabItem = e.target.closest('.tab-item');
    showTabContextMenu(e.clientX, e.clientY, tabItem ? tabItem.dataset.tabId : null);
  });

  tabBarWrapper.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    tabTouchStartPos = { x: t.clientX, y: t.clientY };
    const tabItem = e.target.closest('.tab-item');
    const targetId = tabItem ? tabItem.dataset.tabId : null;
    if (tabLongPressTimer) clearTimeout(tabLongPressTimer);
    tabLongPressTimer = setTimeout(() => {
      showTabContextMenu(tabTouchStartPos.x, tabTouchStartPos.y, targetId);
    }, 520);
  }, { passive: true });

  tabBarWrapper.addEventListener('touchmove', (e) => {
    if (!tabLongPressTimer || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - tabTouchStartPos.x, t.clientY - tabTouchStartPos.y) > 10) {
      clearTimeout(tabLongPressTimer);
      tabLongPressTimer = null;
    }
  }, { passive: true });

  const cancelTabLongPress = () => {
    if (tabLongPressTimer) {
      clearTimeout(tabLongPressTimer);
      tabLongPressTimer = null;
    }
  };
  tabBarWrapper.addEventListener('touchend', cancelTabLongPress);
  tabBarWrapper.addEventListener('touchcancel', cancelTabLongPress);

  // エディタ：右クリック＆長押し検出
  editor.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showContextMenu(e.clientX, e.clientY);
  });

  editor.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartPos = { x: t.clientX, y: t.clientY };
    if (longPressTimer) clearTimeout(longPressTimer);
    longPressTimer = setTimeout(() => {
      if (editor.selectionEnd > editor.selectionStart || isSelectLocked) {
        showContextMenu(touchStartPos.x, touchStartPos.y);
      }
    }, 520);
  }, { passive: true });

  editor.addEventListener('touchmove', (e) => {
    if (!longPressTimer || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - touchStartPos.x, t.clientY - touchStartPos.y) > 10) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  }, { passive: true });

  const cancelLongPress = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
  };
  editor.addEventListener('touchend', cancelLongPress);
  editor.addEventListener('touchcancel', cancelLongPress);

  document.addEventListener('pointerdown', (e) => {
    if (!contextMenu.classList.contains('hidden') && !contextMenu.contains(e.target)) {
      hideContextMenu();
    }
    if (!tabContextMenu.classList.contains('hidden') && !tabContextMenu.contains(e.target)) {
      hideTabContextMenu();
    }
  });

  btnCloseImeModal.addEventListener('click', () => imeModal.classList.add('hidden'));
  imeModal.addEventListener('click', (e) => {
    if (e.target === imeModal) imeModal.classList.add('hidden');
  });
  btnFetchMozcLite.addEventListener('click', () => importMozcFromUrls(MOZC_FILES_LITE));
  btnFetchMozcFull.addEventListener('click', () => importMozcFromUrls(MOZC_FILES_FULL));
  mozcFileInput.addEventListener('change', (e) => {
    importMozcFromLocalFiles(e.target.files);
    e.target.value = '';
  });
  btnClearMozc.addEventListener('click', clearMozcDictionary);
  btnImeConvertMozc.addEventListener('click', () => loadImeCandidatesMozc(imeInput.value));
  btnImeConvertOnline.addEventListener('click', () => loadImeCandidatesOnline(imeInput.value));
  btnImeApply.addEventListener('click', () => {
    editor.setSelectionRange(imeTargetRange.start, imeTargetRange.end);
    replaceSelectionText(imeInput.value);
    imeModal.classList.add('hidden');
  });

  // ==========================================
  // 10. 検索・置換
  // ==========================================
  function buildSearchRegex() {
    const q = searchInput.value;
    if (!q) return null;
    try {
      const pattern = searchUseRegex ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const flags = searchCaseSensitive ? 'g' : 'gi';
      return new RegExp(pattern, flags);
    } catch (e) {
      return null;
    }
  }

  function runSearch(jumpToNearest = true) {
    searchMatches = [];
    currentMatchIdx = -1;
    const regex = buildSearchRegex();

    if (!regex) {
      searchCount.textContent = searchInput.value ? '無効な式' : '0/0';
      renderHighlight();
      return;
    }

    const text = editor.value;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex++;
        continue;
      }
      searchMatches.push({ start: match.index, end: match.index + match[0].length });
      if (searchMatches.length >= 5000) break;
    }

    if (searchMatches.length === 0) {
      searchCount.textContent = '0/0';
      renderHighlight();
      return;
    }

    if (jumpToNearest) {
      const cur = editor.selectionStart;
      let idx = searchMatches.findIndex((m) => m.start >= cur);
      if (idx === -1) idx = 0;
      selectMatch(idx);
    } else {
      searchCount.textContent = `0/${searchMatches.length}`;
      renderHighlight();
    }
  }

  function selectMatch(idx) {
    if (searchMatches.length === 0) return;
    currentMatchIdx = (idx + searchMatches.length) % searchMatches.length;
    const m = searchMatches[currentMatchIdx];
    editor.focus();
    editor.setSelectionRange(m.start, m.end);
    scrollToSelection(m.start);
    searchCount.textContent = `${currentMatchIdx + 1}/${searchMatches.length}`;
    renderHighlight();
    updateStatusBar();
  }

  function scrollToSelection(pos) {
    const textBefore = editor.value.slice(0, pos);
    const lineNum = textBefore.split('\n').length;
    const totalLines = Math.max(1, editor.value.split('\n').length);
    const ratio = (lineNum - 1) / totalLines;
    const targetTop = Math.max(0, ratio * editor.scrollHeight - editor.clientHeight * 0.4);
    suppressScrollSelection = true;
    editor.scrollTop = targetTop;
    lastScrollTop = editor.scrollTop;
    syncHighlightScroll();
    updateFastScrollbar();
    setTimeout(() => { suppressScrollSelection = false; }, 50);
  }

  function replaceOne() {
    if (searchMatches.length === 0) {
      runSearch(true);
      return;
    }
    if (currentMatchIdx === -1) {
      selectMatch(0);
      return;
    }

    const m = searchMatches[currentMatchIdx];
    const selected = editor.value.slice(m.start, m.end);
    const regex = buildSearchRegex();
    if (!regex) return;

    if (editor.selectionStart === m.start && editor.selectionEnd === m.end) {
      pushUndoSnapshot(true);
      const rep = searchUseRegex ? selected.replace(new RegExp(regex.source, searchCaseSensitive ? '' : 'i'), replaceInput.value) : replaceInput.value;
      const before = editor.value.slice(0, m.start);
      const after = editor.value.slice(m.end);
      editor.value = before + rep + after;
      editor.setSelectionRange(m.start + rep.length, m.start + rep.length);
      getActiveTab().content = editor.value;
      runSearch(true);
      updateStatusBar();
      updateFastScrollbar();
      renderTabs();
      scheduleSave();
    } else {
      selectMatch(currentMatchIdx);
    }
  }

  function replaceAll() {
    const regex = buildSearchRegex();
    if (!regex || !searchInput.value) return;

    const text = editor.value;
    if (!regex.test(text)) return;

    pushUndoSnapshot(true);
    const rep = replaceInput.value;
    editor.value = text.replace(regex, rep);
    getActiveTab().content = editor.value;
    runSearch(false);
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    scheduleSave();
  }

  // ==========================================
  // 11. 言語・拡張子推定エンジン
  // ==========================================
  const EXTENSION_CATALOG = [
    { ext: 'txt', label: 'Plain Text' },
    { ext: 'md', label: 'Markdown' },
    { ext: 'js', label: 'JavaScript' },
    { ext: 'ts', label: 'TypeScript' },
    { ext: 'html', label: 'HTML' },
    { ext: 'css', label: 'CSS' },
    { ext: 'json', label: 'JSON' },
    { ext: 'py', label: 'Python' },
    { ext: 'sh', label: 'Shell Script' },
    { ext: 'sql', label: 'SQL' },
    { ext: 'yaml', label: 'YAML' },
    { ext: 'xml', label: 'XML' },
    { ext: 'csv', label: 'CSV' },
    { ext: 'java', label: 'Java' },
    { ext: 'c', label: 'C / C++' },
    { ext: 'go', label: 'Go' },
    { ext: 'rs', label: 'Rust' }
  ];

  function detectLanguageAndExt(text) {
    const trimmed = text.trim();
    if (!trimmed) {
      return { ext: 'txt', label: 'Plain Text', candidates: ['txt', 'md', 'json', 'js', 'html'] };
    }

    const scores = {};
    const addScore = (ext, pts) => {
      scores[ext] = (scores[ext] || 0) + pts;
    };

    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        JSON.parse(trimmed);
        addScore('json', 100);
      } catch (_) {
        if (/["'][\w-]+["']\s*:/.test(trimmed)) addScore('json', 30);
      }
    }

    if (/<!DOCTYPE\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) addScore('html', 90);
    if (/<(div|span|head|body|script|style|p|h[1-6]|a|section|main|button)\b/i.test(trimmed)) addScore('html', 40);
    if (/^<\?xml\s+/i.test(trimmed)) addScore('xml', 95);
    if (/<([a-zA-Z0-9:_-]+)>[\s\S]*<\/\1>/.test(trimmed)) addScore('xml', 25);

    if (/^#!\/.*(bash|sh|zsh)/.test(trimmed)) addScore('sh', 95);
    if (/^#!\/.*python/.test(trimmed)) addScore('py', 95);
    if (/^#!\/.*node/.test(trimmed)) addScore('js', 90);

    if (/[.#]?[a-zA-Z_-][\w-]*\s*\{[^}]*:\s*[^;]+;/.test(trimmed) && !/\bfunction\b|\bconst\b|\blet\b/.test(trimmed)) {
      addScore('css', 65);
    }
    if (/(@media|@import|:root|display:\s*(flex|grid)|background-color:)/.test(trimmed)) addScore('css', 35);

    if (/\b(const|let|var|function|=>|document\.|window\.|console\.log|import\s+.*from|export\s+(default|const|function))\b/.test(trimmed)) {
      addScore('js', 55);
    }
    if (/\b(interface\s+\w+|type\s+\w+\s*=|:\s*(string|number|boolean|void|any)\b)/.test(trimmed)) {
      addScore('ts', 75);
    }

    if (/^\s*(def\s+\w+\s*\(|class\s+\w+.*:|from\s+\w+\s+import|import\s+\w+)/m.test(trimmed)) addScore('py', 55);
    if (/\b(elif|None|True|False|print\(|self\.)\b/.test(trimmed)) addScore('py', 35);

    if (/^\s*(SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE)\b/im.test(trimmed)) {
      addScore('sql', 75);
    }

    if (/\bpackage\s+main\b/.test(trimmed) && /\bfunc\s+main\s*\(/.test(trimmed)) addScore('go', 90);
    if (/\bfn\s+main\s*\(/.test(trimmed) || /\blet\s+mut\b/.test(trimmed)) addScore('rs', 85);
    if (/\bpublic\s+class\s+\w+/.test(trimmed) || /System\.out\.println/.test(trimmed)) addScore('java', 80);
    if (/^\s*#include\s*[<"]/m.test(trimmed)) addScore('c', 85);

    if (/^\s*(echo|export|sudo|apt|git|cd|mkdir|chmod|grep|awk)\s+/m.test(trimmed)) addScore('sh', 40);

    if (/^#{1,6}\s+.+/m.test(trimmed)) addScore('md', 45);
    if (/^\s*[-*+]\s+.+/m.test(trimmed) || /\[.+\]\(https?:\/\/.+\)/.test(trimmed) || /```[\s\S]*```/.test(trimmed)) {
      addScore('md', 40);
    }

    if (/^[a-zA-Z0-9_-]+:\s+[^\n]+$/m.test(trimmed) && !/[{};]/.test(trimmed)) addScore('yaml', 40);

    const lines = trimmed.split(/\r?\n/).slice(0, 5);
    if (lines.length >= 2) {
      const commaCounts = lines.map((l) => (l.match(/,/g) || []).length);
      if (commaCounts[0] >= 2 && commaCounts.every((c) => c === commaCounts[0])) {
        addScore('csv', 60);
      }
    }

    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const bestExt = sorted.length > 0 && sorted[0][1] >= 25 ? sorted[0][0] : 'txt';

    const meta = EXTENSION_CATALOG.find((c) => c.ext === bestExt) || EXTENSION_CATALOG[0];
    const candidates = [bestExt];
    sorted.forEach(([ext]) => {
      if (!candidates.includes(ext)) candidates.push(ext);
    });
    ['txt', 'md', 'json', 'js', 'html', 'css', 'py'].forEach((ext) => {
      if (!candidates.includes(ext)) candidates.push(ext);
    });

    return { ext: bestExt, label: meta.label, candidates: candidates.slice(0, 8) };
  }

  function sanitizeFilenameBase(name) {
    return (name || 'untitled').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '') || 'untitled';
  }

  function suggestFilenameForTab(tab) {
    const content = tab.id === activeTabId ? editor.value : tab.content;
    const detected = detectLanguageAndExt(content);
    const rawName = (tab.isCustomTitle && tab.title)
      ? tab.title
      : (tab.content.trim() ? deriveTabTitle(tab).replace(/…$/, '') : tab.title);
    let base = sanitizeFilenameBase(rawName);
    base = base.replace(new RegExp('\\.' + detected.ext + '$', 'i'), '') || base;
    return {
      filename: `${base}.${detected.ext}`,
      detected
    };
  }

  // ==========================================
  // 12. ZIPアーカイブ生成 (外部依存ゼロ・UTF-8対応)
  // ==========================================
  const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  async function deflateRaw(bytes) {
    if (bytes.length === 0 || typeof CompressionStream === 'undefined') {
      return { data: bytes, method: 0 };
    }
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      if (compressed.length < bytes.length) {
        return { data: compressed, method: 8 };
      }
    } catch (_) {}
    return { data: bytes, method: 0 };
  }

  async function createZipBlob(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    const now = new Date();
    const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
    const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;

    for (const file of files) {
      const nameBytes = encoder.encode(file.name);
      const rawBytes = encoder.encode(file.content);
      const crc = crc32(rawBytes);
      const { data: compBytes, method } = await deflateRaw(rawBytes);

      const localHeader = new ArrayBuffer(30);
      const lv = new DataView(localHeader);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, method, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, compBytes.length, true);
      lv.setUint32(22, rawBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);

      localParts.push(new Uint8Array(localHeader), nameBytes, compBytes);

      const centralHeader = new ArrayBuffer(46);
      const cv = new DataView(centralHeader);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, method, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, compBytes.length, true);
      cv.setUint32(24, rawBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);

      centralParts.push(new Uint8Array(centralHeader), nameBytes);
      offset += 30 + nameBytes.length + compBytes.length;
    }

    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/zip' });
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ==========================================
  // 13. 保存モーダル制御
  // ==========================================
  function setSaveModalMode(mode) {
    if (mode === 'zip') {
      modeZip.classList.add('active');
      modeSingle.classList.remove('active');
      zipSaveView.classList.remove('hidden');
      singleSaveView.classList.add('hidden');
    } else {
      modeSingle.classList.add('active');
      modeZip.classList.remove('active');
      singleSaveView.classList.remove('hidden');
      zipSaveView.classList.add('hidden');
    }
  }

  function openSaveModal(initialMode = 'single') {
    saveWorkspaceImmediate();
    const activeTab = getActiveTab();
    const { filename, detected } = suggestFilenameForTab(activeTab);

    singleFilename.value = filename;
    extSuggestions.innerHTML = '';
    detected.candidates.forEach((ext, i) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'ext-chip' + (i === 0 ? ' recommended' : '');
      chip.textContent = i === 0 ? `.${ext} (第一候補)` : `.${ext}`;
      chip.addEventListener('click', () => {
        const cur = singleFilename.value.trim() || 'document';
        const base = cur.replace(/\.[^.]+$/, '');
        singleFilename.value = `${base}.${ext}`;
      });
      extSuggestions.appendChild(chip);
    });

    zipTabList.innerHTML = '';
    const usedNames = new Set();
    tabs.forEach((tab, index) => {
      let { filename: fname } = suggestFilenameForTab(tab);
      if (usedNames.has(fname)) {
        const dotIdx = fname.lastIndexOf('.');
        const base = dotIdx > 0 ? fname.slice(0, dotIdx) : fname;
        const ext = dotIdx > 0 ? fname.slice(dotIdx) : '.txt';
        fname = `${base}_${index + 1}${ext}`;
      }
      usedNames.add(fname);

      const row = document.createElement('div');
      row.className = 'zip-tab-item';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = true;
      cb.dataset.tabId = tab.id;

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.value = fname;

      row.appendChild(cb);
      row.appendChild(nameInput);
      zipTabList.appendChild(row);
    });

    setSaveModalMode(initialMode);
    saveModal.classList.remove('hidden');
  }

  // ==========================================
  // 14. ステータスバー・テーマ更新
  // ==========================================
  function updateStatusBar() {
    const val = editor.value;
    const pos = isSelectLocked && selectFocus !== null ? selectFocus : editor.selectionEnd;
    const { lineIdx, col } = getLineAndCol(val, pos);

    statusCursor.textContent = `行:${lineIdx + 1} 列:${col + 1}`;

    const selLen = Math.abs(editor.selectionEnd - editor.selectionStart);
    statusSelection.textContent = selLen > 0 ? `選択:${selLen}文字` : '';
    statusLength.textContent = `${val.length}文字`;

    const detected = detectLanguageAndExt(val);
    statusLang.textContent = `${detected.label} (.${detected.ext})`;
  }

  function initTheme() {
    const saved = localStorage.getItem('jota_pwa_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('jota_pwa_theme', next);
  }

  // ==========================================
  // 15. イベントリスナー登録
  // ==========================================
  editor.addEventListener('compositionstart', () => {
    isComposing = true;
    editor.classList.add('composing');
    editorHighlight.classList.add('hidden-during-ime');
    pushUndoSnapshot(true);
  });

  editor.addEventListener('compositionend', () => {
    isComposing = false;
    editor.classList.remove('composing');
    editorHighlight.classList.remove('hidden-during-ime');
    getActiveTab().content = editor.value;
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    scheduleSave();
  });

  editor.addEventListener('beforeinput', (e) => {
    if (isComposing) return;
    const isDeleteOrPaste = e.inputType && (e.inputType.startsWith('delete') || e.inputType === 'insertFromPaste' || e.inputType === 'insertLineBreak');
    pushUndoSnapshot(isDeleteOrPaste);
  });

  editor.addEventListener('input', () => {
    if (isComposing) return;
    const tab = getActiveTab();
    if (tab) tab.content = editor.value;
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    scheduleSave();
  });

  editor.addEventListener('keydown', (e) => {
    if (isSelectLocked && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const keyMap = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        Home: 'home',
        End: 'end'
      };
      if (keyMap[e.key]) {
        e.preventDefault();
        moveCaret(keyMap[e.key], 1, false);
        return;
      }
    }

    if (e.key === 'Enter' && !isComposing && !e.ctrlKey && !e.metaKey) {
      const ext = isProgrammingContent();
      if (ext) {
        e.preventDefault();
        pushUndoSnapshot(true);
        const pos = editor.selectionStart;
        const end = editor.selectionEnd;
        const text = editor.value;
        const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
        const currentLineBefore = text.slice(lineStart, pos);
        const leadingMatch = currentLineBefore.match(/^[ \t]*/);
        const baseIndent = leadingMatch ? leadingMatch[0] : '';
        const trimmedBefore = currentLineBefore.trimEnd();
        const lastChar = trimmedBefore.slice(-1);
        const nextChar = text[end] || '';

        const opensBlock = lastChar === '{' || lastChar === '[' || lastChar === '(' || (ext === 'py' && lastChar === ':') || (ext === 'html' && /<[^/!][^>]*[^/]>$/.test(trimmedBefore));
        const extra = opensBlock ? '  ' : '';

        if ((lastChar === '{' && nextChar === '}') || (lastChar === '[' && nextChar === ']') || (lastChar === '(' && nextChar === ')')) {
          const insertStr = '\n' + baseIndent + extra + '\n' + baseIndent;
          editor.value = text.slice(0, pos) + insertStr + text.slice(end);
          const newCaret = pos + 1 + baseIndent.length + extra.length;
          editor.setSelectionRange(newCaret, newCaret);
        } else {
          const insertStr = '\n' + baseIndent + extra;
          editor.value = text.slice(0, pos) + insertStr + text.slice(end);
          const newCaret = pos + insertStr.length;
          editor.setSelectionRange(newCaret, newCaret);
        }

        getActiveTab().content = editor.value;
        ensureCaretVisible(editor.selectionEnd);
        renderHighlight();
        updateStatusBar();
        updateFastScrollbar();
        scheduleSave();
        return;
      }
    }

    if ((e.key === '}' || e.key === ']' || e.key === ')') && !isComposing && !e.ctrlKey && !e.metaKey) {
      if (isProgrammingContent()) {
        const pos = editor.selectionStart;
        const lineStart = editor.value.lastIndexOf('\n', pos - 1) + 1;
        const beforeInLine = editor.value.slice(lineStart, pos);
        if (/^[ ]{2,}$/.test(beforeInLine)) {
          e.preventDefault();
          pushUndoSnapshot(true);
          const dedented = beforeInLine.slice(0, -2);
          editor.value = editor.value.slice(0, lineStart) + dedented + e.key + editor.value.slice(editor.selectionEnd);
          const newPos = lineStart + dedented.length + 1;
          editor.setSelectionRange(newPos, newPos);
          getActiveTab().content = editor.value;
          renderHighlight();
          updateStatusBar();
          scheduleSave();
          return;
        }
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      pushUndoSnapshot(true);
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.value = editor.value.slice(0, start) + '  ' + editor.value.slice(end);
      editor.setSelectionRange(start + 2, start + 2);
      getActiveTab().content = editor.value;
      renderHighlight();
      updateStatusBar();
      scheduleSave();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) performRedo();
      else performUndo();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      performRedo();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      searchPanel.classList.remove('hidden');
      btnSearchToggle.classList.add('active');
      searchInput.focus();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      openSaveModal('single');
    }
  });

  const handleCaretOrSelectionChange = () => {
    if (isSelectLocked && selectAnchor !== null) {
      const cur = editor.selectionDirection === 'backward' ? editor.selectionStart : editor.selectionEnd;
      applyLockRange(cur, true);
    }
    renderHighlight();
    updateStatusBar();
  };

  editor.addEventListener('keyup', (e) => {
    if (!isSelectLocked && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      renderHighlight();
      updateStatusBar();
    }
  });
  editor.addEventListener('pointerup', () => setTimeout(handleCaretOrSelectionChange, 10));
  editor.addEventListener('scroll', () => {
    syncHighlightScroll();
    handleScrollSelectionSync();
    if (!isDraggingScroll) updateFastScrollbar();
  });

  window.addEventListener('resize', () => {
    updateFastScrollbar();
    syncHighlightScroll();
    if (!contextMenu.classList.contains('hidden')) {
      repositionMenu(contextMenu, lastContextPoint.x, lastContextPoint.y);
    }
    if (!tabContextMenu.classList.contains('hidden')) {
      repositionMenu(tabContextMenu, lastTabContextPoint.x, lastTabContextPoint.y);
    }
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      if (!contextMenu.classList.contains('hidden')) {
        repositionMenu(contextMenu, lastContextPoint.x, lastContextPoint.y);
      }
      if (!tabContextMenu.classList.contains('hidden')) {
        repositionMenu(tabContextMenu, lastTabContextPoint.x, lastTabContextPoint.y);
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveWorkspaceImmediate();
  });
  window.addEventListener('pagehide', saveWorkspaceImmediate);

  btnSelectLock.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pendingSelectionSnapshot = {
      start: editor.selectionStart,
      end: editor.selectionEnd,
      dir: editor.selectionDirection || 'forward',
      scrollTop: editor.scrollTop
    };
  });

  mainToolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (btn === btnSelectLock) {
      btnSelectLock.blur();
      return;
    }
    if (btn && !btn.disabled) {
      btn.focus();
    }
  });

  mainToolbar.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      editor.focus();
      return;
    }
    if (e.key === 'Tab') {
      const focusable = Array.from(mainToolbar.querySelectorAll('button:not(:disabled)'));
      const idx = focusable.indexOf(document.activeElement);
      if (idx !== -1) {
        e.preventDefault();
        const nextIdx = e.shiftKey
          ? (idx - 1 + focusable.length) % focusable.length
          : (idx + 1) % focusable.length;
        focusable[nextIdx].focus();
      }
    }
  });

  btnNewTab.addEventListener('click', addNewTab);
  btnUndo.addEventListener('click', () => performUndo(true));
  btnRedo.addEventListener('click', () => performRedo(true));
  btnSelectLock.addEventListener('click', toggleSelectLock);
  btnSelectAll.addEventListener('click', selectAllText);
  btnMoveLeft.addEventListener('click', () => moveCaret('left'));
  btnMoveUp.addEventListener('click', () => moveCaret('up'));
  btnMoveDown.addEventListener('click', () => moveCaret('down'));
  btnMoveRight.addEventListener('click', () => moveCaret('right'));
  btnTop.addEventListener('click', jumpToTop);
  btnBottom.addEventListener('click', jumpToBottom);
  btnWrapToggle.addEventListener('click', toggleWordWrap);
  btnFormatIndent.addEventListener('click', () => formatIndentation(true));
  btnTheme.addEventListener('click', toggleTheme);

  btnSearchToggle.addEventListener('click', () => {
    const isHidden = searchPanel.classList.toggle('hidden');
    btnSearchToggle.classList.toggle('active', !isHidden);
    if (!isHidden) {
      const sel = editor.value.slice(editor.selectionStart, editor.selectionEnd);
      if (sel && !sel.includes('\n')) searchInput.value = sel;
      runSearch(false);
    } else {
      renderHighlight();
    }
  });

  btnCloseSearch.addEventListener('click', () => {
    searchPanel.classList.add('hidden');
    btnSearchToggle.classList.remove('active');
    renderHighlight();
    editor.focus();
  });

  searchInput.addEventListener('input', () => runSearch(true));
  btnFindNext.addEventListener('click', () => {
    if (searchMatches.length === 0) runSearch(true);
    else selectMatch(currentMatchIdx + 1);
  });
  btnFindPrev.addEventListener('click', () => {
    if (searchMatches.length === 0) runSearch(true);
    else selectMatch(currentMatchIdx - 1);
  });
  btnCaseSensitive.addEventListener('click', () => {
    searchCaseSensitive = !searchCaseSensitive;
    btnCaseSensitive.classList.toggle('active', searchCaseSensitive);
    runSearch(true);
  });
  btnRegex.addEventListener('click', () => {
    searchUseRegex = !searchUseRegex;
    btnRegex.classList.toggle('active', searchUseRegex);
    runSearch(true);
  });
  btnReplaceOne.addEventListener('click', replaceOne);
  btnReplaceAll.addEventListener('click', replaceAll);

  btnSaveModal.addEventListener('click', () => openSaveModal('single'));
  btnCloseModal.addEventListener('click', () => saveModal.classList.add('hidden'));
  saveModal.addEventListener('click', (e) => {
    if (e.target === saveModal) saveModal.classList.add('hidden');
  });

  modeSingle.addEventListener('click', () => setSaveModalMode('single'));
  modeZip.addEventListener('click', () => setSaveModalMode('zip'));

  btnDownloadSingle.addEventListener('click', () => {
    const fname = singleFilename.value.trim() || 'untitled.txt';
    const blob = new Blob([editor.value], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, fname);
    saveModal.classList.add('hidden');
  });

  btnZipSelectAll.addEventListener('click', () => {
    zipTabList.querySelectorAll('input[type="checkbox"]').forEach((cb) => (cb.checked = true));
  });
  btnZipDeselectAll.addEventListener('click', () => {
    zipTabList.querySelectorAll('input[type="checkbox"]').forEach((cb) => (cb.checked = false));
  });

  btnDownloadZip.addEventListener('click', async () => {
    const items = zipTabList.querySelectorAll('.zip-tab-item');
    const files = [];
    items.forEach((row) => {
      const cb = row.querySelector('input[type="checkbox"]');
      const nameInput = row.querySelector('input[type="text"]');
      if (cb.checked) {
        const tab = tabs.find((t) => t.id === cb.dataset.tabId);
        if (tab) {
          const content = tab.id === activeTabId ? editor.value : tab.content;
          files.push({
            name: nameInput.value.trim() || 'untitled.txt',
            content
          });
        }
      }
    });

    if (files.length === 0) {
      alert('保存するタブを1つ以上選択してください。');
      return;
    }

    let zname = zipFilename.value.trim() || 'workspace.zip';
    if (!zname.toLowerCase().endsWith('.zip')) zname += '.zip';

    const zipBlob = await createZipBlob(files);
    triggerDownload(zipBlob, zname);
    saveModal.classList.add('hidden');
  });

  // ==========================================
  // 16. 初期化・Service Worker登録
  // ==========================================
  async function init() {
    initTheme();
    isWordWrap = localStorage.getItem('jota_pwa_wrap') !== '0';
    applyWordWrapUI();

    await loadWorkspace();
    updateMozcBadge();

    const active = getActiveTab();
    if (active) {
      suppressScrollSelection = true;
      editor.value = active.content;
      editor.setSelectionRange(active.selectionStart || 0, active.selectionEnd || 0);
      editor.scrollTop = active.scrollTop || 0;
      lastScrollTop = editor.scrollTop;
      setTimeout(() => { suppressScrollSelection = false; }, 50);
    }

    renderTabs();
    updateHistoryButtons();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('ServiceWorker registration failed:', err);
      });
    }
  }

  init();
})();
