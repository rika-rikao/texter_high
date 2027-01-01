(() => {
  'use strict';

  const APP_VERSION = '2027-01-01a';

  // メニューバー／ツールバーを常時上部に固定する土台：
  // 仮想キーボードで visual viewport が縮んでもアプリ枠をそれに合わせ、ページ自体はスクロールさせない
  function syncAppHeight() {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    if (h) document.documentElement.style.setProperty('--app-height', h + 'px');
    if (window.scrollY) window.scrollTo(0, 0);
  }
  syncAppHeight();
  window.addEventListener('resize', syncAppHeight);
  window.addEventListener('orientationchange', syncAppHeight);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncAppHeight);
    window.visualViewport.addEventListener('scroll', syncAppHeight);
  }
  const MAX_HISTORY = 100;
  const DB_NAME = 'JotaPWAEditorDB';
  const DB_VERSION = 3;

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
  const btnCloud = document.getElementById('btnCloud');
  const btnTheme = document.getElementById('btnTheme');
  const btnOpenFile = document.getElementById('btnOpenFile');
  const fileOpenInput = document.getElementById('fileOpenInput');
  const dropOverlay = document.getElementById('dropOverlay');
  const toastEl = document.getElementById('toast');
  const statusFile = document.getElementById('statusFile');
  const cursorBar = document.getElementById('cursorBar');
  const btnSelectLockBar = document.getElementById('btnSelectLockBar');
  const lineGutter = document.getElementById('lineGutter');
  const lineGutterInner = document.getElementById('lineGutterInner');
  const editorWrapper = document.getElementById('editorWrapper');
  const tableView = document.getElementById('tableView');
  const sheetScroll = document.getElementById('sheetScroll');
  const sheetTable = document.getElementById('sheetTable');
  const sheetCellRef = document.getElementById('sheetCellRef');
  const sheetFormulaInput = document.getElementById('sheetFormulaInput');
  const sheetInfo = document.getElementById('sheetInfo');
  const sheetHeaderFixed = document.getElementById('sheetHeaderFixed');
  const sheetNewlineBtn = document.getElementById('sheetNewlineBtn');
  const sheetWrapBtn = document.getElementById('sheetWrapBtn');
  const jumpModal = document.getElementById('jumpModal');
  const jumpLineInput = document.getElementById('jumpLineInput');
  const jumpLineRange = document.getElementById('jumpLineRange');
  const jumpPreview = document.getElementById('jumpPreview');
  const aboutModal = document.getElementById('aboutModal');
  const aboutVersion = document.getElementById('aboutVersion');
  const appVersionLabel = document.getElementById('appVersionLabel');
  const btnOverwriteSave = document.getElementById('btnOverwriteSave');
  const saveNote = document.getElementById('saveNote');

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
  let editorHasFocus = false;
  let lockedSelectionVisual = false;
  let lockedSelectionRestoreTimer = null;
  let viewportTransitionUntil = 0;
  let viewportTransitionScrollTop = null;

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
        if (!database.objectStoreNames.contains('inbox')) {
          database.createObjectStore('inbox', { keyPath: 'id', autoIncrement: true });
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

      const [data, metaData, history] = await Promise.all([
        new Promise((res) => {
          const req = store.get('workspace');
          req.onsuccess = () => res(req.result ? req.result.value : null);
          req.onerror = () => res(null);
        }),
        new Promise((res) => {
          const req = store.get('mozcMeta');
          req.onsuccess = () => res(req.result ? req.result.value : null);
          req.onerror = () => res(null);
        }),
        new Promise((res) => {
          const req = store.get('history');
          req.onsuccess = () => res(req.result ? req.result.value : null);
          req.onerror = () => res(null);
        })
      ]);

      if (metaData) {
        mozcMeta = metaData;
      }

      if (data && Array.isArray(data.tabs) && data.tabs.length > 0) {
        tabs = data.tabs.map(normalizeTab);
        unpackHistory(history, data);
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
          tabs = parsed.tabs.map(normalizeTab);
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
      activeTab.scrollLeftOffset = isVertical ? verticalOffset() : (activeTab.scrollLeftOffset || 0);
    }

    // 履歴は別の記録（history）へ。旧版で開いても本文は無事で、履歴が空になるだけにするため
    const payload = {
      key: 'workspace',
      value: {
        tabs: tabs.map((tab) => ({ ...tab, undoStack: [], redoStack: [] })),
        activeTabId,
        tabCounter,
        updatedAt: Date.now()
      }
    };

    if (db) {
      try {
        const tx = db.transaction('state', 'readwrite');
        tx.objectStore('state').put(payload);
        tx.objectStore('state').put({ key: 'history', value: packHistory(payload.value.updatedAt) });
      } catch (e) {
        console.warn('IndexedDB save failed:', e);
      }
    }
    // 予備の保存先（容量は約500万文字まで）。入りきらない量なら作らない
    try {
      if (tabs.reduce((n, t) => n + (t.content || '').length, 0) < 2500000) {
        localStorage.setItem('jota_pwa_workspace', JSON.stringify(payload.value));
      }
    } catch (e) {}
    if (!applyingRemoteWorkspace) {
      workspaceUpdatedAt = payload.value.updatedAt;
      try {
        localStorage.setItem('jota_pwa_workspace_updated_at',
          String(workspaceUpdatedAt));
      } catch (e) {}
      scheduleGoogleSync();
    }
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveWorkspaceImmediate, liteMode ? 1500 : 300);
  }
  // ==========================================
  // Google同期：作業状態を appDataFolder（隠し専用フォルダ）へ、
  // 外部ファイルは drive.file（アプリが作った／開いたファイルだけ）で扱う
  // ==========================================
  const GOOGLE_SCOPES =
    'https://www.googleapis.com/auth/drive.appdata ' +
    'https://www.googleapis.com/auth/drive.file';
  const GOOGLE_SYNC_FILENAME = 'clipage-workspace.json';
  let googleAccessToken = null;
  let googleTokenClient = null;
  let googleSyncTimer = null;
  let workspaceUpdatedAt = Number(localStorage.getItem('jota_pwa_workspace_updated_at')) || 0;
  let lastSyncedAt = Number(localStorage.getItem('jota_pwa_google_last_synced_at')) || 0;
  let applyingRemoteWorkspace = false;

  // 開発者が発行したクライアントIDをここに埋め込むと、利用者は
  // 「Googleでログインして同期」を押すだけで済む（クライアントIDは公開情報）。
  const GOOGLE_DEFAULT_CLIENT_ID =
    '744253005803-bpoqagfg2unuio62aonda6lohdemt159.apps.googleusercontent.com';
  function googleClientId() {
    return (localStorage.getItem('jota_pwa_google_client_id') || '').trim() ||
      GOOGLE_DEFAULT_CLIENT_ID;
  }
  function setGoogleSyncStatus(text) {
    const el = document.getElementById('googleSyncStatus');
    if (el) el.textContent = text;
    updateCloudButton();
  }
  // ツールバーのクラウドボタン：ログイン中は点、同期中は点滅で知らせる
  function updateCloudButton() {
    if (!btnCloud) return;
    const syncing = typeof googleSyncInFlight !== 'undefined' && googleSyncInFlight;
    btnCloud.classList.toggle('cloud-on', !!googleAccessToken || syncing);
    btnCloud.classList.toggle('cloud-syncing', !!syncing);
    btnCloud.title = syncing ? 'クラウド同期中…（Google）'
      : googleAccessToken ? 'クラウド同期（Google・ログイン中）'
      : 'クラウド同期（Google）';
  }
  function loadGoogleIdentityScript() {
    if (window.google && google.accounts && google.accounts.oauth2) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Googleログインの読み込みに失敗しました'));
      document.head.appendChild(script);
    });
  }
  async function ensureGoogleToken(interactive) {
    if (googleAccessToken) return googleAccessToken;
    const clientId = googleClientId();
    if (!clientId) throw new Error('先にOAuthクライアントIDを設定してください');
    await loadGoogleIdentityScript();
    return new Promise((resolve, reject) => {
      googleTokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: GOOGLE_SCOPES,
        callback: (resp) => {
          if (resp && resp.access_token) {
            googleAccessToken = resp.access_token;
            updateCloudButton();
            // 再ログインでトークンが替わった後、古いタイマーが
            // 新しいトークンまで消してしまわないようにする
            const issuedToken = resp.access_token;
            setTimeout(() => {
              if (googleAccessToken === issuedToken) {
                googleAccessToken = null;
                updateCloudButton();
              }
            }, Math.max(60, (resp.expires_in || 3600) - 120) * 1000);
            resolve(googleAccessToken);
          } else {
            reject(new Error('Googleログインがキャンセルされました'));
          }
        },
        error_callback: (err) => reject(new Error(
          'Googleログインに失敗しました: ' + (err && err.type ? err.type : err)))
      });
      googleTokenClient.requestAccessToken(
        { prompt: interactive ? 'consent' : '' });
    });
  }
  async function driveFetch(path, options = {}) {
    const token = await ensureGoogleToken(false);
    const resp = await fetch('https://www.googleapis.com/' + path, {
      ...options,
      headers: { Authorization: 'Bearer ' + token, ...(options.headers || {}) }
    });
    if (resp.status === 401) {
      googleAccessToken = null;
      updateCloudButton();
      throw new Error('Googleログインの有効期限が切れました。再ログインしてください');
    }
    if (!resp.ok) {
      throw new Error('Drive APIエラー (' + resp.status + ')');
    }
    return resp;
  }
  function workspaceSyncPayload() {
    const activeTab = getActiveTab();
    if (activeTab) activeTab.content = editor.value;
    return {
      app: 'CliPage',
      version: 1,
      updatedAt: workspaceUpdatedAt || Date.now(),
      workspace: {
        tabs: tabs.map((tab) => ({ ...tab, undoStack: [], redoStack: [] })),
        activeTabId,
        tabCounter
      }
    };
  }
  async function findGoogleSyncFile() {
    const q = encodeURIComponent(`name='${GOOGLE_SYNC_FILENAME}' and trashed=false`);
    const resp = await driveFetch(
      `drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)`);
    const data = await resp.json();
    return data.files && data.files[0] ? data.files[0] : null;
  }
  async function downloadGoogleSyncFile(fileId) {
    const resp = await driveFetch(`drive/v3/files/${fileId}?alt=media`);
    return resp.json();
  }
  async function uploadGoogleSyncFile(fileId, payload) {
    const boundary = 'clipage-' + Math.random().toString(36).slice(2);
    const metadata = fileId ? {} :
      { name: GOOGLE_SYNC_FILENAME, parents: ['appDataFolder'] };
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
      JSON.stringify(metadata) +
      `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n` +
      JSON.stringify(payload) +
      `\r\n--${boundary}--`;
    const path = fileId
      ? `upload/drive/v3/files/${fileId}?uploadType=multipart`
      : 'upload/drive/v3/files?uploadType=multipart';
    const resp = await driveFetch(path, {
      method: fileId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body
    });
    return resp.json();
  }
  function applyRemoteWorkspace(remote) {
    applyingRemoteWorkspace = true;
    try {
      tabs = remote.workspace.tabs.map(normalizeTab);
      activeTabId = remote.workspace.activeTabId || tabs[0].id;
      tabCounter = remote.workspace.tabCounter || tabs.length + 1;
      renderTabs();
      switchTab(activeTabId, { focus: false });
      saveWorkspaceImmediate();
      workspaceUpdatedAt = remote.updatedAt;
      localStorage.setItem('jota_pwa_workspace_updated_at', String(workspaceUpdatedAt));
    } finally {
      applyingRemoteWorkspace = false;
    }
  }
  let googleSyncInFlight = false;
  let googleSyncQueued = false;
  async function googleSyncNow(manual) {
    // 自動同期と手動同期が重なると同じファイルを並行更新してしまうので直列化する
    if (googleSyncInFlight) { googleSyncQueued = true; return; }
    googleSyncInFlight = true;
    try {
      setGoogleSyncStatus('同期中…');
      await ensureGoogleToken(manual);
      const file = await findGoogleSyncFile();
      const remote = file ? await downloadGoogleSyncFile(file.id) : null;
      // 空タブ1つだけの端末（他端末で初回ログイン等）は「変更あり」とみなさず、
      // 確認なしでGoogle上の作業状態を復元する
      const localPristine = tabs.length === 1 &&
        !(tabs[0].id === activeTabId ? editor.value : tabs[0].content) &&
        !tabs[0].fileName;
      const localChanged = !localPristine && workspaceUpdatedAt > lastSyncedAt;
      const remoteChanged = remote && remote.updatedAt > lastSyncedAt &&
        remote.updatedAt !== workspaceUpdatedAt;
      if (remoteChanged && localChanged &&
          JSON.stringify(remote.workspace.tabs.map((t) => t.content)) !==
          JSON.stringify(tabs.map((t) => t.content))) {
        const useRemote = confirm(
          'この端末とGoogle上の両方に変更があります。\n' +
          'OK: Google上の作業状態を使う（この端末の変更は破棄）\n' +
          'キャンセル: この端末の作業状態で上書きする');
        if (useRemote) {
          applyRemoteWorkspace(remote);
          lastSyncedAt = remote.updatedAt;
        } else {
          await uploadGoogleSyncFile(file.id, workspaceSyncPayload());
          lastSyncedAt = workspaceUpdatedAt;
        }
      } else if (remoteChanged &&
          (localPristine || remote.updatedAt > workspaceUpdatedAt)) {
        applyRemoteWorkspace(remote);
        lastSyncedAt = remote.updatedAt;
        showToast('Googleから作業状態を復元しました');
      } else {
        const payload = workspaceSyncPayload();
        await uploadGoogleSyncFile(file ? file.id : null, payload);
        lastSyncedAt = payload.updatedAt;
      }
      localStorage.setItem('jota_pwa_google_last_synced_at', String(lastSyncedAt));
      setGoogleSyncStatus('同期済み ' + new Date().toLocaleTimeString('ja-JP'));
      if (manual) showToast('Google同期が完了しました');
    } catch (err) {
      setGoogleSyncStatus(String(err.message || err));
      if (manual) showToast(String(err.message || err));
    } finally {
      googleSyncInFlight = false;
      updateCloudButton();
      if (googleSyncQueued) {
        googleSyncQueued = false;
        googleSyncNow(false);
      }
    }
  }
  function scheduleGoogleSync() {
    if (!googleAccessToken || applyingRemoteWorkspace) return;
    if (googleSyncTimer) clearTimeout(googleSyncTimer);
    googleSyncTimer = setTimeout(() => googleSyncNow(false), 5000);
  }
  async function listGoogleDriveFiles() {
    await ensureGoogleToken(true);
    const resp = await driveFetch(
      'drive/v3/files?spaces=drive&q=' +
      encodeURIComponent('trashed=false') +
      '&fields=files(id,name,mimeType,modifiedTime)&orderBy=modifiedTime desc&pageSize=50');
    const data = await resp.json();
    return data.files || [];
  }
  async function openGoogleDriveFile(file) {
    const resp = await driveFetch(`drive/v3/files/${file.id}?alt=media`);
    const text = await resp.text();
    const tab = createTabObject(file.name, text);
    tab.fileName = file.name;
    tab.driveFileId = file.id;
    tab.savedHash = contentHash(text);
    tabs.push(tab);
    switchTab(tab.id);
    scheduleSave();
    showToast(file.name + ' をドライブから開きました');
  }
  async function saveTabToGoogleDrive(tab) {
    await ensureGoogleToken(true);
    const content = tab.id === activeTabId ? editor.value : tab.content;
    const name = tab.fileName || suggestFilenameForTab(tab).filename;
    if (tab.driveFileId) {
      await driveFetch(`upload/drive/v3/files/${tab.driveFileId}?uploadType=media`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'text/plain; charset=UTF-8' },
        body: content
      });
    } else {
      const boundary = 'clipage-' + Math.random().toString(36).slice(2);
      const body =
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
        JSON.stringify({ name }) +
        `\r\n--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n` +
        content +
        `\r\n--${boundary}--`;
      const resp = await driveFetch('upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body
      });
      const created = await resp.json();
      tab.driveFileId = created.id;
      tab.fileName = name;
    }
    tab.savedHash = contentHash(content);
    renderTabs();
    scheduleSave();
    showToast(name + ' をドライブへ保存しました');
  }
  function openGoogleSyncModal() {
    const modal = document.getElementById('googleSyncModal');
    const input = document.getElementById('googleClientIdInput');
    input.value = googleClientId();
    const originInput = document.getElementById('googleOriginInput');
    const originNote = document.getElementById('googleOriginNote');
    const isWebOrigin = /^https?:$/.test(location.protocol);
    if (originInput) originInput.value = isWebOrigin ? location.origin : '';
    if (originNote) {
      originNote.textContent = isWebOrigin
        ? 'この文字列をそのまま「承認済みのJavaScript生成元」に貼ってください。'
        : 'いまはファイルとして開いているためGoogleログインは使えません。' +
          'httpsで公開したURLで開いてください（登録するオリジンもそのURLのものです）。';
    }
    const details = document.getElementById('googleSetupDetails');
    // ID未設定の間は設定欄を開いておく（畳んだままだと押しても何も起きないように見える）
    if (details) details.open = !googleClientId();
    setGoogleSyncStatus(googleAccessToken ? 'ログイン中' :
      lastSyncedAt ? '前回同期 ' + new Date(lastSyncedAt).toLocaleString('ja-JP') : '未ログイン');
    modal.classList.remove('hidden');
  }
  function bindGoogleSyncUi() {
    const modal = document.getElementById('googleSyncModal');
    if (!modal) return;
    if (btnCloud) btnCloud.addEventListener('click', openGoogleSyncModal);
    updateCloudButton();
    document.getElementById('btnCloseGoogleSyncModal').addEventListener('click',
      () => modal.classList.add('hidden'));
    document.getElementById('btnCopyGoogleOrigin').addEventListener('click', async () => {
      const originInput = document.getElementById('googleOriginInput');
      if (!originInput.value) {
        setGoogleSyncStatus('httpsで開いたときにオリジンが表示されます');
        return;
      }
      try {
        await navigator.clipboard.writeText(originInput.value);
        setGoogleSyncStatus('オリジンをコピーしました');
      } catch (e) {
        originInput.select();
        setGoogleSyncStatus('コピーできない環境です。選択した文字列をコピーしてください');
      }
    });
    document.getElementById('btnGoogleLogin').addEventListener('click', async () => {
      const id = document.getElementById('googleClientIdInput').value.trim();
      localStorage.setItem('jota_pwa_google_client_id', id);
      googleAccessToken = null;
      try {
        await ensureGoogleToken(true);
        setGoogleSyncStatus('ログイン中');
        await googleSyncNow(true);
      } catch (err) {
        const details = document.getElementById('googleSetupDetails');
        if (details && !googleClientId()) details.open = true;
        setGoogleSyncStatus(String(err.message || err));
      }
    });
    document.getElementById('btnGoogleSyncNow').addEventListener('click',
      () => googleSyncNow(true));
    document.getElementById('btnGoogleLogout').addEventListener('click', () => {
      if (googleAccessToken && window.google && google.accounts.oauth2.revoke) {
        google.accounts.oauth2.revoke(googleAccessToken, () => {});
      }
      googleAccessToken = null;
      updateCloudButton();
      setGoogleSyncStatus('ログアウトしました');
    });
    document.getElementById('btnGoogleOpenFile').addEventListener('click', async () => {
      try {
        const files = await listGoogleDriveFiles();
        const list = document.getElementById('googleDriveFileList');
        list.innerHTML = '';
        if (!files.length) {
          list.textContent = 'このアプリで開いた／作成したファイルはまだありません。' +
            '「現在のタブをドライブへ保存」で作成できます。';
          return;
        }
        files.forEach((file) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'action-btn';
          btn.textContent = file.name;
          btn.addEventListener('click', async () => {
            try {
              await openGoogleDriveFile(file);
              modal.classList.add('hidden');
            } catch (err) {
              setGoogleSyncStatus(String(err.message || err));
            }
          });
          list.appendChild(btn);
        });
      } catch (err) {
        setGoogleSyncStatus(String(err.message || err));
      }
    });
    document.getElementById('btnGoogleSaveTab').addEventListener('click', async () => {
      const tab = getActiveTab();
      if (!tab) return;
      try {
        await saveTabToGoogleDrive(tab);
        setGoogleSyncStatus('ドライブへ保存済み');
      } catch (err) {
        setGoogleSyncStatus(String(err.message || err));
      }
    });
  }
  bindGoogleSyncUi();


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
    colorVisibleChunks();
    if (lineGutterInner) {
      renderGutterWindow();
      lineGutterInner.style.transform = `translateY(${-editor.scrollTop}px)`;
    }
  }

  // ---------- 軽量モード（大きいファイル用） ----------
  // 色付け層と行番号をやめ、入力欄の文字を直接見せる。本文の写しを重ねない分、メモリと処理が減る。
  const LITE_CHARS = 700000;       // 日本語で約2MB
  const LITE_LINE_CHARS = 200000;  // 改行のない極端に長い行（色付けが固まる）
  const LITE_KEY = 'clipage_heavy_opening';
  let liteMode = false;
  let liteTabId = null;
  function needsLite(text, already) {
    const k = already ? 0.9 : 1; // 境目の編集で行き来しないように、戻るのは少し減ってから
    if (text.length >= LITE_CHARS * k) return true;
    const limit = LITE_LINE_CHARS * k;
    if (text.length < limit) return false;
    let from = 0;
    while (from < text.length) {
      let to = text.indexOf('\n', from);
      if (to < 0) to = text.length;
      if (to - from >= limit) return true;
      from = to + 1;
    }
    return false;
  }
  function setLiteMode(on, text) {
    const bar = document.getElementById('liteBar');
    if (on) {
      const label = `⚡ 軽量モード（約${Math.round(text.length / 10000).toLocaleString()}万文字）：色付け・行番号などを停止中`;
      if (bar.firstElementChild.textContent !== label) bar.firstElementChild.textContent = label;
    }
    if (on === liteMode) return;
    liteMode = on;
    document.body.classList.toggle('lite-mode', on);
    bar.classList.toggle('hidden', !on);
    document.body.classList.toggle('manuscript-mode', isManuscript && !on);
    if (on) {
      // 本文の写しを残さない
      editorHighlight.textContent = '';
      hlChunks = [];
      hl = { text: null, brackets: new Map(), active: new Set(), search: null, locked: null, ws: hl.ws };
      if (lineGutterInner) lineGutterInner.innerHTML = '';
      lineOffsets = [];
      gutterWindow = null;
      gutterCache = { text: null, width: 0, wrap: null };
      document.getElementById('manuscriptView').innerHTML = '';
    }
  }
  document.getElementById('liteBar').addEventListener('click', () => BookKit.dialog({
    kind: 'msgBox', title: '軽量モード',
    text: `大きいファイル（約${LITE_CHARS / 10000}万文字以上）や、改行のない極端に長い行があるファイルでは、固まるのを防ぐため自動で切り替わります。\n\n` +
      '止まるもの：かっこの色分け、行番号、検索の一斉色付け（次へ・前へは使えます）、空白の表示、原稿用紙\n' +
      '使えるもの：編集、元に戻す、検索・置換、保存、縦書き\n\nファイルを分けて小さくすると、通常の表示に戻ります。'
  }));
  // 大きいファイルを表示する前に印を付け、落ち着いたら消す。印が残っていれば、前回は途中で落ちている
  let heavyTimer = null;
  function clearHeavyMark() {
    clearTimeout(heavyTimer);
    try { localStorage.removeItem(LITE_KEY); } catch (_) {}
  }
  function markHeavyOpening(name, size) {
    try { localStorage.setItem(LITE_KEY, JSON.stringify({ name, size })); } catch (_) {}
    clearTimeout(heavyTimer);
    heavyTimer = setTimeout(() => requestAnimationFrame(() => setTimeout(clearHeavyMark, 1500)), 2500);
  }
  window.addEventListener('pagehide', clearHeavyMark); // 自分で閉じた・再読み込みした場合は落ちたと見なさない
  function takeHeavyCrash() {
    try {
      const v = localStorage.getItem(LITE_KEY);
      localStorage.removeItem(LITE_KEY);
      return v ? JSON.parse(v) : null;
    } catch (_) { return null; }
  }

  // ---------- 表示層（色付け） ----------
  // 画面の文字はすべてこの層が描いている（入力欄の文字は透明）。位置がずれないよう文字は全文を置き、
  // 約100行ごとのかたまりに分けて、画面の近くにあるかたまりだけ色（かっこ・検索・選択）を付ける。
  const HL_CHUNK_LINES = 100;
  let hlChunks = []; // { text, last, el, html }  html=null は色なし
  let hl = { text: null, brackets: new Map(), active: new Set(), search: null, locked: null, ws: false };
  const HL_WS = { ' ': '·', '\u3000': '□', '\t': '→ ', '\n': '↵\n' };
  function plainChunkText(ck) {
    const t = hl.ws ? ck.text.replace(/[ \u3000\t\n]/g, (c) => HL_WS[c]) : ck.text;
    return ck.last ? t + '\u200b' : t;
  }
  function splitChunkTexts(text) {
    const out = [];
    let start = 0, lines = 0, i = -1;
    while ((i = text.indexOf('\n', i + 1)) >= 0) {
      if (++lines >= HL_CHUNK_LINES) { out.push(text.slice(start, i + 1)); start = i + 1; lines = 0; }
    }
    if (start < text.length || !out.length) out.push(text.slice(start));
    return out;
  }
  // 変わったかたまりだけ差し替える。最後以外のかたまりは必ず改行で終わる
  function updateHighlightChunks(text, forceAll) {
    let head = 0, off = 0, tail = 0, end = text.length;
    if (!forceAll) {
      while (head < hlChunks.length) {
        const t = hlChunks[head].text;
        if (!t.endsWith('\n') || !text.startsWith(t, off)) break;
        off += t.length;
        head++;
      }
      while (tail < hlChunks.length - head) {
        const t = hlChunks[hlChunks.length - 1 - tail].text;
        if (end - t.length < off || !text.startsWith(t, end - t.length)) break;
        end -= t.length;
        tail++;
      }
      // 間の部分が改行で終わらない（行がつながった）ときは、後ろのかたまりも作り直す
      while (tail > 0 && end > off && text[end - 1] !== '\n') {
        end += hlChunks[hlChunks.length - tail].text.length;
        tail--;
      }
    }
    const oldMid = hlChunks.slice(head, hlChunks.length - tail);
    let mid = off < end ? splitChunkTexts(text.slice(off, end)) : [];
    if (!head && !tail && !mid.length) mid = [''];
    const before = tail ? hlChunks[hlChunks.length - tail].el : null;
    oldMid.forEach((ck) => ck.el.remove());
    const frag = document.createDocumentFragment();
    const fresh = mid.map((t) => {
      const el = document.createElement('div');
      frag.appendChild(el);
      // slice のままだと編集前の全文を抱え続けるので、独立した文字列にする
      return { text: (' ' + t).slice(1), last: false, el, html: undefined };
    });
    editorHighlight.insertBefore(frag, before);
    hlChunks.splice(head, oldMid.length, ...fresh);
    hlChunks.forEach((ck, i) => {
      const last = i === hlChunks.length - 1;
      if (ck.last !== last || ck.html === undefined) {
        ck.last = last;
        ck.sizeKey = null;
        ck.html = null;
        ck.el.textContent = plainChunkText(ck);
      }
    });
  }
  function chunkHtml(ck, from) {
    const { text, brackets, active, search, locked, ws } = hl;
    const out = [];
    let inSearchHit = false;
    let inLockedSelection = false;
    const to = from + ck.text.length;
    for (let i = from; i < to; i++) {
      const selected = !!locked && i >= locked.start && i < locked.end;
      if (selected && !inLockedSelection) {
        if (inSearchHit) { out.push('</span>'); inSearchHit = false; }
        out.push('<span class="hl-locked-selection">');
        inLockedSelection = true;
      } else if (!selected && inLockedSelection) {
        if (inSearchHit) { out.push('</span>'); inSearchHit = false; }
        out.push('</span>');
        inLockedSelection = false;
      }
      const hit = search ? search[i] === 1 : false;
      if (hit && !inSearchHit) {
        out.push('<span class="hl-search">');
        inSearchHit = true;
      } else if (!hit && inSearchHit) {
        out.push('</span>');
        inSearchHit = false;
      }
      const ch = text[i];
      if (ws && HL_WS[ch]) {
        out.push(ch === '\n' ? '<span class="hl-ws">↵</span>\n' : `<span class="hl-ws">${HL_WS[ch]}</span>`);
        continue;
      }
      const info = brackets.get(i);
      if (info) {
        const cls = info.matchIndex === -1 ? 'brk-unmatched' : 'brk-' + (info.depth % 6) + (active.has(i) ? ' brk-match' : '');
        out.push(`<span class="${cls}">${escapeHtmlChar(ch)}</span>`);
      } else {
        out.push(escapeHtmlChar(ch));
      }
    }
    if (inSearchHit) out.push('</span>');
    if (inLockedSelection) out.push('</span>');
    if (ck.last) out.push('\u200b');
    return out.join('');
  }
  // 画面の前後1画面分までのかたまりに色を付け、離れたものは色を外す
  function colorVisibleChunks(refresh) {
    const box = editorHighlight.getBoundingClientRect();
    if (!box.width || !box.height || !hlChunks.length) return;
    const size = isVertical ? box.width : box.height;
    // 本文の進む向きでの、画面の開始側からの距離
    const pos = (ck, atEnd) => {
      const r = ck.el.getBoundingClientRect();
      return isVertical ? box.right - (atEnd ? r.left : r.right) : (atEnd ? r.bottom : r.top) - box.top;
    };
    let lo = 0, hi = hlChunks.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (pos(hlChunks[m], true) < -size) lo = m + 1; else hi = m;
    }
    const first = lo;
    let last = first;
    while (last < hlChunks.length - 1 && pos(hlChunks[last], true) < size * 2) last++;
    let off = 0;
    hlChunks.forEach((ck, i) => {
      if (i >= first && i <= last) {
        if (refresh || ck.html === null) {
          const html = chunkHtml(ck, off);
          if (html !== ck.html) { ck.html = html; ck.el.innerHTML = html; }
        }
      } else if (ck.html !== null) {
        ck.html = null;
        ck.el.textContent = plainChunkText(ck);
      }
      off += ck.text.length;
    });
  }

  // 表計算表示から戻ったとき・画面サイズが変わったときも、見える範囲を選び直す
  if (window.ResizeObserver) new ResizeObserver(() => { colorVisibleChunks(); maybeScheduleLineNumbers(); }).observe(editorHighlight);

  let pinTrackText = null;
  let pinTrackTabId = null;
  function trackPinnedLine(text) {
    const tab = getActiveTab();
    if (!tab) { pinTrackText = text; pinTrackTabId = null; return; }
    if (pinTrackTabId !== tab.id || pinTrackText === null) {
      pinTrackText = text; pinTrackTabId = tab.id; return;
    }
    const old = pinTrackText;
    pinTrackText = text;
    if (old === text || !tab.pinnedLine) return;
    // 共通の前後を除いた変更範囲を求める
    let p = 0;
    const maxP = Math.min(old.length, text.length);
    while (p < maxP && old[p] === text[p]) p++;
    let suf = 0;
    while (suf < maxP - p && old[old.length - 1 - suf] === text[text.length - 1 - suf]) suf++;
    const oldMid = old.slice(p, old.length - suf);
    const newMid = text.slice(p, text.length - suf);
    // 固定行の開始位置（旧テキスト）
    const lines = old.split('\n');
    const pinIdx = Math.min(tab.pinnedLine, lines.length) - 1;
    let pinStart = 0;
    for (let i = 0; i < pinIdx; i++) pinStart += lines[i].length + 1;
    if (p + oldMid.length <= pinStart) {
      const delta = (newMid.split('\n').length - 1) - (oldMid.split('\n').length - 1);
      if (delta !== 0) {
        tab.pinnedLine = Math.max(1, tab.pinnedLine + delta);
        scheduleSave();
      }
    }
  }
  function renderHighlight() {
    const text = editor.value;
    const lite = needsLite(text, liteMode && liteTabId === activeTabId);
    liteTabId = activeTabId;
    setLiteMode(lite, text);
    trackPinnedLine(text);
    if (lite) {
      updatePinnedLineBar();
      return;
    }
    const len = text.length;

    let bracketInfo = hl.brackets;
    if (hl.text !== text) {
      const stack = [];
      bracketInfo = new Map();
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

    const lockedRange = (isSelectLocked && lockedSelectionVisual && selectAnchor !== null && selectFocus !== null)
      ? { start: Math.min(selectAnchor, selectFocus), end: Math.max(selectAnchor, selectFocus) }
      : null;
    const wsChanged = hl.ws !== showWhitespace;
    hl = { text, brackets: bracketInfo, active: activePairSet, search: searchHitMap, locked: lockedRange, ws: showWhitespace };
    updateHighlightChunks(text, wsChanged);
    // 色付けは入力欄と同じ位置へ動かしてから、見える範囲を選ぶ
    editorHighlight.scrollTop = editor.scrollTop;
    editorHighlight.scrollLeft = editor.scrollLeft;
    colorVisibleChunks(true);
    updatePinnedLineBar();
    if (isManuscript) renderManuscript();
    syncHighlightScroll();
    maybeScheduleLineNumbers();
  }

  // 指定行固定（タブごとに1行、上部バーに常時表示）
  function updatePinnedLineBar() {
    const bar = document.getElementById('pinnedLineBar');
    if (!bar) return;
    const tab = getActiveTab();
    const line = tab && tab.pinnedLine;
    if (!line) { bar.classList.add('hidden'); return; }
    const lines = editor.value.split('\n');
    const idx = Math.min(line, lines.length) - 1;
    document.getElementById('pinnedLineNum').textContent = (idx + 1) + ':';
    document.getElementById('pinnedLineText').textContent = lines[idx] || '（空行）';
    bar.classList.remove('hidden');
  }
  function togglePinCurrentLine() {
    const tab = getActiveTab();
    if (!tab) return;
    const line = editor.value.slice(0, editor.selectionStart).split('\n').length;
    if (tab.pinnedLine === line) {
      delete tab.pinnedLine;
      showToast('行の固定を解除しました');
    } else {
      tab.pinnedLine = line;
      showToast(line + '行目を上部に固定しました');
    }
    updatePinnedLineBar();
    scheduleSave();
  }
  document.getElementById('pinnedLineBar').addEventListener('click', (e) => {
    if (e.target.id === 'pinnedLineClose') {
      const tab = getActiveTab();
      if (tab) delete tab.pinnedLine;
      updatePinnedLineBar();
      scheduleSave();
      return;
    }
    const tab = getActiveTab();
    if (tab && tab.pinnedLine) jumpToLine(tab.pinnedLine);
  });

  // 原稿用紙モード。入力は背後のエディタが受け、表示だけ格子にする。
  // 字数（1行／1列のマス数）と行数は変更でき、縦書き／横書きも切り替えられる。
  // 縦書き切替は既存の表示＞縦書きと連動する（原稿表示中はそちらでも切り替わる）。
  let isManuscript = localStorage.getItem('jota_pwa_manuscript') === '1';
  let msCharsPerLine = Math.min(50, Math.max(5,
    Number(localStorage.getItem('jota_pwa_ms_chars')) || 20));
  let msLinesPerPage = Math.min(50, Math.max(5,
    Number(localStorage.getItem('jota_pwa_ms_lines')) || 20));
  let msVertical = localStorage.getItem('jota_pwa_ms_vertical') !== '0';
  const MS_NO_LINE_START = '、。）」』】〕〉》・ー…‥？！?!っゃゅょぁぃぅぇぉッャュョァィゥェォヵヶ';
  // IME変換中の文字列も原稿用紙にそのまま出す。editor.value には変換中文字列が
  // 入っているが、通常の input 処理は変換確定まで描画を止めるため、範囲を別に持つ。
  let compositionStart = null;
  let compositionText = '';
  function noteComposition(data) {
    if (compositionStart === null) {
      compositionStart = editor.selectionStart === editor.selectionEnd && typeof data === 'string'
        ? Math.max(0, editor.selectionEnd - data.length)
        : editor.selectionStart;
    }
    if (typeof data === 'string') compositionText = data;
  }
  function currentCompositionRange() {
    if (!isComposing) return null;
    if (compositionStart !== null) {
      // IMEによっては変換範囲が選択範囲として返る。その場合はそちらを正とする。
      if (editor.selectionStart === compositionStart && editor.selectionEnd > editor.selectionStart) {
        return { start: compositionStart, end: editor.selectionEnd };
      }
      let end = compositionStart + compositionText.length;
      if (editor.selectionStart >= compositionStart) {
        end = Math.max(end, editor.selectionEnd);
      }
      return { start: compositionStart, end };
    }
    if (editor.selectionEnd > editor.selectionStart) {
      return { start: editor.selectionStart, end: editor.selectionEnd };
    }
    return null;
  }
  function setManuscript(on) {
    if (on && liteMode) { showToast('軽量モードでは原稿用紙を使えません'); return; }
    // 表計算表示中は原稿用紙の置き場所（エディタ側）が隠れているので、先にテキスト表示へ戻す
    if (on && isTableMode()) setTableView(false);
    isManuscript = on;
    localStorage.setItem('jota_pwa_manuscript', on ? '1' : '0');
    document.body.classList.toggle('manuscript-mode', on && !liteMode);
    if (on) renderManuscript();
  }
  function syncManuscriptBar() {
    const chars = document.getElementById('msCharsInput');
    const lines = document.getElementById('msLinesInput');
    const dir = document.getElementById('msDirectionBtn');
    if (chars) chars.value = msCharsPerLine;
    if (lines) lines.value = msLinesPerPage;
    if (dir) dir.textContent = msVertical ? '縦書き' : '横書き';
  }
  // テキストを原稿用紙の行（縦書きでは列）へ割り付ける。
  // 改行で次の行へ進み、行頭禁則は前マスへぶら下げる。
  function manuscriptLayout(text) {
    const lines = [[]];
    let line = lines[0];
    // サロゲートペア（𠮷・絵文字等）を1マスに収めるためコードポイント単位で進む
    for (let i = 0; i < text.length;) {
      const ch = String.fromCodePoint(text.codePointAt(i));
      const endIndex = i + ch.length - 1;
      i += ch.length;
      if (ch === '\n') {
        if (line.length >= msCharsPerLine) { line = []; lines.push(line); }
        line.push({ text: '↵', index: endIndex, endIndex, mark: true });
        line = [];
        lines.push(line);
        continue;
      }
      if (line.length >= msCharsPerLine) {
        if (MS_NO_LINE_START.includes(ch) && line.length) {
          line[line.length - 1].text += ch;
          line[line.length - 1].endIndex = endIndex;
          continue;
        }
        line = [];
        lines.push(line);
      }
      line.push({ text: ch, index: endIndex - ch.length + 1, endIndex });
    }
    // 最後の文字の「次のマス」：末尾位置。行がちょうど埋まっていたら次の行の先頭
    let nextLine = lines.length - 1;
    let nextPos = lines[nextLine].length;
    if (nextPos >= msCharsPerLine) {
      nextLine += 1;
      nextPos = 0;
      if (!lines[nextLine]) lines.push([]);
    }
    return { lines, nextLine, nextPos };
  }
  // 挿入位置に対応するマスは必ず1つだけ決める。
  // 文字の直後＝次の文字（または次のマス）の位置として扱い、
  // 前後の2マスを同時に枠表示しない。
  function manuscriptCaretCell(layout, caret, textLength) {
    if (caret >= textLength) return { line: layout.nextLine, row: layout.nextPos };
    for (let l = 0; l < layout.lines.length; l++) {
      const cells = layout.lines[l];
      for (let r = 0; r < cells.length; r++) {
        const cell = cells[r];
        if (caret >= cell.index && caret <= cell.endIndex) return { line: l, row: r };
      }
    }
    return { line: layout.nextLine, row: layout.nextPos };
  }
  function manuscriptCellSequence(layout, textLength) {
    const seq = [];
    layout.lines.forEach((cells, l) => {
      cells.forEach((cell, r) => seq.push({ line: l, row: r, index: cell.index }));
    });
    seq.push({ line: layout.nextLine, row: layout.nextPos, index: textLength });
    return seq;
  }
  // 原稿用紙の見た目どおりの移動先。
  // 縦書き：上下＝前後のマス、左＝次の列、右＝前の列（同じ段）。
  // 横書き：左右＝前後のマス、下＝次の行、上＝前の行（同じ桁）。
  function manuscriptVisualTarget(current, visual) {
    const text = editor.value;
    const layout = manuscriptLayout(text);
    const pos = manuscriptCaretCell(layout, current, text.length);
    if (visual === 'home' || visual === 'end') {
      const cells = layout.lines[pos.line] || [];
      if (!cells.length) return text.length;
      return visual === 'home' ? cells[0].index : cells[cells.length - 1].endIndex + 1;
    }
    const charDelta = msVertical
      ? (visual === 'down' ? 1 : visual === 'up' ? -1 : 0)
      : (visual === 'right' ? 1 : visual === 'left' ? -1 : 0);
    if (charDelta !== 0) {
      const seq = manuscriptCellSequence(layout, text.length);
      const at = seq.findIndex((s) => s.line === pos.line && s.row === pos.row);
      const next = seq[Math.max(0, Math.min(seq.length - 1, at + charDelta))];
      return next ? next.index : current;
    }
    const lineDelta = msVertical
      ? (visual === 'left' ? 1 : visual === 'right' ? -1 : 0)
      : (visual === 'down' ? 1 : visual === 'up' ? -1 : 0);
    if (lineDelta !== 0) {
      const targetLine = pos.line + lineDelta;
      if (targetLine < 0 || targetLine >= layout.lines.length) return current;
      const cells = layout.lines[targetLine] || [];
      if (cells[pos.row]) return cells[pos.row].index;
      if (cells.length) return cells[cells.length - 1].index;
      return text.length;
    }
    return current;
  }
  function renderManuscript() {
    if (liteMode) return;
    const view = document.getElementById('manuscriptView');
    if (!view || !isManuscript) return;
    view.classList.toggle('ms-view-horizontal', !msVertical);
    syncManuscriptBar();
    const text = editor.value;
    const layout = manuscriptLayout(text);
    const { lines, nextLine, nextPos } = layout;
    const comp = currentCompositionRange();
    const locked = isSelectLocked && selectAnchor !== null && selectFocus !== null
      ? { start: Math.min(selectAnchor, selectFocus), end: Math.max(selectAnchor, selectFocus) }
      : null;
    const selRange = locked || { start: editor.selectionStart, end: editor.selectionEnd };
    const focus = comp ? comp.end
      : locked ? selectFocus
      : editor.selectionDirection === 'backward' ? editor.selectionStart : editor.selectionEnd;
    const caretPos = manuscriptCaretCell(layout, focus, text.length);
    const pages = [];
    for (let p = 0; p < lines.length; p += msLinesPerPage) {
      pages.push(lines.slice(p, p + msLinesPerPage));
    }
    if (!pages.length) pages.push([[]]);
    const charCount = Array.from(text.replace(/\n/g, '')).length;
    // 表示領域の空きには、空の原稿用紙（次の枚）をあらかじめ置いておく。
    // 枚の大きさと表示領域から、画面を埋めるのに必要な枚数を出す。
    const cellPx = 26;
    const pageW = (msVertical ? msLinesPerPage : msCharsPerLine) * cellPx + 4;
    const pageH = (msVertical ? msCharsPerLine : msLinesPerPage) * cellPx + 24;
    const innerW = Math.max(0, view.clientWidth - 24);
    const innerH = Math.max(0, view.clientHeight - 24);
    const colsPerRow = Math.max(1, Math.ceil((innerW + 12) / (pageW + 12)));
    const rowsPerView = Math.max(1, Math.ceil((innerH + 16) / (pageH + 16)));
    const totalPages = Math.max(pages.length, colsPerRow * rowsPerView);
    const pagesWidth = colsPerRow * (pageW + 12);
    const pagesMarginLeft = msVertical ? Math.min(0, innerW - pagesWidth) : 0;
    let html = `<div class="ms-pages${msVertical ? '' : ' ms-pages-horizontal'}" ` +
      `style="width:${pagesWidth}px;margin-left:${pagesMarginLeft}px">`;
    pages.forEach((pageLines, pi) => {
      html += `<div class="ms-page${msVertical ? '' : ' ms-horizontal'}" data-page="${pi}">`;
      for (let l = 0; l < msLinesPerPage; l++) {
        const cells = pageLines[l] || [];
        const globalLine = pi * msLinesPerPage + l;
        html += '<div class="ms-col">';
        for (let r = 0; r < msCharsPerLine; r++) {
          const cell = cells[r];
          const isCaret = globalLine === caretPos.line && r === caretPos.row;
          if (!cell) {
            const isNext = globalLine === nextLine && r === nextPos;
            html += isNext
              ? `<div class="ms-cell ms-next${isCaret ? ' ms-caret' : ''}" data-index="${text.length}" title="次のマス（末尾）"></div>`
              : '<div class="ms-cell"></div>';
          } else {
            const classes = ['ms-cell'];
            if (cell.mark) classes.push('ms-mark');
            if (comp && cell.index < comp.end && cell.endIndex >= comp.start) {
              classes.push('ms-composing');
            } else if (selRange.end > selRange.start &&
                cell.index < selRange.end && cell.endIndex >= selRange.start) {
              classes.push('ms-selected');
            }
            if (isCaret) classes.push('ms-caret');
            html += `<div class="${classes.join(' ')}" data-index="${cell.index}">${escapeHtml(cell.text)}</div>`;
          }
        }
        html += '</div>';
      }
      html += `<div class="ms-page-num">${pi + 1} / ${pages.length}枚・${charCount}字</div></div>`;
    });
    for (let pi = pages.length; pi < totalPages; pi++) {
      html += `<div class="ms-page ms-blank${msVertical ? '' : ' ms-horizontal'}" data-page="${pi}" aria-hidden="true">`;
      for (let l = 0; l < msLinesPerPage; l++) {
        html += '<div class="ms-col">';
        for (let r = 0; r < msCharsPerLine; r++) html += '<div class="ms-cell"></div>';
        html += '</div>';
      }
      html += `<div class="ms-page-num">${pi + 1}</div></div>`;
    }
    html += '</div>';
    // 変換中・入力中の再描画で表示位置を跳ねさせない。
    // カーソルマスが画面外に出たときだけ追随する。
    const hadContent = view.childElementCount > 0;
    const prevTop = view.scrollTop;
    const prevLeft = view.scrollLeft;
    view.innerHTML = html;
    if (hadContent) {
      view.scrollTop = prevTop;
      view.scrollLeft = prevLeft;
    }
    const caretEl = view.querySelector('.ms-caret');
    if (caretEl) {
      const vr = view.getBoundingClientRect();
      const cr = caretEl.getBoundingClientRect();
      if (cr.top < vr.top || cr.bottom > vr.bottom || cr.left < vr.left || cr.right > vr.right) {
        caretEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }
  // 選択変更時は原稿全体を作り直さず、枠・選択・変換中の印だけ付け替える。
  // 作り直すとタップ中のマスが差し替わり、操作が不安定になるため。
  function updateManuscriptCaretClasses() {
    const view = document.getElementById('manuscriptView');
    if (!view || !isManuscript) return;
    const text = editor.value;
    const layout = manuscriptLayout(text);
    const comp = currentCompositionRange();
    const locked = isSelectLocked && selectAnchor !== null && selectFocus !== null
      ? { start: Math.min(selectAnchor, selectFocus), end: Math.max(selectAnchor, selectFocus) }
      : null;
    const selRange = locked || { start: editor.selectionStart, end: editor.selectionEnd };
    const focus = comp ? comp.end
      : locked ? selectFocus
      : editor.selectionDirection === 'backward' ? editor.selectionStart : editor.selectionEnd;
    const caretPos = manuscriptCaretCell(layout, focus, text.length);
    const perPage = msLinesPerPage * msCharsPerLine;
    let caretEl = null;
    view.querySelectorAll('.ms-cell').forEach((el, i) => {
      const page = Math.floor(i / perPage);
      const within = i % perPage;
      const globalLine = page * msLinesPerPage + Math.floor(within / msCharsPerLine);
      const row = within % msCharsPerLine;
      const cell = (layout.lines[globalLine] || [])[row];
      const isCaret = globalLine === caretPos.line && row === caretPos.row;
      el.classList.toggle('ms-caret', isCaret);
      if (isCaret) caretEl = el;
      const composing = !!(cell && comp && cell.index < comp.end && cell.endIndex >= comp.start);
      el.classList.toggle('ms-composing', composing);
      el.classList.toggle('ms-selected', !composing && !!cell &&
        selRange.end > selRange.start && cell.index < selRange.end && cell.endIndex >= selRange.start);
    });
    if (caretEl) {
      const vr = view.getBoundingClientRect();
      const cr = caretEl.getBoundingClientRect();
      if (cr.top < vr.top || cr.bottom > vr.bottom || cr.left < vr.left || cr.right > vr.right) {
        caretEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }
  sheetTable.addEventListener('input', (e) => {
    const input = e.target.closest('.sheet-filter-input');
    if (!input) return;
    const tab = getActiveTab();
    if (!tab) return;
    tab.sheetFilters = tab.sheetFilters || {};
    const c = input.dataset.filterCol;
    if (input.value) tab.sheetFilters[c] = input.value;
    else delete tab.sheetFilters[c];
    scheduleSave();
    // 入力欄を再描画で壊さないよう、行だけ更新する
    clearTimeout(sheetTable._filterTimer);
    sheetTable._filterTimer = setTimeout(() => {
      const activeCol = document.activeElement && document.activeElement.dataset
        ? document.activeElement.dataset.filterCol : null;
      const pos = document.activeElement ? document.activeElement.selectionStart : null;
      renderSheet();
      if (activeCol !== null && activeCol !== undefined) {
        const next = sheetTable.querySelector(`.sheet-filter-input[data-filter-col="${activeCol}"]`);
        if (next) { next.focus(); if (pos !== null) next.setSelectionRange(pos, pos); }
      }
    }, 350);
  });
  document.getElementById('manuscriptView').addEventListener('click', (e) => {
    const cell = e.target.closest('.ms-cell[data-index]');
    if (!cell) return;
    const idx = Number(cell.dataset.index);
    editor.focus();
    editor.setSelectionRange(idx, idx);
    renderManuscript();
  });
  document.getElementById('manuscriptClose').addEventListener('click', () => setManuscript(false));
  document.getElementById('msCharsInput').addEventListener('change', (e) => {
    msCharsPerLine = Math.min(50, Math.max(5, Number(e.target.value) || 20));
    localStorage.setItem('jota_pwa_ms_chars', String(msCharsPerLine));
    renderManuscript();
  });
  document.getElementById('msLinesInput').addEventListener('change', (e) => {
    msLinesPerPage = Math.min(50, Math.max(5, Number(e.target.value) || 20));
    localStorage.setItem('jota_pwa_ms_lines', String(msLinesPerPage));
    renderManuscript();
  });
  document.getElementById('msDirectionBtn').addEventListener('click', () => {
    msVertical = !msVertical;
    localStorage.setItem('jota_pwa_ms_vertical', msVertical ? '1' : '0');
    renderManuscript();
  });
  if (sheetHeaderFixed) sheetHeaderFixed.addEventListener('change', () => { if (sheet) renderSheet(); });
  if (isManuscript) document.body.classList.add('manuscript-mode');
  document.addEventListener('selectionchange', () => {
    if (isManuscript && document.activeElement === editor) updateManuscriptCaretClasses();
  });
  // 画面の向き・キーボードで表示領域が変わったら、空の原稿用紙の枚数を合わせ直す
  let manuscriptResizeTimer = null;
  const refillManuscriptPages = () => {
    if (!isManuscript) return;
    clearTimeout(manuscriptResizeTimer);
    manuscriptResizeTimer = setTimeout(() => { if (isManuscript) renderManuscript(); }, 120);
  };
  window.addEventListener('resize', refillManuscriptPages);
  window.addEventListener('orientationchange', refillManuscriptPages);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', refillManuscriptPages);
  }


  // ==========================================
  // 3.5 行番号ガター（折返し行の高さに追随）
  // ==========================================
  let showLineNumbers = localStorage.getItem('jota_pwa_linenumbers') !== '0';
  let lineOffsets = [];
  let gutterCache = { text: null, width: 0, wrap: null };
  let gutterTimer = null;
  let lastCurrentLine = -1;
  let gutterMirror = null;
  let gutterEnd = 0;       // 最終行の下端
  let gutterWindow = null; // 描いている行の範囲 { from, to }
  // 画面の前後1画面分の行番号だけを描く
  function renderGutterWindow() {
    if (!showLineNumbers || !lineOffsets.length) return;
    const view = editor.clientHeight;
    if (!view) return;
    const top = editor.scrollTop;
    const at = (y) => { // y を含む行
      let lo = 0, hi = lineOffsets.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (lineOffsets[m] <= y) lo = m; else hi = m - 1; }
      return lo;
    };
    if (gutterWindow && gutterWindow.from <= at(top) && gutterWindow.to >= at(top + view)) return;
    const from = at(top - view), to = at(top + view * 2);
    let html = '';
    for (let i = from; i <= to; i++) {
      const h = (i + 1 < lineOffsets.length ? lineOffsets[i + 1] : gutterEnd) - lineOffsets[i];
      html += `<div class="line-number${i === lastCurrentLine ? ' current' : ''}" data-line="${i + 1}" style="height:${h}px">${i + 1}</div>`;
    }
    lineGutterInner.innerHTML = html;
    lineGutterInner.style.paddingTop = lineOffsets[from] + 'px';
    gutterWindow = { from, to };
  }

  function maybeScheduleLineNumbers() {
    if (!showLineNumbers || liteMode) return;
    if (gutterCache.text === editor.value && gutterCache.width === editor.clientWidth && gutterCache.wrap === isWordWrap) return;
    if (gutterTimer) clearTimeout(gutterTimer);
    gutterTimer = setTimeout(renderLineNumbers, 60);
  }

  function lineHeightsFromLayer(ck, own, total) {
    const walker = document.createTreeWalker(ck.el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const tops = [];
    let node = walker.nextNode(), base = 0, at = 0;
    for (const line of own) {
      while (node && at >= base + node.length) { base += node.length; node = walker.nextNode(); }
      if (!node) return null;
      range.setStart(node, at - base);
      range.setEnd(node, at - base + 1);
      const r = range.getClientRects()[0];
      if (!r) return null;
      tops.push((r.top + r.bottom) / 2);
      at += line.length + 1;
    }
    const out = tops.map((t, i) => (i + 1 < tops.length ? tops[i + 1] - t : 0));
    out[out.length - 1] = total - out.reduce((x, h) => x + h, 0);
    return out.every((h) => h > 0) ? out : null;
  }

  function renderLineNumbers() {
    if (!showLineNumbers || isVertical || !editor.clientWidth) return;
    const text = editor.value;
    if (hl.text !== text) return; // 表示層が追いついたとき（renderHighlight）に改めて呼ばれる
    const lines = text.split('\n');
    const style = getComputedStyle(editor);
    const lineHeight = parseFloat(style.lineHeight) || 23.25;
    const padTop = parseFloat(style.paddingTop) || 0;
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const padRight = parseFloat(style.paddingRight) || 0;

    const digits = String(lines.length).length;
    lineGutter.style.width = `calc(${digits}ch + 18px)`;

    const contentWidth = Math.max(40, editor.clientWidth - padLeft - padRight);
    // 行の高さは表示層のかたまりごとに求めて覚えておき、文章か幅・文字の大きさが変わったところだけ測り直す
    const key = [contentWidth, style.font, style.lineHeight, isWordWrap, hl.ws].join('|');
    const todo = [];
    hlChunks.forEach((ck) => {
      if (ck.sizeKey === key) return;
      ck.sizeKey = key;
      const own = ck.text.split('\n');
      if (!ck.last) own.pop(); // かたまり末尾の改行の後ろは次のかたまりの行
      ck.lineCount = own.length;
      ck.heights = null;       // null=折り返しなし（全行が1行分の高さ）
      const flat = !hl.ws && Math.abs(ck.el.getBoundingClientRect().height - own.length * lineHeight) < 1;
      if (isWordWrap && !flat) todo.push([ck, own]);
    });
    if (todo.length) {
      if (!gutterMirror) {
        gutterMirror = document.createElement('div');
        gutterMirror.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none;';
        document.body.appendChild(gutterMirror);
      }
      gutterMirror.style.width = contentWidth + 'px';
      gutterMirror.style.font = style.font;
      gutterMirror.style.lineHeight = style.lineHeight;
      gutterMirror.style.letterSpacing = style.letterSpacing;
      gutterMirror.style.whiteSpace = 'pre-wrap';
      gutterMirror.style.overflowWrap = 'break-word';
      gutterMirror.style.wordBreak = 'normal';
      gutterMirror.style.tabSize = '2';
      const frag = document.createDocumentFragment();
      todo.forEach(([, own]) => own.forEach((line) => {
        const d = document.createElement('div');
        d.textContent = line || '\u200b';
        frag.appendChild(d);
      }));
      gutterMirror.replaceChildren(frag);
      let el = gutterMirror.firstElementChild;
      todo.forEach(([ck, own]) => {
        ck.heights = own.map(() => {
          const h = el.getBoundingClientRect().height || lineHeight;
          el = el.nextElementSibling;
          return h;
        });
        // 写しと表示層で折り返しが食い違ったら（幅がぎりぎりの行）、表示層での実際の位置から求める
        const real = ck.el.getBoundingClientRect().height;
        if (!hl.ws && Math.abs(ck.heights.reduce((x, h) => x + h, 0) - real) > 1) {
          const exact = lineHeightsFromLayer(ck, own, real);
          if (exact) ck.heights = exact;
        }
      });
    }

    if (gutterMirror) gutterMirror.innerHTML = ''; // 測り終わったら本文の写しを残さない
    lineOffsets = [];
    let y = padTop;
    hlChunks.forEach((ck) => {
      for (let i = 0; i < ck.lineCount; i++) {
        lineOffsets.push(y);
        y += ck.heights ? ck.heights[i] : lineHeight;
      }
    });
    gutterEnd = y;
    gutterWindow = null;
    gutterCache = { text, width: editor.clientWidth, wrap: isWordWrap };
    lastCurrentLine = -1;
    syncHighlightScroll();
    updateCurrentLineMark();
  }

  function updateCurrentLineMark() {
    if (!showLineNumbers || !lineGutterInner) return;
    const pos = isSelectLocked && selectFocus !== null ? selectFocus : editor.selectionEnd;
    const { lineIdx } = getLineAndCol(editor.value, pos);
    if (lineIdx === lastCurrentLine) return;
    const base = gutterWindow ? gutterWindow.from : 0;
    const prev = lineGutterInner.children[lastCurrentLine - base];
    if (prev) prev.classList.remove('current');
    const cur = lineGutterInner.children[lineIdx - base];
    if (cur) cur.classList.add('current');
    lastCurrentLine = lineIdx;
  }

  function setLineNumbersVisible(visible) {
    showLineNumbers = visible;
    localStorage.setItem('jota_pwa_linenumbers', visible ? '1' : '0');
    lineGutter.classList.toggle('hidden', !visible || isVertical);
    gutterCache = { text: null, width: 0, wrap: null };
    if (visible) renderLineNumbers();
    updateFastScrollbar();
  }

  // 指定行へジャンプ
  function revealSelectionNatively() {
    editor.blur();
    editor.focus();
  }
  function jumpToLine(lineNumber) {
    if (isTableMode()) {
      clearSheetRange();
      selectSheetCell(Math.max(0, lineNumber - 1), sheet.selC);
      focusSheetGrid();
      return;
    }
    const lines = editor.value.split('\n');
    const target = Math.min(Math.max(1, lineNumber), lines.length);
    let pos = 0;
    for (let i = 0; i < target - 1; i++) pos += lines[i].length + 1;
    resetSelectLock();
    editor.focus();
    editor.setSelectionRange(pos, pos);
    const style = getComputedStyle(editor);
    const lineHeight = parseFloat(style.lineHeight) || 23.25;
    const y = lineOffsets[target - 1] !== undefined
      ? lineOffsets[target - 1]
      : (target - 1) * lineHeight + (parseFloat(style.paddingTop) || 0);
    suppressScrollSelection = true;
    if (isVertical) {
      // 縦書きでは行は右から左へ並ぶ。対象行が右端付近に来るよう横スクロール
      setVerticalOffset((target - 2) * lineHeight);
    } else {
      editor.scrollTop = Math.max(0, y - lineHeight);
    }
    if (liteMode) revealSelectionNatively();
    lastScrollTop = editor.scrollTop;
    setTimeout(() => { suppressScrollSelection = false; }, 50);
    syncHighlightScroll();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
  }

  function updateJumpPreview() {
    const lines = editor.value.split('\n');
    const n = parseInt(jumpLineInput.value, 10);
    if (!Number.isFinite(n)) {
      jumpPreview.innerHTML = '<div class="jump-preview-empty">行番号を入力してください</div>';
      return;
    }
    const target = Math.min(Math.max(1, n), lines.length);
    const from = Math.max(1, target - 2);
    const to = Math.min(lines.length, target + 2);
    const digits = String(lines.length).length;
    let html = '';
    for (let i = from; i <= to; i++) {
      const text = lines[i - 1] || '';
      const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      html += `<div class="jump-preview-line${i === target ? ' target' : ''}"><span class="jump-preview-num">${String(i).padStart(digits, ' ')}</span><span class="jump-preview-text">${escaped || ' '}</span></div>`;
    }
    if (n !== target) {
      html += `<div class="jump-preview-note">${n}行目は範囲外のため、${target}行目へジャンプします</div>`;
    }
    jumpPreview.innerHTML = html;
  }

  function openJumpModal() {
    const total = editor.value.split('\n').length;
    const { lineIdx } = getLineAndCol(editor.value, editor.selectionEnd);
    jumpLineRange.textContent = `1〜${total}行`;
    jumpLineInput.max = total;
    jumpLineInput.value = lineIdx + 1;
    jumpModal.classList.remove('hidden');
    updateJumpPreview();
    setTimeout(() => { jumpLineInput.focus(); jumpLineInput.select(); }, 50);
  }

  function closeJumpModal() {
    jumpModal.classList.add('hidden');
  }

  function doJumpFromModal() {
    const n = parseInt(jumpLineInput.value, 10);
    closeJumpModal();
    if (Number.isFinite(n)) jumpToLine(n);
  }

  // ==========================================
  // 4. タブ管理（手動リネーム対応）
  // ==========================================
  function contentHash(text) {
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return text.length + ':' + h.toString(36);
  }

  // ---------- 履歴（元に戻す）の持ち方 ----------
  // 本文を内容で区切ったかたまり（数百〜数千文字）に分け、直前の履歴と同じかたまりは同じ文字列を使い回す。
  // 1件ずつが全文のかたまり一覧を持つので、どの履歴も単独で元の文章に戻せる（差分の連鎖ではない）。
  function splitHistoryText(text) {
    const out = [];
    let start = 0, h = 0;
    for (let i = 0; i < text.length; i++) {
      h = ((h << 1) + Math.imul(text.charCodeAt(i), 0x9E3779B1)) | 0;
      const n = i - start;
      if (n >= 256 && ((h >>> 21) === 0 || n >= 8192)) { out.push(text.slice(start, i + 1)); start = i + 1; h = 0; }
    }
    if (start < text.length) out.push(text.slice(start));
    return out;
  }
  function makeHistoryEntry(tab, value, start, end) {
    const known = new Map();
    [tab.undoStack, tab.redoStack].forEach((st) => {
      const top = st && st[st.length - 1];
      if (top && top.chunks) top.chunks.forEach((c) => known.set(c, c));
    });
    const chunks = splitHistoryText(value).map((c) => {
      const same = known.get(c);
      if (same !== undefined) return same;
      // slice は元の全文を内部で抱え続けることがあるため、小さな文字列として作り直す
      const copy = (' ' + c).slice(1);
      known.set(copy, copy);
      return copy;
    });
    return { chunks, len: value.length, start: start || 0, end: end || 0 };
  }
  function historyText(entry) { return entry.chunks.join(''); }
  function pushHistory(tab, which, value, start, end) {
    const stack = tab[which];
    stack.push(makeHistoryEntry(tab, value, start, end));
    if (stack.length > MAX_HISTORY) stack.shift();
  }
  // 保存用：タブごとに、重複のないかたまり一覧と番号の並びにする（本文とは別の場所に保存）
  function packHistory(updatedAt) {
    const out = { updatedAt, tabs: {} };
    tabs.forEach((tab) => {
      if (!tab.undoStack.length && !tab.redoStack.length) return;
      const pool = [], index = new Map();
      const pack = (st) => st.map((e) => [e.chunks.map((c) => {
        let i = index.get(c);
        if (i === undefined) { i = pool.length; pool.push(c); index.set(c, i); }
        return i;
      }), e.start, e.end]);
      out.tabs[tab.id] = { undo: pack(tab.undoStack), redo: pack(tab.redoStack), pool };
    });
    return out;
  }
  function unpackHistory(saved, workspace) {
    // 本文と同時に保存された履歴だけを使う（旧版で編集した後などは時刻が合わないので捨てる）
    if (!saved || !saved.tabs || saved.updatedAt !== workspace.updatedAt) return;
    tabs.forEach((tab) => {
      const h = saved.tabs[tab.id];
      if (!h || tab.undoStack.length || tab.redoStack.length) return;
      const un = (list) => list.map(([ids, start, end]) => {
        const chunks = ids.map((i) => h.pool[i]);
        return { chunks, len: chunks.reduce((a, c) => a + c.length, 0), start, end };
      });
      try { tab.undoStack = un(h.undo); tab.redoStack = un(h.redo); }
      catch (e) { tab.undoStack = []; tab.redoStack = []; }
    });
  }
  // 旧形式（全文の value）の履歴を新形式へ
  function upgradeHistory(tab) {
    ['undoStack', 'redoStack'].forEach((which) => {
      const old = tab[which] || [];
      tab[which] = [];
      old.forEach((e) => {
        if (e && Array.isArray(e.chunks)) tab[which].push(e);
        else if (e && typeof e.value === 'string') pushHistory(tab, which, e.value, e.start, e.end);
      });
    });
  }

  function normalizeTab(tab) {
    tab.fileName = tab.fileName || null;
    tab.encoding = tab.encoding || 'UTF-8';
    tab.lineEnding = tab.lineEnding || '\n';
    if (!tab.savedHash) tab.savedHash = contentHash(tab.content || '');
    tab.viewMode = tab.viewMode || null;
    upgradeHistory(tab);
    return tab;
  }

  function tabContent(tab) {
    return tab.id === activeTabId ? editor.value : (tab.content || '');
  }

  function isTabDirty(tab) {
    const text = tabContent(tab);
    // 長さが違えば中身を調べるまでもない（savedHash は「長さ:値」）
    if (!String(tab.savedHash).startsWith(text.length + ':')) return true;
    return contentHash(text) !== tab.savedHash;
  }

  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 3600);
  }

  function createTabObject(title, content = '') {
    return {
      id: 'tab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      title,
      isCustomTitle: false,
      content,
      fileName: null,
      encoding: 'UTF-8',
      lineEnding: '\n',
      savedHash: contentHash(content),
      selectionStart: 0,
      selectionEnd: 0,
      scrollTop: 0,
      viewMode: null,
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

  // タブ一覧の左右にはみ出しているタブの数を出す（PC）。‹ › は1画面分ずつ移動
  const tabScrollLeft = document.getElementById('tabScrollLeft');
  const tabScrollRight = document.getElementById('tabScrollRight');
  let lastTabsView = ''; // 前回描画時の「選択中タブ＋タブ数」
  function updateTabOverflow() {
    const over = tabBar.scrollWidth > tabBar.clientWidth + 1;
    tabBarWrapper.classList.toggle('overflowing', over);
    if (!over) return;
    const box = tabBar.getBoundingClientRect();
    let left = 0, right = 0;
    tabBar.querySelectorAll('.tab-item').forEach((el) => {
      const b = el.getBoundingClientRect();
      const mid = (b.left + b.right) / 2; // 半分以上隠れていたら「画面外」と数える
      if (mid < box.left) left++;
      else if (mid > box.right) right++;
    });
    const max = tabBar.scrollWidth - tabBar.clientWidth;
    const atStart = tabBar.scrollLeft <= 1, atEnd = tabBar.scrollLeft >= max - 1;
    tabScrollLeft.textContent = left ? `‹ ${left}` : '‹';
    tabScrollRight.textContent = right ? `${right} ›` : '›';
    tabScrollLeft.disabled = atStart;
    tabScrollRight.disabled = atEnd;
    tabScrollLeft.title = left ? `左にあと${left}個のタブ` : '左へ';
    tabScrollRight.title = right ? `右にあと${right}個のタブ` : '右へ';
    tabBar.classList.toggle('more-left', !atStart);
    tabBar.classList.toggle('more-right', !atEnd);
  }
  tabBar.addEventListener('scroll', updateTabOverflow, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(updateTabOverflow).observe(tabBarWrapper);
  tabScrollLeft.addEventListener('click', () => tabBar.scrollBy({ left: -tabBar.clientWidth * 0.8, behavior: 'smooth' }));
  tabScrollRight.addEventListener('click', () => tabBar.scrollBy({ left: tabBar.clientWidth * 0.8, behavior: 'smooth' }));
  // タブ一覧の上でホイールを回すと左右に動く（トラックパッドの横スワイプはそのまま）
  tabBarWrapper.addEventListener('wheel', (e) => {
    if (e.ctrlKey || tabBar.scrollWidth <= tabBar.clientWidth + 1) return;
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? tabBar.clientWidth : 1;
    e.preventDefault();
    tabBar.scrollLeft += d * unit;
  }, { passive: false });

  function renderTabs() {
    const keepLeft = tabBar.scrollLeft;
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
      titleSpan.title = tab.fileName ? `${tab.fileName}（${tab.encoding}）` : displayTitle;

      const closeBtn = document.createElement('span');
      closeBtn.className = 'tab-close';
      closeBtn.textContent = '×';
      closeBtn.title = 'タブを閉じる';
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTab(tab.id);
      });

      el.appendChild(titleSpan);
      if (isTabDirty(tab)) {
        const dot = document.createElement('span');
        dot.className = 'tab-dirty';
        dot.textContent = '●';
        dot.title = '未保存の変更あり';
        el.appendChild(dot);
      }
      el.appendChild(closeBtn);
      el.addEventListener('click', () => switchTab(tab.id));
      tabBar.appendChild(el);
    });

    // 見ていた位置を保つ。選択中のタブへ動かすのは、タブを切り替え・増減したときだけ
    updateTabOverflow();
    tabBar.scrollLeft = keepLeft;
    const view = activeTabId + '|' + tabs.length;
    const activeEl = tabBar.querySelector('.tab-item.active');
    if (activeEl && view !== lastTabsView) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
    lastTabsView = view;
    updateTabOverflow();
  }

  function switchTab(id) {
    if (sheetFormulaEdit && activeTabId !== id) commitFormulaEdit(false);
    if (activeTabId !== id) flushHtmlFrame();
    const prev = tabs.find((t) => t.id === activeTabId);
    if (prev && prev.id !== id) {
      prev.content = editor.value;
      prev.selectionStart = editor.selectionStart;
      prev.selectionEnd = editor.selectionEnd;
      prev.scrollTop = editor.scrollTop;
      if (isVertical) prev.scrollLeftOffset = verticalOffset();
    }

    activeTabId = id;
    const next = getActiveTab();
    if (!next) return;
    if (needsLite(next.content || '')) markHeavyOpening(getTabDisplayTitle(next), next.content.length);

    suppressScrollSelection = true;
    editor.value = next.content;
    editor.setSelectionRange(next.selectionStart || 0, next.selectionEnd || 0);
    editor.scrollTop = next.scrollTop || 0;
    if (isVertical) setVerticalOffset(next.scrollLeftOffset || 0);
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
    syncSheetView();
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
    if (isTabDirty(target)) {
      if (!confirm(`「${getTabDisplayTitle(target)}」には未保存の変更があります。閉じますか？`)) return;
    }
    fileHandles.delete(id);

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
    syncSheetView();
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
      if (/\.[A-Za-z0-9]{1,10}$/.test(nextName)) target.fileName = nextName;
      if (target.id === activeTabId && target.viewMode == null) syncSheetView();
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
    const value = editor.value;

    const top = tab.undoStack[tab.undoStack.length - 1];
    if (top && top.len === value.length && historyText(top) === value) return;

    if (!force && top && now - lastSnapshotTime < 450 && Math.abs(value.length - top.len) <= 2) {
      lastSnapshotTime = now;
      return;
    }

    pushHistory(tab, 'undoStack', value, editor.selectionStart, editor.selectionEnd);
    tab.redoStack = [];
    lastSnapshotTime = now;
    updateHistoryButtons();
  }

  function performUndo(keepButtonFocus = false) {
    if (macroRec.on && isTableMode()) recordSheetUndo();
    const tab = getActiveTab();
    if (!tab || tab.undoStack.length === 0) return;

    pushHistory(tab, 'redoStack', editor.value, editor.selectionStart, editor.selectionEnd);

    const prev = tab.undoStack.pop();
    const prevText = historyText(prev);
    editor.value = prevText;
    if (!keepButtonFocus && !isTableMode() && !isHtmlMode()) editor.focus();
    editor.setSelectionRange(prev.start, prev.end);
    tab.content = prevText;

    updateHistoryButtons();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    if (isTableMode()) syncSheetView();
    if (isHtmlMode()) loadHtmlFrame(tab, true);
    scheduleSave();
  }

  function performRedo(keepButtonFocus = false) {
    if (macroRec.on && isTableMode()) recordSheetUndo();
    const tab = getActiveTab();
    if (!tab || tab.redoStack.length === 0) return;

    pushHistory(tab, 'undoStack', editor.value, editor.selectionStart, editor.selectionEnd);

    const next = tab.redoStack.pop();
    const nextText = historyText(next);
    editor.value = nextText;
    if (!keepButtonFocus && !isTableMode() && !isHtmlMode()) editor.focus();
    editor.setSelectionRange(next.start, next.end);
    tab.content = nextText;

    updateHistoryButtons();
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    if (isTableMode()) syncSheetView();
    if (isHtmlMode()) loadHtmlFrame(tab, true);
    scheduleSave();
  }

  function updateHistoryButtons() {
    const tab = getActiveTab();
    btnUndo.disabled = !tab || tab.undoStack.length === 0;
    btnRedo.disabled = !tab || tab.redoStack.length === 0;
    syncHtmlFrameHistory();
  }


  // ==========================================
  // 5b. 表計算表示（CSV/TSV）
  // テキスト（editor.value）が正本。表の編集は即座にCSV/TSVへ直列化して戻す。
  // ==========================================
  let sheet = null; // { tabId, delim, rows, cols, selR, selC, trailingNewline }

  function sheetDelimiterForTab(tab) {
    const name = (tab && (tab.fileName || tab.title) || '').toLowerCase();
    if (/\.tsv$/.test(name)) return '\t';
    if (/\.csv$/.test(name)) return ',';
    return null;
  }
  function isTableMode() {
    const tab = getActiveTab();
    return !!(tab && tab.viewMode === 'table' && sheet && sheet.tabId === tab.id);
  }
  function guessDelimiter(text) {
    const lines = text.split('\n').slice(0, 20);
    let tabs = 0, commas = 0;
    lines.forEach((l) => { tabs += (l.match(/\t/g) || []).length; commas += (l.match(/,/g) || []).length; });
    return tabs > commas ? '\t' : ',';
  }
  // RFC4180準拠パース（引用符内の区切り・改行・"" に対応）
  function parseDelimited(text, delim) {
    const rows = [];
    let row = [], field = '', inQuotes = false;
    const src = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += ch;
      } else if (ch === '"' && field === '') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(field); field = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && src[i + 1] === '\n') i++;
        row.push(field); field = '';
        rows.push(row); row = [];
      } else field += ch;
    }
    const trailingNewline = /(?:\r\n|\r|\n)$/.test(src);
    if (field !== '' || row.length > 0 || rows.length === 0) { row.push(field); rows.push(row); }
    return { rows, trailingNewline };
  }
  function serializeDelimited(rows, delim, trailingNewline) {
    const esc = (v) => {
      const s = v == null ? '' : String(v);
      return (s.includes(delim) || s.includes('"') || s.includes('\n') || s.includes('\r'))
        ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    // 末尾の完全な空行・空列は落とす。表計算表示では最低20行×20列を
    // 用意するが、その空き部分までCSV/TSVに書き出して汚さないため。
    let end = rows.length;
    while (end > 1 && rows[end - 1].every((c) => c === '')) end--;
    let endCol = Math.max(1, ...rows.map((r) => r.length));
    while (endCol > 1 &&
        rows.slice(0, end).every((r) => (r[endCol - 1] ?? '') === '')) endCol--;
    const body = rows.slice(0, end)
      .map((r) => r.slice(0, endCol).map(esc).join(delim)).join('\n');
    return trailingNewline && body ? body + '\n' : body;
  }
  function colName(c) {
    let n = c + 1, s = '';
    while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  // 表計算表示では、初期状態で最低20行×20列を用意する。
  // 画面外は仮想描画で、空き部分は保存テキストには書き出さない。
  const SHEET_MIN_ROWS = 20;
  const SHEET_MIN_COLS = 20;
  function padSheetGrid(rows) {
    const cols = Math.max(SHEET_MIN_COLS, ...rows.map((r) => r.length));
    rows.forEach((r) => { while (r.length < cols) r.push(''); });
    while (rows.length < SHEET_MIN_ROWS) rows.push(new Array(cols).fill(''));
    return cols;
  }
  function trimmedSheetRows(rows) {
    let end = rows.length;
    while (end > 1 && rows[end - 1].every((c) => c === '')) end--;
    let endCol = Math.max(1, ...rows.map((r) => r.length));
    while (endCol > 1 &&
        rows.slice(0, end).every((r) => (r[endCol - 1] ?? '') === '')) endCol--;
    return rows.slice(0, end).map((r) => r.slice(0, endCol));
  }
  function loadSheetFromText(tab) {
    const delim = sheetDelimiterForTab(tab) || (sheet && sheet.tabId === tab.id ? sheet.delim : guessDelimiter(editor.value));
    const { rows, trailingNewline } = parseDelimited(editor.value, delim);
    const cols = padSheetGrid(rows);
    const keepSel = sheet && sheet.tabId === tab.id;
    sheet = {
      tabId: tab.id, delim, rows, cols, trailingNewline,
      selR: keepSel ? Math.min(sheet.selR, rows.length - 1) : 0,
      selC: keepSel ? Math.min(sheet.selC, cols - 1) : 0
    };
  }
  // アクティブタブの表示モードに合わせて表／テキストを切り替える
  function syncSheetView() {
    const tab = getActiveTab();
    if (!tab) return;
    if (tab.viewMode == null && sheetDelimiterForTab(tab)) tab.viewMode = 'table';
    const html = tab.viewMode === 'html' && isHtmlTab(tab);
    const table = !html && tab.viewMode === 'table';
    tableView.classList.toggle('hidden', !table);
    editorWrapper.classList.toggle('hidden', table || html);
    document.body.classList.toggle('table-mode', table);
    syncHtmlView(tab, html);
    if (table) {
      lastSheetTabId = tab.id;
      renderSheetUxButton();
      loadSheetFromText(tab);
      renderSheet();
      // 前回のスクロール位置が残っていて選択セルが仮想描画の外なら寄せる
      if (!sheetTable.querySelector(
          `td[data-r="${sheet.selR}"][data-c="${sheet.selC}"]`)) {
        selectSheetCell(sheet.selR, sheet.selC, true);
      }
    } else {
      sheet = null;
    }
    renderSheetMacroBar();
    updateStatusBar();
  }
  function setTableView(on) {
    const tab = getActiveTab();
    if (!tab) return;
    if (!on && sheetFormulaEdit) commitFormulaEdit(false);
    tab.viewMode = on ? 'table' : 'text';
    syncSheetView();
    scheduleSave();
    if (on) focusSheetGrid();
    else editor.focus();
  }
  // ==========================================
  // 5a. HTMLプレビュー・ビジュアル編集（HTML/SVGタブ）
  // htmled.html（ZipSite Editor）をiframeで埋め込み、タブ群をファイルとして渡す。
  // テキスト（タブの内容）が正本。ビジュアル側の編集は onChange で即座にタブへ書き戻す。
  // ZIP内の画像など（テキスト以外）は htmlAssets に保持してプレビューとZIP保存に使う。
  // ==========================================
  const htmlView = document.getElementById('htmlView');
  const htmlFrame = document.getElementById('htmlFrame');
  const btnHtmlView = document.getElementById('btnHtmlView');
  const HTML_ASSET_LIMIT = 60 * 1024 * 1024;
  const ASSET_EXT_RE = /\.(png|jpe?g|gif|webp|avif|bmp|ico|svgz|woff2?|ttf|otf|eot|mp3|wav|ogg|m4a|mp4|webm|pdf)$/i;
  let htmlAssets = new Map(); // path -> Uint8Array
  const htmlFrameState = { ready: null, sig: '', entry: null, pathToTab: new Map(), applying: false };

  function isHtmlTab(tab) {
    if (!tab) return false;
    const name = (tab.fileName || tab.title || '').toLowerCase();
    if (/\.(html?|xhtml|svg)$/.test(name)) return true;
    if (tab.fileName && /\.[a-z0-9]+$/.test(name)) return false;
    return /^\s*(<!doctype html|<html[\s>]|<svg[\s>]|<\?xml[^>]*>\s*<svg[\s>])/i.test(tabContent(tab).slice(0, 400));
  }
  function isHtmlMode() {
    const tab = getActiveTab();
    return !!(tab && tab.viewMode === 'html' && !htmlView.classList.contains('hidden'));
  }
  function htmlTabPath(tab) {
    if (tab.fileName) return tab.fileName.replace(/\\/g, '/').replace(/^\.?\//, '');
    const base = (tab.title || 'page').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'page';
    if (/\.(html?|svg)$/i.test(base)) return base;
    return base + (/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(tabContent(tab).slice(0, 400)) ? '.svg' : '.html');
  }
  // アクティブタブを入口に、ほかのファイル名付きタブと保持中の画像などをまとめて渡す
  function collectHtmlFiles(activeTab) {
    const files = [];
    const pathToTab = new Map();
    const entry = htmlTabPath(activeTab);
    files.push({ path: entry, text: tabContent(activeTab) });
    pathToTab.set(entry, activeTab.id);
    tabs.forEach((t) => {
      if (t.id === activeTab.id || !t.fileName) return;
      const p = htmlTabPath(t);
      if (pathToTab.has(p)) return;
      files.push({ path: p, text: tabContent(t) });
      pathToTab.set(p, t.id);
    });
    htmlAssets.forEach((bytes, p) => {
      if (!pathToTab.has(p)) files.push({ path: p, bytes });
    });
    return { files, entry, pathToTab };
  }
  function htmlFilesSig(c) {
    return c.entry + '|' + c.files.map((f) => f.path + ':' + (f.text != null ? contentHash(f.text) : f.bytes.length)).join('|');
  }
  function ensureHtmlFrame() {
    if (htmlFrameState.ready) return htmlFrameState.ready;
    htmlFrameState.ready = new Promise((resolve) => {
      htmlFrame.addEventListener('load', function onLoad() {
        const tryApi = (n) => {
          let api = null;
          try { api = htmlFrame.contentWindow.ZipSiteEmbed; } catch (_) {}
          if (api) resolve(api);
          else if (n > 0) setTimeout(() => tryApi(n - 1), 50);
          else resolve(null);
        };
        tryApi(40);
      }, { once: true });
      htmlFrame.src = './htmled.html#embed';
    });
    return htmlFrameState.ready;
  }
  async function loadHtmlFrame(tab, keep) {
    const api = await ensureHtmlFrame();
    if (!api) { showToast('HTMLビジュアル編集を読み込めませんでした'); return; }
    if (getActiveTab() !== tab || tab.viewMode !== 'html') return;
    const c = collectHtmlFiles(tab);
    htmlFrameState.pathToTab = c.pathToTab;
    htmlFrameState.sig = htmlFilesSig(c);
    htmlFrameState.entry = c.entry;
    api.load({ files: c.files, entry: c.entry, name: c.entry.split('/').pop().replace(/\.[^.]+$/, ''), keep: !!keep });
    syncHtmlFrameHistory();
  }
  function syncHtmlView(tab, on) {
    if (!on && document.body.classList.contains('html-fullscreen')) {
      try { const w = htmlFrame.contentWindow; if (w && w.exitFullPreview) w.exitFullPreview(); } catch (_) {}
      setHtmlFullscreen(false);
    }
    htmlView.classList.toggle('hidden', !on);
    document.body.classList.toggle('html-mode', on);
    btnHtmlView.classList.toggle('active', on);
    if (!on) return;
    const c = collectHtmlFiles(tab);
    if (htmlFilesSig(c) !== htmlFrameState.sig) loadHtmlFrame(tab, c.entry === htmlFrameState.entry);
  }
  // ビジュアル側で入力途中の文字編集を確定し、変更をタブへ書き戻す
  // ビジュアル側の戻す／進むボタンに、このタブの履歴の状態を伝える
  function syncHtmlFrameHistory() {
    if (!htmlFrameState.ready) return;
    try {
      const api = htmlFrame.contentWindow && htmlFrame.contentWindow.ZipSiteEmbed;
      const tab = getActiveTab();
      if (api && api.setHistory) api.setHistory(!!(tab && tab.undoStack.length), !!(tab && tab.redoStack.length));
    } catch (_) {}
  }
  function flushHtmlFrame() {
    if (!htmlFrameState.ready || htmlView.classList.contains('hidden')) return;
    try {
      const api = htmlFrame.contentWindow && htmlFrame.contentWindow.ZipSiteEmbed;
      if (api) api.flush();
    } catch (_) {}
  }
  function setHtmlView(on) {
    const tab = getActiveTab();
    if (!tab) return;
    if (on && !isHtmlTab(tab)) {
      showToast('HTML／SVGのタブで使えます（拡張子 .html／.svg、または <!DOCTYPE html> で始まる内容）');
      return;
    }
    if (!on) flushHtmlFrame();
    if (on && sheetFormulaEdit) commitFormulaEdit(false);
    tab.viewMode = on ? 'html' : 'text';
    syncSheetView();
    scheduleSave();
    if (!on) editor.focus();
  }
  function addHtmlAsset(path, bytes, persist = true) {
    htmlAssets.delete(path);
    htmlAssets.set(path, bytes);
    let total = 0;
    htmlAssets.forEach((b) => { total += b.length; });
    for (const [p, b] of htmlAssets) {
      if (total <= HTML_ASSET_LIMIT || p === path) break;
      htmlAssets.delete(p); total -= b.length;
    }
    if (persist) saveHtmlAssets();
  }
  function saveHtmlAssets() {
    if (!db) return;
    try {
      const tx = db.transaction('state', 'readwrite');
      tx.objectStore('state').put({ key: 'htmlAssets', value: [...htmlAssets.entries()] });
    } catch (e) { console.warn('asset save failed', e); }
  }
  async function loadHtmlAssets() {
    if (!db) return;
    try {
      const list = await new Promise((res) => {
        const req = db.transaction('state', 'readonly').objectStore('state').get('htmlAssets');
        req.onsuccess = () => res(req.result ? req.result.value : null);
        req.onerror = () => res(null);
      });
      if (Array.isArray(list)) htmlAssets = new Map(list.map(([p, b]) => [p, new Uint8Array(b)]));
    } catch (_) {}
  }
  // ビジュアル側からの変更（複数ファイル可）をタブへ反映。1回の通知＝1回の「元に戻す」
  window.ClipageHtmlBridge = {
    onChange(changes) {
      let touchedActive = false, touched = false, assetsChanged = false;
      for (const ch of changes) {
        if (ch.bytes) { addHtmlAsset(ch.path, new Uint8Array(ch.bytes), false); assetsChanged = true; continue; }
        const tabId = htmlFrameState.pathToTab.get(ch.path);
        const tab = tabId && tabs.find((t) => t.id === tabId);
        if (!tab || tabContent(tab) === ch.text) continue;
        touched = true;
        if (tab.id === activeTabId) {
          pushUndoSnapshot(true);
          editor.value = ch.text;
          tab.content = ch.text;
          touchedActive = true;
        } else {
          pushHistory(tab, 'undoStack', tab.content || '', 0, 0);
          tab.redoStack = [];
          tab.content = ch.text;
        }
      }
      if (assetsChanged) saveHtmlAssets();
      const active = getActiveTab();
      if (active) htmlFrameState.sig = htmlFilesSig(collectHtmlFiles(active));
      if (!touched) return;
      if (touchedActive) { renderHighlight(); updateFastScrollbar(); }
      renderTabs();
      updateHistoryButtons();
      updateStatusBar();
      scheduleSave();
    },
    undo() { performUndo(true); },
    // ビジュアル側の「全画面プレビュー」：枠を画面全体に広げ、可能ならブラウザの全画面表示にする
    setFullscreen(on) { setHtmlFullscreen(on); },
    redo() { performRedo(true); }
  };
  function setHtmlFullscreen(on) {
    document.body.classList.toggle('html-fullscreen', on);
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (on && !fsEl) {
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      try { const r = req && req.call(el); if (r && r.catch) r.catch(() => {}); } catch (_) {}
    } else if (!on && fsEl) {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      try { const r = ex && ex.call(document); if (r && r.catch) r.catch(() => {}); } catch (_) {}
    }
  }
  const onHtmlFsChange = () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl || !document.body.classList.contains('html-fullscreen')) return;
    // OS／ブラウザ側で全画面が解除された → ビジュアル側も通常表示へ
    document.body.classList.remove('html-fullscreen');
    try {
      const w = htmlFrame.contentWindow;
      if (w && w.exitFullPreview) w.exitFullPreview(true);
    } catch (_) {}
  };
  document.addEventListener('fullscreenchange', onHtmlFsChange);
  document.addEventListener('webkitfullscreenchange', onHtmlFsChange);
  btnHtmlView.addEventListener('click', () => {
    const tab = getActiveTab();
    setHtmlView(!(tab && tab.viewMode === 'html'));
  });

  // ==========================================
  // 5b. マクロ・フォーム（Excel VBA 風）
  // 表計算タブと同じフォルダの macros/*.js|py をモジュール、forms/*.html をフォームとして
  // 「ブック」にまとめる。実行は macro-runtime.js（Web Worker）。共通部品は book-kit.js。
  // ==========================================
  const macroModal = document.getElementById('macroModal');
  const macroSide = document.getElementById('macroSide');
  const macroCode = document.getElementById('macroCode');
  const macroGutter = document.getElementById('macroGutter');
  const macroFnSel = document.getElementById('macroFnSel');
  const macroOut = document.getElementById('macroOut');
  const macroImm = document.getElementById('macroImm');
  const macroRunState = document.getElementById('macroRunState');
  const sheetMacroBar = document.getElementById('sheetMacroBar');
  const MACRO_TIMEOUT_MS = 15000;
  let lastSheetTabId = null;   // マクロの対象にする表（最後に表示した表計算タブ）
  let macroModuleId = null;    // 編集中のモジュール（タブID）
  let macroRunning = false;
  const macroTrustedRoots = new Set();
  let macroEngineSrc = null;

  function tabPath(t) { return String((t && t.fileName) || '').replace(/\\/g, '/'); }
  function isMacroTab(t) { return /(^|\/)macros\/[^/]+\.(js|py)$/i.test(tabPath(t)); }
  function isFormTab(t) { return /(^|\/)forms\/[^/]+\.html?$/i.test(tabPath(t)); }
  function isSheetTab(t) {
    return !!t && !isMacroTab(t) && !isFormTab(t) && (!!sheetDelimiterForTab(t) || t.viewMode === 'table');
  }
  // ブックのフォルダ：sheets/ macros/ forms/ の1つ上
  function bookRootOf(t) {
    const p = tabPath(t);
    if (!p.includes('/')) return '';
    const dir = p.slice(0, p.lastIndexOf('/') + 1);
    return dir.replace(/(^|\/)(sheets|macros|forms)\/$/, '$1');
  }
  function sheetNameOf(t) {
    const p = tabPath(t);
    return p ? p.split('/').pop().replace(/\.[^.]+$/, '') : (t.title || 'Sheet');
  }
  function bookRel(t, root) {
    const p = tabPath(t);
    return root && p.startsWith(root) ? p.slice(root.length) : p;
  }
  function macroBookContext() {
    let base = getActiveTab();
    if (!isSheetTab(base)) base = tabs.find((t) => t.id === lastSheetTabId && isSheetTab(t)) || null;
    if (!base) {
      // 開いているモジュール・フォームと同じフォルダの表を探す
      const cur = getActiveTab();
      const root0 = cur ? bookRootOf(cur) : '';
      base = tabs.find((t) => isSheetTab(t) && bookRootOf(t) === root0) || tabs.find(isSheetTab) || null;
    }
    const root = base ? bookRootOf(base) : (getActiveTab() ? bookRootOf(getActiveTab()) : '');
    const sheets = tabs.filter((t) => isSheetTab(t) && (bookRootOf(t) === root || (base && t.id === base.id)));
    const modules = tabs.filter((t) => isMacroTab(t) && bookRootOf(t) === root);
    const forms = tabs.filter((t) => isFormTab(t) && bookRootOf(t) === root);
    const title = root ? root.replace(/\/$/, '').split('/').pop() : (base ? sheetNameOf(base) : 'ブック');
    return { base, root, sheets, modules, forms, title };
  }
  // 本体の関数エンジンのソース（マクロと書き出した単体版で同じ計算をするため、そのまま渡す）
  function sheetEngineSource() {
    if (macroEngineSrc) return macroEngineSrc;
    const fns = [isSheetFormulaText, sheetCellRaw, sheetDisplayValue, formatSheetNumber, sheetRefToRC,
      sheetNumericValue, sheetValue, matchSheetCriteria, wildcardMatch, resolveTabBySheetName,
      sheetRowsForTab, valueInOtherTab, evalSheetFormula, parseDelimited, guessDelimiter,
      sheetDelimiterForTab, serializeDelimited, colName, shiftFormulaRefs];
    macroEngineSrc = 'var sheet = null, tabs = [], activeTabId = null; var editor = { value: "" };\n' +
      fns.map((f) => f.toString()).join('\n') +
      '\nsheetRowsForTab = function (tab) { return (sheet && sheet.tabId === tab.id) ? sheet.rows : tab.rows; };\n';
    return macroEngineSrc;
  }
  function macroSheetSnapshot(ctx) {
    return ctx.sheets.map((t) => {
      const live = sheet && sheet.tabId === t.id;
      const rows = (live ? sheet.rows : sheetRowsForTab(t)).map((r) => r.slice());
      const delim = sheetDelimiterForTab(t) || (live ? sheet.delim : guessDelimiter(tabContent(t)));
      return { id: t.id, name: sheetNameOf(t), fileName: t.fileName, delim, rows };
    });
  }
  function macroSelection(ctx) {
    if (!sheet || !ctx.sheets.some((t) => t.id === sheet.tabId)) return null;
    const b = sheetSelectionBounds();
    return { sheetId: sheet.tabId, r1: b.r1, c1: b.c1, r2: b.r2, c2: b.c2, r: sheet.selR, c: sheet.selC };
  }
  // タブの中身を差し替え（アクティブならエディタ／表も更新）
  function setTabText(tab, text) {
    if (tab.id === activeTabId) {
      editor.value = text;
      tab.content = text;
      if (isTableMode()) syncSheetView();
      else { renderHighlight(); updateFastScrollbar(); }
    } else {
      tab.content = text;
    }
  }
  function pushUndoForTab(tab) {
    if (tab.id === activeTabId) { pushUndoSnapshot(true); return; }
    pushHistory(tab, 'undoStack', tab.content || '', 0, 0);
    tab.redoStack = [];
  }
  // マクロの結果をタブへ反映。1回の実行で、各タブの「元に戻す」は1回分だけ積む
  function applyMacroState(ctx, run, state, final) {
    if (!state) return;
    for (const s of state.sheets || []) {
      let tab = tabs.find((t) => t.id === s.id) || run.added.get(s.id);
      if (!tab && s.added) {
        const dir = ctx.sheets.some((t) => /(^|\/)sheets\/[^/]+$/.test(tabPath(t))) ? 'sheets/' : '';
        tab = createTabObject(s.name + '.csv', '');
        tab.isCustomTitle = true;
        tab.fileName = ctx.root + dir + s.name + '.csv';
        tab.viewMode = 'table';
        tab.savedHash = '';
        tabs.push(tab);
        run.added.set(s.id, tab);
        run.base.set(tab.id, '');
      }
      if (!tab) continue;
      if (!run.base.has(tab.id)) { run.base.set(tab.id, tabContent(tab)); pushUndoForTab(tab); }
      const delim = sheetDelimiterForTab(tab) || (sheet && sheet.tabId === tab.id ? sheet.delim : guessDelimiter(tabContent(tab))) || ',';
      const trailing = /\n$/.test(run.base.get(tab.id));
      setTabText(tab, serializeDelimited(s.rows, delim, trailing));
    }
    if (state.form) run.formFx = state.form;
    if (state.showForms && state.showForms.length) run.showForms.push(...state.showForms);
    if (final) {
      const idOf = (id) => (run.added.get(id) || tabs.find((t) => t.id === id) || {}).id;
      const act = state.activate ? idOf(state.activate) : null;
      if (act && act !== activeTabId) switchTab(act);
      if (state.select && isTableMode() && sheet && idOf(state.select.sheetId) === sheet.tabId) {
        const q = state.select;
        clearSheetRange();
        selectSheetCell(q.r != null ? q.r : q.r1, q.c != null ? q.c : q.c1);
        if (q.r1 !== q.r2 || q.c1 !== q.c2) { setSheetRange(q.r1, q.c1, q.r2, q.c2); sheetRangeEnd = { r: q.r2, c: q.c2 }; }
      }
    }
    renderTabs();
    updateHistoryButtons();
    updateStatusBar();
    scheduleSave();
  }
  async function ensureMacroTrust(ctx) {
    const untrusted = ctx.modules.filter((t) => t.macroUntrusted);
    if (!untrusted.length || macroTrustedRoots.has(ctx.root)) return true;
    const ok = await BookKit.dialog({
      kind: 'confirmBox', title: 'マクロの有効化',
      text: `このブック（${ctx.title}）には、ファイルから読み込んだマクロが含まれています。\n` +
        '内容を確認し、信頼できる場合だけ実行してください。マクロを有効にしますか？'
    });
    if (!ok) return false;
    macroTrustedRoots.add(ctx.root);
    untrusted.forEach((t) => { delete t.macroUntrusted; });
    scheduleSave();
    return true;
  }
  function macroLog(level, text) {
    const line = document.createElement('div');
    line.className = 'macro-line ' + level;
    line.textContent = text;
    macroOut.appendChild(line);
    while (macroOut.childNodes.length > 500) macroOut.firstChild.remove();
    macroOut.scrollTop = macroOut.scrollHeight;
    return line;
  }
  function flushSheetEdits() {
    if (sheetFormulaEdit) commitFormulaEdit(false);
    const inp = sheetTable.querySelector('.sheet-cell-input');
    if (inp) inp.blur();
    flushHtmlFrame();
  }
  // マクロを実行。{ module: 'macros/x.js', fn } / { code, lang } / form: { name, values }
  async function runMacro(opts) {
    if (macroRunning) { showToast('マクロを実行中です'); return { ok: false }; }
    flushSheetEdits();
    const ctx = macroBookContext();
    if (!ctx.sheets.length) {
      showToast('対象の表がありません（CSV/TSVのタブを表計算表示で開いてください）');
      return { ok: false };
    }
    if (!(await ensureMacroTrust(ctx))) return { ok: false };
    const modules = ctx.modules.map((t) => ({ name: bookRel(t, ctx.root), lang: BookKit.langOf(tabPath(t)), code: tabContent(t) }));
    const run = { base: new Map(), added: new Map(), formFx: null, showForms: [] };
    macroRunning = true;
    document.body.classList.add('macro-running');
    macroRunState.textContent = '実行中…';
    const label = opts.fn || (opts.code ? opts.code.split('\n')[0].slice(0, 60) : '');
    if (opts.code) macroLog('cmd', '› ' + label);
    else macroLog('info', `▶ ${label}（${opts.module || ''}）`);
    const t0 = performance.now();
    let res;
    try {
      res = await BookKit.runMacro({
        workerURL: 'macro-runtime.js?v=20270101a',
        engineSrc: sheetEngineSource(),
        book: { sheets: macroSheetSnapshot(ctx), activeId: ctx.base ? ctx.base.id : null, selection: macroSelection(ctx) },
        modules,
        entry: { module: opts.module || null, fn: opts.fn || null, code: opts.code || null, lang: opts.lang || null },
        form: opts.form || null,
        timeoutMs: MACRO_TIMEOUT_MS,
        onLog: (level, text) => macroLog(level === 'result' ? 'result' : level, text),
        onStatus: (text) => { macroLog('info', text); showToast(text); },
        onState: (state, final) => applyMacroState(ctx, run, state, final)
      });
    } catch (e) {
      res = { ok: false, error: e.message || String(e) };
    } finally {
      macroRunning = false;
      document.body.classList.remove('macro-running');
      macroRunState.textContent = '';
    }
    const ms = Math.round(performance.now() - t0);
    if (res.ok) {
      if (!opts.code) macroLog('ok', `✓ 終了（${ms}ms）` + (run.base.size ? `／変更したシート: ${run.base.size}` : ''));
    } else {
      const where = res.loc && res.loc.line ? `（${res.loc.module} ${res.loc.line}行目）` : '';
      const line = macroLog('error', '✕ ' + res.error + where);
      if (res.loc && res.loc.line) {
        line.classList.add('jump');
        line.title = 'タップでその行へ';
        line.addEventListener('click', () => jumpToMacroLine(ctx.root + res.loc.module, res.loc.line));
        if (!macroModal.classList.contains('hidden')) jumpToMacroLine(ctx.root + res.loc.module, res.loc.line);
      }
      if (macroModal.classList.contains('hidden')) showToast('マクロのエラー: ' + res.error + where);
    }
    // マクロが開いたフォーム（showForm）
    for (const f of run.showForms) openBookForm(f.name, f.values);
    return Object.assign({}, res, { form: run.formFx });
  }

  // ---------- マクロ画面 ----------
  function macroModuleTab() { return tabs.find((t) => t.id === macroModuleId) || null; }
  function openMacroModal(selectModuleId) {
    flushSheetEdits();
    const ctx = macroBookContext();
    if (selectModuleId) macroModuleId = selectModuleId;
    if (!ctx.modules.some((t) => t.id === macroModuleId)) macroModuleId = ctx.modules[0] ? ctx.modules[0].id : null;
    macroModal.classList.remove('hidden');
    document.body.classList.add('macro-open');
    renderMacroModal();
    if (!ctx.modules.length) {
      macroCode.value = '';
      if (!macroOut.childNodes.length) {
        macroLog('info', 'モジュールがありません。「＋モジュール」で作成してください（.js または .py）。');
      }
    }
    setTimeout(() => (macroModuleId ? macroCode : document.getElementById('macroAddModule')).focus({ preventScroll: true }), 0);
  }
  function closeMacroModal() {
    macroModal.classList.add('hidden');
    document.body.classList.remove('macro-open');
    renderSheetMacroBar();
    if (isTableMode()) focusSheetGrid();
  }
  function renderMacroModal() {
    const ctx = macroBookContext();
    if (!ctx.modules.some((t) => t.id === macroModuleId)) macroModuleId = ctx.modules[0] ? ctx.modules[0].id : null;
    document.getElementById('macroBookName').textContent =
      `${ctx.title}（シート: ${ctx.sheets.map(sheetNameOf).join('・') || 'なし'}）`;
    macroSide.innerHTML = '';
    const head = (txt) => { const h = document.createElement('div'); h.className = 'macro-side-head'; h.textContent = txt; macroSide.appendChild(h); };
    head('モジュール');
    if (!ctx.modules.length) {
      const e = document.createElement('div'); e.className = 'macro-side-empty'; e.textContent = 'なし'; macroSide.appendChild(e);
    }
    ctx.modules.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'macro-item' + (t.id === macroModuleId ? ' on' : '');
      const lang = BookKit.langOf(tabPath(t));
      b.innerHTML = `<span class="macro-lang ${lang}">${lang === 'py' ? 'PY' : 'JS'}</span>`;
      b.appendChild(document.createTextNode(bookRel(t, ctx.root).replace(/^macros\//, '')));
      b.addEventListener('click', () => { macroModuleId = t.id; renderMacroModal(); });
      macroSide.appendChild(b);
    });
    head('フォーム');
    if (!ctx.forms.length) {
      const e = document.createElement('div'); e.className = 'macro-side-empty'; e.textContent = 'なし'; macroSide.appendChild(e);
    }
    ctx.forms.forEach((t) => {
      const row = document.createElement('div');
      row.className = 'macro-form-row';
      const name = bookRel(t, ctx.root).replace(/^forms\//, '').replace(/\.html?$/i, '');
      const lab = document.createElement('span'); lab.textContent = name;
      const show = document.createElement('button');
      show.type = 'button'; show.className = 'macro-mini'; show.textContent = '▶'; show.title = 'フォームを表示';
      show.addEventListener('click', () => openBookForm(name));
      const edit = document.createElement('button');
      edit.type = 'button'; edit.className = 'macro-mini'; edit.textContent = '編集'; edit.title = 'ビジュアル編集で開く';
      edit.addEventListener('click', () => {
        closeMacroModal();
        switchTab(t.id);
        if (t.viewMode !== 'html') setHtmlView(true);
      });
      row.append(lab, show, edit);
      macroSide.appendChild(row);
    });
    const tab = macroModuleTab();
    const code = tab ? tabContent(tab) : '';
    if (document.activeElement !== macroCode || macroCode.dataset.tab !== (tab ? tab.id : '')) {
      macroCode.value = code;
      macroCode.dataset.tab = tab ? tab.id : '';
    }
    macroCode.disabled = !tab;
    ['macroRun', 'macroAddButton', 'macroOpenTab', 'macroDelete'].forEach((id) => {
      document.getElementById(id).disabled = !tab;
    });
    refreshMacroFns();
    updateMacroGutter();
  }
  // fromCaret: コード欄のカーソル位置にある関数を選ぶ（一覧から選んだときは上書きしない）
  function refreshMacroFns(fromCaret) {
    const tab = macroModuleTab();
    const prev = macroFnSel.value;
    macroFnSel.innerHTML = '';
    const fns = tab ? BookKit.functionsIn(tabContent(tab), BookKit.langOf(tabPath(tab))) : [];
    if (!fns.length) {
      const o = document.createElement('option');
      o.value = ''; o.textContent = tab ? '（マクロなし：引数なしの関数を書いてください）' : '—';
      macroFnSel.appendChild(o);
    }
    fns.forEach((f) => { const o = document.createElement('option'); o.value = f; o.textContent = f; macroFnSel.appendChild(o); });
    if (fns.includes(prev)) macroFnSel.value = prev;
    // カーソルがある関数を選ぶ
    const at = macroCode.selectionStart || 0;
    const before = macroCode.value.slice(0, at);
    const re = tab && BookKit.langOf(tabPath(tab)) === 'py' ? /^(?:async\s+)?def\s+([^\s(]+)\s*\(\s*\)/gmu : /^(?:async\s+)?function\s*\*?\s*([^\s(]+)\s*\(\s*\)/gmu;
    let m, last = null;
    while ((m = re.exec(before)) !== null) last = m[1];
    if (fromCaret === true && last && fns.includes(last)) macroFnSel.value = last;
    const btn = document.getElementById('macroAddButton');
    const base = macroBookContext().base;
    const has = base && (base.macroButtons || []).some((b) => b.fn === macroFnSel.value && b.module === bookRel(tab || {}, bookRootOf(base)));
    btn.textContent = has ? 'ボタンを外す' : 'ボタン化';
  }
  function updateMacroGutter() {
    const n = Math.max(1, macroCode.value.split('\n').length);
    let s = '';
    for (let i = 1; i <= n; i++) s += i + '\n';
    macroGutter.textContent = s;
    macroGutter.scrollTop = macroCode.scrollTop;
  }
  function jumpToMacroLine(path, line) {
    const tab = tabs.find((t) => tabPath(t) === path);
    if (!tab) return;
    if (macroModal.classList.contains('hidden')) openMacroModal(tab.id);
    else if (macroModuleId !== tab.id) { macroModuleId = tab.id; renderMacroModal(); }
    const lines = macroCode.value.split('\n');
    const ln = Math.max(1, Math.min(line, lines.length));
    let start = 0;
    for (let i = 0; i < ln - 1; i++) start += lines[i].length + 1;
    macroCode.focus({ preventScroll: true });
    macroCode.setSelectionRange(start, start + lines[ln - 1].length);
    const lh = parseFloat(getComputedStyle(macroCode).lineHeight) || 20;
    macroCode.scrollTop = Math.max(0, (ln - 4) * lh);
    updateMacroGutter();
  }
  macroCode.addEventListener('input', () => {
    const tab = macroModuleTab();
    if (!tab) return;
    setTabText(tab, macroCode.value);
    renderTabs();
    scheduleSave();
    updateMacroGutter();
    clearTimeout(macroCode._fnTimer);
    macroCode._fnTimer = setTimeout(() => refreshMacroFns(false), 300);
  });
  macroCode.addEventListener('scroll', () => { macroGutter.scrollTop = macroCode.scrollTop; });
  macroCode.addEventListener('click', () => refreshMacroFns(true));
  macroCode.addEventListener('keyup', (e) => { if (/^(Arrow|Page|Home|End)/.test(e.key)) refreshMacroFns(true); });
  macroCode.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const s = macroCode.selectionStart, en = macroCode.selectionEnd;
      macroCode.setRangeText('  ', s, en, 'end');
      macroCode.dispatchEvent(new Event('input'));
    } else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // 改行時に前の行の字下げを引き継ぐ（: や { の後は一段深く）
      const s = macroCode.selectionStart;
      const lineStart = macroCode.value.lastIndexOf('\n', s - 1) + 1;
      const cur = macroCode.value.slice(lineStart, s);
      let ind = (cur.match(/^\s*/) || [''])[0];
      if (/[{:(\[]\s*$/.test(cur)) ind += '  ';
      e.preventDefault();
      macroCode.setRangeText('\n' + ind, s, macroCode.selectionEnd, 'end');
      macroCode.dispatchEvent(new Event('input'));
    }
  });
  function runSelectedMacro() {
    const tab = macroModuleTab();
    if (!tab) return;
    const fn = macroFnSel.value;
    if (!fn) { macroLog('error', '実行できるマクロがありません。引数なしの関数（function 名前() { … }）を書いてください。'); return; }
    runMacro({ module: bookRel(tab, bookRootOf(tab)), fn });
  }
  document.getElementById('macroRun').addEventListener('click', runSelectedMacro);
  macroFnSel.addEventListener('change', () => {
    const tab = macroModuleTab();
    if (!tab) return;
    refreshMacroFns();
  });
  document.getElementById('macroClose').addEventListener('click', closeMacroModal);
  document.getElementById('macroClear').addEventListener('click', () => { macroOut.innerHTML = ''; });
  document.getElementById('macroOpenTab').addEventListener('click', () => {
    const tab = macroModuleTab();
    if (!tab) return;
    closeMacroModal();
    switchTab(tab.id);
  });
  document.getElementById('macroDelete').addEventListener('click', async () => {
    const tab = macroModuleTab();
    if (!tab) return;
    const ok = await BookKit.dialog({ kind: 'confirmBox', title: 'モジュールの削除', text: `「${tabPath(tab)}」を閉じますか？（保存していない内容は失われます）` });
    if (!ok) return;
    tab.content = tabContent(tab); tab.savedHash = contentHash(tab.content); // 未保存確認を出さずに閉じる
    closeTab(tab.id);
    macroModuleId = null;
    renderMacroModal();
  });
  macroImm.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    const code = macroImm.value.trim();
    if (!code) return;
    const tab = macroModuleTab();
    macroImm.value = '';
    runMacro({ code, lang: tab ? BookKit.langOf(tabPath(tab)) : 'js', module: tab ? bookRel(tab, bookRootOf(tab)) : null });
  });
  function uniqueBookPath(root, dir, base, ext) {
    let n = base, i = 2;
    while (tabs.some((t) => tabPath(t).toLowerCase() === (root + dir + n + ext).toLowerCase())) n = base.replace(/\d+$/, '') + i++;
    return root + dir + n + ext;
  }
  function addBookTab(path, text, opts) {
    const tab = createTabObject(path.split('/').pop(), text);
    tab.isCustomTitle = true;
    tab.fileName = path;
    tab.savedHash = '';
    Object.assign(tab, opts || {});
    const at = tabs.findIndex((t) => t.id === activeTabId);
    tabs.splice(at + 1, 0, tab);
    renderTabs();
    scheduleSave();
    return tab;
  }
  const MACRO_TEMPLATE_JS = `// マクロ（VBA の標準モジュールに相当）
// 引数なしの function がマクロとして一覧に出て、「▶ 実行」で動きます。
// 使える命令は「API」ボタンで表示。例：sheet.range('A1').value、sheet.cells(行, 列)、msgBox('…')

function マクロ1() {
  const used = sheet.usedRange;
  msgBox(\`\${sheet.name}：\${used.rowCount}行 × \${used.columnCount}列（\${used.address}）\`);
}
`;
  const MACRO_TEMPLATE_PY = `# Python マクロ（初回の実行時に Python を読み込みます。数秒〜数十秒かかります）
# 引数なしの def がマクロとして一覧に出ます。表の操作は JS 版と同じ命令が使えます。

def マクロ1():
    used = sheet.usedRange
    print(sheet.name, used.address)
    for row in range(2, sheet.lastRow + 1):
        print(row, sheet.cells(row, 1).value)
`;
  document.getElementById('macroAddModule').addEventListener('click', async () => {
    const ctx = macroBookContext();
    const def = uniqueBookPath(ctx.root, 'macros/', 'Module1', '.js').split('/').pop();
    const name = await BookKit.dialog({ kind: 'inputBox', title: 'モジュールの追加',
      text: 'モジュール名（末尾を .py にすると Python）', def });
    if (name == null || !name.trim()) return;
    let n = name.trim().replace(/[\\/:*?"<>|]+/g, '_');
    if (!/\.(js|py)$/i.test(n)) n += '.js';
    const ext = n.match(/\.(js|py)$/i)[0];
    const path = uniqueBookPath(ctx.root, 'macros/', n.slice(0, -ext.length), ext);
    const tab = addBookTab(path, /\.py$/i.test(ext) ? MACRO_TEMPLATE_PY : MACRO_TEMPLATE_JS);
    macroModuleId = tab.id;
    renderMacroModal();
    macroCode.focus();
  });
  function formTemplate(name) {
    return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name}</title>
<style>
body{margin:0;padding:16px;font-family:system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;background:#f4f5f7;color:#222}
.form{max-width:440px;margin:0 auto;background:#fff;border-radius:12px;padding:16px 18px;box-shadow:0 2px 12px rgba(0,0,0,.08)}
h2{margin:0 0 8px;font-size:18px}
label{display:block;margin:12px 0 4px;font-size:14px;color:#444}
input,select,textarea{width:100%;box-sizing:border-box;padding:9px 10px;font-size:16px;border:1px solid #bbb;border-radius:8px;background:#fff}
.buttons{display:flex;gap:8px;justify-content:flex-end;margin-top:18px}
button{padding:9px 18px;font-size:15px;border-radius:8px;border:1px solid #999;background:#fff;cursor:pointer}
button.primary{background:#2f6fde;border-color:#2f6fde;color:#fff}
output{display:block;margin-top:10px;font-size:14px;color:#2f6fde;min-height:1.4em}
</style>
</head>
<body>
<div class="form">
  <h2>${name}</h2>
  <label>名前</label>
  <input name="名前" placeholder="入力してください">
  <label>数量</label>
  <input name="数量" type="number" value="1">
  <output name="メッセージ"></output>
  <div class="buttons">
    <button type="button" data-close>閉じる</button>
    <button type="button" class="primary" data-macro="${name}_登録">登録</button>
  </div>
</div>
</body>
</html>
`;
  }
  document.getElementById('macroAddForm').addEventListener('click', async () => {
    const ctx = macroBookContext();
    const def = uniqueBookPath(ctx.root, 'forms/', 'Form1', '.html').split('/').pop().replace(/\.html$/, '');
    const name0 = await BookKit.dialog({ kind: 'inputBox', title: 'フォームの追加', text: 'フォーム名', def });
    if (name0 == null || !name0.trim()) return;
    const name = name0.trim().replace(/[\\/:*?"<>|\s]+/g, '_');
    const path = uniqueBookPath(ctx.root, 'forms/', name, '.html');
    const fname = path.split('/').pop().replace(/\.html$/, '');
    addBookTab(path, formTemplate(fname));
    // ボタンから呼ぶマクロのひな形をモジュールに足す
    let mod = ctx.modules.find((t) => BookKit.langOf(tabPath(t)) === 'js');
    if (!mod) mod = addBookTab(uniqueBookPath(ctx.root, 'macros/', 'Module1', '.js'), MACRO_TEMPLATE_JS);
    const stub = `

// フォーム「${fname}」の［登録］ボタンから呼ばれる（form.values に入力値）
function ${fname}_登録() {
  const v = form.values;
  if (!v['名前']) { form.set('メッセージ', '名前を入力してください'); return; }
  sheet.appendRow([v['名前'], v['数量']]);
  form.set('メッセージ', \`\${v['名前']} を登録しました\`);
  form.set('名前', '');
}

// フォームを開くマクロ（表の上のボタンにすると便利）
function ${fname}_表示() {
  showForm('${fname}');
}
`;
    setTabText(mod, tabContent(mod).replace(/\s*$/, '') + stub);
    macroModuleId = mod.id;
    renderMacroModal();
    macroLog('info', `フォーム「${fname}」を作成しました。左の「編集」でビジュアル編集、「▶」で表示できます。`);
  });
  document.getElementById('macroAddButton').addEventListener('click', async () => {
    const tab = macroModuleTab();
    const ctx = macroBookContext();
    const fn = macroFnSel.value;
    if (!tab || !fn || !ctx.base) return;
    const module = bookRel(tab, ctx.root);
    const list = ctx.base.macroButtons || (ctx.base.macroButtons = []);
    const i = list.findIndex((b) => b.fn === fn && b.module === module);
    if (i >= 0) list.splice(i, 1);
    else {
      const label = await BookKit.dialog({ kind: 'inputBox', title: 'ボタン化', text: `表「${sheetNameOf(ctx.base)}」の上に置くボタンの文字`, def: fn });
      if (label == null) return;
      list.push({ label: label.trim() || fn, module, fn });
    }
    scheduleSave();
    renderSheetMacroBar();
    refreshMacroFns();
    showToast(i >= 0 ? 'ボタンを外しました' : '表の上にボタンを置きました');
  });
  document.getElementById('macroHelp').addEventListener('click', () => {
    MACRO_API_HELP.split('\n').forEach((l) => macroLog('help', l));
  });
  const MACRO_API_HELP = `── 使える命令（JS。Python も同じ名前で使えます） ──
sheet / activeSheet … いま表示している表。book.sheet('名前') で他の表
sheet.range('A1') / range('A1:C3') / cells(行, 列) … セル・範囲（行・列は1から）
  .value … 値（範囲なら2次元配列）。= で代入。'=SUM(A1:A3)' を入れると関数
  .formula / .text … 式そのもの／表示される文字
  .offset(下, 右) .resize(行数, 列数) .clear() .select() .find('文字')
  .address .row .column .rowCount .columnCount / for (const c of range) { … }
sheet.usedRange / lastRow / lastColumn / lastRowIn('A')
sheet.appendRow([..]) insertRows(行, 数) deleteRows(行, 数) insertColumns deleteColumns
sheet.sort('B', { descending: true, header: true }) / sheet.data（式のまま2次元配列）
book.sheets / book.sheetNames / book.addSheet('名前', [[..]]) / sheet.activate()
selection … 実行前に選んでいた範囲
await msgBox('文字') / await inputBox('質問', '既定値') / await confirmBox('質問')
showForm('フォーム名', { 名前: '初期値' }) … フォームを開く
form.values / form.get('名前') / form.set('名前', 値) / form.close() … フォームから実行したとき
log(...) / console.log(...) … この欄に表示
実行は一括で「元に戻す」1回で戻せます。${MACRO_TIMEOUT_MS / 1000}秒で終わらないと止まります。`;

  // ---------- フォームの表示 ----------
  function resolveBookText(fromPath, href) {
    const dir = fromPath.slice(0, fromPath.lastIndexOf('/') + 1);
    const parts = (dir + href).split('/');
    const out = [];
    parts.forEach((p) => { if (p === '..') out.pop(); else if (p !== '.' && p !== '') out.push(p); });
    const target = out.join('/');
    const tab = tabs.find((t) => tabPath(t) === target);
    return tab ? tabContent(tab) : null;
  }
  // フォームのセル連動：'B2'（対象の表）／'売上!B2'
  function resolveBookCell(root, baseTab, ref) {
    const p = BookKit.parseCellRef(ref);
    if (!p) throw new Error('セル番地を読めません: ' + ref);
    let tab = baseTab;
    if (p.sheet) {
      tab = tabs.find((t) => isSheetTab(t) && bookRootOf(t) === root && sheetNameOf(t) === p.sheet) || resolveTabBySheetName(p.sheet);
      if (!tab) throw new Error('シートがありません: ' + p.sheet);
    }
    if (!tab) throw new Error('対象の表がありません');
    return { tab, r: p.r, c: p.c };
  }
  function readBookCell(tab, r, c) {
    if (sheet && sheet.tabId === tab.id) return String(sheetDisplayValue(r, c));
    const rows = sheetRowsForTab(tab);
    const raw = (rows[r] && rows[r][c]) ?? '';
    if (!isSheetFormulaText(raw)) return String(raw);
    try {
      const v = valueInOtherTab(tab, r, c, new Set());
      return typeof v === 'number' ? formatSheetNumber(v) : String(v ?? '');
    } catch (e) { return e && e.message === 'circular' ? '#循環' : '#ERR'; }
  }
  function writeBookCell(tab, r, c, value) {
    if (sheet && sheet.tabId === tab.id) {
      ensureSheetSize(r + 1, c + 1);
      if (setSheetCell(r, c, value)) { renderSheet(); selectSheetCell(sheet.selR, sheet.selC, false); }
      updateHistoryButtons();
      return;
    }
    const rows = sheetRowsForTab(tab).map((row) => row.slice());
    while (rows.length <= r) rows.push([]);
    const w = Math.max(c + 1, ...rows.map((x) => x.length));
    rows.forEach((x) => { while (x.length < w) x.push(''); });
    if (rows[r][c] === value) return;
    rows[r][c] = value;
    pushUndoForTab(tab);
    const delim = sheetDelimiterForTab(tab) || guessDelimiter(tabContent(tab)) || ',';
    setTabText(tab, serializeDelimited(rows, delim, /\n$/.test(tabContent(tab))));
    renderTabs();
    updateHistoryButtons();
    scheduleSave();
  }
  function openBookForm(name, values) {
    const ctx = macroBookContext();
    const want = String(name).replace(/\.html?$/i, '');
    const tab = ctx.forms.find((t) => sheetNameOf(t) === want) ||
      tabs.find((t) => isFormTab(t) && sheetNameOf(t) === want);
    if (!tab) { macroLog('error', 'フォームが見つかりません: ' + name); showToast('フォームが見つかりません: ' + name); return null; }
    const root = bookRootOf(tab);
    const baseTab = ctx.base;
    const form = BookKit.openForm({
      title: want,
      html: tabContent(tab),
      resolveText: (href) => resolveBookText(tabPath(tab), href),
      values: values || null,
      readCells: (refs) => {
        const out = {};
        refs.forEach((ref) => {
          try { const x = resolveBookCell(root, baseTab, ref); out[ref] = readBookCell(x.tab, x.r, x.c); }
          catch (_) { out[ref] = '#REF!'; }
        });
        return out;
      },
      writeCell: (ref, value) => {
        const x = resolveBookCell(root, baseTab, ref);
        writeBookCell(x.tab, x.r, x.c, value);
      },
      onMacro: async (macroName, vals) => {
        const mod = tabs.filter((t) => isMacroTab(t) && bookRootOf(t) === root)
          .find((t) => BookKit.functionsIn(tabContent(t), BookKit.langOf(tabPath(t))).includes(macroName));
        if (!mod) return { error: 'マクロが見つかりません: ' + macroName };
        const res = await runMacro({ module: bookRel(mod, root), fn: macroName, form: { name: want, values: vals } });
        return { set: res.form ? res.form.set : null, close: !!(res.form && res.form.close), error: res.ok ? null : res.error };
      }
    });
    return form;
  }

  // ---------- 表の上のマクロボタン ----------
  function renderSheetMacroBar() {
    const tab = getActiveTab();
    const list = isTableMode() && tab ? (tab.macroButtons || []) : [];
    sheetMacroBar.classList.toggle('hidden', !list.length);
    sheetMacroBar.innerHTML = '';
    list.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sheet-macro-chip';
      btn.textContent = '▶ ' + b.label;
      btn.title = `${b.module} の ${b.fn} を実行`;
      btn.addEventListener('click', () => runMacro({ module: b.module, fn: b.fn }));
      sheetMacroBar.appendChild(btn);
    });
  }

  // ---------- ブックをZIPに（単体で動く index.html 付き） ----------
  async function exportBookZip() {
    flushSheetEdits();
    const ctx = macroBookContext();
    if (!ctx.sheets.length) { showToast('書き出す表がありません'); return; }
    // ブックのフォルダ内ならその相対パス、名前のない表は sheets/名前.csv
    const sheetPath = (t) => {
      const p = tabPath(t);
      if (p && (!ctx.root || p.startsWith(ctx.root))) return bookRel(t, ctx.root);
      return 'sheets/' + sheetNameOf(t).replace(/[\\/:*?"<>|\s]+/g, '_') + '.csv';
    };
    const sheets = ctx.sheets.map((t) => ({
      name: sheetNameOf(t), path: sheetPath(t),
      delim: sheetDelimiterForTab(t) || guessDelimiter(tabContent(t)),
      text: tabContent(t), buttons: t.macroButtons || []
    }));
    const macros = ctx.modules.map((t) => ({ path: bookRel(t, ctx.root), text: tabContent(t) }));
    const forms = ctx.forms.map((t) => ({ path: bookRel(t, ctx.root), text: tabContent(t) }));
    const others = tabs.filter((t) => /(^|\/)forms\/[^/]+\.css$/i.test(tabPath(t)) && bookRootOf(t) === ctx.root)
      .map((t) => ({ path: bookRel(t, ctx.root), text: tabContent(t) }));
    const files = {};
    sheets.forEach((s) => { files[s.path] = s.text; });
    macros.concat(forms, others).forEach((f) => { files[f.path] = f.text; });
    const appData = {
      format: BookKit.FORMAT, version: 1, title: ctx.title,
      sheets: sheets.map(({ name, path, delim, buttons }) => ({ name, path, delim, buttons })),
      macros: macros.map((m) => ({ path: m.path, lang: BookKit.langOf(m.path) })),
      forms: forms.map((f) => ({ path: f.path })),
      active: ctx.base ? sheetNameOf(ctx.base) : sheets[0].name,
      files
    };
    let appHtml = null;
    try {
      const [tpl, runtime, kit] = await Promise.all(['book-app.html', 'macro-runtime.js', 'book-kit.js']
        .map((u) => fetch(u + '?v=20270101a').then((r) => { if (!r.ok) throw new Error(u); return r.text(); })));
      appHtml = BookKit.buildAppHtml(tpl, appData, { engine: sheetEngineSource(), runtime, kit });
    } catch (e) {
      showToast('単体版（index.html）を作れませんでした。表とマクロだけ書き出します');
    }
    const blob = await BookKit.zip(BookKit.bookFiles({
      title: ctx.title, sheets, macros, forms, others, active: appData.active
    }, appHtml));
    BookKit.download(blob, ctx.title.replace(/[\\/:*?"<>|]+/g, '_') + '.zip');
    showToast('ブックをZIPで書き出しました（index.html をブラウザで開くと単体で動きます）');
  }
  document.getElementById('macroExport').addEventListener('click', exportBookZip);

  // ZIP を開いたとき：book.json があればボタン配置などを戻す
  function restoreBookFromManifest(prefix, manifest) {
    if (!manifest || manifest.format !== BookKit.FORMAT) return;
    (manifest.sheets || []).forEach((s) => {
      const tab = tabs.find((t) => tabPath(t) === prefix + s.path);
      if (!tab) return;
      tab.viewMode = 'table';
      if (Array.isArray(s.buttons) && s.buttons.length) tab.macroButtons = s.buttons.map((b) => ({ label: b.label, module: b.module, fn: b.fn }));
    });
    const act = (manifest.sheets || []).find((s) => s.name === manifest.active);
    const tab = act && tabs.find((t) => tabPath(t) === prefix + act.path);
    return tab ? tab.id : null;
  }

  // ---------- AI にマクロを書いてもらう ----------
  // 「AI用コピー」：ルール・API・このブックの中身（表の先頭行、既存マクロ、フォームの部品）をまとめた指示文
  // 「AI回答を取込」：回答からコードブロックを取り出して、モジュール（同名の関数は置き換え）やフォームに入れる
  const AI_ASK_PLACEHOLDER = '（ここに、やりたいことを具体的に書いてください。例：売上シートのD列に 数量×単価 を入れ、最後の行に合計を出す）';
  function aiCsvPreview(t, maxRows) {
    const rows = (sheet && sheet.tabId === t.id ? sheet.rows : sheetRowsForTab(t));
    let h = rows.length;
    while (h > 0 && rows[h - 1].every((v) => String(v ?? '') === '')) h--;
    let w = 0;
    rows.slice(0, h).forEach((r) => { for (let c = r.length - 1; c >= w; c--) if (String(r[c] ?? '') !== '') { w = c + 1; break; } });
    const cut = (v) => { const x = String(v ?? '').replace(/\n/g, '⏎'); return x.length > 40 ? x.slice(0, 40) + '…' : x; };
    const head = rows.slice(0, Math.min(h, maxRows)).map((r) => r.slice(0, w).map(cut).join(',')).join('\n');
    return { h, w, text: head };
  }
  function aiFormSummary(t) {
    try {
      const doc = new DOMParser().parseFromString(tabContent(t), 'text/html');
      const names = [...doc.querySelectorAll('[name]')].map((e) => e.getAttribute('name'));
      const macros = [...doc.querySelectorAll('[data-macro]')].map((e) => e.getAttribute('data-macro')).filter(Boolean);
      const cells = [...doc.querySelectorAll('[data-cell]')].map((e) => e.getAttribute('data-cell'));
      return `入力欄: ${names.join(', ') || 'なし'} ／ ボタンのマクロ: ${macros.join(', ') || 'なし'}` +
        (cells.length ? ` ／ セル連動: ${cells.join(', ')}` : '');
    } catch (_) { return ''; }
  }
  function buildAiPrompt() {
    const ctx = macroBookContext();
    const cur = macroModuleTab();
    const lang = cur ? BookKit.langOf(tabPath(cur)) : 'js';
    const sheets = ctx.sheets.map((t) => {
      const p = aiCsvPreview(t, 8);
      return `■ シート「${sheetNameOf(t)}」（データ ${p.h}行×${p.w}列。1行目が見出し。先頭${Math.min(p.h, 8)}行）\n${p.text || '（空）'}`;
    }).join('\n\n');
    const mods = ctx.modules.map((t) => `- ${bookRel(t, ctx.root)}: ${BookKit.functionsIn(tabContent(t), BookKit.langOf(tabPath(t))).join(', ') || '（関数なし）'}`).join('\n');
    const forms = ctx.forms.map((t) => `- ${sheetNameOf(t)}（forms/${sheetNameOf(t)}.html）: ${aiFormSummary(t)}`).join('\n');
    const curCode = cur && tabContent(cur).length <= 8000
      ? `\n\n# いま開いているモジュール（${bookRel(cur, ctx.root)}。直す場合は関数ごと書き直して出す）\n\`\`\`${lang === 'py' ? 'python' : 'js'}\n${tabContent(cur).trim()}\n\`\`\`` : '';
    return `あなたは「CliPage」（ブラウザで動く表計算アプリ）のマクロを書くアシスタントです。次のルールを必ず守ってください。

# 出力のルール
- 言語は ${lang === 'py' ? 'Python（Pyodide）' : 'JavaScript'}。マクロは「引数なしの関数」（${lang === 'py' ? 'def 名前():' : 'function 名前() { … }'}）として書く。関数名は日本語でもよい。
- コードは \`\`\`${lang === 'py' ? 'python' : 'js'} のコードブロックにまとめる。同じ名前の関数は丸ごと置き換えられるので、直すときは関数全体を出す。
- フォームが必要なら、その HTML 全体を \`\`\`html のコードブロックで出す（<title> がフォーム名になる）。
- 実行環境は Web Worker。DOM・fetch・外部ライブラリ・import は使えない。表の操作は下の API だけを使う。
- msgBox / inputBox / confirmBox で入力や確認を待つときは await を付け、その関数は ${lang === 'py' ? 'async def' : 'async function'} にする。
- 行・列番号は1から。セル番地は 'A1' 形式。関数（=SUM(...) など）は文字列で値に入れれば式になる。
- ${MACRO_TIMEOUT_MS / 1000}秒以内に終わる処理にする。1回の実行は「元に戻す」1回で戻せる。

# 使える API
${MACRO_API_HELP.replace(/^── .* ──\n/, '')}
activeCell … 実行時に選んでいるセル。range.formulaR1C1 = '=RC[-1]*2' で相対参照の式

# フォームの書き方（必要なときだけ）
- 入力欄に name="名前" → マクロ側で form.values['名前'] として読める。form.set('名前', 値) で書き換え、form.close() で閉じる。
- ボタン（図形などでも可）に data-macro="関数名" → クリックでその関数が動く。data-close を付けると閉じるボタン。
- data-cell="B2" や data-cell="シート名!B2" → セルと連動（入力欄は双方向、それ以外は表示のみ。data-cell-mode="both" で双方向）。
- フォームはマクロから showForm('フォーム名') で開く。

# このブックの中身（ブック名: ${ctx.title}）
${sheets || '（表なし）'}

既存のマクロ:
${mods || '（なし）'}

フォーム:
${forms || '（なし）'}${curCode}

# やりたいこと
${AI_ASK_PLACEHOLDER}
`;
  }
  document.getElementById('macroAiCopy').addEventListener('click', async () => {
    flushSheetEdits();
    await BookKit.textDialog({
      title: 'AI用の指示（やりたいことを書いてからコピー）',
      text: '最後の「やりたいこと」を書き換えてから「コピー」を押し、ChatGPT や Claude などに貼り付けてください。回答は「AI回答を取込」で取り込めます。',
      value: buildAiPrompt(), copyText: 'コピー', selectFrom: AI_ASK_PLACEHOLDER
    });
  });

  // 関数のかたまり（直前のコメント行を含む）を取り出す
  function codeFunctionBlocks(code, lang) {
    const out = [];
    const lines = code.split('\n');
    const startRe = lang === 'py' ? /^(?:async\s+)?def\s+([^\s(]+)\s*\(/ : /^(?:export\s+)?(?:async\s+)?function\s*\*?\s*([^\s(]+)\s*\(/;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(startRe);
      if (!m) continue;
      let from = i;
      while (from > 0 && /^\s*(\/\/|#)/.test(lines[from - 1]) && !/^\s*$/.test(lines[from - 1])) from--;
      let to = i;
      if (lang === 'py') {
        to = i + 1;
        while (to < lines.length && (lines[to].trim() === '' || /^\s/.test(lines[to]))) to++;
        while (to > i + 1 && lines[to - 1].trim() === '') to--;
        to -= 1;
      } else {
        // 波かっこの対応（文字列・コメントは読み飛ばす）
        const text = lines.slice(i).join('\n');
        let depth = 0, k = 0, started = false, q = null;
        for (; k < text.length; k++) {
          const ch = text[k], nx = text[k + 1];
          if (q) { if (ch === '\\') { k++; continue; } if (ch === q) q = null; continue; }
          if (ch === '/' && nx === '/') { k = text.indexOf('\n', k); if (k < 0) k = text.length; continue; }
          if (ch === '/' && nx === '*') { k = text.indexOf('*/', k + 2); if (k < 0) k = text.length; k++; continue; }
          if (ch === '"' || ch === "'" || ch === '`') { q = ch; continue; }
          if (ch === '{') { depth++; started = true; }
          else if (ch === '}') { depth--; if (started && depth === 0) break; }
        }
        to = i + text.slice(0, k + 1).split('\n').length - 1;
      }
      out.push({ name: m[1], from, to, text: lines.slice(from, to + 1).join('\n') });
      i = to;
    }
    return out;
  }
  function mergeFunctions(oldCode, newCode, lang) {
    let lines = oldCode.split('\n');
    const added = [], replaced = [];
    const incoming = codeFunctionBlocks(newCode, lang);
    if (!incoming.length) {
      return { code: oldCode.replace(/\s*$/, '') + '\n\n' + newCode.trim() + '\n', added: ['（コード）'], replaced };
    }
    // 関数の外にある行（定数など）は、まだ無ければ先頭側に足す
    const nl = newCode.split('\n');
    const inside = new Set();
    incoming.forEach((b) => { for (let i = b.from; i <= b.to; i++) inside.add(i); });
    const loose = nl.filter((l, i) => !inside.has(i) && l.trim() !== '' && !oldCode.includes(l.trim())).join('\n');
    for (const b of incoming) {
      const cur = codeFunctionBlocks(lines.join('\n'), lang).find((x) => x.name === b.name);
      if (cur) {
        lines.splice(cur.from, cur.to - cur.from + 1, ...b.text.split('\n'));
        replaced.push(b.name);
      } else {
        lines = lines.join('\n').replace(/\s*$/, '').split('\n').concat(['', ...b.text.split('\n')]);
        added.push(b.name);
      }
    }
    let code = lines.join('\n').replace(/\s*$/, '') + '\n';
    if (loose.trim()) code = loose.trim() + '\n\n' + code;
    return { code, added, replaced };
  }
  document.getElementById('macroAiImport').addEventListener('click', async () => {
    const text = await BookKit.textDialog({
      title: 'AIの回答を取り込む',
      text: 'AIの回答をそのまま貼り付けてください。```js／```python のコードはモジュールへ（同じ名前の関数は置き換え）、```html はフォームとして取り込みます。',
      value: '', placeholder: 'ここに貼り付け', okText: '取り込む'
    });
    if (!text || !text.trim()) return;
    const ctx = macroBookContext();
    const blocks = [];
    const re = /```([\w+-]*)[^\n]*\n([\s\S]*?)```/g;
    let m;
    while ((m = re.exec(text)) !== null) blocks.push({ lang: m[1].toLowerCase(), code: m[2] });
    if (!blocks.length) blocks.push({ lang: '', code: text });
    const report = [];
    for (const b of blocks) {
      let lang = /^(py|python)$/.test(b.lang) ? 'py' : /^(html?|xml)$/.test(b.lang) ? 'html'
        : /^(js|javascript|ts|typescript|)$/.test(b.lang) ? 'js' : 'skip';
      if (!b.lang) lang = /^\s*<(!doctype|html|div|form)/i.test(b.code) ? 'html' : /^\s*(async\s+)?def\s/m.test(b.code) ? 'py' : 'js';
      if (lang === 'skip') continue;
      if (lang === 'html') {
        const t = (b.code.match(/<title>([^<]+)<\/title>/i) || [])[1];
        const name = (t || 'Form' + (ctx.forms.length + 1)).trim().replace(/[\\/:*?"<>|\s]+/g, '_');
        const exist = ctx.forms.find((f) => sheetNameOf(f) === name);
        if (exist) { pushUndoForTab(exist); setTabText(exist, b.code.trim() + '\n'); report.push(`フォーム「${name}」を置き換え`); }
        else { addBookTab(uniqueBookPath(ctx.root, 'forms/', name, '.html'), b.code.trim() + '\n'); report.push(`フォーム「${name}」を追加`); }
        continue;
      }
      let mod = macroModuleTab();
      if (!mod || BookKit.langOf(tabPath(mod)) !== lang) mod = ctx.modules.find((t) => BookKit.langOf(tabPath(t)) === lang);
      if (!mod) mod = addBookTab(uniqueBookPath(ctx.root, 'macros/', 'Module1', lang === 'py' ? '.py' : '.js'), '');
      const res = mergeFunctions(tabContent(mod), b.code, lang);
      pushUndoForTab(mod);
      setTabText(mod, res.code);
      macroModuleId = mod.id;
      if (res.replaced.length) report.push(`${bookRel(mod, ctx.root)}：${res.replaced.join(', ')} を置き換え`);
      if (res.added.length) report.push(`${bookRel(mod, ctx.root)}：${res.added.join(', ')} を追加`);
    }
    renderTabs();
    scheduleSave();
    renderMacroModal();
    if (!report.length) { macroLog('error', '取り込めるコードが見つかりませんでした（```js などのコードブロックを含めて貼り付けてください）'); return; }
    report.forEach((r) => macroLog('ok', '取込: ' + r));
    showToast('AIの回答を取り込みました');
  });

  // ---------- マクロの記録（Excel の「マクロの記録」「相対参照で記録」） ----------
  // 表への操作（入力・削除・貼り付け・フィル・行列の挿入削除・並べ替え・シート切替）を JS に変換して
  // モジュールへ追記する。相対参照では「実行時に選んでいるセル（activeCell）」を起点 base にする。
  const macroRecBar = document.getElementById('macroRecBar');
  const macroRec = { on: false, relative: false, name: '', lines: [], tabId: null, origin: null,
    baseDeclared: false, count: 0, start: null, root: '', undoNoted: false };
  function recLit(v) {
    const s = String(v ?? '');
    if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(s) && s.length < 16) return s;
    return "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n') + "'";
  }
  function recGrid(rows) { return '[' + rows.map((row) => '[' + row.map(recLit).join(', ') + ']').join(', ') + ']'; }
  function recA1(r, c) { return colName(c) + (r + 1); }
  function recAddr(r1, c1, r2, c2) { return recA1(r1, c1) + (r1 !== r2 || c1 !== c2 ? ':' + recA1(r2, c2) : ''); }
  // 式のA1参照を、置くセルからの相対（R1C1）に。$付きは絶対のまま
  function recToR1C1(f, r, c) {
    return String(f).split(/("(?:[^"]|"")*")/).map((part, i) => (i % 2 ? part : part.replace(
      /(^|[^A-Za-z0-9_.])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/g,
      (m, pre, ca, col, ra, row) => {
        let cc = 0;
        for (const ch of col) cc = cc * 26 + (ch.charCodeAt(0) - 64);
        cc -= 1;
        const rr = Number(row) - 1;
        const rs = ra ? 'R' + (rr + 1) : (rr === r ? 'R' : 'R[' + (rr - r) + ']');
        const cs = ca ? 'C' + (cc + 1) : (cc === c ? 'C' : 'C[' + (cc - c) + ']');
        return pre + rs + cs;
      }))).join('');
  }
  function recTarget(r1, c1, r2, c2) {
    const multi = r1 !== r2 || c1 !== c2;
    if (!macroRec.relative) return `range('${recAddr(r1, c1, r2, c2)}')`;
    const dr = r1 - macroRec.origin.r, dc = c1 - macroRec.origin.c;
    return (dr || dc ? `base.offset(${dr}, ${dc})` : 'base') + (multi ? `.resize(${r2 - r1 + 1}, ${c2 - c1 + 1})` : '');
  }
  function recRow(r) { return macroRec.relative ? `base.offset(${r - macroRec.origin.r}, 0).row` : String(r + 1); }
  function recCol(c) { return macroRec.relative ? `base.offset(0, ${c - macroRec.origin.c}).column` : `'${colName(c)}'`; }
  function recPush(line) {
    macroRec.lines.push('  ' + line);
    macroRec.count++;
    renderMacroRecBar();
  }
  // 別のシートで操作したら、シートを切り替える行を入れる
  function recEnsureSheet() {
    if (!sheet || sheet.tabId === macroRec.tabId) return;
    const tab = tabs.find((t) => t.id === sheet.tabId);
    macroRec.tabId = sheet.tabId;
    macroRec.lines.push(`  book.sheet(${recLit(sheetNameOf(tab))}).activate();`);
    if (macroRec.relative) {
      macroRec.lines.push(`  ${macroRec.baseDeclared ? '' : 'let '}base = activeCell; // このシートの A1 が起点`);
      macroRec.baseDeclared = true;
      macroRec.origin = { r: 0, c: 0 };
    }
  }
  // 範囲に書き込んだ結果を記録（式は相対参照なら R1C1 で）
  function recordSheetWrite(r1, c1, r2, c2) {
    if (!macroRec.on || !sheet) return;
    recEnsureSheet();
    const raw = [];
    for (let r = r1; r <= r2; r++) {
      const row = [];
      for (let c = c1; c <= c2; c++) row.push(String((sheet.rows[r] && sheet.rows[r][c]) ?? ''));
      raw.push(row);
    }
    const t = recTarget(r1, c1, r2, c2);
    const anyFormula = raw.some((row) => row.some(isSheetFormulaText));
    if (raw.every((row) => row.every((v) => v === ''))) { recPush(`${t}.clear();`); return; }
    if (r1 === r2 && c1 === c2) {
      const v = raw[0][0];
      if (!isSheetFormulaText(v)) recPush(`${t}.value = ${recLit(v)};`);
      else if (macroRec.relative) recPush(`${t}.formulaR1C1 = ${recLit(recToR1C1(v, r1, c1))};`);
      else recPush(`${t}.formula = ${recLit(v)};`);
      return;
    }
    if (!anyFormula) recPush(`${t}.values = ${recGrid(raw)};`);
    else if (macroRec.relative) {
      recPush(`${t}.formulasR1C1 = ${recGrid(raw.map((row, i) => row.map((v, j) => (isSheetFormulaText(v) ? recToR1C1(v, r1 + i, c1 + j) : v))))};`);
    } else recPush(`${t}.formulas = ${recGrid(raw)};`);
  }
  function recordSheetAction(kind, a) {
    if (!macroRec.on || !sheet) return;
    recEnsureSheet();
    switch (kind) {
      case 'addRow': recPush(`sheet.insertRows(${macroRec.relative ? recRow(a.r) + ' + 1' : a.r + 2});`); break;
      case 'delRow': recPush(`sheet.deleteRows(${recRow(a.r)});`); break;
      case 'addCol': recPush(`sheet.insertColumns(${macroRec.relative ? recCol(a.c) + ' + 1' : a.c + 2});`); break;
      case 'delCol': recPush(`sheet.deleteColumns(${recCol(a.c)});`); break;
      case 'sort': recPush(`sheet.sort(${recCol(a.c)}, { descending: ${a.desc}, header: ${a.header} });`); break;
    }
  }
  function recordSheetUndo() {
    if (!macroRec.on) return;
    macroRec.lines.push('  // ※ここで「元に戻す／やり直し」をしました（記録には反映されません。不要な行は消してください）');
    if (!macroRec.undoNoted) { macroRec.undoNoted = true; showToast('「元に戻す」は記録されません。記録後にコードから消してください'); }
  }
  function renderMacroRecBar() {
    document.body.classList.toggle('macro-recording', macroRec.on);
    const btn = document.getElementById('sheetRecBtn');
    if (btn) btn.textContent = macroRec.on ? '■ 記録終了' : '● 記録';
    if (!macroRec.on) { macroRecBar.classList.add('hidden'); return; }
    macroRecBar.classList.remove('hidden');
    document.getElementById('macroRecName').textContent = macroRec.name;
    document.getElementById('macroRecCount').textContent = `${macroRec.count}操作`;
    document.getElementById('macroRecRelative').checked = macroRec.relative;
  }
  function recSelection() {
    const b = sheetSelectionBounds();
    return { r: sheet.selR, c: sheet.selC, r1: b.r1, c1: b.c1, r2: b.r2, c2: b.c2 };
  }
  function setRecordRelative(on) {
    if (!macroRec.on || macroRec.relative === on) return;
    if (on && sheet && !macroRec.count && sheet.tabId === macroRec.tabId) {
      // まだ何も記録していなければ、記録開始時のセル（＝実行時に選んでいるセル）を起点にする
      macroRec.lines.push(`  ${macroRec.baseDeclared ? '' : 'let '}base = activeCell; // 実行時に選んでいるセルが起点（相対参照）`);
      macroRec.baseDeclared = true;
      macroRec.origin = { r: macroRec.start.r, c: macroRec.start.c };
    } else if (on && sheet) {
      recEnsureSheet();
      // 絶対参照の間は選択を動かしていないので、いまの選択を選んでから起点にする
      const s = recSelection();
      macroRec.lines.push(`  range('${recA1(s.r, s.c)}').select();`);
      macroRec.lines.push(`  ${macroRec.baseDeclared ? '' : 'let '}base = activeCell; // ここから相対参照で記録`);
      macroRec.baseDeclared = true;
      macroRec.origin = { r: s.r, c: s.c };
    } else {
      macroRec.lines.push('  // ここから絶対参照で記録');
    }
    macroRec.relative = on;
    try { localStorage.setItem('clipage_rec_relative', on ? '1' : '0'); } catch (_) {}
    renderMacroRecBar();
  }
  async function startMacroRecording() {
    if (macroRec.on) return;
    if (!isTableMode() || !sheet) { showToast('表計算表示の表で記録を始めてください'); return; }
    flushSheetEdits();
    const ctx = macroBookContext();
    const taken = new Set(ctx.modules.flatMap((t) => BookKit.functionsIn(tabContent(t), BookKit.langOf(tabPath(t)))));
    let n = 1;
    while (taken.has('記録' + n)) n++;
    const name0 = await BookKit.dialog({ kind: 'inputBox', title: 'マクロの記録',
      text: 'マクロ名（記録中は表の上の帯で「相対参照」を切り替えられます）', def: '記録' + n });
    if (name0 == null) return;
    let name = (name0.trim() || '記録' + n).replace(/[^\p{L}\p{N}_$]/gu, '_');
    if (/^\p{N}/u.test(name)) name = '_' + name;
    if (taken.has(name)) { let i = 2; while (taken.has(name + '_' + i)) i++; name = name + '_' + i; }
    let rel = false;
    try { rel = localStorage.getItem('clipage_rec_relative') === '1'; } catch (_) {}
    const s = recSelection();
    Object.assign(macroRec, { on: true, relative: rel, name, lines: [], tabId: sheet.tabId,
      origin: { r: s.r, c: s.c }, baseDeclared: false, count: 0, start: s, root: ctx.root, undoNoted: false });
    if (rel) {
      macroRec.lines.push('  let base = activeCell; // 実行時に選んでいるセルが起点（相対参照）');
      macroRec.baseDeclared = true;
    }
    if (!macroModal.classList.contains('hidden')) closeMacroModal();
    renderMacroRecBar();
    showToast(`「${name}」を記録しています。終わったら「■ 停止」`);
    focusSheetGrid();
  }
  function stopMacroRecording() {
    if (!macroRec.on) return;
    flushSheetEdits();
    // 最後の選択位置も記録（Excel と同じく、実行後に同じ場所が選ばれる）
    if (sheet && macroRec.count) {
      recEnsureSheet();
      const s = recSelection();
      const st = macroRec.start;
      if (!st || s.r1 !== st.r1 || s.c1 !== st.c1 || s.r2 !== st.r2 || s.c2 !== st.c2 || sheet.tabId !== macroRec.tabId) {
        macroRec.lines.push(`  ${recTarget(s.r1, s.c1, s.r2, s.c2)}.select();`);
      }
    }
    macroRec.on = false;
    renderMacroRecBar();
    if (!macroRec.count) { showToast('操作がなかったので記録しませんでした'); return; }
    const d = new Date();
    const stamp = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const code = `\n\n// 記録したマクロ（${stamp}、${macroRec.lines.some((l) => /base = activeCell/.test(l)) ? '相対参照あり' : '絶対参照'}）\n` +
      `function ${macroRec.name}() {\n${macroRec.lines.join('\n')}\n}\n`;
    const root = macroRec.root;
    let mod = tabs.find((t) => isMacroTab(t) && bookRootOf(t) === root && BookKit.langOf(tabPath(t)) === 'js');
    if (!mod) mod = addBookTab(uniqueBookPath(root, 'macros/', 'Module1', '.js'), '// 記録したマクロ（VBA の標準モジュールに相当）');
    setTabText(mod, tabContent(mod).replace(/\s*$/, '') + code);
    renderTabs();
    scheduleSave();
    showToast(`「${macroRec.name}」を記録しました（${macroRec.count}操作）`);
    openMacroModal(mod.id);
    macroFnSel.value = macroRec.name;
    refreshMacroFns(false);
    const line = tabContent(mod).split('\n').findIndex((l) => l.startsWith(`function ${macroRec.name}(`)) + 1;
    if (line > 0) jumpToMacroLine(tabPath(mod), line);
  }
  document.getElementById('macroRecStop').addEventListener('click', stopMacroRecording);
  document.getElementById('macroRecRelative').addEventListener('change', (e) => setRecordRelative(e.target.checked));
  document.getElementById('macroRecord').addEventListener('click', () => {
    closeMacroModal();
    startMacroRecording();
  });

  // キー操作：Alt+F11（VBAエディタ）／Alt+F8（マクロ一覧）／F5（実行）／Esc（閉じる）
  document.addEventListener('keydown', (e) => {
    if (e.altKey && (e.key === 'F11' || e.key === 'F8')) {
      e.preventDefault();
      if (macroModal.classList.contains('hidden')) openMacroModal(); else closeMacroModal();
      return;
    }
    if (macroModal.classList.contains('hidden') || document.querySelector('.bk-overlay')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeMacroModal(); }
    else if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && document.activeElement === macroCode)) {
      e.preventDefault(); runSelectedMacro();
    }
  }, true);

  const SHEET_DEFAULT_COL_W = 92;
  const SHEET_DEFAULT_ROW_H = 38;
  function sheetColWidth(c, tabOverride) {
    const tab = tabOverride || getActiveTab();
    const w = tab && tab.sheetColWidths ? tab.sheetColWidths[c] : null;
    return Math.max(40, Math.min(360, w || SHEET_DEFAULT_COL_W));
  }
  function sheetRowHeight(r, tabOverride) {
    const tab = tabOverride || getActiveTab();
    const h = tab && tab.sheetRowHeights ? tab.sheetRowHeights[r] : null;
    return h ? Math.max(24, Math.min(240, h)) : null;
  }
  function setSheetColWidth(c, w) {
    const tab = getActiveTab();
    if (!tab) return;
    tab.sheetColWidths = tab.sheetColWidths || {};
    tab.sheetColWidths[c] = Math.max(40, Math.min(360, Math.round(w)));
  }
  function setSheetRowHeight(r, h) {
    const tab = getActiveTab();
    if (!tab) return;
    tab.sheetRowHeights = tab.sheetRowHeights || {};
    tab.sheetRowHeights[r] = Math.max(24, Math.min(240, Math.round(h)));
  }
  // 行・列の挿入／削除に合わせてサイズ指定をずらす
  function shiftSheetSizes(kind, at, delta) {
    const tab = getActiveTab();
    if (!tab) return;
    const map = kind === 'col' ? tab.sheetColWidths : tab.sheetRowHeights;
    if (!map) return;
    const next = {};
    Object.keys(map).forEach((k) => {
      const i = Number(k);
      if (delta < 0 && i === at) return;
      next[i >= at + (delta > 0 ? 1 : 0) ? i + delta : i] = map[k];
    });
    if (kind === 'col') tab.sheetColWidths = next; else tab.sheetRowHeights = next;
  }
  // 関数計算（=SUM(A1:A3) 等）。Excel同様 +SUM(...) も関数として判定する。
  // 表示は計算結果、編集・保存は式のまま（+始まりは確定時に = へ正規化）。
  function isSheetFormulaText(raw) {
    return typeof raw === 'string' &&
      (raw.startsWith('=') || /^\+(?=[A-Za-z($0-9])/.test(raw));
  }
  function sheetCellRaw(r, c) {
    return (sheet && sheet.rows[r] && sheet.rows[r][c]) ?? '';
  }
  function sheetDisplayValue(r, c, seen) {
    const raw = sheetCellRaw(r, c);
    if (!isSheetFormulaText(raw)) return raw;
    try {
      const v = evalSheetFormula(raw.slice(1),
        seen || new Set([(sheet ? sheet.tabId : '') + ':' + r + ',' + c]));
      if (v && v.__array) return formatSheetNumber(v.__array[0] ? v.__array[0][0] : '');
      return formatSheetNumber(v);
    } catch (e) {
      return e && e.message === 'circular' ? '#循環' : '#ERR';
    }
  }
  function formatSheetNumber(v) {
    if (typeof v !== 'number' || !Number.isFinite(v)) return String(v);
    return String(Math.round(v * 1e10) / 1e10);
  }
  function sheetRefToRC(ref) {
    const m = ref.replace(/\$/g, '').match(/^([A-Za-z]+)([0-9]+)$/);
    if (!m) throw new Error('ref');
    let c = 0;
    for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
    return { r: Number(m[2]) - 1, c: c - 1 };
  }
  function sheetNumericValue(r, c, seen) {
    const raw = sheetCellRaw(r, c);
    if (isSheetFormulaText(raw)) {
      const key = (sheet ? sheet.tabId : '') + ':' + r + ',' + c;
      if (seen.has(key)) throw new Error('circular');
      seen.add(key);
      const v = evalSheetFormula(raw.slice(1), seen);
      seen.delete(key);
      return v;
    }
    const n = Number(String(raw).replace(/,/g, ''));
    return String(raw).trim() === '' || !Number.isFinite(n) ? 0 : n;
  }
  function sheetValue(r, c, seen) {
    const raw = sheetCellRaw(r, c);
    if (isSheetFormulaText(raw)) {
      const key = (sheet ? sheet.tabId : '') + ':' + r + ',' + c;
      if (seen.has(key)) throw new Error('circular');
      seen.add(key);
      const v = evalSheetFormula(raw.slice(1), seen);
      seen.delete(key);
      return v;
    }
    const n = Number(String(raw).replace(/,/g, ''));
    return String(raw).trim() !== '' && Number.isFinite(n) ? n : raw;
  }
  function matchSheetCriteria(raw, criteria) {
    const crit = String(criteria);
    const m = crit.match(/^(>=|<=|<>|!=|=|>|<)(.*)$/);
    const op = m ? m[1] : '=';
    const target = m ? m[2] : crit;
    const rawNum = Number(String(raw).replace(/,/g, ''));
    const tgtNum = Number(target.replace(/,/g, ''));
    const numeric = String(raw).trim() !== '' && Number.isFinite(rawNum) && target.trim() !== '' && Number.isFinite(tgtNum);
    const a = numeric ? rawNum : String(raw);
    const b = numeric ? tgtNum : target;
    switch (op) {
      case '=': return numeric ? a === b : String(raw) === target || wildcardMatch(String(raw), target);
      case '<>': case '!=': return numeric ? a !== b : String(raw) !== target;
      case '>': return a > b;
      case '<': return a < b;
      case '>=': return a >= b;
      case '<=': return a <= b;
      default: return false;
    }
  }
  function wildcardMatch(value, pattern) {
    if (!/[*?]/.test(pattern)) return false;
    const re = new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
    return re.test(value);
  }
  // 他タブ参照：'タブ名'!A1 / タブ名!A1:B3。タブ名はタイトルかファイル名（拡張子なしでも可）
  function resolveTabBySheetName(name) {
    const target = String(name).trim();
    const noExt = (x) => String(x || '').replace(/\.[^./]+$/, '');
    const base = (x) => noExt(String(x || '').split('/').pop());
    const exact = tabs.find((t) => t.title === target) ||
      tabs.find((t) => t.fileName === target) ||
      tabs.find((t) => noExt(t.fileName) === target);
    if (exact) return exact;
    // フォルダ内（ZIPのsheets/など）の表も、ファイル名だけで参照できるように。同じフォルダの表を優先
    const hits = tabs.filter((t) => base(t.fileName) === target || base(t.title) === target);
    if (hits.length <= 1) return hits[0] || null;
    const cur = sheet && tabs.find((t) => t.id === sheet.tabId);
    const dir = cur && cur.fileName ? cur.fileName.slice(0, cur.fileName.lastIndexOf('/') + 1) : '';
    return hits.find((t) => (t.fileName || '').startsWith(dir) && !(t.fileName || '').slice(dir.length).includes('/')) || hits[0];
  }
  let exportRowsCache = null; // xlsx出力中だけ使う（他タブ参照のたびに解析し直さない）
  function sheetRowsForTab(tab) {
    if (exportRowsCache && exportRowsCache.has(tab.id)) return exportRowsCache.get(tab.id);
    if (sheet && sheet.tabId === tab.id) return sheet.rows;
    const text = tab.id === activeTabId ? editor.value : tab.content;
    const delim = sheetDelimiterForTab(tab) || guessDelimiter(text);
    const { rows } = parseDelimited(text, delim);
    const cols = Math.max(1, ...rows.map((r) => r.length));
    rows.forEach((r) => { while (r.length < cols) r.push(''); });
    return rows;
  }
  function valueInOtherTab(tab, r, c, seen) {
    const rows = sheetRowsForTab(tab);
    const raw = (rows[r] && rows[r][c]) ?? '';
    if (!isSheetFormulaText(raw)) {
      const n = Number(String(raw).replace(/,/g, ''));
      return String(raw).trim() !== '' && Number.isFinite(n) ? n : raw;
    }
    const key = tab.id + ':' + r + ',' + c;
    if (seen.has(key)) throw new Error('circular');
    seen.add(key);
    const prevSheet = sheet;
    sheet = { tabId: tab.id, delim: sheetDelimiterForTab(tab) || ',', rows,
      cols: Math.max(1, ...rows.map((row) => row.length)),
      selR: 0, selC: 0, trailingNewline: false };
    try {
      const v = evalSheetFormula(raw.slice(1), seen);
      return v && v.__array ? (v.__array[0] ? v.__array[0][0] : '') : v;
    } finally {
      sheet = prevSheet;
      seen.delete(key);
    }
  }
  function evalSheetFormula(src, seen) {
    let i = 0;
    const peek = () => src[i];
    const skip = () => { while (src[i] === ' ' || src[i] === '\t') i++; };
    const num = (v) => {
      if (typeof v === 'number') return v;
      const n = Number(String(v).replace(/,/g, ''));
      return Number.isFinite(n) ? n : 0;
    };
    const truthy = (v) => typeof v === 'number' ? v !== 0
      : String(v).toUpperCase() === 'TRUE';
    const text = (v) => typeof v === 'number' ? formatSheetNumber(v) : String(v ?? '');
    function compareValues(left, op, right) {
      const a = (typeof left === 'number' || typeof right === 'number') ? num(left) : String(left);
      const b = (typeof left === 'number' || typeof right === 'number') ? num(right) : String(right);
      switch (op) {
        case '=': return a === b ? 1 : 0;
        case '<>': case '!=': return a !== b ? 1 : 0;
        case '>': return a > b ? 1 : 0;
        case '<': return a < b ? 1 : 0;
        case '>=': return a >= b ? 1 : 0;
        case '<=': return a <= b ? 1 : 0;
        default: return 0;
      }
    }
    function parseComparison() {
      const left = parseConcat();
      skip();
      const m = src.slice(i).match(/^(>=|<=|<>|!=|=|>|<)/);
      if (!m) return left;
      i += m[0].length;
      return compareValues(left, m[1], parseConcat());
    }
    function parseConcat() {
      let v = parseExpr();
      for (;;) {
        skip();
        if (peek() === '&') { i++; v = text(v) + text(parseExpr()); }
        else return v;
      }
    }
    function parseExpr() {
      let v = parseTerm();
      for (;;) {
        skip();
        if (peek() === '+') { i++; v = num(v) + num(parseTerm()); }
        else if (peek() === '-') { i++; v = num(v) - num(parseTerm()); }
        else return v;
      }
    }
    function parseTerm() {
      let v = parsePower();
      for (;;) {
        skip();
        if (peek() === '*') { i++; v = num(v) * num(parsePower()); }
        else if (peek() === '/') {
          i++;
          const d = num(parsePower());
          if (d === 0) throw new Error('div0');
          v = num(v) / d;
        } else return v;
      }
    }
    function parsePower() {
      let v = parseFactor();
      for (;;) {
        skip();
        if (peek() === '^') { i++; v = Math.pow(num(v), num(parseFactor())); }
        else return v;
      }
    }
    function captureArgs() {
      // 遅延評価関数用：引数を評価せず文字列のまま取り出す
      const args = [];
      let depth = 0;
      let cur = '';
      let inStr = false;
      while (i < src.length) {
        const ch = src[i];
        if (inStr) {
          cur += ch;
          if (ch === '"') inStr = false;
          i++;
          continue;
        }
        if (ch === '"') { inStr = true; cur += ch; i++; continue; }
        if (ch === '(') depth++;
        if (ch === ')') {
          if (depth === 0) { i++; args.push(cur); return args; }
          depth--;
        }
        if ((ch === ',' || ch === ';') && depth === 0) { args.push(cur); cur = ''; i++; continue; }
        cur += ch;
        i++;
      }
      throw new Error('paren');
    }
    // 'タブ名'! / タブ名! を読めたらタブを返す（読めなければ null で位置も戻す）
    function tryParseSheetPrefix() {
      const rest = src.slice(i);
      let m = rest.match(/^'((?:[^']|'')+)'!/);
      if (m) {
        const tab = resolveTabBySheetName(m[1].replace(/''/g, "'"));
        if (!tab) throw new Error('sheet');
        i += m[0].length;
        return tab;
      }
      m = rest.match(/^([^\s!(),:+\-*/^&=<>;"']+)!/);
      if (m && !/^[A-Za-z]+\d+$/.test(m[1])) {
        const tab = resolveTabBySheetName(m[1]);
        if (!tab) throw new Error('sheet');
        i += m[0].length;
        return tab;
      }
      return null;
    }
    function parseFactor() {
      skip();
      let v;
      if (peek() === '-') { i++; v = -num(parseFactor()); }
      else if (peek() === '+') { i++; v = num(parseFactor()); }
      else if (peek() === '(') {
        i++;
        v = parseComparison();
        skip();
        if (peek() !== ')') throw new Error('paren');
        i++;
      } else if (peek() === '"') {
        i++;
        let out = '';
        for (;;) {
          if (i >= src.length) throw new Error('string');
          if (src[i] === '"') {
            if (src[i + 1] === '"') { out += '"'; i += 2; continue; }
            i++;
            break;
          }
          out += src[i];
          i++;
        }
        v = out;
      } else {
        const rest = src.slice(i);
        let m = rest.match(/^[0-9]*\.?[0-9]+/);
        // 「4月!B4」のように数字で始まるタブ名は数値として読まない（!= は比較）
        if (m && !/^[0-9][^\s!(),:+\-*/^&=<>;"']*!(?!=)/.test(rest)) {
          i += m[0].length;
          v = Number(m[0]);
        } else if ((m = rest.match(/^(TRUE|FALSE)\b/i)) && !/^\s*\(/.test(rest.slice(m[0].length))) {
          i += m[0].length;
          v = m[1].toUpperCase() === 'TRUE' ? 1 : 0;
        } else if ((m = rest.match(/^([A-Za-z][A-Za-z0-9_.]*)\s*\(/))) {
          const fn = m[1].toUpperCase();
          i += m[0].length;
          v = evalFunctionCall(fn);
        } else {
          const tab = tryParseSheetPrefix();
          const rest2 = src.slice(i);
          m = rest2.match(/^\$?[A-Za-z]+\$?[0-9]+/);
          if (!m) throw new Error('parse');
          i += m[0].length;
          const { r, c } = sheetRefToRC(m[0]);
          v = tab ? valueInOtherTab(tab, r, c, seen) : sheetValue(r, c, seen);
        }
      }
      // 後置 % はパーセント（Excel準拠。剰余は MOD 関数）
      skip();
      while (peek() === '%') { i++; v = num(v) / 100; skip(); }
      return v;
    }
    function evalFunctionCall(fn) {
      if (fn === 'IF' || fn === 'IFS' || fn === 'IFERROR' || fn === 'IFNA' || fn === 'CHOOSE') {
        const rawArgs = captureArgs();
        if (fn === 'IF') {
          if (rawArgs.length < 2) throw new Error('if');
          const chosen = truthy(evalSheetFormula(rawArgs[0], seen)) ? rawArgs[1] : rawArgs[2];
          return chosen === undefined ? 0 : evalSheetFormula(chosen, seen);
        }
        if (fn === 'IFS') {
          for (let k = 0; k + 1 < rawArgs.length; k += 2) {
            if (truthy(evalSheetFormula(rawArgs[k], seen))) {
              return evalSheetFormula(rawArgs[k + 1], seen);
            }
          }
          throw new Error('ifs');
        }
        if (fn === 'CHOOSE') {
          const idx = Math.floor(num(evalSheetFormula(rawArgs[0], seen)));
          if (idx < 1 || idx >= rawArgs.length) throw new Error('choose');
          return evalSheetFormula(rawArgs[idx], seen);
        }
        // IFERROR / IFNA
        try {
          return evalSheetFormula(rawArgs[0], seen);
        } catch (e) {
          if (e && e.message === 'circular') throw e;
          return rawArgs[1] === undefined ? '' : evalSheetFormula(rawArgs[1], seen);
        }
      }
      const args = [];
      skip();
      if (peek() !== ')') {
        for (;;) {
          args.push(parseArg());
          skip();
          if (peek() === ',' || peek() === ';') { i++; continue; }
          break;
        }
      }
      skip();
      if (peek() !== ')') throw new Error('paren');
      i++;
      return applySheetFunction(fn, args);
    }
    function parseArg() {
      skip();
      const save = i;
      let tab = null;
      try { tab = tryParseSheetPrefix(); } catch (_) { i = save; }
      const rest = src.slice(i);
      const m = rest.match(/^(\$?[A-Za-z]+\$?[0-9]+)\s*:\s*(?:'[^']+'!|[^\s!(),:+\-*/^&=<>;"']+!)?(\$?[A-Za-z]+\$?[0-9]+)/);
      if (m) {
        i += m[0].length;
        const a = sheetRefToRC(m[1]);
        const b = sheetRefToRC(m[2]);
        const grid = [];
        const raws = [];
        const nums = [];
        for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) {
          const row = [];
          for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) {
            const v = tab ? valueInOtherTab(tab, r, c, seen) : sheetValue(r, c, seen);
            row.push(v);
            raws.push(v);
            if (typeof v === 'number') nums.push(v);
          }
          grid.push(row);
        }
        const arg = { nums, raws, grid, single: undefined,
          rows: grid.length, cols: grid[0] ? grid[0].length : 0 };
        // FILTER 用：範囲に対する比較（B2:B5>=80）は真偽グリッドにする
        skip();
        const cm = src.slice(i).match(/^(>=|<=|<>|!=|=|>|<)/);
        if (cm) {
          i += cm[0].length;
          const right = parseConcat();
          const boolGrid = grid.map((row) => row.map((v) => compareValues(v, cm[1], right)));
          return { nums: boolGrid.flat(), raws: boolGrid.flat(), grid: boolGrid,
            single: undefined, rows: arg.rows, cols: arg.cols };
        }
        return arg;
      }
      i = save;
      const v = parseComparison();
      if (v && v.__array) {
        const grid = v.__array;
        const raws = grid.flat();
        return { nums: raws.filter((x) => typeof x === 'number'), raws, grid,
          single: raws[0], rows: grid.length, cols: grid[0] ? grid[0].length : 0 };
      }
      return { nums: typeof v === 'number' ? [v] : [], raws: [v], grid: [[v]],
        single: v, rows: 1, cols: 1 };
    }
    function applySheetFunction(fn, args) {
      const vals = args.flatMap((a) => a.nums);
      const single = (idx, dflt) => args[idx] ? args[idx].single : dflt;
      const sNum = (idx, dflt = 0) => num(single(idx, dflt));
      const sText = (idx, dflt = '') => text(single(idx, dflt));
      const dateSerial = (v) => {
        if (typeof v === 'number') return v;
        const m = String(v).trim().match(
          /^([0-9]{4})[/-]([0-9]{1,2})[/-]([0-9]{1,2})(?:[ T]([0-9]{1,2}):([0-9]{2})(?::([0-9]{2}))?)?$/);
        if (!m) throw new Error('date');
        const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
        return t / 86400000 + 25569; // Excelシリアル（1899-12-30起点）
      };
      const serialToDate = (serial) => new Date((serial - 25569) * 86400000);
      switch (fn) {
        // 集計
        case 'SUM': return vals.reduce((a, b) => a + b, 0);
        case 'SUMPRODUCT': {
          if (!args.length) return 0;
          const len = Math.max(...args.map((a) => a.raws.length));
          let total = 0;
          for (let k = 0; k < len; k++) {
            total += args.reduce((acc, a) => acc * num(a.raws[k]), 1);
          }
          return total;
        }
        case 'AVERAGE': case 'AVG':
          if (!vals.length) throw new Error('empty');
          return vals.reduce((a, b) => a + b, 0) / vals.length;
        case 'COUNT': return vals.length;
        case 'COUNTA': return args.flatMap((a) => a.raws).filter((v) => String(v).trim() !== '').length;
        case 'COUNTBLANK': return args.flatMap((a) => a.raws).filter((v) => String(v).trim() === '').length;
        case 'MAX': return vals.length ? Math.max(...vals) : 0;
        case 'MIN': return vals.length ? Math.min(...vals) : 0;
        case 'MEDIAN': {
          if (!vals.length) throw new Error('empty');
          const sorted = [...vals].sort((a, b) => a - b);
          const mid = Math.floor(sorted.length / 2);
          return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        }
        case 'MODE': {
          if (!vals.length) throw new Error('empty');
          const counts = new Map();
          vals.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
          return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
        }
        case 'STDEV': case 'STDEVS': case 'VAR': case 'VARS':
        case 'STDEVP': case 'STDEVPA': case 'VARP': {
          if (!vals.length) throw new Error('empty');
          const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
          const pop = fn === 'STDEVP' || fn === 'STDEVPA' || fn === 'VARP';
          const denom = pop ? vals.length : vals.length - 1;
          if (denom <= 0) throw new Error('empty');
          const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / denom;
          return fn.startsWith('STDEV') ? Math.sqrt(variance) : variance;
        }
        case 'LARGE': case 'SMALL': {
          const sorted = [...vals].sort((a, b) => fn === 'LARGE' ? b - a : a - b);
          const k = Math.floor(sNum(args.length - 1, 1));
          // 最後の引数が順位（範囲の数値と混ざるため vals から除く）
          const pool = args.slice(0, -1).flatMap((a) => a.nums)
            .sort((a, b) => fn === 'LARGE' ? b - a : a - b);
          if (k < 1 || k > pool.length) throw new Error('rank');
          return pool[k - 1];
        }
        case 'RANK': case 'RANKAVG': {
          const pool = args[1] ? args[1].nums : [];
          const v = sNum(0);
          const desc = !(args[2] && truthy(args[2].single));
          return pool.filter((x) => desc ? x > v : x < v).length + 1;
        }
        // 数学
        case 'ABS': return Math.abs(sNum(0));
        case 'SIGN': return Math.sign(sNum(0));
        case 'INT': return Math.floor(sNum(0));
        case 'TRUNC': {
          const p = Math.pow(10, sNum(1, 0));
          return Math.trunc(sNum(0) * p) / p;
        }
        case 'ROUND': case 'ROUNDUP': case 'ROUNDDOWN': {
          const p = Math.pow(10, sNum(1, 0));
          const v = sNum(0) * p;
          const r = fn === 'ROUND' ? Math.round(Math.abs(v)) * Math.sign(v)
            : fn === 'ROUNDUP' ? Math.ceil(Math.abs(v)) * Math.sign(v)
            : Math.trunc(v);
          return r / p;
        }
        case 'CEILING': case 'FLOOR': {
          const step = Math.abs(sNum(1, 1)) || 1;
          const v = sNum(0) / step;
          return (fn === 'CEILING' ? Math.ceil(v) : Math.floor(v)) * step;
        }
        case 'MOD': {
          const d = sNum(1);
          if (d === 0) throw new Error('div0');
          return ((sNum(0) % d) + d) % d;
        }
        case 'SQRT': if (sNum(0) < 0) throw new Error('sqrt'); return Math.sqrt(sNum(0));
        case 'POWER': return Math.pow(sNum(0), sNum(1));
        case 'EXP': return Math.exp(sNum(0));
        case 'LN': if (sNum(0) <= 0) throw new Error('ln'); return Math.log(sNum(0));
        case 'LOG10': if (sNum(0) <= 0) throw new Error('log'); return Math.log10(sNum(0));
        case 'LOG': {
          if (sNum(0) <= 0) throw new Error('log');
          return Math.log(sNum(0)) / Math.log(sNum(1, 10));
        }
        case 'PI': return Math.PI;
        case 'RAND': return Math.random();
        case 'RANDBETWEEN': {
          const lo = Math.ceil(sNum(0));
          const hi = Math.floor(sNum(1));
          return lo + Math.floor(Math.random() * (hi - lo + 1));
        }
        case 'GCD': case 'LCM': {
          const ints = vals.map((v) => Math.abs(Math.trunc(v)));
          const gcd2 = (a, b) => b ? gcd2(b, a % b) : a;
          if (fn === 'GCD') return ints.reduce(gcd2, 0);
          return ints.reduce((a, b) => a && b ? a / gcd2(a, b) * b : 0, 1);
        }
        // 論理
        case 'AND': return args.flatMap((a) => a.raws).every(truthy) ? 1 : 0;
        case 'OR': return args.flatMap((a) => a.raws).some(truthy) ? 1 : 0;
        case 'NOT': return truthy(single(0)) ? 0 : 1;
        case 'TRUE': return 1;
        case 'FALSE': return 0;
        // 条件集計
        case 'COUNTIF': {
          if (args.length < 2) throw new Error('countif');
          return args[0].raws.filter((v) => matchSheetCriteria(v, args[1].single)).length;
        }
        case 'SUMIF': case 'AVERAGEIF': {
          if (args.length < 2) throw new Error('sumif');
          const sumRaws = args[2] ? args[2].raws : args[0].raws;
          let total = 0;
          let count = 0;
          args[0].raws.forEach((v, idx) => {
            if (matchSheetCriteria(v, args[1].single)) {
              total += num(sumRaws[idx]);
              count++;
            }
          });
          if (fn === 'AVERAGEIF') {
            if (!count) throw new Error('empty');
            return total / count;
          }
          return total;
        }
        case 'COUNTIFS': case 'SUMIFS': case 'AVERAGEIFS':
        case 'MAXIFS': case 'MINIFS': {
          const isCount = fn === 'COUNTIFS';
          const sumArg = isCount ? null : args[0];
          const pairStart = isCount ? 0 : 1;
          const pairs = [];
          for (let k = pairStart; k + 1 < args.length; k += 2) {
            pairs.push([args[k].raws, args[k + 1].single]);
          }
          if (!pairs.length) throw new Error('ifs');
          const len = pairs[0][0].length;
          const matched = [];
          for (let idx = 0; idx < len; idx++) {
            if (pairs.every(([raws, crit]) => matchSheetCriteria(raws[idx], crit))) {
              matched.push(idx);
            }
          }
          if (isCount) return matched.length;
          const picked = matched.map((idx) => num(sumArg.raws[idx]));
          if (fn === 'SUMIFS') return picked.reduce((a, b) => a + b, 0);
          if (!picked.length) throw new Error('empty');
          if (fn === 'AVERAGEIFS') return picked.reduce((a, b) => a + b, 0) / picked.length;
          return fn === 'MAXIFS' ? Math.max(...picked) : Math.min(...picked);
        }
        // 検索
        case 'INDEX': {
          const grid = args[0] ? args[0].grid : [[undefined]];
          const r = Math.floor(sNum(1, 1));
          const c = Math.floor(sNum(2, 1));
          if (grid.length === 1 && args[2] === undefined) return grid[0][r - 1];
          if (grid[0].length === 1 && args[2] === undefined) return grid[r - 1][0];
          const v = grid[r - 1] && grid[r - 1][c - 1];
          if (v === undefined) throw new Error('index');
          return v;
        }
        case 'MATCH': {
          const target = single(0);
          const raws = args[1] ? args[1].raws : [];
          const mode = args[2] ? sNum(2, 1) : 1;
          if (mode === 0) {
            const idx = raws.findIndex((v) =>
              String(v) === String(target) ||
              (typeof target === 'string' && wildcardMatch(String(v), target)));
            if (idx < 0) throw new Error('match');
            return idx + 1;
          }
          let found = -1;
          raws.forEach((v, idx) => {
            const ok = mode > 0 ? num(v) <= num(target) : num(v) >= num(target);
            if (ok) found = idx;
          });
          if (found < 0) throw new Error('match');
          return found + 1;
        }
        case 'VLOOKUP': case 'HLOOKUP': {
          const target = single(0);
          const grid = args[1] ? args[1].grid : [];
          const pos = Math.floor(sNum(2, 1)) - 1;
          const exact = args[3] !== undefined && !truthy(args[3].single);
          const lines = fn === 'VLOOKUP' ? grid
            : grid[0].map((_, c) => grid.map((row) => row[c]));
          let found = null;
          for (const line of lines) {
            const key = line[0];
            const hit = exact
              ? String(key) === String(target) ||
                (typeof target === 'string' && wildcardMatch(String(key), target))
              : num(key) <= num(target);
            if (hit) found = line;
            if (exact && hit) break;
            if (!exact && num(key) > num(target)) break;
          }
          if (!found || found[pos] === undefined) throw new Error('lookup');
          return found[pos];
        }
        case 'XLOOKUP': {
          const target = single(0);
          const lookRaws = args[1] ? args[1].raws : [];
          const returnGrid = args[2] ? args[2].grid : [];
          const mode = args[4] ? sNum(4, 0) : 0;
          let idx = lookRaws.findIndex((v) =>
            String(v) === String(target) ||
            (mode === 2 && typeof target === 'string' && wildcardMatch(String(v), target)));
          if (idx < 0) {
            if (args[3] !== undefined) return args[3].single;
            throw new Error('xlookup');
          }
          const vertical = (args[1].rows || 1) >= (args[1].cols || 1);
          if (vertical) {
            const row = returnGrid[idx];
            if (!row) throw new Error('xlookup');
            return row.length > 1 ? { __array: [row] } : row[0];
          }
          const col = returnGrid.map((row) => row[idx]);
          return col.length > 1 ? { __array: col.map((v) => [v]) } : col[0];
        }
        case 'ROWS': return args[0] ? args[0].rows : 1;
        case 'COLUMNS': return args[0] ? args[0].cols : 1;
        // 動的配列（スピル）
        case 'FILTER': {
          const grid = args[0] ? args[0].grid : [];
          const cond = args[1] ? args[1].grid : [];
          const byRow = (args[1].rows || 1) >= (args[1].cols || 1) || grid.length !== 1;
          let out;
          if (byRow) {
            out = grid.filter((_, r) => truthy(cond[r] && cond[r][0]));
          } else {
            const keepCols = grid[0].map((_, c) => truthy(cond[0] && cond[0][c]));
            out = grid.map((row) => row.filter((_, c) => keepCols[c]));
          }
          if (!out.length || (out[0] && out[0].length === 0)) {
            if (args[2] !== undefined) return { __array: [[args[2].single]] };
            throw new Error('filter-empty');
          }
          return { __array: out };
        }
        case 'UNIQUE': {
          const grid = args[0] ? args[0].grid : [];
          const seenKeys = new Set();
          const out = [];
          grid.forEach((row) => {
            const key = row.map(String).join('\u0000');
            if (!seenKeys.has(key)) { seenKeys.add(key); out.push(row); }
          });
          return { __array: out };
        }
        case 'SORT': {
          const grid = (args[0] ? args[0].grid : []).map((row) => [...row]);
          const col = Math.max(1, Math.floor(sNum(1, 1))) - 1;
          const desc = args[2] && sNum(2, 1) < 0;
          grid.sort((a, b) => {
            const x = a[col];
            const y = b[col];
            const cmp = typeof x === 'number' && typeof y === 'number'
              ? x - y : String(x).localeCompare(String(y), 'ja', { numeric: true });
            return desc ? -cmp : cmp;
          });
          return { __array: grid };
        }
        case 'TRANSPOSE': {
          const grid = args[0] ? args[0].grid : [];
          return { __array: grid[0].map((_, c) => grid.map((row) => row[c])) };
        }
        // 文字列
        case 'LEFT': return sText(0).slice(0, Math.max(0, Math.floor(sNum(1, 1))));
        case 'RIGHT': {
          const t = sText(0);
          const n = Math.max(0, Math.floor(sNum(1, 1)));
          return n === 0 ? '' : t.slice(-n);
        }
        case 'MID': return sText(0).slice(
          Math.max(0, Math.floor(sNum(1, 1)) - 1),
          Math.max(0, Math.floor(sNum(1, 1)) - 1) + Math.max(0, Math.floor(sNum(2, 0))));
        case 'LEN': return sText(0).length;
        case 'FIND': case 'SEARCH': {
          const hay = fn === 'SEARCH' ? sText(1).toLowerCase() : sText(1);
          const needle = fn === 'SEARCH' ? sText(0).toLowerCase() : sText(0);
          const idx = hay.indexOf(needle, Math.max(0, Math.floor(sNum(2, 1)) - 1));
          if (idx < 0) throw new Error('find');
          return idx + 1;
        }
        case 'SUBSTITUTE': {
          const t = sText(0);
          const from = sText(1);
          const to = sText(2);
          if (from === '') return t;
          if (args[3] !== undefined) {
            let count = 0;
            const nth = Math.floor(sNum(3, 1));
            return t.replaceAll(from, (m) => (++count === nth ? to : m));
          }
          return t.split(from).join(to);
        }
        case 'REPLACE': {
          const t = sText(0);
          const start = Math.max(0, Math.floor(sNum(1, 1)) - 1);
          return t.slice(0, start) + sText(3) + t.slice(start + Math.max(0, Math.floor(sNum(2, 0))));
        }
        case 'UPPER': return sText(0).toUpperCase();
        case 'LOWER': return sText(0).toLowerCase();
        case 'TRIM': return sText(0).replace(/\s+/g, ' ').trim();
        case 'REPT': return sText(0).repeat(Math.max(0, Math.floor(sNum(1, 0))));
        case 'CONCAT': return args.flatMap((a) => a.raws).map(text).join('');
        case 'TEXTJOIN': {
          const delim = sText(0);
          const ignoreEmpty = args[1] && truthy(args[1].single);
          const parts = args.slice(2).flatMap((a) => a.raws).map(text);
          return (ignoreEmpty ? parts.filter((p) => p !== '') : parts).join(delim);
        }
        case 'VALUE': {
          const n = Number(sText(0).replace(/[,\s%]/g, ''));
          if (!Number.isFinite(n)) throw new Error('value');
          return sText(0).includes('%') ? n / 100 : n;
        }
        case 'CHAR': return String.fromCharCode(Math.floor(sNum(0)));
        case 'CODE': return sText(0).charCodeAt(0) || 0;
        case 'TEXT': {
          const v = single(0);
          const fmt = sText(1);
          if (/[ymdhs]/i.test(fmt) && !/^0/.test(fmt)) {
            const d = serialToDate(dateSerial(v));
            const pad = (n) => String(n).padStart(2, '0');
            return fmt
              .replace(/yyyy/gi, String(d.getUTCFullYear()))
              .replace(/yy/gi, String(d.getUTCFullYear()).slice(-2))
              .replace(/mm/g, pad(d.getUTCMonth() + 1))
              .replace(/m/g, String(d.getUTCMonth() + 1))
              .replace(/dd/gi, pad(d.getUTCDate()))
              .replace(/d/gi, String(d.getUTCDate()))
              .replace(/hh/gi, pad(d.getUTCHours()))
              .replace(/ss/gi, pad(d.getUTCSeconds()));
          }
          const n = num(v);
          if (fmt.includes('%')) {
            const dec = (fmt.split('.')[1] || '').replace(/[^0]/g, '').length;
            return (n * 100).toFixed(dec) + '%';
          }
          const dec = (fmt.split('.')[1] || '').replace(/[^0#]/g, '').length;
          const grouped = fmt.includes(',');
          return grouped
            ? n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
            : n.toFixed(dec);
        }
        // 日付・時刻
        case 'TODAY': {
          const now = new Date();
          return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000 + 25569;
        }
        case 'NOW': return Date.now() / 86400000 + 25569 -
          new Date().getTimezoneOffset() / 1440;
        case 'DATE': return Date.UTC(sNum(0), sNum(1) - 1, sNum(2)) / 86400000 + 25569;
        case 'TIME': return (sNum(0) * 3600 + sNum(1) * 60 + sNum(2)) / 86400;
        case 'YEAR': return serialToDate(dateSerial(single(0))).getUTCFullYear();
        case 'MONTH': return serialToDate(dateSerial(single(0))).getUTCMonth() + 1;
        case 'DAY': return serialToDate(dateSerial(single(0))).getUTCDate();
        case 'HOUR': return serialToDate(dateSerial(single(0))).getUTCHours();
        case 'MINUTE': return serialToDate(dateSerial(single(0))).getUTCMinutes();
        case 'SECOND': return serialToDate(dateSerial(single(0))).getUTCSeconds();
        case 'WEEKDAY': {
          const dow = serialToDate(dateSerial(single(0))).getUTCDay(); // 0=日
          const type = Math.floor(sNum(1, 1));
          if (type === 2) return ((dow + 6) % 7) + 1; // 月=1
          if (type === 3) return (dow + 6) % 7; // 月=0
          return dow + 1; // 日=1
        }
        case 'EDATE': {
          const d = serialToDate(dateSerial(single(0)));
          const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + Math.floor(sNum(1)),
            d.getUTCDate());
          return t / 86400000 + 25569;
        }
        case 'EOMONTH': {
          const d = serialToDate(dateSerial(single(0)));
          const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + Math.floor(sNum(1)) + 1, 0);
          return t / 86400000 + 25569;
        }
        case 'DATEDIF': {
          const a = serialToDate(dateSerial(single(0)));
          const b = serialToDate(dateSerial(single(1)));
          const unit = sText(2, 'D').toUpperCase();
          if (unit === 'D') return Math.floor((b - a) / 86400000);
          let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
            (b.getUTCMonth() - a.getUTCMonth());
          if (b.getUTCDate() < a.getUTCDate()) months--;
          if (unit === 'M') return months;
          if (unit === 'Y') return Math.floor(months / 12);
          throw new Error('datedif');
        }
        default: throw new Error('fn');
      }
    }
    const v = parseComparison();
    skip();
    if (i < src.length) throw new Error('trailing');
    return v;
  }
  // 枠固定（選択セルの上・左を固定）
  let sheetRange = null;
  let sheetRangeAxisHint = null; // 見出しタップ由来の軸（'row'=行を絞る／'col'=列を絞る）
  let sheetRangeEnd = null;   // Shift＋矢印などで動く範囲の端（起点はアクティブセル）
  let sheetClip = null;       // 表内コピー／切り取り元 { text, raw, r1, c1, r2, c2, cut, tabId }
  let sheetLastPointer = (window.matchMedia && window.matchMedia('(pointer: fine)').matches) ? 'mouse' : 'touch';
  function sheetFilters() {
    const tab = getActiveTab();
    return (tab && tab.sheetFilters) || {};
  }
  function sheetFilterOn() {
    const tab = getActiveTab();
    return !!(tab && tab.sheetFilterOn);
  }
  function sheetFreeze() {
    const tab = getActiveTab();
    return (tab && tab.sheetFreeze) || { rows: 0, cols: 0 };
  }
  // フィルタで隠れる行か。枠固定した行と、見出し行（チェック時）は常時表示する
  function sheetRowHidden(r) {
    if (!sheet) return false;
    if (r < sheetFreeze().rows) return false;
    if (sheetRowHiddenBySegments(r)) return true;
    if (!sheetFilterOn()) return false;
    if (r === 0 && sheetHeaderFixed && sheetHeaderFixed.checked) return false;
    return Object.entries(sheetFilters()).some(([c, q]) =>
      q && !String(sheetDisplayValue(r, Number(c))).toLowerCase().includes(String(q).toLowerCase()));
  }
  // 隠れた行に選択が残らないよう、最も近い表示行へ寄せる（下優先）
  function nearestVisibleSheetRow(r) {
    if (!sheet) return r;
    r = Math.max(0, Math.min(sheet.rows.length - 1, r));
    if (!sheetRowHidden(r)) return r;
    for (let d = r + 1; d < sheet.rows.length; d++) if (!sheetRowHidden(d)) return d;
    for (let u = r - 1; u >= 0; u--) if (!sheetRowHidden(u)) return u;
    return r;
  }
  // 矢印キー等の移動。フィルタで隠れた行は飛ばす
  function moveSheetCell(dr, dc) {
    if (!sheet) return;
    let r = sheet.selR + dr;
    while (r >= 0 && r < sheet.rows.length && sheetRowHidden(r)) r += dr > 0 ? 1 : -1;
    if (r < 0 || r >= sheet.rows.length) r = sheet.selR;
    let c = sheet.selC + dc;
    while (c >= 0 && c < sheet.cols && sheetColHidden(c)) c += dc > 0 ? 1 : -1;
    if (c < 0 || c >= sheet.cols) c = sheet.selC;
    selectSheetCell(r, c);
  }
  // 行・列の挿入／削除に合わせてフィルタ列と枠固定をずらす
  // delta=+1 は at の次へ挿入、-1 は at を削除（shiftSheetSizes と同じ約束）
  function shiftSheetMeta(kind, at, delta) {
    const tab = getActiveTab();
    if (!tab) return;
    if (kind === 'col' && tab.sheetFilters) {
      const next = {};
      Object.entries(tab.sheetFilters).forEach(([k, v]) => {
        const i = Number(k);
        if (delta < 0 && i === at) return;
        next[i > at ? i + delta : i] = v;
      });
      tab.sheetFilters = next;
    }
    if (tab.sheetFilterSegments) {
      tab.sheetFilterSegments.forEach((seg) => {
        const shiftIdx = (i) => (delta < 0 && i === at) ? i : (i > at ? i + delta : i);
        if ((kind === 'row' && seg.axis === 'row') || (kind === 'col' && seg.axis === 'col')) {
          seg.header = shiftIdx(seg.header);
        }
        if ((kind === 'col' && seg.axis === 'row') || (kind === 'row' && seg.axis === 'col')) {
          seg.from = shiftIdx(seg.from);
          seg.to = Math.max(seg.from, shiftIdx(seg.to));
          const next = {};
          Object.entries(seg.criteria || {}).forEach(([k, v]) => {
            const i = Number(k);
            if (delta < 0 && i === at) return;
            next[i > at ? i + delta : i] = v;
          });
          seg.criteria = next;
        }
      });
    }
    if (tab.sheetFreeze) {
      const key = kind === 'col' ? 'cols' : 'rows';
      if (delta > 0 && at + 1 < tab.sheetFreeze[key]) tab.sheetFreeze[key]++;
      if (delta < 0 && at < tab.sheetFreeze[key]) tab.sheetFreeze[key] = Math.max(0, tab.sheetFreeze[key] - 1);
    }
  }

  // 範囲フィルタ：範囲ごとに別条件。axis=row は見出し行より下の行を、
  // axis=col は見出し列より右の列を隠す（列フィルタは他ソフトにない形）
  function sheetFilterSegments() {
    const tab = getActiveTab();
    return (tab && tab.sheetFilterSegments) || [];
  }
  function segCriteriaMatch(value, q) {
    if (q && typeof q === 'object' && Array.isArray(q.values)) {
      return q.values.includes(String(value));
    }
    const query = String(q).trim();
    if (!query) return true;
    if (/^(>=|<=|<>|!=|=|>|<)/.test(query)) return matchSheetCriteria(value, query);
    return String(value).toLowerCase().includes(query.toLowerCase());
  }
  function sheetRowHiddenBySegments(r) {
    return sheetFilterSegments().some((seg) => {
      if (seg.axis !== 'row' || r <= seg.header) return false;
      return Object.entries(seg.criteria || {}).some(([c, q]) =>
        q && !segCriteriaMatch(sheetDisplayValue(r, Number(c)), q));
    });
  }
  function sheetColHidden(c) {
    if (!sheet) return false;
    if (c < sheetFreeze().cols) return false;
    return sheetFilterSegments().some((seg) => {
      if (seg.axis !== 'col' || c <= seg.header) return false;
      return Object.entries(seg.criteria || {}).some(([r, q]) =>
        q && !segCriteriaMatch(sheetDisplayValue(Number(r), c), q));
    });
  }
  function nearestVisibleSheetCol(c) {
    if (!sheet) return c;
    c = Math.max(0, Math.min(sheet.cols - 1, c));
    if (!sheetColHidden(c)) return c;
    for (let d = c + 1; d < sheet.cols; d++) if (!sheetColHidden(d)) return d;
    for (let u = c - 1; u >= 0; u--) if (!sheetColHidden(u)) return u;
    return c;
  }
  function parseSegLine(text, axis) {
    const t = String(text).trim();
    if (/^[0-9]+$/.test(t)) return Number(t) - 1;
    if (/^[A-Za-z]+$/.test(t)) {
      let n = 0;
      for (const ch of t.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
      return n - 1;
    }
    return axis === 'row' ? 0 : 0;
  }
  function segSummary(seg) {
    const crit = Object.entries(seg.criteria || {}).filter(([, q]) => q)
      .map(([i, q]) => {
        const name = seg.axis === 'row' ? colName(Number(i)) : (Number(i) + 1) + '行';
        if (q && typeof q === 'object' && Array.isArray(q.values)) {
          const vals = q.values.map((v) => v === '' ? '（空白）' : v);
          return `${name}:${vals.length <= 2 ? vals.join('、') : vals.length + '件'}`;
        }
        return `${name}:${q}`;
      }).join(' ');
    if (seg.axis === 'row') {
      return `${colName(seg.from)}〜${colName(seg.to)}列／見出し${seg.header + 1}行目以下 ${crit}`;
    }
    return `${seg.from + 1}〜${seg.to + 1}行／見出し${colName(seg.header)}列より右 ${crit}`;
  }
  function renderSegList() {
    const panelList = document.getElementById('segPanelList');
    if (panelList) {
      const segs0 = sheetFilterSegments();
      panelList.innerHTML = segs0.length ? '' : '';
      segs0.forEach((seg, idx) => {
        const item = document.createElement('div');
        item.className = 'seg-list-item';
        const span = document.createElement('span');
        span.textContent = segSummary(seg);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sheet-btn';
        btn.textContent = '削除';
        btn.addEventListener('click', () => {
          getActiveTab().sheetFilterSegments.splice(idx, 1);
          renderSheet();
          renderSegList();
          scheduleSave();
        });
        item.append(span, btn);
        panelList.appendChild(item);
      });
    }
    const list = document.getElementById('segList');
    if (!list) return;
    const segs = sheetFilterSegments();
    list.innerHTML = segs.length ? '' : '<div>まだありません</div>';
    segs.forEach((seg, idx) => {
      const item = document.createElement('div');
      item.className = 'seg-list-item';
      const span = document.createElement('span');
      span.textContent = segSummary(seg);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sheet-btn';
      btn.textContent = '削除';
      btn.addEventListener('click', () => {
        const tab = getActiveTab();
        tab.sheetFilterSegments.splice(idx, 1);
        renderSegList();
        renderSheet();
        scheduleSave();
      });
      item.append(span, btn);
      list.appendChild(item);
    });
  }
  function buildSegCriteria() {
    const axis = document.getElementById('segAxis').value;
    const header = Math.max(0, Number(document.getElementById('segHeader').value || 1) - 1);
    let from = parseSegLine(document.getElementById('segFrom').value, axis);
    let to = parseSegLine(document.getElementById('segTo').value, axis);
    if (to < from) [from, to] = [to, from];
    const wrap = document.getElementById('segCriteria');
    wrap.innerHTML = '';
    const limit = axis === 'row' ? sheet.cols : sheet.rows.length;
    to = Math.min(to, limit - 1);
    for (let i = from; i <= to; i++) {
      const label = document.createElement('label');
      const headVal = axis === 'row' ? sheetDisplayValue(header, i) : sheetDisplayValue(i, header);
      const name = axis === 'row' ? `${colName(i)}列（${headVal || '見出しなし'}）` : `${i + 1}行（${headVal || '見出しなし'}）`;
      const span = document.createElement('span');
      span.textContent = name;
      const input = document.createElement('input');
      input.type = 'text';
      input.dataset.segIndex = i;
      input.placeholder = '部分一致 / >=80';
      label.append(span, input);
      wrap.appendChild(label);
    }
    return { axis, header, from, to };
  }
  function openSegFilter() {
    if (!sheet) return;
    document.getElementById('segHeader').value = sheet.selR + 1;
    document.getElementById('segFrom').value = 'A';
    document.getElementById('segTo').value = colName(sheet.cols - 1);
    document.getElementById('segAxis').value = 'row';
    updateSegLabels();
    buildSegCriteria();
    renderSegList();
    document.getElementById('segFilterModal').classList.remove('hidden');
  }
  function updateSegLabels() {
    const axis = document.getElementById('segAxis').value;
    document.getElementById('segHeaderLabel').textContent = axis === 'row' ? '見出し行' : '見出し列（1=A）';
    document.getElementById('segFromLabel').textContent = axis === 'row' ? '開始列（A形式）' : '開始行';
    document.getElementById('segToLabel').textContent = axis === 'row' ? '終了列（A形式）' : '終了行';
  }
  document.getElementById('segAxis').addEventListener('change', () => {
    updateSegLabels();
    if (sheet) {
      const axis = document.getElementById('segAxis').value;
      document.getElementById('segHeader').value = axis === 'row' ? sheet.selR + 1 : sheet.selC + 1;
      document.getElementById('segFrom').value = axis === 'row' ? 'A' : '1';
      document.getElementById('segTo').value = axis === 'row' ? colName(sheet.cols - 1) : String(sheet.rows.length);
      buildSegCriteria();
    }
  });
  document.getElementById('segBuildBtn').addEventListener('click', buildSegCriteria);
  document.getElementById('segCloseBtn').addEventListener('click', () => {
    document.getElementById('segFilterModal').classList.add('hidden');
  });
  document.getElementById('segAddBtn').addEventListener('click', () => {
    const base = buildSegCriteriaKeepValues();
    const criteria = {};
    document.querySelectorAll('#segCriteria input').forEach((input) => {
      if (input.value.trim()) criteria[input.dataset.segIndex] = input.value.trim();
    });
    if (!Object.keys(criteria).length) {
      showToast('条件を1つ以上入れてください');
      return;
    }
    const tab = getActiveTab();
    tab.sheetFilterSegments = tab.sheetFilterSegments || [];
    tab.sheetFilterSegments.push({ ...base, criteria });
    renderSegList();
    renderSheet();
    scheduleSave();
    showToast('範囲フィルタを追加しました');
  });
  function buildSegCriteriaKeepValues() {
    const axis = document.getElementById('segAxis').value;
    const header = Math.max(0, Number(document.getElementById('segHeader').value || 1) - 1);
    let from = parseSegLine(document.getElementById('segFrom').value, axis);
    let to = parseSegLine(document.getElementById('segTo').value, axis);
    if (to < from) [from, to] = [to, from];
    return { axis, header, from, to };
  }

  // フィルタ見出しセルの右下ボタン（行を絞る=▼／列を絞る=▶）
  function sheetFilterButtonsHtml(r, c) {
    const btns = [];
    sheetFilterSegments().forEach((seg, segIdx) => {
      let index = null;
      if (seg.axis === 'row' && r === seg.header && c >= seg.from && c <= seg.to) index = c;
      if (seg.axis === 'col' && c === seg.header && r >= seg.from && r <= seg.to) index = r;
      if (index === null) return;
      const active = !!(seg.criteria && seg.criteria[index]);
      const label = seg.axis === 'row'
        ? `${colName(c)}列のフィルタ`
        : `${r + 1}行のフィルタ`;
      btns.push(`<button type="button" class="sheet-filter-btn${active ? ' active' : ''}" data-seg-idx="${segIdx}" data-seg-index="${index}" title="${label}" aria-label="${label}">${seg.axis === 'row' ? '▼' : '▶'}</button>`);
    });
    if (!btns.length) return { html: '', count: 0 };
    return { html: `<span class="sheet-filter-btns">${btns.join('')}</span>`, count: btns.length };
  }

  // ==========================================
  // 表の仮想化：全行・全列から表示行・列（フィルタ適用後）を求め、
  // スクロール位置の周辺だけをDOMに描く。行数・列数の表示上限はない。
  // ==========================================
  let sheetVirtAnchor = { top: 0, left: 0 };
  let sheetVirtLayout = null;
  function computeSheetLayout() {
    // 全行・全列にフィルタを適用する。条件は先に展開して高速化する
    const freeze = sheetFreeze();
    const segments = sheetFilterSegments();
    const rowSegs = segments.filter((seg) => seg.axis === 'row')
      .map((seg) => ({ header: seg.header,
        criteria: Object.entries(seg.criteria || {}).filter(([, q]) => q) }));
    const colSegs = segments.filter((seg) => seg.axis === 'col')
      .map((seg) => ({ header: seg.header,
        criteria: Object.entries(seg.criteria || {}).filter(([, q]) => q) }));
    const partial = sheetFilterOn()
      ? Object.entries(sheetFilters()).filter(([, q]) => q) : [];
    const headerFixed = sheetHeaderFixed && sheetHeaderFixed.checked;
    const rowHidden = (r) => {
      if (r < freeze.rows) return false;
      for (const seg of rowSegs) {
        if (r <= seg.header) continue;
        for (const [c, q] of seg.criteria) {
          if (!segCriteriaMatch(sheetDisplayValue(r, Number(c)), q)) return true;
        }
      }
      if (partial.length && !(r === 0 && headerFixed)) {
        for (const [c, q] of partial) {
          if (!String(sheetDisplayValue(r, Number(c))).toLowerCase()
            .includes(String(q).toLowerCase())) return true;
        }
      }
      return false;
    };
    const colHidden = (c) => {
      if (c < freeze.cols) return false;
      for (const seg of colSegs) {
        if (c <= seg.header) continue;
        for (const [r, q] of seg.criteria) {
          if (!segCriteriaMatch(sheetDisplayValue(Number(r), c), q)) return true;
        }
      }
      return false;
    };
    const visibleRows = [];
    const rowOffsets = [];
    let y = 0;
    for (let r = 0; r < sheet.rows.length; r++) {
      if (rowHidden(r)) continue;
      visibleRows.push(r);
      rowOffsets.push(y);
      y += sheetRowHeight(r) || SHEET_DEFAULT_ROW_H;
    }
    const visibleCols = [];
    const colOffsets = [];
    let x = 42;
    for (let c = 0; c < sheet.cols; c++) {
      if (colHidden(c)) continue;
      visibleCols.push(c);
      colOffsets.push(x);
      x += sheetColWidth(c);
    }
    return { visibleRows, rowOffsets, totalHeight: y,
      visibleCols, colOffsets, totalWidth: x };
  }
  function virtWindow(offsets, sizes, viewStart, viewEnd) {
    // offsets[i]..offsets[i]+sizes[i] が [viewStart, viewEnd] と重なる範囲
    let lo = 0;
    let hi = offsets.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (offsets[mid] + sizes[mid] < viewStart) lo = mid + 1;
      else hi = mid;
    }
    const start = lo;
    let end = start;
    while (end < offsets.length && offsets[end] < viewEnd) end++;
    return { start, end: Math.max(end, Math.min(start + 1, offsets.length)) };
  }
  function renderSheet() {
    if (!sheet) return;
    // フィルタで選択行が隠れたら、表示行へ寄せてから描く
    sheet.selR = nearestVisibleSheetRow(sheet.selR);
    sheet.selC = nearestVisibleSheetCol(sheet.selC);
    const layout = computeSheetLayout();
    sheetVirtLayout = layout;
    const { visibleRows, rowOffsets, visibleCols, colOffsets } = layout;
    const freeze = sheetFreeze();
    const zoom = parseFloat(sheetTable.style.zoom) || 1;
    const viewTop = sheetScroll.scrollTop / zoom;
    const viewLeft = sheetScroll.scrollLeft / zoom;
    const viewH = sheetScroll.clientHeight / zoom || 600;
    const viewW = sheetScroll.clientWidth / zoom || 400;
    const rowSizes = visibleRows.map((r) => sheetRowHeight(r) || SHEET_DEFAULT_ROW_H);
    const colSizes = visibleCols.map((c) => sheetColWidth(c));
    // スクロール位置が表の推定サイズを超えている場合（大きい表から小さい表へ
    // 切り替えた直後、折返しで実高が推定より大きい行の末尾など）は、
    // ウィンドウ計算用に末尾へ寄せる。寄せないと描画範囲が空になり表が消える
    const effTop = Math.min(viewTop, Math.max(0, layout.totalHeight - viewH));
    const effLeft = Math.min(viewLeft, Math.max(0, layout.totalWidth - viewW));
    const rowWin = virtWindow(rowOffsets, rowSizes, effTop - 900, effTop + viewH + 900);
    const colWin = virtWindow(colOffsets, colSizes, effLeft - 600, effLeft + viewW + 600);
    // 枠固定行・列はウィンドウ外でも常に描く
    const frozenRowIdx = visibleRows
      .map((r, idx) => (r < freeze.rows ? idx : -1)).filter((idx) => idx >= 0);
    const frozenColIdx = visibleCols
      .map((c, idx) => (c < freeze.cols ? idx : -1)).filter((idx) => idx >= 0);
    const winRowIdx = [];
    for (let idx = rowWin.start; idx < rowWin.end; idx++) {
      if (visibleRows[idx] >= freeze.rows) winRowIdx.push(idx);
    }
    const winColIdx = [];
    for (let idx = colWin.start; idx < colWin.end; idx++) {
      if (visibleCols[idx] >= freeze.cols) winColIdx.push(idx);
    }
    const renderColIdx = [...frozenColIdx, ...winColIdx];
    const firstWinCol = winColIdx.length ? winColIdx[0] : visibleCols.length;
    const lastWinCol = winColIdx.length ? winColIdx[winColIdx.length - 1] : -1;
    const frozenColsWidth = frozenColIdx.reduce((sum, idx) => sum + colSizes[idx], 0);
    const leftSpacerW = winColIdx.length
      ? Math.max(0, colOffsets[firstWinCol] - 42 - frozenColsWidth) : 0;
    const rightSpacerW = winColIdx.length
      ? Math.max(0, layout.totalWidth - (colOffsets[lastWinCol] + colSizes[lastWinCol])) : 0;
    const firstWinRow = winRowIdx.length ? winRowIdx[0] : visibleRows.length;
    const lastWinRow = winRowIdx.length ? winRowIdx[winRowIdx.length - 1] : -1;
    const topSpacerH = winRowIdx.length ? rowOffsets[firstWinRow] -
      frozenRowIdx.reduce((sum, idx) => sum + rowSizes[idx], 0) : 0;
    const bottomSpacerH = winRowIdx.length
      ? Math.max(0, layout.totalHeight - (rowOffsets[lastWinRow] + rowSizes[lastWinRow])) : 0;
    const colLeftOf = (c) => {
      const idx = visibleCols.indexOf(c);
      return idx >= 0 ? colOffsets[idx] : 42;
    };
    const headerH = sheetFilterOn() ? 57 : 26;
    const frozenRowTopOf = (r) => headerH + visibleRows
      .filter((vr) => vr < r && vr < freeze.rows)
      .reduce((sum, vr) => sum + (sheetRowHeight(vr) || SHEET_DEFAULT_ROW_H), 0);

    let html = '<colgroup><col style="width:42px" />';
    frozenColIdx.forEach((idx) => {
      html += `<col data-col="${visibleCols[idx]}" style="width:${colSizes[idx]}px" />`;
    });
    if (leftSpacerW > 0) html += `<col style="width:${leftSpacerW}px" />`;
    winColIdx.forEach((idx) => {
      html += `<col data-col="${visibleCols[idx]}" style="width:${colSizes[idx]}px" />`;
    });
    if (rightSpacerW > 0) html += `<col style="width:${rightSpacerW}px" />`;
    html += '</colgroup><thead><tr><th class="sheet-corner"></th>';
    const headCell = (idx) => {
      const c = visibleCols[idx];
      const frozen = c < freeze.cols;
      return `<th data-col="${c}" class="${c === sheet.selC ? 'sheet-head-active' : ''}${sheetRange && c >= sheetRange.c1 && c <= sheetRange.c2 ? ' sheet-head-in-range' : ''}${frozen ? ' sheet-frozen-head' : ''}"${frozen ? ` style="left:${colLeftOf(c)}px"` : ''}>${colName(c)}</th>`;
    };
    frozenColIdx.forEach((idx) => { html += headCell(idx); });
    if (leftSpacerW > 0) html += '<th class="sheet-spacer"></th>';
    winColIdx.forEach((idx) => { html += headCell(idx); });
    if (rightSpacerW > 0) html += '<th class="sheet-spacer"></th>';
    html += '</tr>';
    const filters = sheetFilters();
    const filterOn = sheetFilterOn();
    if (filterOn) {
      html += '<tr class="sheet-filter-row"><th class="sheet-corner"></th>';
      const filterCell = (idx) => {
        const c = visibleCols[idx];
        return `<th><input class="sheet-filter-input" data-filter-col="${c}" value="${escapeHtml(filters[c] || '')}" placeholder="絞込" /></th>`;
      };
      frozenColIdx.forEach((idx) => { html += filterCell(idx); });
      if (leftSpacerW > 0) html += '<th class="sheet-spacer"></th>';
      winColIdx.forEach((idx) => { html += filterCell(idx); });
      if (rightSpacerW > 0) html += '<th class="sheet-spacer"></th>';
      html += '</tr>';
    }
    html += '</thead><tbody>';
    // 動的配列（FILTER等）のスピル表示。ウィンドウ上方から流れ込む分も拾う
    const spillMap = new Map();
    const spillBlocked = new Set();
    const spillRowIdx = [...frozenRowIdx,
      ...visibleRows.map((_, idx) => idx)
        .filter((idx) => idx >= Math.max(0, rowWin.start - 100) && idx < rowWin.end)];
    spillRowIdx.forEach((idx) => {
      const r = visibleRows[idx];
      renderColIdx.forEach((cIdx) => {
        const c = visibleCols[cIdx];
        const raw = sheet.rows[r] && sheet.rows[r][c];
        if (!isSheetFormulaText(raw) ||
            !/\b(FILTER|UNIQUE|SORT|TRANSPOSE|XLOOKUP)\s*\(/i.test(raw)) return;
        let result;
        try {
          result = evalSheetFormula(raw.slice(1),
            new Set([sheet.tabId + ':' + r + ',' + c]));
        } catch (_) { return; }
        if (!result || !result.__array) return;
        const grid = result.__array;
        let blocked = false;
        for (let dr = 0; dr < grid.length && !blocked; dr++) {
          for (let dc = 0; dc < (grid[dr] ? grid[dr].length : 0); dc++) {
            if (dr === 0 && dc === 0) continue;
            const tr = r + dr;
            const tc = c + dc;
            if (tr >= sheet.rows.length || tc >= sheet.cols ||
                String(sheet.rows[tr][tc] ?? '') !== '' || spillMap.has(tr + ',' + tc)) {
              blocked = true;
              break;
            }
          }
        }
        if (blocked) { spillBlocked.add(r + ',' + c); return; }
        grid.forEach((row, dr) => row.forEach((v, dc) => {
          if (dr === 0 && dc === 0) return;
          spillMap.set((r + dr) + ',' + (c + dc), formatSheetNumber(v));
        }));
      });
    });
    const cellHtml = (r, c) => {
      const v = spillBlocked.has(r + ',' + c) ? '#SPILL!'
        : spillMap.has(r + ',' + c) ? spillMap.get(r + ',' + c)
        : sheetDisplayValue(r, c);
      const num = String(v).trim() !== '' && Number.isFinite(Number(String(v).replace(/,/g, '')));
      const frozenCol = c < freeze.cols;
      const frozenRow = r < freeze.rows;
      const fbtn = sheetFilterButtonsHtml(r, c);
      const cls = [
        fbtn.count ? `sheet-filter-head-${fbtn.count}` : '',
        r === sheet.selR && c === sheet.selC ? 'sheet-selected' : '',
        sheetRange && r >= sheetRange.r1 && r <= sheetRange.r2 && c >= sheetRange.c1 && c <= sheetRange.c2 ? 'sheet-in-range' : '',
        sheetRangeEdgeClass(r, c),
        sheetClipEdgeClass(r, c),
        spillMap.has(r + ',' + c) ? 'sheet-spilled' : '',
        frozenCol ? 'sheet-frozen-col' : '',
        frozenRow ? 'sheet-frozen-row' : '',
        frozenCol && c === freeze.cols - 1 ? 'sheet-frozen-edge-r' : '',
        frozenRow && r === freeze.rows - 1 ? 'sheet-frozen-edge-b' : ''
      ].join(' ').trim();
      const style = (frozenCol ? `left:${colLeftOf(c)}px;` : '') +
        (frozenRow ? `top:${frozenRowTopOf(r)}px;` : '');
      return `<td data-r="${r}" data-c="${c}" class="${cls}"${style ? ` style="${style}"` : ''}><span class="sheet-cell${num ? ' sheet-num' : ''}">${escapeHtml(v)}</span>${fbtn.html}</td>`;
    };
    const rowHtml = (idx) => {
      const r = visibleRows[idx];
      const rh = sheetRowHeight(r);
      const frozenRow = r < freeze.rows;
      let out = `<tr class="${idx % 2 ? 'sheet-row-even' : ''}"${rh ? ` style="height:${rh}px"` : ''}><th class="sheet-row-head ${r === sheet.selR ? 'sheet-head-active' : ''}${sheetRange && r >= sheetRange.r1 && r <= sheetRange.r2 ? ' sheet-head-in-range' : ''}${frozenRow ? ' sheet-frozen-head' : ''}" data-row="${r}"${frozenRow ? ` style="top:${frozenRowTopOf(r)}px"` : ''}>${r + 1}</th>`;
      frozenColIdx.forEach((cIdx) => { out += cellHtml(r, visibleCols[cIdx]); });
      if (leftSpacerW > 0) out += '<td class="sheet-spacer"></td>';
      winColIdx.forEach((cIdx) => { out += cellHtml(r, visibleCols[cIdx]); });
      if (rightSpacerW > 0) out += '<td class="sheet-spacer"></td>';
      return out + '</tr>';
    };
    const spacerCols = renderColIdx.length +
      (leftSpacerW > 0 ? 1 : 0) + (rightSpacerW > 0 ? 1 : 0);
    frozenRowIdx.forEach((idx) => { html += rowHtml(idx); });
    if (topSpacerH > 0) {
      html += `<tr class="sheet-spacer-row" style="height:${topSpacerH}px"><th class="sheet-spacer"></th><td class="sheet-spacer" colspan="${spacerCols}"></td></tr>`;
    }
    winRowIdx.forEach((idx) => { html += rowHtml(idx); });
    if (bottomSpacerH > 0) {
      html += `<tr class="sheet-spacer-row" style="height:${bottomSpacerH}px"><th class="sheet-spacer"></th><td class="sheet-spacer" colspan="${spacerCols}"></td></tr>`;
    }
    html += '</tbody>';
    const savedTop = sheetScroll.scrollTop;
    const savedLeft = sheetScroll.scrollLeft;
    sheetTable.innerHTML = html;
    applySheetZoom();
    if (sheetScroll.scrollTop !== savedTop) sheetScroll.scrollTop = savedTop;
    if (sheetScroll.scrollLeft !== savedLeft) sheetScroll.scrollLeft = savedLeft;
    sheetVirtAnchor = { top: sheetScroll.scrollTop, left: sheetScroll.scrollLeft };
    const filtered = visibleRows.length !== sheet.rows.length ||
      visibleCols.length !== sheet.cols;
    sheetInfo.textContent = `${sheet.rows.length}行×${sheet.cols}列${sheet.delim === '\t' ? ' TSV' : ' CSV'}` +
      (filtered ? `（表示 ${visibleRows.length}行×${visibleCols.length}列）` : '');
    const sgb = document.getElementById('sheetSegFilterBtn');
    if (sgb) sgb.classList.toggle('active', sheetFilterSegments().length > 0);
    const flb = document.getElementById('sheetFilterBtn');
    if (flb) flb.classList.toggle('active', filterOn);
    const fb = document.getElementById('sheetFreezeBtn');
    if (fb) fb.classList.toggle('active', freeze.rows > 0 || freeze.cols > 0);
    updateSheetFormulaBar();
    renderAutofillHandle();
  }
  // スクロールでウィンドウがずれたら描き直す（編集中は壊さない）
  let sheetVirtScrollQueued = false;
  sheetScroll.addEventListener('scroll', () => {
    if (!sheet || sheetVirtScrollQueued) return;
    if (Math.abs(sheetScroll.scrollTop - sheetVirtAnchor.top) < 400 &&
        Math.abs(sheetScroll.scrollLeft - sheetVirtAnchor.left) < 300) return;
    sheetVirtScrollQueued = true;
    requestAnimationFrame(() => {
      sheetVirtScrollQueued = false;
      if (!sheet) return;
      if (sheetTable.querySelector('.sheet-cell-input')) return;
      renderSheet();
      if (formulaPick &&
          formulaPick.endR !== undefined) {
        applyFormulaPick(formulaPick.endR, formulaPick.endC);
      }
      if (sheetAutofillDrag) paintAutofillPreview(sheetAutofillDrag.target);
    });
  });
  function updateSheetFormulaBar() {
    if (!sheet) return;
    sheetCellRef.textContent = colName(sheet.selC) + (sheet.selR + 1);
    if (document.activeElement !== sheetFormulaInput) {
      sheetFormulaInput.value = sheet.rows[sheet.selR][sheet.selC] ?? '';
    }
    fitFormulaBar();
  }
  // 数式バーの高さは1行のまま。セル内改行があるときは、カーソルのある行が見えるようにスクロールする
  function fitFormulaBar() {
    const lines = (sheetFormulaInput.value.match(/\n/g) || []).length + 1;
    sheetFormulaInput.classList.toggle('multiline', lines > 1);
    if (lines > 1 && document.activeElement === sheetFormulaInput) {
      const before = sheetFormulaInput.value.slice(0, sheetFormulaInput.selectionStart);
      const line = (before.match(/\n/g) || []).length;
      const lh = parseFloat(getComputedStyle(sheetFormulaInput).lineHeight) || 21;
      sheetFormulaInput.scrollTop = line * lh;
    } else if (document.activeElement !== sheetFormulaInput) {
      sheetFormulaInput.scrollTop = 0;
    }
  }
  // 数式バーで入力中の内容を、確定前でもセルに見せる（Excel と同じ）
  function mirrorFormulaBarToCell() {
    if (!sheet || document.activeElement !== sheetFormulaInput) return;
    const t = sheetFormulaEdit || { r: sheet.selR, c: sheet.selC };
    const td = sheetTable.querySelector(`td[data-r="${t.r}"][data-c="${t.c}"]`);
    if (!td || td.querySelector('.sheet-cell-input')) return;
    const keep = td.querySelector('.sheet-autofill-handle');
    td.textContent = sheetFormulaInput.value;
    if (keep) td.appendChild(keep);
    td.classList.add('sheet-live');
  }
  function clearFormulaBarMirror() {
    if (!sheetTable.querySelector('td.sheet-live')) return;
    renderSheet();
    if (sheet) selectSheetCell(sheet.selR, sheet.selC, false);
  }
  function selectSheetCell(r, c, scroll = true) {
    if (!sheet) return;
    sheet.selR = nearestVisibleSheetRow(r);
    sheet.selC = nearestVisibleSheetCol(c);
    sheetTable.querySelectorAll('.sheet-selected').forEach((el) => el.classList.remove('sheet-selected'));
    sheetTable.querySelectorAll('.sheet-head-active').forEach((el) => el.classList.remove('sheet-head-active'));
    let td = sheetTable.querySelector(`td[data-r="${sheet.selR}"][data-c="${sheet.selC}"]`);
    if (!td && scroll && sheetVirtLayout) {
      const layout = sheetVirtLayout;
      const rIdx = layout.visibleRows.indexOf(sheet.selR);
      const cIdx = layout.visibleCols.indexOf(sheet.selC);
      const zoom = parseFloat(sheetTable.style.zoom) || 1;
      if (rIdx >= 0) {
        sheetScroll.scrollTop = Math.max(0,
          (layout.rowOffsets[rIdx] - sheetScroll.clientHeight / zoom / 2) * zoom);
      }
      if (cIdx >= 0) {
        sheetScroll.scrollLeft = Math.max(0,
          (layout.colOffsets[cIdx] - sheetScroll.clientWidth / zoom / 2) * zoom);
      }
      renderSheet();
      td = sheetTable.querySelector(`td[data-r="${sheet.selR}"][data-c="${sheet.selC}"]`);
    }
    if (td) {
      td.classList.add('sheet-selected');
      if (scroll) td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const colHead = sheetTable.querySelector(`thead th[data-col="${sheet.selC}"]`);
    if (colHead) colHead.classList.add('sheet-head-active');
    const rowHead = sheetTable.querySelector(`th[data-row="${sheet.selR}"]`);
    if (rowHead) rowHead.classList.add('sheet-head-active');
    updateSheetFormulaBar();
    updateStatusBar();
    renderAutofillHandle();
    if (document.activeElement === sheetKeySink) positionSheetKeySink();
  }
  // 表の変更をテキストへ反映（undoスナップショットは変更前に取ること）
  function commitSheetToText() {
    if (!sheet) return;
    const text = serializeDelimited(sheet.rows, sheet.delim, sheet.trailingNewline);
    editor.value = text;
    const tab = getActiveTab();
    if (tab) tab.content = text;
    renderTabs();
    updateStatusBar();
    scheduleSave();
  }
  function setSheetCell(r, c, value) {
    if (typeof value === 'string' && /^\+(?=[A-Za-z($])/.test(value)) {
      value = '=' + value.slice(1); // Excel同様 +SUM(...) は =SUM(...) として確定
    }
    if (!sheet || sheet.rows[r][c] === value) return false;
    pushUndoSnapshot(true);
    clearSheetClip();
    sheet.rows[r][c] = value;
    commitSheetToText();
    if (macroRec.on) recordSheetWrite(r, c, r, c);
    return true;
  }
  let sheetWrap = localStorage.getItem('jota_pwa_sheet_wrap') !== '0';
  function applySheetWrap() {
    document.body.classList.toggle('sheet-nowrap', !sheetWrap);
    if (sheetWrapBtn) sheetWrapBtn.classList.toggle('active', sheetWrap);
  }
  applySheetWrap();
  let pendingSheetTap = null; // 編集中に別セルをタップした場合の移動先
  // 関数入力中かどうかはフォーカスではなくこの状態で判定する。
  // 実機ではセル内→数式バーへのプログラム的フォーカス移行が効かず、
  // activeElement 判定だとセルタップがセル入力に吸われてしまうため。
  let sheetFormulaEdit = null; // { r, c } 関数を編集中のセル
  let suppressSheetFormulaChange = false;
  function updateFormulaEditButtons() {
    const ok = document.getElementById('sheetFormulaOk');
    const cancel = document.getElementById('sheetFormulaCancel');
    if (ok) ok.classList.toggle('hidden', !sheetFormulaEdit);
    if (cancel) cancel.classList.toggle('hidden', !sheetFormulaEdit);
  }
  function setSheetFormulaEdit(on) {
    sheetFormulaEdit = on && sheet ? { r: sheet.selR, c: sheet.selC } : null;
    updateFormulaEditButtons();
    updateFormulaPickMode();
    renderAutofillHandle();
  }
  // ==========================================
  // オートフィル：選択セル／範囲の右下ハンドルをドラッグして
  // 連番（数字・文字列中の数字・曜日・日付）と関数の相対参照コピーを行う
  // ==========================================
  let sheetAutofillDrag = null;
  function renderAutofillHandle() {
    sheetTable.querySelectorAll('.sheet-autofill-handle').forEach((el) => el.remove());
    if (!sheet || sheetFormulaEdit) return;
    if (sheetTable.querySelector('.sheet-cell-input')) return;
    const r = sheetRange ? sheetRange.r2 : sheet.selR;
    const c = sheetRange ? sheetRange.c2 : sheet.selC;
    const td = sheetTable.querySelector(`td[data-r="${r}"][data-c="${c}"]`);
    if (!td) return;
    const handle = document.createElement('span');
    handle.className = 'sheet-autofill-handle';
    handle.title = 'ドラッグでオートフィル（連番・関数コピー）';
    td.appendChild(handle);
  }
  function shiftFormulaRefs(raw, dr, dc) {
    // 文字列リテラル内は触らず、相対参照だけをずらす（$付きは固定）
    let out = '';
    let i = 0;
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === "'") {
        // 'タブ名'! の中は参照としてずらさない
        let j = i + 1;
        while (j < raw.length) {
          if (raw[j] === "'") {
            if (raw[j + 1] === "'") { j += 2; continue; }
            j++;
            break;
          }
          j++;
        }
        out += raw.slice(i, j);
        i = j;
        continue;
      }
      if (ch === '"') {
        let j = i + 1;
        while (j < raw.length) {
          if (raw[j] === '"') {
            if (raw[j + 1] === '"') { j += 2; continue; }
            j++;
            break;
          }
          j++;
        }
        out += raw.slice(i, j);
        i = j;
        continue;
      }
      const m = raw.slice(i).match(/^(\$?)([A-Za-z]+)(\$?)([0-9]+)/);
      const prev = i > 0 ? raw[i - 1] : '';
      if (m && !/[A-Za-z0-9_.]/.test(prev) && raw[i + m[0].length] !== '(') {
        let col = 0;
        for (const cch of m[2].toUpperCase()) col = col * 26 + (cch.charCodeAt(0) - 64);
        col -= 1;
        let row = Number(m[4]) - 1;
        if (!m[1]) col += dc;
        if (!m[3]) row += dr;
        out += (col < 0 || row < 0) ? '#REF!' : m[1] + colName(col) + m[3] + (row + 1);
        i += m[0].length;
        continue;
      }
      out += ch;
      i++;
    }
    return out;
  }
  const AUTOFILL_WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日'];
  function autofillSeqValue(seq, pos) {
    // seq: フィル方向に並んだ元セルの値。pos: 元範囲先頭からの位置（範囲外も可）
    const len = seq.length;
    const pattern = seq[((pos % len) + len) % len];
    const numRe = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;
    if (seq.every((v) => numRe.test(String(v).trim()))) {
      const nums = seq.map((v) => Number(v));
      const diff = len >= 2 ? nums[len - 1] - nums[len - 2] : 1;
      return formatSheetNumber(nums[0] + diff * pos);
    }
    // 曜日（月／月曜日）
    const wd = seq.map((v) => {
      const m = String(v).trim().match(/^([月火水木金土日])(曜日)?$/);
      return m ? { idx: AUTOFILL_WEEKDAYS.indexOf(m[1]), suffix: m[2] || '' } : null;
    });
    if (wd.every(Boolean) && wd.every((w) => w.suffix === wd[0].suffix)) {
      let diff = 1;
      if (len >= 2) {
        diff = ((wd[len - 1].idx - wd[len - 2].idx) % 7 + 7) % 7;
        if (diff === 0) diff = 7;
        if (diff > 3) diff -= 7;
      }
      const idx = ((wd[0].idx + diff * pos) % 7 + 7) % 7;
      return AUTOFILL_WEEKDAYS[idx] + wd[0].suffix;
    }
    // 日付 YYYY/MM/DD・YYYY-MM-DD
    const dates = seq.map((v) => {
      const m = String(v).trim().match(/^([0-9]{4})([/-])([0-9]{1,2})\2([0-9]{1,2})$/);
      return m ? { t: Date.UTC(+m[1], +m[3] - 1, +m[4]), sep: m[2] } : null;
    });
    if (dates.every(Boolean)) {
      const day = 86400000;
      const diff = len >= 2 ? Math.round((dates[len - 1].t - dates[len - 2].t) / day) : 1;
      const d = new Date(dates[0].t + diff * pos * day);
      const sep = dates[0].sep;
      return d.getUTCFullYear() + sep +
        String(d.getUTCMonth() + 1).padStart(2, '0') + sep +
        String(d.getUTCDate()).padStart(2, '0');
    }
    // 文字列中の最後の数字を増減（第1回→第2回、A01→A02、1組→2組）
    const parts = seq.map((v) => {
      const m = String(v).match(/^(.*?)(\d+)(\D*)$/);
      return m ? { pre: m[1], num: Number(m[2]), width: m[2].length, post: m[3] } : null;
    });
    if (parts.every(Boolean) &&
        parts.every((p) => p.pre === parts[0].pre && p.post === parts[0].post)) {
      const diff = len >= 2 ? parts[len - 1].num - parts[len - 2].num : 1;
      const n = parts[0].num + diff * pos;
      const numText = n < 0 ? String(n)
        : String(n).padStart(parts[0].width, '0');
      return parts[0].pre + numText + parts[0].post;
    }
    return pattern;
  }
  function ensureSheetSize(rows, cols) {
    while (sheet.rows.length < rows) sheet.rows.push(new Array(sheet.cols).fill(''));
    if (cols > sheet.cols) {
      sheet.rows.forEach((row) => { while (row.length < cols) row.push(''); });
      sheet.cols = cols;
    }
  }
  function applyAutofill(origin, target) {
    // target: {r1,c1,r2,c2} 埋める範囲（元範囲は含まない）
    if (!sheet || !target) return;
    ensureSheetSize(target.r2 + 1, target.c2 + 1);
    const vertical = target.c1 >= origin.c1 && target.c2 <= origin.c2 &&
      (target.r2 < origin.r1 || target.r1 > origin.r2);
    let changed = false;
    const writes = [];
    for (let r = target.r1; r <= target.r2; r++) {
      for (let c = target.c1; c <= target.c2; c++) {
        let value;
        if (vertical) {
          const seq = [];
          for (let or = origin.r1; or <= origin.r2; or++) seq.push(sheet.rows[or][c] ?? '');
          const srcR = origin.r1 + (((r - origin.r1) % seq.length) + seq.length) % seq.length;
          const src = sheet.rows[srcR][c] ?? '';
          value = isSheetFormulaText(src)
            ? shiftFormulaRefs(src, r - srcR, 0)
            : autofillSeqValue(seq, r - origin.r1);
        } else {
          const seq = [];
          for (let oc = origin.c1; oc <= origin.c2; oc++) seq.push(sheet.rows[r][oc] ?? '');
          const srcC = origin.c1 + (((c - origin.c1) % seq.length) + seq.length) % seq.length;
          const src = sheet.rows[r][srcC] ?? '';
          value = isSheetFormulaText(src)
            ? shiftFormulaRefs(src, 0, c - srcC)
            : autofillSeqValue(seq, c - origin.c1);
        }
        if (sheet.rows[r][c] !== value) {
          writes.push([r, c, value]);
          changed = true;
        }
      }
    }
    if (!changed) { renderSheet(); return; }
    pushUndoSnapshot(true);
    writes.forEach(([r, c, v]) => { sheet.rows[r][c] = v; });
    if (macroRec.on) recordSheetWrite(target.r1, target.c1, target.r2, target.c2);
    commitSheetToText();
    renderSheet();
    const combined = {
      r1: Math.min(origin.r1, target.r1), c1: Math.min(origin.c1, target.c1),
      r2: Math.max(origin.r2, target.r2), c2: Math.max(origin.c2, target.c2)
    };
    selectSheetCell(combined.r1, combined.c1, false);
    setSheetRange(combined.r1, combined.c1, combined.r2, combined.c2);
    showToast('オートフィルしました');
  }
  function autofillTargetFor(origin, r, c) {
    const down = r - origin.r2;
    const up = origin.r1 - r;
    const right = c - origin.c2;
    const left = origin.c1 - c;
    const max = Math.max(down, up, right, left);
    if (max <= 0) return null;
    if (max === down) return { r1: origin.r2 + 1, c1: origin.c1, r2: r, c2: origin.c2 };
    if (max === up) return { r1: r, c1: origin.c1, r2: origin.r1 - 1, c2: origin.c2 };
    if (max === right) return { r1: origin.r1, c1: origin.c2 + 1, r2: origin.r2, c2: c };
    return { r1: origin.r1, c1: c, r2: origin.r2, c2: origin.c1 - 1 };
  }
  function paintAutofillPreview(target) {
    sheetTable.querySelectorAll('td.sheet-autofill-target')
      .forEach((el) => el.classList.remove('sheet-autofill-target'));
    if (!target) return;
    sheetTable.querySelectorAll('td[data-r]').forEach((td) => {
      const r = Number(td.dataset.r);
      const c = Number(td.dataset.c);
      if (r >= target.r1 && r <= target.r2 && c >= target.c1 && c <= target.c2) {
        td.classList.add('sheet-autofill-target');
      }
    });
  }
  tableView.addEventListener('pointerdown', (e) => {
    if (!sheet || sheetFormulaEdit) return;
    if (!e.target.closest || !e.target.closest('.sheet-autofill-handle')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const origin = sheetRange
      ? { ...sheetRange }
      : { r1: sheet.selR, c1: sheet.selC, r2: sheet.selR, c2: sheet.selC };
    sheetAutofillDrag = { origin, target: null, x: e.clientX, y: e.clientY, timer: null };
    document.body.classList.add('sheet-autofilling');
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!sheetAutofillDrag) return;
    sheetAutofillDrag.x = e.clientX;
    sheetAutofillDrag.y = e.clientY;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const td = el && el.closest ? el.closest('td[data-r]') : null;
    if (td) {
      sheetAutofillDrag.target = autofillTargetFor(
        sheetAutofillDrag.origin, Number(td.dataset.r), Number(td.dataset.c));
      paintAutofillPreview(sheetAutofillDrag.target);
    }
    // 表の端では自動スクロールして範囲を伸ばせるようにする
    const rect = sheetScroll.getBoundingClientRect();
    const nearEdge = e.clientY > rect.bottom - 36 || e.clientY < rect.top + 36 ||
      e.clientX > rect.right - 36 || e.clientX < rect.left + 36;
    if (nearEdge && !sheetAutofillDrag.timer) {
      sheetAutofillDrag.timer = setInterval(() => {
        if (!sheetAutofillDrag) return;
        const r2 = sheetScroll.getBoundingClientRect();
        if (sheetAutofillDrag.y > r2.bottom - 36) sheetScroll.scrollTop += 28;
        if (sheetAutofillDrag.y < r2.top + 36) sheetScroll.scrollTop -= 28;
        if (sheetAutofillDrag.x > r2.right - 36) sheetScroll.scrollLeft += 28;
        if (sheetAutofillDrag.x < r2.left + 36) sheetScroll.scrollLeft -= 28;
        const el2 = document.elementFromPoint(sheetAutofillDrag.x, sheetAutofillDrag.y);
        const td2 = el2 && el2.closest ? el2.closest('td[data-r]') : null;
        if (td2) {
          sheetAutofillDrag.target = autofillTargetFor(
            sheetAutofillDrag.origin, Number(td2.dataset.r), Number(td2.dataset.c));
          paintAutofillPreview(sheetAutofillDrag.target);
        }
      }, 50);
    } else if (!nearEdge && sheetAutofillDrag.timer) {
      clearInterval(sheetAutofillDrag.timer);
      sheetAutofillDrag.timer = null;
    }
  });
  function endAutofillDrag(commit) {
    if (!sheetAutofillDrag) return;
    const { origin, target, timer } = sheetAutofillDrag;
    if (timer) clearInterval(timer);
    sheetAutofillDrag = null;
    document.body.classList.remove('sheet-autofilling');
    paintAutofillPreview(null);
    suppressSheetClickUntil = Date.now() + 350;
    if (commit && target) applyAutofill(origin, target);
    else renderAutofillHandle();
  }
  window.addEventListener('pointerup', () => endAutofillDrag(true));
  window.addEventListener('pointercancel', () => endAutofillDrag(false));

  // 関数入力はセル内では受け付けず、数式バーでのみ入力する。
  // セル側は選択・参照範囲指定専用にするための移行先。
  function focusFormulaBarForEdit(value, caret) {
    setSheetFormulaEdit(true);
    sheetFormulaInput.value = value;
    sheetFormulaInput.focus({ preventScroll: true });
    const pos = caret === undefined || caret === null ? value.length : caret;
    sheetFormulaInput.setSelectionRange(pos, pos);
    updateFormulaPickMode();
  }
  function startSheetCellEdit(initialValue) {
    if (!sheet) return;
    const td = sheetTable.querySelector(`td[data-r="${sheet.selR}"][data-c="${sheet.selC}"]`);
    if (!td || td.querySelector('.sheet-cell-input')) return;
    const current = sheet.rows[sheet.selR][sheet.selC] ?? '';
    const startValue = initialValue !== undefined ? initialValue : current;
    if (isFormulaEditValue(startValue)) {
      focusFormulaBarForEdit(startValue);
      return;
    }
    td.innerHTML = '';
    const input = document.createElement('textarea');
    input.className = 'sheet-cell-input';
    input.autocomplete = 'off';
    input.setAttribute('autocapitalize', 'off');
    input.spellcheck = false;
    input.value = initialValue !== undefined ? initialValue : current;
    input.wrap = sheetWrap ? 'soft' : 'off';
    const fitRows = () => {
      input.style.height = 'auto';
      input.style.height = Math.max(38, input.scrollHeight) + 'px';
    };
    fitRows();
    td.appendChild(input);
    fitRows();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    // Excelの「入力モード」（文字を打って開始：矢印で確定して移動）と
    // 「編集モード」（F2／ダブルクリック：矢印はカーソル移動）。F2で切り替え
    let enterMode = initialValue !== undefined;
    let done = false;
    let transferringToFormulaBar = false;
    const finish = (commit, move, refocus) => {
      if (done) return;
      done = true;
      if (transferringToFormulaBar) {
        // 数式バーへ移るだけなので、途中式をセルへ確定しない
        renderSheet();
        selectSheetCell(sheet.selR, sheet.selC, false);
        return;
      }
      const beforeR = sheet.selR;
      if (commit) setSheetCell(sheet.selR, sheet.selC, input.value);
      renderSheet();
      if (pendingSheetTap) {
        const target = pendingSheetTap;
        pendingSheetTap = null;
        clearSheetRange();
        selectSheetCell(target.r, target.c, false);
        // タッチ操作では、そのままタップしたセルの編集に入る（確定で表が描き直され、続く click が届かないため）
        if (sheetUxMode() === 'touch' && !sheetRangeMode) { startSheetCellEdit(); return; }
        if (refocus !== false) focusSheetGrid();
        return;
      }
      // 編集で自行がフィルタから外れて選択が寄った場合は、その行が移動先を兼ねる
      if (move && sheet.selR !== beforeR && Math.sign(sheet.selR - beforeR) === Math.sign(move[0])) {
        selectSheetCell(sheet.selR, sheet.selC + move[1]);
      } else if (move && move[2] === 'step') { clearSheetRange(); moveSheetCell(move[0], move[1]); }
      else if (move) advanceSheetActive(move[0], move[1]);
      else selectSheetCell(sheet.selR, sheet.selC, false);
      if (refocus) focusSheetGrid();
    };
    input.addEventListener('input', () => {
      fitRows();
      sheetFormulaInput.value = input.value;
      // = / + で関数入力になった瞬間に数式バーへ移し、セル内入力を封じる
      if (isFormulaEditValue(input.value)) {
        const value = input.value;
        const caret = input.selectionStart;
        transferringToFormulaBar = true;
        input.blur();
        focusFormulaBarForEdit(value, caret);
      }
    });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return; // 変換中のEnter等はIMEに任せる
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Enter' && e.altKey) {
        // Alt+Enter：セル内改行（Excel）
        e.preventDefault();
        const st = input.selectionStart, en = input.selectionEnd;
        input.value = input.value.slice(0, st) + '\n' + input.value.slice(en);
        input.setSelectionRange(st + 1, st + 1);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (e.key === 'Enter' && mod) {
        // Ctrl+Enter：選択範囲すべてに入力して確定（移動しない）
        e.preventDefault();
        const v = input.value, fr = sheet.selR, fc = sheet.selC;
        if (sheetRangeIsMulti()) { finish(false, null, true); fillSheetRangeWith(v, fr, fc); }
        else finish(true, null, true);
      } else if (e.key === 'Enter') { e.preventDefault(); finish(true, [e.shiftKey ? -1 : 1, 0], true); }
      else if (e.key === 'Tab') { e.preventDefault(); finish(true, [0, e.shiftKey ? -1 : 1], true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false, null, true); }
      else if (e.key === 'F2') { e.preventDefault(); enterMode = !enterMode; }
      else if (enterMode && !mod && !e.altKey && !e.shiftKey && !input.value.includes('\n')) {
        const arrows = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
        if (arrows[e.key]) { e.preventDefault(); finish(true, [...arrows[e.key], 'step'], true); }
      }
    });
    input.addEventListener('blur', () => finish(true));
  }
  // セル内改行ボタン：編集中セル／数式バーのカーソル位置へ改行を挿入
  function insertSheetNewline() {
    if (!sheet) return;
    const active = document.activeElement;
    const target = (active && (active.classList.contains('sheet-cell-input') || active === sheetFormulaInput))
      ? active : null;
    if (!target) {
      const current = sheet.rows[sheet.selR][sheet.selC] ?? '';
      startSheetCellEdit(current + '\n');
      return;
    }
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? start;
    target.value = target.value.slice(0, start) + '\n' + target.value.slice(end);
    target.setSelectionRange(start + 1, start + 1);
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.focus();
  }
  function sheetStructuralChange(mutator) {
    if (!sheet) return;
    pushUndoSnapshot(true);
    mutator();
    sheet.cols = padSheetGrid(sheet.rows);
    commitSheetToText();
    renderSheet();
    selectSheetCell(sheet.selR, sheet.selC, false);
  }
  function handleSheetAction(action) {
    if (!sheet) return;
    const { selR, selC } = sheet;
    switch (action) {
      case 'formulaCommit': commitFormulaEdit(true); break;
      case 'formulaCancel': cancelFormulaEdit(); break;
      case 'xlsx': exportSheetXlsx(); break;
      case 'macro': openMacroModal(); break;
      case 'uxMode': cycleSheetUx(); break;
      case 'record': if (macroRec.on) stopMacroRecording(); else startMacroRecording(); break;
      case 'textView': setTableView(false); break;
      case 'rangeMode': {
        sheetRangeMode = !sheetRangeMode;
        document.body.classList.toggle('sheet-range-mode', sheetRangeMode);
        document.getElementById('sheetRangeBtn').classList.toggle('active', sheetRangeMode);
        showToast(sheetRangeMode ? 'ドラッグで範囲を選択してください' : '範囲選択を終了しました');
        break;
      }
      case 'segFilter':
        if (sheetRange) toggleSegFilterForRange();
        else if (!toggleSegFilterForCell()) {
          sheetRangeMode = true;
          document.body.classList.add('sheet-range-mode');
          document.getElementById('sheetRangeBtn').classList.add('active');
          showToast('ドラッグで範囲を選ぶか、列・行の見出しをタップしてください');
        }
        break;
      case 'filter': {
        const tab = getActiveTab();
        tab.sheetFilterOn = !tab.sheetFilterOn;
        if (!tab.sheetFilterOn) tab.sheetFilters = {};
        renderSheet();
        scheduleSave();
        break;
      }
      case 'freeze': {
        const tab = getActiveTab();
        const cur = sheetFreeze();
        if (cur.rows > 0 || cur.cols > 0) {
          tab.sheetFreeze = { rows: 0, cols: 0 };
          showToast('枠固定を解除しました');
        } else if (selR === 0 && selC === 0) {
          showToast('固定したい行・列の下／右のセルを選んでから押してください');
          break;
        } else {
          tab.sheetFreeze = { rows: selR, cols: selC };
          showToast(`${selR}行・${selC}列を固定しました`);
        }
        renderSheet();
        selectSheetCell(selR, selC, false);
        scheduleSave();
        break;
      }
      case 'wrapToggle':
        sheetWrap = !sheetWrap;
        localStorage.setItem('jota_pwa_sheet_wrap', sheetWrap ? '1' : '0');
        applySheetWrap();
        renderSheet();
        selectSheetCell(sheet.selR, sheet.selC, false);
        break;
      case 'colNarrow': case 'colWide':
        setSheetColWidth(selC, sheetColWidth(selC) + (action === 'colWide' ? 24 : -24));
        renderSheet(); selectSheetCell(selR, selC, false); scheduleSave();
        break;
      case 'rowShort': case 'rowTall':
        setSheetRowHeight(selR, (sheetRowHeight(selR) || SHEET_DEFAULT_ROW_H) + (action === 'rowTall' ? 16 : -16));
        renderSheet(); selectSheetCell(selR, selC, false); scheduleSave();
        break;
      case 'addRow':
        recordSheetAction('addRow', { r: selR });
        shiftSheetSizes('row', selR, 1); shiftSheetMeta('row', selR, 1);
        sheetStructuralChange(() => sheet.rows.splice(selR + 1, 0, Array(sheet.cols).fill('')));
        selectSheetCell(selR + 1, selC);
        break;
      case 'addCol':
        recordSheetAction('addCol', { c: selC });
        shiftSheetSizes('col', selC, 1); shiftSheetMeta('col', selC, 1);
        sheetStructuralChange(() => sheet.rows.forEach((r) => r.splice(selC + 1, 0, '')));
        selectSheetCell(selR, selC + 1);
        break;
      case 'delRow':
        if (sheet.rows.length <= 1) { showToast('最後の1行は削除できません'); break; }
        recordSheetAction('delRow', { r: selR });
        shiftSheetSizes('row', selR, -1); shiftSheetMeta('row', selR, -1);
        sheetStructuralChange(() => sheet.rows.splice(selR, 1));
        break;
      case 'delCol':
        if (sheet.cols <= 1) { showToast('最後の1列は削除できません'); break; }
        recordSheetAction('delCol', { c: selC });
        shiftSheetSizes('col', selC, -1); shiftSheetMeta('col', selC, -1);
        sheetStructuralChange(() => sheet.rows.forEach((r) => r.splice(selC, 1)));
        break;
      case 'sortAsc': case 'sortDesc': {
        const dir = action === 'sortAsc' ? 1 : -1;
        const head = sheetHeaderFixed.checked && sheet.rows.length > 1 ? 1 : 0;
        recordSheetAction('sort', { c: selC, desc: dir < 0, header: !!head });
        sheetStructuralChange(() => {
          // 用意しただけの空き行は並べ替え対象にしない（降順で先頭に来てしまう）
          let lastData = sheet.rows.length - 1;
          while (lastData > head && sheet.rows[lastData].every((c) => c === '')) lastData--;
          const body = sheet.rows.slice(head, lastData + 1);
          body.sort((a, b) => {
            const va = sheetDisplayValue(sheet.rows.indexOf(a), selC), vb = sheetDisplayValue(sheet.rows.indexOf(b), selC);
            const na = Number(va.replace(/,/g, '')), nb = Number(vb.replace(/,/g, ''));
            const cmp = va.trim() !== '' && vb.trim() !== '' && Number.isFinite(na) && Number.isFinite(nb)
              ? na - nb
              : va.localeCompare(vb, 'ja', { numeric: true });
            return cmp * dir;
          });
          sheet.rows = sheet.rows.slice(0, head).concat(body,
            sheet.rows.slice(lastData + 1));
        });
        showToast(`${colName(selC)}列で${dir > 0 ? '昇順' : '降順'}に並べ替えました${head ? '（見出し行固定）' : ''}`);
        break;
      }
    }
  }
  // 関数入力中のセル参照ピック（最優先）：
  // 関数を編集中は、セルへのタップ／ドラッグをセル編集や画面スクロールより優先して
  // 参照（範囲）指定に使う。タップしたセルが起点（太枠）になり、ドラッグで範囲が伸び、
  // 範囲右下のフィルハンドルを後からドラッグして伸縮もできる。
  let formulaPick = null;
  let formulaPickApplying = false;
  let formulaPickScrollTimer = null;
  function formulaEditingInput() {
    const active = document.activeElement;
    if (active && active.classList && active.classList.contains('sheet-cell-input')) return active;
    if (active === sheetFormulaInput) return active;
    // フォーカスが外れていても関数入力中なら数式バーが入力先
    if (sheetFormulaEdit) return sheetFormulaInput;
    return null;
  }
  function isFormulaEditValue(value) {
    return typeof value === 'string' &&
      (value.startsWith('=') || value === '+' || /^\+(?=[A-Za-z($0-9])/.test(value));
  }
  function updateFormulaPickMode() {
    const input = formulaEditingInput();
    document.body.classList.toggle('sheet-formula-picking',
      !!sheetFormulaEdit || !!(input && isFormulaEditValue(input.value)));
    renderFormulaHint();
  }
  function clearFormulaPickVisuals() {
    sheetTable.querySelectorAll('.sheet-picked, .sheet-pick-origin')
      .forEach((el) => el.classList.remove('sheet-picked', 'sheet-pick-origin'));
    sheetTable.querySelectorAll('.sheet-pick-handle').forEach((el) => el.remove());
  }
  function endFormulaPick() {
    formulaPick = null;
    if (formulaPickScrollTimer) {
      clearInterval(formulaPickScrollTimer);
      formulaPickScrollTimer = null;
    }
    clearFormulaPickVisuals();
    updateFormulaPickMode();
  }
  // ==========================================
  // 関数入力ガイド：関数名の候補・引数の説明・書き方の例を数式バーの下に出す。
  // 関数の編集中だけ表のツールバーと入れ替わりで表示する（セルを隠さない・高さは一定）。
  // SHEET_FN_HELP: 名前: [引数（? は省略可）, 末尾の何個が繰り返しか, 説明, 例]
  // ==========================================
  const SHEET_FN_HELP = {
    SUM: ['数値・範囲1,数値・範囲2?', 1, '合計', '=SUM(B2:B6)'],
    AVERAGE: ['数値・範囲1,数値・範囲2?', 1, '平均', '=AVERAGE(B2:B6)'],
    COUNT: ['範囲1,範囲2?', 1, '数値が入ったセルの個数', '=COUNT(B2:B6)'],
    COUNTA: ['範囲1,範囲2?', 1, '空でないセルの個数', '=COUNTA(A2:A6)'],
    COUNTBLANK: ['範囲', 0, '空のセルの個数', '=COUNTBLANK(A2:A6)'],
    MAX: ['数値・範囲1,数値・範囲2?', 1, '最大値', '=MAX(B2:B6)'],
    MIN: ['数値・範囲1,数値・範囲2?', 1, '最小値', '=MIN(B2:B6)'],
    MEDIAN: ['数値・範囲1,数値・範囲2?', 1, '中央値', '=MEDIAN(B2:B6)'],
    MODE: ['数値・範囲1,数値・範囲2?', 1, '最頻値', '=MODE(B2:B6)'],
    LARGE: ['範囲,順位', 0, '大きい方から何番目かの値', '=LARGE(B2:B6,2)'],
    SMALL: ['範囲,順位', 0, '小さい方から何番目かの値', '=SMALL(B2:B6,2)'],
    RANK: ['数値,範囲,順序?', 0, '順位', '=RANK(B2,B2:B6,0)'],
    STDEV: ['数値・範囲1,数値・範囲2?', 1, '標準偏差（標本）', '=STDEV(B2:B6)'],
    STDEVP: ['数値・範囲1,数値・範囲2?', 1, '標準偏差（母集団）', '=STDEVP(B2:B6)'],
    VAR: ['数値・範囲1,数値・範囲2?', 1, '分散（標本）', '=VAR(B2:B6)'],
    VARP: ['数値・範囲1,数値・範囲2?', 1, '分散（母集団）', '=VARP(B2:B6)'],
    SUMPRODUCT: ['範囲1,範囲2?', 1, '同じ位置どうしを掛けて合計', '=SUMPRODUCT(B2:B6,C2:C6)'],
    IF: ['論理式,真の場合,偽の場合?', 0, '条件で値を分ける', '=IF(B2>=60,"合格","不合格")'],
    IFS: ['論理式1,値1,論理式2?,値2?', 2, '複数の条件を上から順に判定', '=IFS(B2>=80,"A",B2>=60,"B",TRUE,"C")'],
    AND: ['論理式1,論理式2?', 1, 'すべての条件が成立すれば真', '=IF(AND(B2>=60,C2>=60),"合格","不合格")'],
    OR: ['論理式1,論理式2?', 1, 'どれかの条件が成立すれば真', '=IF(OR(B2>=60,C2>=60),"合格","不合格")'],
    NOT: ['論理式', 0, '条件の真偽を逆にする', '=IF(NOT(A2=""),"入力済","未入力")'],
    IFERROR: ['値,エラーの場合', 0, 'エラーのときだけ別の値を出す', '=IFERROR(B2/D2,"-")'],
    IFNA: ['値,エラーの場合', 0, '見つからないときだけ別の値を出す', '=IFNA(VLOOKUP("なし",A2:B6,2,FALSE),"-")'],
    CHOOSE: ['番号,値1,値2?', 1, '番号の位置にある値', '=CHOOSE(2,"春","夏","秋")'],
    COUNTIF: ['条件範囲,検索条件', 0, '条件に合うセルの個数', '=COUNTIF(B2:B6,">=60")'],
    COUNTIFS: ['条件範囲1,検索条件1,条件範囲2?,検索条件2?', 2, 'すべての条件に合う個数', '=COUNTIFS(B2:B6,">=60",C2:C6,">=60")'],
    SUMIF: ['条件範囲,検索条件,合計範囲?', 0, '条件に合う行の合計', '=SUMIF(A2:A6,"りんご",B2:B6)'],
    SUMIFS: ['合計範囲,条件範囲1,検索条件1,条件範囲2?,検索条件2?', 2, 'すべての条件に合う行の合計', '=SUMIFS(B2:B6,A2:A6,"りんご",C2:C6,">=60")'],
    AVERAGEIF: ['条件範囲,検索条件,平均範囲?', 0, '条件に合う行の平均', '=AVERAGEIF(A2:A6,"りんご",B2:B6)'],
    AVERAGEIFS: ['平均範囲,条件範囲1,検索条件1,条件範囲2?,検索条件2?', 2, 'すべての条件に合う行の平均', '=AVERAGEIFS(B2:B6,A2:A6,"りんご")'],
    MAXIFS: ['最大範囲,条件範囲1,検索条件1,条件範囲2?,検索条件2?', 2, '条件に合う行の最大値', '=MAXIFS(B2:B6,A2:A6,"りんご")'],
    MINIFS: ['最小範囲,条件範囲1,検索条件1,条件範囲2?,検索条件2?', 2, '条件に合う行の最小値', '=MINIFS(B2:B6,A2:A6,"りんご")'],
    VLOOKUP: ['検索値,表の範囲,列番号,検索の型?', 0, '表の左端の列を探し、同じ行の値を返す', '=VLOOKUP("みかん",A2:C6,2,FALSE)'],
    HLOOKUP: ['検索値,表の範囲,行番号,検索の型?', 0, '表の上端の行を探し、同じ列の値を返す', '=HLOOKUP("点1",A1:C6,2,FALSE)'],
    XLOOKUP: ['検索値,検索範囲,戻り範囲,見つからない場合?,一致モード?', 0, '検索範囲で探し、戻り範囲の同じ位置を返す', '=XLOOKUP("みかん",A2:A6,B2:B6,"なし")'],
    INDEX: ['範囲,行番号,列番号?', 0, '範囲の中の、指定した位置の値', '=INDEX(A2:C6,2,3)'],
    MATCH: ['検索値,検索範囲,照合の種類?', 0, '検索範囲の何番目にあるか', '=MATCH("みかん",A2:A6,0)'],
    FILTER: ['範囲,抽出条件,該当なしの場合?', 0, '条件に合う行だけを並べて表示', '=FILTER(A2:C6,B2:B6>=60,"なし")'],
    UNIQUE: ['範囲', 0, '重複を除いて並べる', '=UNIQUE(A2:A6)'],
    SORT: ['範囲,並べ替え列?,並べ替え順序?', 0, '並べ替えて表示', '=SORT(A2:C6,2,-1)'],
    TRANSPOSE: ['範囲', 0, '行と列を入れ替えて表示', '=TRANSPOSE(A1:C2)'],
    ROWS: ['範囲', 0, '範囲の行数', '=ROWS(A2:A6)'],
    COLUMNS: ['範囲', 0, '範囲の列数', '=COLUMNS(A1:C1)'],
    ROUND: ['数値,桁数?', 0, '四捨五入', '=ROUND(B2/3,1)'],
    ROUNDUP: ['数値,桁数?', 0, '切り上げ', '=ROUNDUP(B2/3,0)'],
    ROUNDDOWN: ['数値,桁数?', 0, '切り捨て', '=ROUNDDOWN(B2/3,0)'],
    INT: ['数値', 0, '小数点以下を切り捨て（負の数は小さい方へ）', '=INT(B2/3)'],
    TRUNC: ['数値,桁数?', 0, '指定した桁で切り捨て', '=TRUNC(B2/3,1)'],
    CEILING: ['数値,基準値', 0, '基準値の倍数に切り上げ', '=CEILING(B2,50)'],
    FLOOR: ['数値,基準値', 0, '基準値の倍数に切り捨て', '=FLOOR(B2,50)'],
    MOD: ['数値,割る数', 0, '割り算の余り', '=MOD(B2,7)'],
    ABS: ['数値', 0, '絶対値', '=ABS(B2-C2)'],
    SIGN: ['数値', 0, '正なら1、負なら-1、0なら0', '=SIGN(B2)'],
    SQRT: ['数値', 0, '平方根', '=SQRT(B2)'],
    POWER: ['数値,指数', 0, 'べき乗', '=POWER(2,10)'],
    EXP: ['数値', 0, 'e のべき乗', '=EXP(1)'],
    LN: ['数値', 0, '自然対数', '=LN(B2)'],
    LOG: ['数値,底?', 0, '対数（底を省くと10）', '=LOG(8,2)'],
    LOG10: ['数値', 0, '常用対数', '=LOG10(100)'],
    PI: ['', 0, '円周率', '=PI()'],
    GCD: ['数値・範囲1,数値・範囲2?', 1, '最大公約数', '=GCD(12,18)'],
    LCM: ['数値・範囲1,数値・範囲2?', 1, '最小公倍数', '=LCM(4,6)'],
    RAND: ['', 0, '0以上1未満の乱数', '=RAND()'],
    RANDBETWEEN: ['最小値,最大値', 0, '指定した範囲の整数の乱数', '=RANDBETWEEN(1,6)'],
    LEFT: ['文字列,文字数?', 0, '左から取り出す', '=LEFT(A2,2)'],
    RIGHT: ['文字列,文字数?', 0, '右から取り出す', '=RIGHT(A2,2)'],
    MID: ['文字列,開始位置,文字数', 0, '途中から取り出す', '=MID(A2,2,1)'],
    LEN: ['文字列', 0, '文字数', '=LEN(A2)'],
    FIND: ['探す文字,文字列,開始位置?', 0, '何文字目にあるか（大文字小文字を区別）', '=FIND("ん",A2)'],
    SEARCH: ['探す文字,文字列,開始位置?', 0, '何文字目にあるか（大文字小文字を区別しない）', '=SEARCH("ん",A2)'],
    SUBSTITUTE: ['文字列,探す文字,置き換え後の文字,何番目?', 0, '文字を置き換える', '=SUBSTITUTE(A2,"りんご","林檎")'],
    REPLACE: ['文字列,開始位置,文字数,置き換え後の文字', 0, '位置を指定して置き換える', '=REPLACE(A2,1,1,"○")'],
    CONCAT: ['文字列・範囲1,文字列・範囲2?', 1, '文字をつなげる', '=CONCAT(A2,"：",B2)'],
    TEXTJOIN: ['区切り文字,空セルを無視,文字列・範囲1,文字列・範囲2?', 1, '区切り文字をはさんでつなげる', '=TEXTJOIN("、",TRUE,A2:A6)'],
    TEXT: ['数値・日付,表示形式', 0, '表示形式を付けて文字にする', '=TEXT(B2,"#,##0")'],
    VALUE: ['文字列', 0, '文字を数値にする', '=VALUE("1,200")'],
    TRIM: ['文字列', 0, '余分な空白を取り除く', '=TRIM(A2)'],
    UPPER: ['文字列', 0, '大文字にする', '=UPPER("abc")'],
    LOWER: ['文字列', 0, '小文字にする', '=LOWER("ABC")'],
    REPT: ['文字列,回数', 0, '文字を繰り返す', '=REPT("★",3)'],
    CHAR: ['文字コード', 0, '文字コードの文字', '=CHAR(65)'],
    CODE: ['文字列', 0, '先頭の文字の文字コード', '=CODE("A")'],
    TODAY: ['', 0, '今日の日付（日数の数値）', '=TEXT(TODAY(),"yyyy/mm/dd")'],
    NOW: ['', 0, '現在の日時（日数の数値）', '=TEXT(NOW(),"yyyy/mm/dd")'],
    DATE: ['年,月,日', 0, '日付を作る（日数の数値）', '=TEXT(DATE(2026,4,1),"yyyy/mm/dd")'],
    TIME: ['時,分,秒', 0, '時刻を作る（1日を1とした数値）', '=TIME(12,30,0)'],
    YEAR: ['日付', 0, '年', '=YEAR(D3)'],
    MONTH: ['日付', 0, '月', '=MONTH(D3)'],
    DAY: ['日付', 0, '日', '=DAY(D3)'],
    HOUR: ['日付', 0, '時', '=HOUR(NOW())'],
    MINUTE: ['日付', 0, '分', '=MINUTE(NOW())'],
    SECOND: ['日付', 0, '秒', '=SECOND(NOW())'],
    WEEKDAY: ['日付,週の種類?', 0, '曜日の番号', '=WEEKDAY(D3,2)'],
    EDATE: ['日付,月数', 0, '何か月後の日付（日数の数値）', '=TEXT(EDATE(D3,1),"yyyy/mm/dd")'],
    EOMONTH: ['日付,月数', 0, '何か月後の月末（日数の数値）', '=TEXT(EOMONTH(D3,0),"yyyy/mm/dd")'],
    DATEDIF: ['開始日,終了日,単位', 0, '2つの日付の間隔', '=DATEDIF(D3,TODAY(),"Y")']
  };
  const SHEET_FN_COMMON = ['SUM', 'IF', 'AVERAGE', 'COUNTIF', 'SUMIF', 'VLOOKUP', 'ROUND', 'COUNTA', 'MAX', 'MIN', 'IFERROR', 'TEXT'];
  // 引数ごとのヒントと、タップで入る書き方。[表示, 入れる文字]。«» は入れた後に選択される部分
  const SHEET_ARG_CRITERIA = { hint: '条件は " " で囲む。例 ">=60"、"りんご"、"*県"（*は何文字でも）',
    chips: [['">=60" 以上', '">=«60»"'], ['"<60" 未満', '"<«60»"'], ['"りんご" 一致', '"«りんご»"'], ['"*県*" 含む', '"*«県»*"'],
      ['"<>りんご" 以外', '"<>«りんご»"'], ['"<>" 空以外', '"<>"'], ['">="&セル', '">="&']] };
  const SHEET_ARG_LOGIC = { hint: '例 B2>=60、A2="合格"、A2<>""（空でない）', logic: true,
    chips: [['AND( すべて成立', 'AND('], ['OR( どれか成立', 'OR('], ['NOT( 逆', 'NOT(']] };
  const SHEET_LOGIC_OPS = [['>=60 以上', '>=«60»'], ['<60 未満', '<«60»'], ['=60 等しい', '=«60»'], ['="文字" 一致', '="«文字»"'],
    ['<>"文字" 以外', '<>"«文字»"'], ['="" 空', '=""'], ['<>"" 空でない', '<>""']];
  const SHEET_ARG_RESULT = { hint: '文字は " " で囲む。数値・セル・計算式・関数も可',
    chips: [['"文字"', '"«文字»"'], ['"" 空欄', '""'], ['IF( さらに分ける', 'IF(']] };
  const SHEET_ARG_TEXT = { hint: 'セルをタップ、または文字を " " で囲む', chips: [['"文字"', '"«文字»"']] };
  const SHEET_ARG_DATE = { hint: '2026/4/1 の形で入力したセルをタップ', chips: [['TODAY() 今日', 'TODAY()']] };
  const SHEET_ARG_DIGITS = { hint: '0=整数、1=小数第1位、-1=十の位', chips: [['0 整数', '0'], ['1 小数第1位', '1'], ['2 小数第2位', '2'], ['-1 十の位', '-1']] };
  const SHEET_ARG_RANGE = { hint: 'セルをタップ／なぞって範囲を指定。例 B2:B10' };
  const SHEET_ARG_HELP = {
    論理式: SHEET_ARG_LOGIC, 検索条件: SHEET_ARG_CRITERIA,
    抽出条件: { hint: '範囲と同じ行数の列に条件を付ける。例 B2:B10>=60', logic: true },
    真の場合: SHEET_ARG_RESULT, 偽の場合: SHEET_ARG_RESULT, 値: SHEET_ARG_RESULT,
    エラーの場合: SHEET_ARG_RESULT, 見つからない場合: SHEET_ARG_RESULT, 該当なしの場合: SHEET_ARG_RESULT,
    検索値: { hint: '探す値。セルをタップ、または "文字"・数値', chips: [['"文字"', '"«文字»"']] },
    表の範囲: { hint: '見出しも含めて表全体をなぞる。コピーするなら $A$2:$C$10 と固定' },
    列番号: { hint: '範囲の左から何列目の値を返すか（1から）', chips: [['2', '2'], ['3', '3'], ['4', '4']] },
    行番号: { hint: '範囲の上から何行目か（1から）', chips: [['1', '1'], ['2', '2'], ['3', '3']] },
    検索の型: { hint: 'ふつうは FALSE（完全一致）。省略すると近似になる', chips: [['FALSE 完全一致', 'FALSE'], ['TRUE 近似', 'TRUE']] },
    照合の種類: { hint: 'ふつうは 0（完全一致）。省略すると 1 になる', chips: [['0 完全一致', '0'], ['1 以下で最大', '1'], ['-1 以上で最小', '-1']] },
    一致モード: { hint: '省略すると完全一致', chips: [['0 完全一致', '0'], ['2 ワイルドカード', '2']] },
    順序: { hint: '省略すると大きい順', chips: [['0 大きい順', '0'], ['1 小さい順', '1']] },
    並べ替え順序: { hint: '省略すると昇順', chips: [['1 昇順', '1'], ['-1 降順', '-1']] },
    並べ替え列: { hint: '範囲の左から何列目で並べ替えるか', chips: [['1', '1'], ['2', '2'], ['3', '3']] },
    順位: { hint: '何番目か', chips: [['1', '1'], ['2', '2'], ['3', '3']] },
    桁数: SHEET_ARG_DIGITS,
    単位: { hint: '年齢・年数は "Y"', chips: [['"Y" 年', '"Y"'], ['"M" 月', '"M"'], ['"D" 日', '"D"']] },
    週の種類: { hint: '曜日の数え方', chips: [['1 日曜=1', '1'], ['2 月曜=1', '2'], ['3 月曜=0', '3']] },
    表示形式: { hint: '" " で囲む', chips: [['"#,##0" 桁区切り', '"#,##0"'], ['"0.00" 小数2桁', '"0.00"'], ['"0%" 百分率', '"0%"'],
      ['"yyyy/mm/dd" 日付', '"yyyy/mm/dd"'], ['"m月d日"', '"m月d日"']] },
    区切り文字: { hint: '" " で囲む', chips: [['"、"', '"、"'], ['"," ', '","'], ['" " 空白', '" "'], ['"" なし', '""']] },
    空セルを無視: { hint: 'ふつうは TRUE', chips: [['TRUE 無視する', 'TRUE'], ['FALSE 残す', 'FALSE']] },
    文字列: SHEET_ARG_TEXT, 探す文字: SHEET_ARG_TEXT, 置き換え後の文字: SHEET_ARG_TEXT, '文字列・範囲': SHEET_ARG_TEXT,
    日付: SHEET_ARG_DATE, 開始日: SHEET_ARG_DATE, 終了日: SHEET_ARG_DATE, '数値・日付': SHEET_ARG_DATE,
    範囲: SHEET_ARG_RANGE, 条件範囲: { hint: '条件を調べる範囲。例 A2:A10' }, 検索範囲: { hint: '探す範囲（1列か1行）。例 A2:A10' },
    戻り範囲: { hint: '返す値の範囲。検索範囲と同じ行数にする' },
    合計範囲: { hint: '合計する範囲。条件範囲と同じ行数にする' }, 平均範囲: { hint: '平均する範囲。条件範囲と同じ行数にする' },
    最大範囲: { hint: '最大値を探す範囲。条件範囲と同じ行数にする' }, 最小範囲: { hint: '最小値を探す範囲。条件範囲と同じ行数にする' },
    '数値・範囲': { hint: 'セルをタップ／なぞって範囲を指定。例 B2:B10' },
    数値: { hint: 'セルをタップ、または数値・計算式' }
  };
  const sheetFnHint = document.getElementById('sheetFnHint');
  const sheetFnSig = document.getElementById('sheetFnSig');
  const sheetFnChips = document.getElementById('sheetFnChips');
  let sheetFnList = null;  // 関数名の候補を表示中 { names, sel, from, to }
  // カーソル位置がどの関数の何番目の引数か（文字列・タブ名の中の括弧やカンマは数えない）
  function formulaCaretInfo(value, caret) {
    const stack = [];
    let quote = '', quoteAt = -1;
    for (let i = 1; i < caret; i++) {
      const ch = value[i];
      if (quote) { if (ch === quote) quote = ''; continue; }
      if (ch === '"' || ch === "'") { quote = ch; quoteAt = i; continue; }
      if (ch === '(') {
        const m = value.slice(1, i).match(/([A-Za-z][A-Za-z0-9_.]*)\s*$/);
        stack.push({ name: m ? m[1].toUpperCase() : '', index: 0, argStart: i + 1 });
      } else if (ch === ')') stack.pop();
      else if ((ch === ',' || ch === ';') && stack.length) {
        const top = stack[stack.length - 1];
        top.index++;
        top.argStart = i + 1;
      }
    }
    // 関数名のない ( ) は計算の括弧なので、その外側の関数を見る
    let call = null;
    for (let k = stack.length - 1; k >= 0 && !call; k--) if (stack[k].name) call = stack[k];
    return { call, depth: stack.length, inString: quote === '"', stringAt: quote === '"' ? quoteAt : -1, inQuote: !!quote };
  }
  function sheetFnArgs(name) {
    const [spec, repeat] = SHEET_FN_HELP[name];
    const args = spec ? spec.split(',').map((a) => ({ name: a.replace(/\?$/, ''), optional: a.endsWith('?') })) : [];
    return { args, repeat };
  }
  // index 番目の引数。繰り返せる関数では 条件範囲3 のように番号を続ける
  function sheetFnArgAt(name, index) {
    const { args, repeat } = sheetFnArgs(name);
    if (index < args.length) return args[index];
    if (!repeat) return null;
    const over = index - args.length;
    const src = args[args.length - repeat + (over % repeat)];
    const n = Number((src.name.match(/\d+$/) || ['1'])[0]) + Math.floor(over / repeat) + 1;
    return { name: src.name.replace(/\d+$/, '') + n, optional: true };
  }
  function addFnChip(label, insert, cls) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sheet-fn-chip' + (cls ? ' ' + cls : '');
    b.textContent = label;
    b.dataset.insert = insert;
    sheetFnChips.appendChild(b);
    return b;
  }
  function renderFormulaHint() {
    sheetFnList = null;
    if (!document.body.classList.contains('sheet-formula-picking')) return;
    const value = sheetFormulaInput.value;
    const caret = sheetFormulaInput.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    const info = formulaCaretInfo(value, caret);
    sheetFnSig.innerHTML = '';
    sheetFnChips.innerHTML = '';
    sheetFnChips.scrollLeft = 0;
    const put = (text, cls) => {
      const s = document.createElement('span');
      if (cls) s.className = cls;
      s.textContent = text;
      sheetFnSig.appendChild(s);
      return s;
    };
    // 1) 関数名の入力中：候補
    const word = !info.inQuote && !/^[A-Za-z0-9_.(!:]/.test(value.slice(caret)) &&
      before.match(/(?:^|[^A-Za-z0-9_.$!:])([A-Za-z][A-Za-z0-9]*)$/);
    if (word) {
      const q = word[1].toUpperCase();
      const names = Object.keys(SHEET_FN_HELP).filter((n) => n.startsWith(q))
        .sort((a, b) => {
          const pa = SHEET_FN_COMMON.indexOf(a), pb = SHEET_FN_COMMON.indexOf(b);
          return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb) || a.localeCompare(b);
        });
      if (names.length) {
        sheetFnList = { names, sel: 0, from: caret - word[1].length, to: caret };
        names.forEach((n) => addFnChip(n, '', 'fn').dataset.fn = n);
        showFnListSelection();
        return;
      }
    }
    // 2) 関数の外
    if (!info.call) {
      put(before.length > 1 ? '+ - * / でつなぐ。Enter（✓）で確定' : '関数を選ぶか、セルをタップ');
      if (/[=+\-*/^&(<>,]\s*$/.test(before)) SHEET_FN_COMMON.forEach((n) => { addFnChip(n, '', 'fn').dataset.fn = n; });
      else ['+', '-', '*', '/'].forEach((op) => addFnChip(op, op));
      return;
    }
    // 3) 関数の引数
    const { name, index, argStart } = info.call;
    if (!SHEET_FN_HELP[name]) { put(`${name} は使えない関数です`, 'warn'); return; }
    const { args, repeat } = sheetFnArgs(name);
    const cur = sheetFnArgAt(name, index);
    put(name + '(', 'name');
    const shown = Math.max(args.length, index + 1);
    for (let k = 0; k < shown; k++) {
      const a = sheetFnArgAt(name, k);
      if (!a) break;
      if (k) put(', ');
      const el = put(a.optional ? `[${a.name}]` : a.name, k === index ? 'cur' : '');
      if (k === index && cur) el.id = 'sheetFnCur';
    }
    put((repeat ? ', …' : '') + ')');
    const help = cur ? SHEET_ARG_HELP[cur.name.replace(/\d+$/, '')] : null;
    put(' ' + (cur ? (help ? help.hint : SHEET_FN_HELP[name][3]) : args.length ? '引数が多すぎます' : SHEET_FN_HELP[name][2]), 'hint');
    if (!info.inQuote || info.inString) {
      const arg = before.slice(argStart).trim();
      if (cur && help && !info.inQuote) {
        // 比較の左側が入ったら比較の書き方、まだ空なら引数そのものの例
        if (arg && help.logic && !/[<>=]/.test(arg) && !/[+\-*/^&(]$/.test(arg)) SHEET_LOGIC_OPS.forEach(([l, t]) => addFnChip(l, t));
        else if (!arg && help.chips) help.chips.forEach(([l, t]) => addFnChip(l, t));
      }
      if (arg || !args.length) {
        const next = sheetFnArgAt(name, index + 1);
        const comma = next ? addFnChip(`, 次へ：${next.name}`, ',', 'next') : null;
        const canClose = !next || next.optional;
        const close = canClose ? addFnChip(') 閉じる', ')', 'next') : null;
        // 比較の途中でなければ先頭に出す。SUM のように繰り返すだけの引数なら「閉じる」を先に
        const order = next && next.optional && repeat ? [comma, close] : [close, comma];
        if (info.inQuote || !(help && help.logic && !/[<>=(]/.test(arg))) order.forEach((el) => { if (el) sheetFnChips.prepend(el); });
      }
    }
    const curEl = document.getElementById('sheetFnCur');
    sheetFnSig.scrollLeft = curEl ? Math.max(0, curEl.offsetLeft - sheetFnSig.offsetLeft - 60) : 0;
  }
  function showFnListSelection() {
    const { names, sel } = sheetFnList;
    [...sheetFnChips.children].forEach((el, k) => el.classList.toggle('sel', k === sel));
    const el = sheetFnChips.children[sel];
    if (el) {
      const left = el.offsetLeft - sheetFnChips.offsetLeft;
      if (left < sheetFnChips.scrollLeft || left + el.offsetWidth > sheetFnChips.scrollLeft + sheetFnChips.clientWidth) sheetFnChips.scrollLeft = left - 8;
    }
    const n = names[sel];
    sheetFnSig.textContent = `${n}：${SHEET_FN_HELP[n][2]}　例 ${SHEET_FN_HELP[n][3]}`;
    sheetFnSig.scrollLeft = 0;
  }
  function insertIntoFormula(text, from, to) {
    const input = sheetFormulaInput;
    const a = text.indexOf('«');
    const b = text.indexOf('»') - 1;
    const clean = text.replace(/[«»]/g, '');
    const start = from ?? input.selectionStart ?? input.value.length;
    const end = to ?? input.selectionEnd ?? start;
    input.value = input.value.slice(0, start) + clean + input.value.slice(end);
    input.focus({ preventScroll: true });
    if (a >= 0) input.setSelectionRange(start + a, start + b);
    else input.setSelectionRange(start + clean.length, start + clean.length);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function insertFnName(name) {
    const text = name + '(' + (SHEET_FN_HELP[name][0] ? '' : ')');
    if (sheetFnList) insertIntoFormula(text, sheetFnList.from, sheetFnList.to);
    else insertIntoFormula(text);
  }
  ['pointerdown', 'mousedown'].forEach((t) => sheetFnHint.addEventListener(t, (e) => e.preventDefault()));
  sheetFnChips.addEventListener('click', (e) => {
    const b = e.target.closest('.sheet-fn-chip');
    if (!b) return;
    if (b.dataset.fn) insertFnName(b.dataset.fn);
    else if (b.classList.contains('next')) {
      // 「次へ」「閉じる」：選択中の仮の値（60 など）は残し、" " の中なら閉じ引用符の後ろに入れる
      const input = sheetFormulaInput;
      let at = input.selectionEnd ?? input.value.length;
      let text = b.dataset.insert;
      if (formulaCaretInfo(input.value, at).inString) {
        const close = input.value.indexOf('"', at);
        if (close >= 0) at = close + 1;
        else { at = input.value.length; text = '"' + text; }
      }
      insertIntoFormula(text, at, at);
    } else insertIntoFormula(b.dataset.insert);
  });
  // 候補の選択（↑↓で選び、Tabで入力）。Enter は従来どおり確定
  sheetFormulaInput.addEventListener('keydown', (e) => {
    if (!sheetFnList || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = sheetFnList.names.length;
      sheetFnList.sel = (sheetFnList.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
      showFnListSelection();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      insertFnName(sheetFnList.names[sheetFnList.sel]);
    }
  });
  let formulaHintKey = '';
  document.addEventListener('selectionchange', () => {
    if (document.activeElement !== sheetFormulaInput) return;
    const key = sheetFormulaInput.selectionStart + ':' + sheetFormulaInput.value;
    if (key !== formulaHintKey) { formulaHintKey = key; renderFormulaHint(); }
  });
  sheetFormulaInput.addEventListener('input', () => {
    formulaHintKey = sheetFormulaInput.selectionStart + ':' + sheetFormulaInput.value;
    renderFormulaHint();
  });

  // 参照を入れる位置。関数編集中は常に何かしら返す（タップがセル編集に吸われない）。
  function formulaPickContext(input) {
    const value = input.value;
    if (!isFormulaEditValue(value)) return null;
    const caret = input.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    // カーソルが参照トークンの途中／直後なら、その参照を置き換える
    const tokenRe = /\$?[A-Za-z]+\$?[0-9]+(?::\$?[A-Za-z]+\$?[0-9]+)?/g;
    let m;
    while ((m = tokenRe.exec(value)) !== null) {
      const tokenStart = m.index;
      const tokenEnd = m.index + m[0].length;
      // 関数名の一部（SUM の M 等）は参照ではない：直後に ( が続くものは除く
      if (value[tokenEnd] === '(') continue;
      if (caret > tokenStart && caret <= tokenEnd) {
        return { start: tokenStart, end: tokenEnd, prefix: '' };
      }
    }
    // 条件の文字列 ">=60" の中でセルを選んだら ">="&セル にする（文字列の中に番地を書いても効かないため）
    const info = formulaCaretInfo(value, caret);
    if (info.inString) {
      const close = value.indexOf('"', info.stringAt + 1);
      const end = close < 0 ? value.length : close + 1;
      const op = value.slice(info.stringAt + 1).match(/^(>=|<=|<>|=|>|<)/);
      if (op) return { start: info.stringAt, end, prefix: `"${op[0]}"&` };
    }
    // 直前が演算子・開き括弧・カンマ等なら新規参照を挿入（選択中の文字があれば置き換え）
    if (/[=+\-*\/%<>,;:(\s&]$/.test(before) || caret === 0) {
      return { start: caret, end: Math.max(caret, input.selectionEnd ?? caret), prefix: '' };
    }
    // 直前が ) や数値等（参照を入れられない位置）なら、Excel同様に
    // 入力を確定してタップしたセルを選択する
    return { commit: true };
  }
  function applyFormulaPick(r, c) {
    if (!formulaPick) return;
    const { input, anchorR, anchorC } = formulaPick;
    formulaPick.endR = r;
    formulaPick.endC = c;
    const ref = (r === anchorR && c === anchorC)
      ? colName(anchorC) + (anchorR + 1)
      : colName(Math.min(anchorC, c)) + (Math.min(anchorR, r) + 1) + ':' +
        colName(Math.max(anchorC, c)) + (Math.max(anchorR, r) + 1);
    const value = input.value;
    formulaPickApplying = true;
    input.value = value.slice(0, formulaPick.start) + ref + value.slice(formulaPick.end);
    formulaPick.end = formulaPick.start + ref.length;
    input.setSelectionRange(formulaPick.end, formulaPick.end);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    formulaPickApplying = false;
    clearFormulaPickVisuals();
    for (let rr = Math.min(anchorR, r); rr <= Math.max(anchorR, r); rr++) {
      for (let cc = Math.min(anchorC, c); cc <= Math.max(anchorC, c); cc++) {
        const td = sheetTable.querySelector(`td[data-r="${rr}"][data-c="${cc}"]`);
        if (td) td.classList.add('sheet-picked');
      }
    }
    const origin = sheetTable.querySelector(`td[data-r="${anchorR}"][data-c="${anchorC}"]`);
    if (origin) origin.classList.add('sheet-pick-origin');
    // フィルハンドル：範囲右下。後からドラッグして範囲を伸縮できる
    const corner = sheetTable.querySelector(
      `td[data-r="${Math.max(anchorR, r)}"][data-c="${Math.max(anchorC, c)}"]`);
    if (corner) {
      const handle = document.createElement('span');
      handle.className = 'sheet-pick-handle';
      handle.title = 'ドラッグで参照範囲を変更';
      corner.appendChild(handle);
    }
  }
  function formulaPickFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const td = el && el.closest ? el.closest('td[data-r]') : null;
    if (td) applyFormulaPick(Number(td.dataset.r), Number(td.dataset.c));
  }
  // ドラッグ中、表の端に寄せたら自動スクロールして範囲を伸ばせるようにする
  function updateFormulaPickAutoScroll() {
    if (formulaPickScrollTimer) {
      clearInterval(formulaPickScrollTimer);
      formulaPickScrollTimer = null;
    }
    if (!formulaPick || !formulaPick.dragging) return;
    const rect = sheetScroll.getBoundingClientRect();
    const edge = 36;
    const dx = formulaPick.lastX < rect.left + edge ? -14
      : formulaPick.lastX > rect.right - edge ? 14 : 0;
    const dy = formulaPick.lastY < rect.top + edge ? -14
      : formulaPick.lastY > rect.bottom - edge ? 14 : 0;
    if (!dx && !dy) return;
    formulaPickScrollTimer = setInterval(() => {
      if (!formulaPick || !formulaPick.dragging) {
        clearInterval(formulaPickScrollTimer);
        formulaPickScrollTimer = null;
        return;
      }
      sheetScroll.scrollLeft += dx;
      sheetScroll.scrollTop += dy;
      formulaPickFromPoint(formulaPick.lastX, formulaPick.lastY);
    }, 50);
  }
  tableView.addEventListener('pointerdown', (e) => {
    if (!sheet) return;
    if (e.target.closest('.sheet-filter-btn')) return;
    const input = formulaEditingInput();
    if (!input || !isFormulaEditValue(input.value)) return;
    // フィルハンドル：既存の参照範囲をそのまま伸縮する
    if (e.target.closest('.sheet-pick-handle') && formulaPick && formulaPick.input === input) {
      e.preventDefault();
      e.stopImmediatePropagation();
      formulaPick.dragging = true;
      formulaPick.lastX = e.clientX;
      formulaPick.lastY = e.clientY;
      input.focus();
      input.setSelectionRange(formulaPick.end, formulaPick.end);
      return;
    }
    const td = e.target.closest('td[data-r]');
    if (!td) return;
    const r = Number(td.dataset.r);
    const c = Number(td.dataset.c);
    if (input.classList.contains('sheet-cell-input') && r === sheet.selR && c === sheet.selC) return;
    const ctx = formulaPickContext(input);
    if (!ctx) return;
    // セル編集・範囲選択・スクロールより最優先で参照指定に使う
    e.preventDefault();
    e.stopImmediatePropagation();
    if (ctx.commit) {
      if (input === sheetFormulaInput) {
        commitFormulaEdit(false);
        clearSheetRange();
        selectSheetCell(r, c, false);
        // 確定直後の合成clickで、選んだセルが「2回目のタップ」として編集に入らないようにする
        sheetSkipCellClick = Date.now();
        sheetTapOnSelected = null;
        if (sheetUxMode() === 'touch') startSheetCellEdit(); // タッチ操作は1タップで編集へ
        else focusSheetGrid();
      } else {
        pendingSheetTap = { r, c };
        input.blur();
      }
      return;
    }
    let start = ctx.start;
    if (ctx.prefix) {
      formulaPickApplying = true;
      input.value = input.value.slice(0, ctx.start) + ctx.prefix + input.value.slice(ctx.end);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      formulaPickApplying = false;
      start = ctx.start + ctx.prefix.length;
    }
    // カーソルが直前の参照に付いている場合は、その参照（ctx.start〜ctx.end）を置き換える（Excel同様）
    const end = ctx.prefix ? start : ctx.end;
    // タッチ操作：2回目以降のタップは置き換えではなく、1回目に選んだセルからの範囲にする
    let anchorR = r, anchorC = c;
    if (sheetUxMode() === 'touch' && !ctx.prefix && ctx.end > ctx.start) {
      const tok = input.value.slice(ctx.start, ctx.end);
      if (!tok.includes('!')) {
        if (formulaPick && formulaPick.input === input && formulaPick.start === ctx.start && formulaPick.end === ctx.end) {
          anchorR = formulaPick.anchorR; anchorC = formulaPick.anchorC;
        } else {
          const m = tok.replace(/\$/g, '').match(/^([A-Za-z]+\d+)/);
          if (m) { const p0 = sheetRefToRC(m[1]); anchorR = p0.r; anchorC = p0.c; }
        }
      }
    }
    formulaPick = {
      input, start, end, anchorR, anchorC,
      endR: r, endC: c, dragging: true, lastX: e.clientX, lastY: e.clientY
    };
    applyFormulaPick(r, c);
    updateFormulaPickMode();
    input.focus();
    input.setSelectionRange(formulaPick.end, formulaPick.end);
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!formulaPick || !formulaPick.dragging) return;
    e.preventDefault();
    formulaPick.lastX = e.clientX;
    formulaPick.lastY = e.clientY;
    formulaPickFromPoint(e.clientX, e.clientY);
    updateFormulaPickAutoScroll();
  }, { passive: false });
  const finishFormulaPickDrag = () => {
    if (!formulaPick || !formulaPick.dragging) return;
    formulaPick.dragging = false;
    if (formulaPickScrollTimer) {
      clearInterval(formulaPickScrollTimer);
      formulaPickScrollTimer = null;
    }
    // ハンドルと起点表示は残し、後から伸縮できるようにする
    const input = formulaPick.input;
    if (document.activeElement === input) {
      input.setSelectionRange(formulaPick.end, formulaPick.end);
    }
  };
  window.addEventListener('pointerup', finishFormulaPickDrag);
  window.addEventListener('pointercancel', finishFormulaPickDrag);
  // 関数編集中かどうかで表スクロールの可否を切り替える／手入力したらピック表示を消す
  tableView.addEventListener('focusin', updateFormulaPickMode);
  tableView.addEventListener('focusout', () => {
    setTimeout(() => {
      updateFormulaPickMode();
      const input = formulaEditingInput();
      if (formulaPick && (!input || input !== formulaPick.input ||
          !isFormulaEditValue(input.value))) {
        endFormulaPick();
      }
    }, 0);
  });
  tableView.addEventListener('input', (e) => {
    if (e.target === sheetFormulaInput && !formulaPickApplying) {
      if (isFormulaEditValue(sheetFormulaInput.value)) {
        if (!sheetFormulaEdit) setSheetFormulaEdit(true);
      } else if (sheetFormulaEdit) {
        setSheetFormulaEdit(false);
      }
    }
    updateFormulaPickMode();
    if (formulaPickApplying) return;
    const input = formulaEditingInput();
    if (formulaPick && e.target === formulaPick.input) endFormulaPick();
    if (input && !isFormulaEditValue(input.value) && formulaPick) endFormulaPick();
  });

  // セル範囲選択（ドラッグ／見出しタップ）と、その範囲へのフィルタ設定
  let sheetRangeMode = false;
  let sheetRangeDrag = null;
  let suppressSheetClickUntil = 0;

  // ==========================================
  // Excel準拠のセル選択・移動
  // アクティブセル(sheet.selR/selC)＝範囲の起点。sheetRangeEnd＝Shift操作で動く端。
  // ==========================================
  function sheetRangeIsMulti() {
    return !!(sheetRange && (sheetRange.r1 !== sheetRange.r2 || sheetRange.c1 !== sheetRange.c2));
  }
  function sheetRangeEdgeClass(r, c) {
    const R = sheetRange;
    if (!R || !sheetRangeIsMulti() || r < R.r1 || r > R.r2 || c < R.c1 || c > R.c2) return '';
    const out = [];
    if (r === R.r1) out.push('sheet-rng-t');
    if (r === R.r2) out.push('sheet-rng-b');
    if (c === R.c1) out.push('sheet-rng-l');
    if (c === R.c2) out.push('sheet-rng-r');
    return out.join(' ');
  }
  // コピー／切り取り元の点線枠（Escまたは編集で消える）
  function sheetClipEdgeClass(r, c) {
    const K = sheetClip;
    const tab = getActiveTab();
    if (!K || !tab || K.tabId !== tab.id || r < K.r1 || r > K.r2 || c < K.c1 || c > K.c2) return '';
    const out = ['sheet-clip'];
    if (r === K.r1) out.push('sheet-clip-t');
    if (r === K.r2) out.push('sheet-clip-b');
    if (c === K.c1) out.push('sheet-clip-l');
    if (c === K.c2) out.push('sheet-clip-r');
    return out.join(' ');
  }
  function clearSheetClip() {
    if (!sheetClip) return;
    sheetClip = null;
    sheetTable.querySelectorAll('td.sheet-clip').forEach((el) =>
      el.classList.remove('sheet-clip', 'sheet-clip-t', 'sheet-clip-b', 'sheet-clip-l', 'sheet-clip-r'));
  }
  // 1つ隣（フィルタで隠れた行・列は飛ばす）
  function sheetStepTarget(r, c, dr, dc) {
    let nr = r + dr;
    while (nr >= 0 && nr < sheet.rows.length && sheetRowHidden(nr)) nr += dr > 0 ? 1 : -1;
    if (nr < 0 || nr >= sheet.rows.length) nr = r;
    let nc = c + dc;
    while (nc >= 0 && nc < sheet.cols && sheetColHidden(nc)) nc += dc > 0 ? 1 : -1;
    if (nc < 0 || nc >= sheet.cols) nc = c;
    return { r: nr, c: nc };
  }
  // Ctrl＋矢印：データの塊の端へ（空セルからは次のデータへ、なければ表の端へ）
  function sheetJumpTarget(r, c, dr, dc) {
    const maxR = sheet.rows.length - 1, maxC = sheet.cols - 1;
    const ok = (rr, cc) => rr >= 0 && rr <= maxR && cc >= 0 && cc <= maxC;
    const filled = (rr, cc) => String(sheet.rows[rr]?.[cc] ?? '') !== '';
    const next = (rr, cc) => {
      do { rr += dr; cc += dc; } while (ok(rr, cc) && (dr ? sheetRowHidden(rr) : sheetColHidden(cc)));
      return [rr, cc];
    };
    let [nr, nc] = next(r, c);
    if (!ok(nr, nc)) return { r, c };
    let cur = [nr, nc];
    if (filled(r, c) && filled(nr, nc)) {
      for (;;) {
        const n = next(cur[0], cur[1]);
        if (!ok(n[0], n[1]) || !filled(n[0], n[1])) break;
        cur = n;
      }
    } else {
      while (!filled(cur[0], cur[1])) {
        const n = next(cur[0], cur[1]);
        if (!ok(n[0], n[1])) break;
        cur = n;
      }
    }
    return { r: cur[0], c: cur[1] };
  }
  function sheetLastUsedCell() {
    let r2 = 0, c2 = 0;
    sheet.rows.forEach((row, r) => row.forEach((v, c) => {
      if (String(v ?? '') !== '') { if (r > r2) r2 = r; if (c > c2) c2 = c; }
    }));
    return { r: r2, c: c2 };
  }
  function scrollSheetCellIntoView(r, c) {
    let td = sheetTable.querySelector(`td[data-r="${r}"][data-c="${c}"]`);
    if (td) { td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
    const layout = sheetVirtLayout;
    if (!layout) return;
    const zoom = parseFloat(sheetTable.style.zoom) || 1;
    const rIdx = layout.visibleRows.indexOf(r);
    const cIdx = layout.visibleCols.indexOf(c);
    if (rIdx >= 0) {
      const top = layout.rowOffsets[rIdx] * zoom;
      if (top < sheetScroll.scrollTop || top > sheetScroll.scrollTop + sheetScroll.clientHeight - 60 * zoom) {
        sheetScroll.scrollTop = Math.max(0, top - sheetScroll.clientHeight / 2);
      }
    }
    if (cIdx >= 0) {
      const left = layout.colOffsets[cIdx] * zoom;
      if (left < sheetScroll.scrollLeft || left > sheetScroll.scrollLeft + sheetScroll.clientWidth - 100 * zoom) {
        sheetScroll.scrollLeft = Math.max(0, left - sheetScroll.clientWidth / 2);
      }
    }
    renderSheet();
  }
  // アクティブセルを起点に範囲を (r,c) まで伸ばす／縮める
  function extendSheetRange(r, c, scroll = true) {
    r = nearestVisibleSheetRow(r);
    c = nearestVisibleSheetCol(c);
    sheetRangeEnd = { r, c };
    sheetRangeAxisHint = null;
    if (r === sheet.selR && c === sheet.selC) { sheetRange = null; paintSheetRange(); sheetRangeEnd = { r, c }; }
    else setSheetRange(sheet.selR, sheet.selC, r, c);
    if (scroll) scrollSheetCellIntoView(r, c);
  }
  // Enter／Tab：範囲選択中は範囲内を巡回（Excel）、そうでなければ隣へ
  function advanceSheetActive(dr, dc) {
    const R = sheetRange;
    if (!sheetRangeIsMulti()) { clearSheetRange(); moveSheetCell(dr, dc); return; }
    let r = sheet.selR, c = sheet.selC;
    const total = (R.r2 - R.r1 + 1) * (R.c2 - R.c1 + 1);
    for (let i = 0; i < total; i++) {
      if (dr) {
        r += dr;
        if (r > R.r2) { r = R.r1; c = c + 1 > R.c2 ? R.c1 : c + 1; }
        else if (r < R.r1) { r = R.r2; c = c - 1 < R.c1 ? R.c2 : c - 1; }
      } else {
        c += dc;
        if (c > R.c2) { c = R.c1; r = r + 1 > R.r2 ? R.r1 : r + 1; }
        else if (c < R.c1) { c = R.c2; r = r - 1 < R.r1 ? R.r2 : r - 1; }
      }
      if (!sheetRowHidden(r) && !sheetColHidden(c)) break;
    }
    selectSheetCell(r, c);
  }
  function selectSheetColumns(c1, c2) {
    const top = nearestVisibleSheetRow(0);
    const last = sheet.rows.length - 1;
    if (!(sheet.selC >= Math.min(c1, c2) && sheet.selC <= Math.max(c1, c2))) selectSheetCell(top, c1, false);
    setSheetRange(0, c1, last, c2);
    sheetRangeAxisHint = 'row';
    sheetRangeEnd = { r: last, c: c2 };
  }
  function selectSheetRows(r1, r2) {
    const left = nearestVisibleSheetCol(0);
    const last = sheet.cols - 1;
    if (!(sheet.selR >= Math.min(r1, r2) && sheet.selR <= Math.max(r1, r2))) selectSheetCell(r1, left, false);
    setSheetRange(r1, 0, r2, last);
    sheetRangeAxisHint = 'col';
    sheetRangeEnd = { r: r2, c: last };
  }
  // 値（関数は相対参照をずらして）を範囲全体へ入れる：Ctrl+Enter
  function fillSheetRangeWith(value, fromR, fromC) {
    if (!sheetRangeIsMulti()) return false;
    const R = sheetRange;
    pushUndoSnapshot(true);
    for (let r = R.r1; r <= R.r2; r++) {
      if (sheetRowHidden(r)) continue;
      for (let c = R.c1; c <= R.c2; c++) {
        sheet.rows[r][c] = isSheetFormulaText(value) ? shiftFormulaRefs(value, r - fromR, c - fromC) : value;
      }
    }
    if (macroRec.on) recordSheetWrite(R.r1, R.c1, R.r2, R.c2);
    commitSheetToText();
    renderSheet();
    selectSheetCell(sheet.selR, sheet.selC, false);
    return true;
  }
  // Ctrl+D（下方向へコピー）／Ctrl+R（右方向へコピー）
  function fillSheetDirection(dir) {
    const R = sheetRange && sheetRangeIsMulti() ? sheetRange
      : { r1: sheet.selR, c1: sheet.selC, r2: sheet.selR, c2: sheet.selC };
    const down = dir === 'down';
    const single = !sheetRangeIsMulti();
    const srcFixed = down ? (single ? R.r1 - 1 : R.r1) : (single ? R.c1 - 1 : R.c1);
    if (srcFixed < 0) return;
    pushUndoSnapshot(true);
    for (let r = R.r1; r <= R.r2; r++) {
      for (let c = R.c1; c <= R.c2; c++) {
        const sr = down ? srcFixed : r, sc = down ? c : srcFixed;
        if (sr === r && sc === c) continue;
        if (down && sheetRowHidden(r)) continue;
        const v = sheet.rows[sr]?.[sc] ?? '';
        sheet.rows[r][c] = isSheetFormulaText(v) ? shiftFormulaRefs(v, r - sr, c - sc) : v;
      }
    }
    if (macroRec.on) recordSheetWrite(R.r1, R.c1, R.r2, R.c2);
    commitSheetToText();
    renderSheet();
    selectSheetCell(sheet.selR, sheet.selC, false);
  }
  // 選択範囲の 平均・データの個数・合計（Excelのステータスバー）
  function sheetRangeStatsText() {
    if (!sheet || !sheetRangeIsMulti()) return '';
    const R = sheetRange;
    let count = 0, num = 0, sum = 0, seen = 0;
    for (let r = R.r1; r <= R.r2 && seen < 200000; r++) {
      if (sheetRowHidden(r)) continue;
      for (let c = R.c1; c <= R.c2 && seen < 200000; c++, seen++) {
        if (sheetColHidden(c)) continue;
        if (String(sheet.rows[r]?.[c] ?? '') === '') continue;
        const v = String(sheetDisplayValue(r, c) ?? '');
        if (v === '') continue;
        count++;
        const n = Number(v.replace(/,/g, ''));
        if (v.trim() !== '' && Number.isFinite(n)) { num++; sum += n; }
      }
    }
    const fmt = (x) => (Math.round(x * 1e9) / 1e9).toLocaleString('ja-JP', { maximumFractionDigits: 9 });
    return num ? `平均:${fmt(sum / num)}  データの個数:${count}  合計:${fmt(sum)}` : (count ? `データの個数:${count}` : '');
  }
  // 貼り付け：表内コピーなら関数の参照をずらし（切り取りは移動）、
  // 1セル（や整数倍の大きさ）を範囲へ貼ると範囲全体に繰り返す（Excel）
  function normalizeClipText(t) { return String(t || '').replace(/\r\n?/g, '\n').replace(/\n$/, ''); }
  function pasteIntoSheet(text) {
    const b = sheetSelectionBounds();
    const tab = getActiveTab();
    const internal = sheetClip && normalizeClipText(text) === sheetClip.text ? sheetClip : null;
    const block = internal ? internal.raw
      : parseDelimited(text, text.includes('\t') ? '\t' : sheet.delim).rows;
    if (!block.length) return;
    const h = block.length;
    const w = Math.max(1, ...block.map((row) => row.length));
    let outH = h, outW = w;
    if (sheetRangeIsMulti() && (b.r2 - b.r1 + 1) % h === 0 && (b.c2 - b.c1 + 1) % w === 0) {
      outH = b.r2 - b.r1 + 1; outW = b.c2 - b.c1 + 1;
    }
    ensureSheetSize(b.r1 + outH, b.c1 + outW);
    pushUndoSnapshot(true);
    if (internal && internal.cut && internal.tabId === tab.id) {
      for (let r = internal.r1; r <= internal.r2; r++) {
        for (let c = internal.c1; c <= internal.c2; c++) if (sheet.rows[r]) sheet.rows[r][c] = '';
      }
    }
    for (let dr = 0; dr < outH; dr++) {
      for (let dc = 0; dc < outW; dc++) {
        const sr = dr % h, sc = dc % w;
        let v = block[sr][sc] ?? '';
        if (internal && !internal.cut && isSheetFormulaText(v)) {
          v = shiftFormulaRefs(v, (b.r1 + dr) - (internal.r1 + sr), (b.c1 + dc) - (internal.c1 + sc));
        }
        sheet.rows[b.r1 + dr][b.c1 + dc] = v;
      }
    }
    if (macroRec.on) {
      if (internal && internal.cut && internal.tabId === tab.id) recordSheetWrite(internal.r1, internal.c1, internal.r2, internal.c2);
      recordSheetWrite(b.r1, b.c1, b.r1 + outH - 1, b.c1 + outW - 1);
    }
    if (internal && internal.cut) sheetClip = null;
    commitSheetToText();
    renderSheet();
    selectSheetCell(b.r1, b.c1, false);
    if (outH > 1 || outW > 1) {
      setSheetRange(b.r1, b.c1, b.r1 + outH - 1, b.c1 + outW - 1);
      sheetRangeEnd = { r: b.r1 + outH - 1, c: b.c1 + outW - 1 };
    } else clearSheetRange();
    showToast(outH * outW > 1 ? `${outH}行×${outW}列を貼り付けました` : '貼り付けました');
  }
  function copySheetSelection(cut) {
    const b = sheetSelectionBounds();
    const raw = [];
    for (let r = b.r1; r <= b.r2; r++) {
      const row = [];
      for (let c = b.c1; c <= b.c2; c++) row.push(sheet.rows[r]?.[c] ?? '');
      raw.push(row);
    }
    const text = sheetSelectionText();
    sheetClip = { text: normalizeClipText(text), raw, ...b, cut: !!cut, tabId: getActiveTab().id };
    renderSheet();
    selectSheetCell(sheet.selR, sheet.selC, false);
    return text;
  }

  // キーボード入力の受け口（PCのみ）。日本語入力(IME)の変換を受けるため、
  // 選択セルの位置に置いた透明なtextareaにフォーカスし、変換中だけ見えるようにする。
  const sheetKeySink = document.createElement('textarea');
  sheetKeySink.className = 'sheet-key-sink';
  sheetKeySink.setAttribute('autocomplete', 'off');
  sheetKeySink.setAttribute('autocapitalize', 'off');
  sheetKeySink.setAttribute('aria-label', 'セル入力');
  sheetKeySink.spellcheck = false;
  sheetKeySink.rows = 1;
  sheetScroll.appendChild(sheetKeySink);
  function positionSheetKeySink() {
    if (!sheet) return;
    const td = sheetTable.querySelector(`td[data-r="${sheet.selR}"][data-c="${sheet.selC}"]`);
    const rect = (td || sheetScroll).getBoundingClientRect();
    sheetKeySink.style.left = rect.left + 'px';
    sheetKeySink.style.top = rect.top + 'px';
    sheetKeySink.style.width = Math.max(40, rect.width) + 'px';
    sheetKeySink.style.minHeight = Math.max(30, rect.height) + 'px';
  }
  function focusSheetGrid() {
    // セルを編集中・関数入力中はフォーカスを奪わない（遅れて届く呼び出しで確定されないように）
    if (sheetTable.querySelector('.sheet-cell-input') || sheetFormulaEdit) return;
    if (sheetLastPointer === 'touch') { sheetScroll.focus({ preventScroll: true }); return; }
    positionSheetKeySink();
    sheetKeySink.focus({ preventScroll: true });
  }
  sheetKeySink.addEventListener('compositionstart', () => {
    positionSheetKeySink();
    sheetKeySink.classList.add('composing');
  });
  sheetKeySink.addEventListener('compositionend', () => {
    const v = sheetKeySink.value;
    sheetKeySink.value = '';
    sheetKeySink.classList.remove('composing');
    if (v && sheet) startSheetCellEdit(v);
  });
  sheetKeySink.addEventListener('input', (e) => {
    if (e.isComposing || sheetKeySink.classList.contains('composing')) return;
    const v = sheetKeySink.value;
    sheetKeySink.value = '';
    if (v && sheet) startSheetCellEdit(v);
  });
  // 表計算の操作モード：auto（マウス＝PC、指＝タッチ）／pc（Excel準拠）／touch（1タップで編集）
  let sheetUxPref = 'auto';
  try { const v = localStorage.getItem('clipage_sheet_ux'); if (v === 'pc' || v === 'touch') sheetUxPref = v; } catch (_) {}
  function sheetUxMode() { return sheetUxPref === 'auto' ? (sheetLastPointer === 'mouse' ? 'pc' : 'touch') : sheetUxPref; }
  function renderSheetUxButton() {
    const btn = document.getElementById('sheetUxBtn');
    if (!btn) return;
    const mode = sheetUxMode();
    const label = { pc: 'PC', touch: 'タッチ' }[mode];
    btn.textContent = sheetUxPref === 'auto' ? `操作:自動(${label})` : `操作:${label}`;
    btn.title = 'セル操作の方式（押すたびに 自動→PC→タッチ）\nPC：クリックで選択、ダブルクリック・F2で編集（Excel準拠）\nタッチ：1タップで編集。長押ししてなぞると範囲選択';
    document.body.classList.toggle('sheet-ux-touch', mode === 'touch');
    document.body.classList.toggle('sheet-ux-pc', mode === 'pc');
  }
  function cycleSheetUx() {
    sheetUxPref = { auto: 'pc', pc: 'touch', touch: 'auto' }[sheetUxPref];
    try { localStorage.setItem('clipage_sheet_ux', sheetUxPref); } catch (_) {}
    renderSheetUxButton();
    const mode = sheetUxMode();
    showToast(sheetUxPref === 'auto'
      ? `操作：自動（マウスはPC、指はタッチ。いまは${mode === 'pc' ? 'PC' : 'タッチ'}）`
      : mode === 'pc' ? '操作：PC（クリックで選択、ダブルクリック・F2で編集）' : '操作：タッチ（1タップで編集）');
  }
  // タッチで「選択中のセルをもう一度タップ」したかは、押した瞬間の状態で判定する
  // （編集中に別セルをタップした場合、確定→選択が先に起きるため）
  let sheetTapOnSelected = null;
  let sheetSkipCellClick = 0; // 関数確定に使ったタップの後続clickを1回だけ捨てる
  document.addEventListener('pointerdown', (e) => {
    const prev = sheetLastPointer;
    sheetLastPointer = e.pointerType === 'mouse' ? 'mouse' : 'touch';
    if (prev !== sheetLastPointer && sheetUxPref === 'auto') renderSheetUxButton();
    const td = sheet && e.target.closest && e.target.closest('#sheetTable td[data-r]');
    sheetTapOnSelected = td && !sheetTable.querySelector('.sheet-cell-input') && !sheetRangeIsMulti() &&
      Number(td.dataset.r) === sheet.selR && Number(td.dataset.c) === sheet.selC ? td : null;
  }, true);
  function setSheetRange(r1, c1, r2, c2) {
    sheetRange = {
      r1: Math.min(r1, r2), c1: Math.min(c1, c2),
      r2: Math.max(r1, r2), c2: Math.max(c1, c2)
    };
    paintSheetRange();
  }
  function clearSheetRange() {
    sheetRange = null;
    sheetRangeAxisHint = null;
    sheetRangeEnd = null;
    paintSheetRange();
  }
  // 描画済みセル・見出しの範囲表示だけを更新（表全体は描き直さない）
  const SHEET_EDGE_CLASSES = ['sheet-rng-t', 'sheet-rng-b', 'sheet-rng-l', 'sheet-rng-r'];
  function paintSheetRange() {
    const R = sheetRange;
    sheetTable.querySelectorAll('td.sheet-in-range').forEach((el) => el.classList.remove('sheet-in-range', ...SHEET_EDGE_CLASSES));
    sheetTable.querySelectorAll('.sheet-head-in-range').forEach((el) => el.classList.remove('sheet-head-in-range'));
    if (R) {
      sheetTable.querySelectorAll('td[data-r]').forEach((td) => {
        const r = Number(td.dataset.r);
        const c = Number(td.dataset.c);
        if (r >= R.r1 && r <= R.r2 && c >= R.c1 && c <= R.c2) {
          td.classList.add('sheet-in-range');
          const edge = sheetRangeEdgeClass(r, c);
          if (edge) td.classList.add(...edge.split(' '));
        }
      });
      sheetTable.querySelectorAll('thead th[data-col]').forEach((th) => {
        const c = Number(th.dataset.col);
        if (c >= R.c1 && c <= R.c2) th.classList.add('sheet-head-in-range');
      });
      sheetTable.querySelectorAll('th[data-row]').forEach((th) => {
        const r = Number(th.dataset.row);
        if (r >= R.r1 && r <= R.r2) th.classList.add('sheet-head-in-range');
      });
    }
    renderAutofillHandle();
    if (sheet) updateStatusBar();
  }
  tableView.addEventListener('pointerdown', (e) => {
    if (!sheet) return;
    if (e.target.closest('.sheet-filter-btn')) { e.preventDefault(); return; }
    const td = e.target.closest('td[data-r]');
    if (!td) return;
    const feInput = formulaEditingInput();
    if (feInput && isFormulaEditValue(feInput.value)) return;
    if (!sheetRangeMode && e.pointerType !== 'mouse') return;
    if (td.querySelector('.sheet-cell-input')) return;
    if (e.target.closest('.sheet-autofill-handle')) return;
    if (sheetTable.querySelector('.sheet-cell-input')) return; // 編集中は確定→選択の流れに任せる
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const r = Number(td.dataset.r), c = Number(td.dataset.c);
    sheetRangeAxisHint = null;
    if (e.shiftKey) {
      extendSheetRange(r, c, false);
    } else {
      clearSheetRange();
      selectSheetCell(r, c, false);
    }
    // 起点は常にアクティブセル（Shift+クリック後のドラッグも同じ起点から）
    sheetRangeDrag = { r: sheet.selR, c: sheet.selC,
      moved: e.shiftKey, mode: sheetRangeMode, lastX: e.clientX, lastY: e.clientY, timer: null };
    if (sheetRangeMode) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (e.pointerType === 'mouse') setTimeout(focusSheetGrid, 0);
  }, true);
  // マウスでの文字選択（青い反転）を出さない
  sheetTable.addEventListener('mousedown', (e) => {
    if (sheetLastPointer !== 'mouse' || sheetTable.querySelector('.sheet-cell-input')) return;
    if (e.target.closest('td[data-r]') && !e.target.closest('.sheet-autofill-handle')) e.preventDefault();
  });
  function updateSheetRangeFromPoint(x, y) {
    if (!sheetRangeDrag) return;
    const el = document.elementFromPoint(x, y);
    const td = el && el.closest ? el.closest('td[data-r]') : null;
    if (!td) return;
    const r = Number(td.dataset.r);
    const c = Number(td.dataset.c);
    if (r !== sheetRangeDrag.r || c !== sheetRangeDrag.c) sheetRangeDrag.moved = true;
    if (sheetRangeDrag.moved) {
      setSheetRange(sheetRangeDrag.r, sheetRangeDrag.c, r, c);
      sheetRangeEnd = { r, c };
    }
  }
  // ドラッグ中、表の端に寄せたら自動スクロールして範囲を伸ばせるようにする
  // （数式ピック／オートフィルと同じ形。仮想化で画面外のセルは描かれていないため、
  // これがないと画面幅・高さを超える範囲をドラッグで選べない）
  function updateSheetRangeAutoScroll() {
    if (!sheetRangeDrag) return;
    if (sheetRangeDrag.timer) {
      clearInterval(sheetRangeDrag.timer);
      sheetRangeDrag.timer = null;
    }
    const rect = sheetScroll.getBoundingClientRect();
    const edge = 36;
    const dx = sheetRangeDrag.lastX < rect.left + edge ? -20
      : sheetRangeDrag.lastX > rect.right - edge ? 20 : 0;
    const dy = sheetRangeDrag.lastY < rect.top + edge ? -20
      : sheetRangeDrag.lastY > rect.bottom - edge ? 20 : 0;
    if (!dx && !dy) return;
    sheetRangeDrag.timer = setInterval(() => {
      if (!sheetRangeDrag) return;
      sheetScroll.scrollLeft += dx;
      sheetScroll.scrollTop += dy;
      updateSheetRangeFromPoint(sheetRangeDrag.lastX, sheetRangeDrag.lastY);
    }, 50);
  }
  window.addEventListener('pointermove', (e) => {
    if (!sheetRangeDrag) return;
    if (e.pointerType !== 'mouse' && !sheetRangeDrag.mode) return;
    sheetRangeDrag.lastX = e.clientX;
    sheetRangeDrag.lastY = e.clientY;
    updateSheetRangeFromPoint(e.clientX, e.clientY);
    updateSheetRangeAutoScroll();
  });
  function endSheetRangeDrag() {
    if (!sheetRangeDrag) return;
    if (sheetRangeDrag.timer) clearInterval(sheetRangeDrag.timer);
    if (sheetRangeDrag.moved || sheetRangeDrag.mode) suppressSheetClickUntil = Date.now() + 120; // ドラッグ直後の合成clickだけ抑える（次の本物のタップを食わない）
    sheetRangeDrag = null;
  }
  window.addEventListener('pointerup', endSheetRangeDrag);
  window.addEventListener('pointercancel', endSheetRangeDrag);
  // タッチ：セルを長押し（約0.4秒）してからなぞると範囲選択。
  // 長押し前に指が動いたら通常のスクロール。範囲選択ボタンも従来どおり使える。
  let sheetLongPress = null;
  sheetScroll.addEventListener('touchstart', (e) => {
    if (!sheet || e.touches.length !== 1 || sheetRangeMode || sheetFormulaEdit) { sheetLongPress = null; return; }
    const td = e.target.closest && e.target.closest('td[data-r]');
    if (!td || td.querySelector('.sheet-cell-input') || sheetTable.querySelector('.sheet-cell-input')) return;
    if (e.target.closest('.sheet-autofill-handle, .sheet-filter-btn')) return;
    const fe = formulaEditingInput();
    if (fe && isFormulaEditValue(fe.value)) return;
    const t = e.touches[0];
    const lp = { x: t.clientX, y: t.clientY, active: false, timer: null };
    lp.timer = setTimeout(() => {
      if (sheetLongPress !== lp) return;
      lp.active = true;
      const r = Number(td.dataset.r), c = Number(td.dataset.c);
      const inRange = sheetRange && r >= sheetRange.r1 && r <= sheetRange.r2 && c >= sheetRange.c1 && c <= sheetRange.c2;
      if (!inRange && !(r === sheet.selR && c === sheet.selC)) { clearSheetRange(); selectSheetCell(r, c, false); }
      sheetRangeDrag = { r: sheet.selR, c: sheet.selC, moved: false, mode: true,
        lastX: lp.x, lastY: lp.y, timer: null };
      document.body.classList.add('sheet-longpress');
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
    }, 400);
    sheetLongPress = lp;
  }, { passive: true });
  sheetScroll.addEventListener('touchmove', (e) => {
    const lp = sheetLongPress;
    if (!lp) return;
    if (!lp.active) {
      const t = e.touches[0];
      if (!t || Math.hypot(t.clientX - lp.x, t.clientY - lp.y) > 8) { clearTimeout(lp.timer); sheetLongPress = null; }
      return;
    }
    if (e.cancelable) e.preventDefault(); // 範囲選択中は画面をスクロールさせない
  }, { passive: false });
  const endLongPress = () => {
    const lp = sheetLongPress;
    if (!lp) return;
    clearTimeout(lp.timer);
    sheetLongPress = null;
    if (lp.active) {
      document.body.classList.remove('sheet-longpress');
      suppressSheetClickUntil = Date.now() + 400;
    }
  };
  sheetScroll.addEventListener('touchend', endLongPress);
  sheetScroll.addEventListener('touchcancel', endLongPress);
  sheetScroll.addEventListener('contextmenu', (e) => {
    if ((sheetLongPress && sheetLongPress.active) || document.body.classList.contains('sheet-longpress')) e.preventDefault();
  });
  // Excel式フィルタ：範囲を見出しにすると見出しセルの右下に▼（列を絞る場合は▶）が付き、
  // それをタップするとモーダル的なチェックリスト＋検索ボックスが出る
  function segDistinctValues(axis, header, index) {
    const counts = new Map();
    if (axis === 'row') {
      for (let r = header + 1; r < sheet.rows.length; r++) {
        const v = String(sheetDisplayValue(r, index));
        counts.set(v, (counts.get(v) || 0) + 1);
      }
    } else {
      for (let c = header + 1; c < sheet.cols; c++) {
        const v = String(sheetDisplayValue(index, c));
        counts.set(v, (counts.get(v) || 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => {
      const na = Number(a[0]);
      const nb = Number(b[0]);
      if (a[0].trim() !== '' && b[0].trim() !== '' && Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
      return a[0].localeCompare(b[0], 'ja', { numeric: true });
    });
  }
  // 選択範囲からフィルタ見出しの仕様を決める。
  // 1行×n列=部分行フィルタ（下を絞る）、n行×1列=部分列フィルタ（右を絞る）。
  // 複数列・複数行を見出しから選んだときは軸ヒントに従う。
  function segSpecForRange() {
    const { r1, c1, r2, c2 } = sheetRange;
    // 1列だけの選択は、列見出しから選んだ場合も含めて必ず右方向（その列の全行に▶）
    const axis = c1 === c2 && r1 !== r2 ? 'col' : (sheetRangeAxisHint || 'row');
    return axis === 'row'
      ? { axis, header: r1, from: c1, to: c2 }
      : { axis, header: c1, from: r1, to: r2 };
  }
  function segMatchesSpec(seg, spec) {
    return seg.axis === spec.axis && seg.header === spec.header &&
      seg.from === spec.from && seg.to === spec.to;
  }
  // 見出しを付ける。同じ軸・同じ見出し行（列）で重なる既存範囲は置き換え、
  // 重なっていた条件は新しい範囲内だけ引き継ぐ
  function ensureSegHeader(spec) {
    const tab = getActiveTab();
    tab.sheetFilterSegments = tab.sheetFilterSegments || [];
    if (tab.sheetFilterSegments.some((seg) => segMatchesSpec(seg, spec))) return false;
    const criteria = {};
    tab.sheetFilterSegments = tab.sheetFilterSegments.filter((seg) => {
      const overlap = seg.axis === spec.axis && seg.header === spec.header &&
        seg.from <= spec.to && spec.from <= seg.to;
      if (overlap) {
        Object.entries(seg.criteria || {}).forEach(([i, q]) => {
          if (Number(i) >= spec.from && Number(i) <= spec.to) criteria[i] = q;
        });
        return false;
      }
      return true;
    });
    tab.sheetFilterSegments.push({ ...spec, criteria });
    return true;
  }
  function segHeaderToast(spec) {
    showToast(spec.axis === 'row'
      ? '見出しセルの右下の▼をタップして絞り込んでください'
      : '見出しセルの右下の▶をタップして絞り込んでください');
  }
  // 「フィルター」ボタン：選択範囲に見出しを付ける／同じ範囲なら解除（Excel式トグル）
  function toggleSegFilterForRange() {
    if (!sheetRange) return;
    const spec = segSpecForRange();
    const tab = getActiveTab();
    tab.sheetFilterSegments = tab.sheetFilterSegments || [];
    const existing = tab.sheetFilterSegments.findIndex((seg) => segMatchesSpec(seg, spec));
    if (existing >= 0) {
      tab.sheetFilterSegments.splice(existing, 1);
      renderSheet();
      scheduleSave();
      showToast('フィルタ見出しを解除しました');
      return;
    }
    // 以前の版で同じ1列に付いた下方向の見出しは、右方向へ置き換える
    if (spec.axis === 'col') {
      tab.sheetFilterSegments = tab.sheetFilterSegments.filter((seg) => !(seg.axis === 'row' &&
        seg.header === spec.from && seg.from === spec.header && seg.to === spec.header));
    }
    ensureSegHeader(spec);
    renderSheet();
    scheduleSave();
    segHeaderToast(spec);
  }
  // 範囲なしで「フィルター」：選択中の見出しセルだけに▼（下方向）。すでに見出しならその範囲を解除
  function toggleSegFilterForCell() {
    const { selR: r, selC: c } = sheet;
    const tab = getActiveTab();
    const at = sheetFilterSegments().findIndex((seg) => seg.axis === 'row'
      ? seg.header === r && c >= seg.from && c <= seg.to
      : seg.header === c && r >= seg.from && r <= seg.to);
    if (at < 0 && String(sheet.rows[r][c] ?? '') === '') return false;
    const spec = { axis: 'row', header: r, from: c, to: c };
    if (at >= 0) tab.sheetFilterSegments.splice(at, 1);
    else ensureSegHeader(spec);
    renderSheet();
    selectSheetCell(r, c, false);
    scheduleSave();
    if (at >= 0) showToast('フィルタ見出しを解除しました');
    else segHeaderToast(spec);
    return true;
  }
  // ▼／▶タップ：その列（行）だけのモーダル的プルダウン（検索ボックス＋チェックリスト）
  function openSegFilterPopover(segIdx, index, anchorBtn) {
    const seg = sheetFilterSegments()[segIdx];
    if (!seg || !sheet) return;
    document.querySelectorAll('.seg-pop-backdrop').forEach((el) => el.remove());
    const values = segDistinctValues(seg.axis, seg.header, index);
    const current = seg.criteria && seg.criteria[index];
    const selected = new Set(
      current && typeof current === 'object' && Array.isArray(current.values)
        ? current.values
        : values.map(([v]) => v));
    const headVal = seg.axis === 'row'
      ? sheetDisplayValue(seg.header, index)
      : sheetDisplayValue(index, seg.header);
    const titleText = (seg.axis === 'row'
      ? `${colName(index)}列${headVal ? `「${headVal}」` : ''}`
      : `${index + 1}行${headVal ? `「${headVal}」` : ''}`) +
      (current ? '（絞込中）' : '');

    const backdrop = document.createElement('div');
    backdrop.className = 'seg-pop-backdrop';
    const box = document.createElement('div');
    box.className = 'seg-pop';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', titleText + 'のフィルタ');
    const title = document.createElement('div');
    title.className = 'seg-pop-title';
    title.textContent = titleText;
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'seg-checklist-search';
    search.placeholder = '値を検索';
    const tools = document.createElement('div');
    tools.className = 'seg-checklist-tools';
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'sheet-btn';
    allBtn.textContent = 'すべて選択';
    const noneBtn = document.createElement('button');
    noneBtn.type = 'button';
    noneBtn.className = 'sheet-btn';
    noneBtn.textContent = 'すべて解除';
    tools.append(allBtn, noneBtn);
    const items = document.createElement('div');
    items.className = 'seg-checklist-items seg-pop-items';
    const footer = document.createElement('div');
    footer.className = 'seg-pop-footer';
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'sheet-btn seg-pop-remove';
    removeBtn.textContent = '見出し解除';
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'sheet-btn';
    cancelBtn.textContent = 'キャンセル';
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'sheet-btn active';
    okBtn.textContent = 'OK';
    footer.append(removeBtn, cancelBtn, okBtn);
    box.append(title, search, tools, items, footer);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
    // pointerupで開くため、同じタップのclickがポップオーバー（OK等）に
    // 落ちて即閉じないよう、開いた直後だけ当たり判定を切る
    box.style.pointerEvents = 'none';
    setTimeout(() => { box.style.pointerEvents = ''; }, 120);

    const matchingValues = () => {
      const q = search.value.toLowerCase();
      return values.filter(([v]) => {
        const labelText = v === '' ? '（空白）' : v;
        return !q || labelText.toLowerCase().includes(q);
      });
    };
    const renderItems = () => {
      items.innerHTML = '';
      matchingValues().forEach(([v, count]) => {
        const label = document.createElement('label');
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = selected.has(v);
        cb.addEventListener('change', () => {
          if (cb.checked) selected.add(v);
          else selected.delete(v);
        });
        const span = document.createElement('span');
        span.textContent = v === '' ? '（空白）' : v;
        const cnt = document.createElement('span');
        cnt.className = 'seg-check-count';
        cnt.textContent = `(${count})`;
        label.append(cb, span, cnt);
        items.appendChild(label);
      });
      if (!items.children.length) items.textContent = '該当する値がありません';
    };
    search.addEventListener('input', renderItems);
    // すべて選択／解除は検索で絞った表示分だけに効く（Excelと同じ）
    allBtn.addEventListener('click', () => {
      matchingValues().forEach(([v]) => selected.add(v));
      renderItems();
    });
    noneBtn.addEventListener('click', () => {
      matchingValues().forEach(([v]) => selected.delete(v));
      renderItems();
    });
    const close = () => {
      backdrop.remove();
      document.removeEventListener('keydown', onKey, true);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', onViewportResize);
      }
    };
    // 検索ボックスに仮想キーボードが出ると下側（OK等）が隠れるので、
    // フォーカス時と表示領域が縮んだときは上部へ寄せて高さも収める
    const pinToTop = () => {
      const vv = window.visualViewport;
      const visibleH = vv ? vv.height : window.innerHeight;
      box.style.top = '12px';
      box.style.maxHeight = Math.max(200, visibleH - 24) + 'px';
    };
    const onViewportResize = () => {
      if (document.activeElement === search) pinToTop();
    };
    search.addEventListener('focus', pinToTop);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportResize);
    }
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    };
    document.addEventListener('keydown', onKey, true);
    backdrop.addEventListener('pointerdown', (e) => {
      if (e.target === backdrop) close();
    });
    cancelBtn.addEventListener('click', close);
    removeBtn.addEventListener('click', () => {
      const tab = getActiveTab();
      const i = (tab.sheetFilterSegments || []).indexOf(seg);
      if (i >= 0) tab.sheetFilterSegments.splice(i, 1);
      close();
      renderSheet();
      scheduleSave();
      showToast('フィルタ見出しを解除しました');
    });
    okBtn.addEventListener('click', () => {
      seg.criteria = seg.criteria || {};
      const all = values.map(([v]) => v);
      if (selected.size === all.length && all.every((v) => selected.has(v))) {
        delete seg.criteria[index]; // 全選択＝この列（行）の条件なし
      } else {
        seg.criteria[index] = { values: [...selected] };
      }
      close();
      renderSheet();
      scheduleSave();
    });
    renderItems();
    // アイコンの近くにプルダウンとして出す（画面端では内側へ寄せる）
    const rect = anchorBtn ? anchorBtn.getBoundingClientRect() : null;
    const margin = 12;
    const width = Math.min(320, window.innerWidth - margin * 2);
    box.style.width = width + 'px';
    const height = box.offsetHeight;
    let left = rect ? rect.right - width : (window.innerWidth - width) / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
    let top = rect ? rect.bottom + 4 : margin;
    if (top + height > window.innerHeight - margin) {
      top = rect ? Math.max(margin, rect.top - height - 4) : margin;
    }
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      search.focus();
    }
  }

  // 表UIのイベント（要素は静的なので一度だけ登録）
  tableView.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.sheet-filter-btn')) { pendingSheetTap = null; return; }
    const td = e.target.closest('td[data-r]');
    const editing = sheetTable.querySelector('.sheet-cell-input');
    if (editing && td && sheet && (Number(td.dataset.r) !== sheet.selR || Number(td.dataset.c) !== sheet.selC)) {
      pendingSheetTap = { r: Number(td.dataset.r), c: Number(td.dataset.c) };
    } else if (!td) {
      pendingSheetTap = null;
    }
  });
  // 列見出し右端／行見出し下端のドラッグでセルサイズ変更
  let sheetSizeDrag = null;
  tableView.addEventListener('pointerdown', (e) => {
    if (!sheet) return;
    const colHead = e.target.closest('thead th[data-col]');
    if (colHead) {
      const rect = colHead.getBoundingClientRect();
      if (rect.right - e.clientX <= 10) {
        sheetSizeDrag = { kind: 'col', index: Number(colHead.dataset.col), start: e.clientX, size: sheetColWidth(Number(colHead.dataset.col)) };
        e.preventDefault();
        return;
      }
    }
    const rowHead = e.target.closest('th[data-row]');
    if (rowHead) {
      const rect = rowHead.getBoundingClientRect();
      if (rect.bottom - e.clientY <= 10) {
        const r = Number(rowHead.dataset.row);
        sheetSizeDrag = { kind: 'row', index: r, start: e.clientY, size: sheetRowHeight(r) || rect.height };
        e.preventDefault();
      }
    }
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!sheetSizeDrag) return;
    if (sheetSizeDrag.kind === 'col') {
      const w = sheetSizeDrag.size + (e.clientX - sheetSizeDrag.start);
      setSheetColWidth(sheetSizeDrag.index, w);
      const col = sheetTable.querySelector(`col[data-col="${sheetSizeDrag.index}"]`);
      if (col) col.style.width = sheetColWidth(sheetSizeDrag.index) + 'px';
    } else {
      const h = sheetSizeDrag.size + (e.clientY - sheetSizeDrag.start);
      setSheetRowHeight(sheetSizeDrag.index, h);
      const th = sheetTable.querySelector(`th[data-row="${sheetSizeDrag.index}"]`);
      if (th && th.parentElement) th.parentElement.style.height = sheetRowHeight(sheetSizeDrag.index) + 'px';
    }
  });
  window.addEventListener('pointerup', () => {
    if (!sheetSizeDrag) return;
    sheetSizeDrag = null;
    scheduleSave();
  });
  function handleSheetFilterButton(fbtn) {
    // 編集中なら先に確定してから開く（確定で表が描き直されても開けるよう再取得）
    const editing = sheetTable.querySelector('.sheet-cell-input');
    if (editing) editing.blur();
    else if (document.activeElement === sheetFormulaInput &&
        setSheetCell(sheet.selR, sheet.selC, sheetFormulaInput.value)) {
      renderSheet();
    }
    const segIdx = Number(fbtn.dataset.segIdx);
    const index = Number(fbtn.dataset.segIndex);
    const anchor = sheetTable.querySelector(
      `.sheet-filter-btn[data-seg-idx="${segIdx}"][data-seg-index="${index}"]`) || fbtn;
    openSegFilterPopover(segIdx, index, anchor);
  }
  // 列見出し／行見出し：Excelと同じく列（行）全体を選ぶだけ。
  // Shift+クリックで複数列（行）へ拡張。絞り込みは選んだ後に「フィルター」ボタンで。
  let sheetHeadShift = false;
  function handleSheetColHead(colHead) {
    const c = Number(colHead.dataset.col);
    if (sheetHeadShift && sheetRange && sheetRangeAxisHint === 'row') selectSheetColumns(sheet.selC, c);
    else { clearSheetRange(); selectSheetColumns(c, c); }
    focusSheetGrid();
  }
  function handleSheetRowHead(rowHead) {
    const r = Number(rowHead.dataset.row);
    if (sheetHeadShift && sheetRange && sheetRangeAxisHint === 'col') selectSheetRows(sheet.selR, r);
    else { clearSheetRange(); selectSheetRows(r, r); }
    focusSheetGrid();
  }
  tableView.addEventListener('pointerdown', (e) => { sheetHeadShift = e.shiftKey; }, true);
  // ドラッグ直後のタップはブラウザがclickを出さないことがあるため、
  // 表のボタン／見出しはタッチのpointerupでも確定し、後続clickは二重実行防止で捨てる
  let sheetTapCandidate = null;
  let sheetTapHandled = { el: null, at: 0 };
  function sheetTapTarget(e) {
    return e.target.closest('.sheet-filter-btn') ||
      e.target.closest('[data-sheet-action]') ||
      e.target.closest('thead th[data-col]') ||
      e.target.closest('th[data-row]');
  }
  tableView.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const el = sheetTapTarget(e);
    sheetTapCandidate = el ? { el, x: e.clientX, y: e.clientY, at: Date.now() } : null;
  }, true);
  window.addEventListener('pointerup', (e) => {
    const cand = sheetTapCandidate;
    sheetTapCandidate = null;
    if (!cand || e.pointerType === 'mouse' || !sheet) return;
    if (Date.now() - cand.at > 700) return;
    if (Math.hypot(e.clientX - cand.x, e.clientY - cand.y) > 12) return;
    const el = cand.el;
    sheetTapHandled = { el, at: Date.now() };
    if (el.classList.contains('sheet-filter-btn')) handleSheetFilterButton(el);
    else if (el.dataset.sheetAction) handleSheetAction(el.dataset.sheetAction);
    else if (el.dataset.col !== undefined && el.closest('thead')) handleSheetColHead(el);
    else if (el.dataset.row !== undefined) handleSheetRowHead(el);
  });
  tableView.addEventListener('click', (e) => {
    const tapEl = sheetTapTarget(e);
    // pointerupで確定済みのタップのclickは捨てる。確定でレイアウトが変わると
    // clickが別のボタンの上に落ちることがある（✓→テキスト表示など）ため、
    // 対象が違っても直後のclickは通さない
    if (Date.now() - sheetTapHandled.at < 700) return;
    if (Date.now() < suppressSheetClickUntil && !tapEl) return;
    const fbtn = e.target.closest('.sheet-filter-btn');
    if (fbtn) { handleSheetFilterButton(fbtn); return; }
    const btn = e.target.closest('[data-sheet-action]');
    if (btn) { handleSheetAction(btn.dataset.sheetAction); return; }
    const td = e.target.closest('td[data-r]');
    if (td) {
      if (formulaPick && document.activeElement === formulaPick.input) return; // 参照ピック直後のクリック
      if (td.querySelector('.sheet-cell-input')) return; // 編集中セルのカーソル移動
      if (e.target.closest('.sheet-autofill-handle')) return;
      if (sheetSkipCellClick) {
        const recent = Date.now() - sheetSkipCellClick < 800;
        sheetSkipCellClick = 0;
        if (recent) return;
      }
      const r = Number(td.dataset.r), c = Number(td.dataset.c);
      const touchUx = sheetUxMode() === 'touch';
      // マウスは押した時点で選択済み（PC操作：ダブルクリックで編集／タッチ操作：そのまま編集）
      if (sheetLastPointer === 'mouse') {
        if (touchUx && !sheetRangeIsMulti() && !sheetRangeMode) { startSheetCellEdit(); return; }
        focusSheetGrid();
        return;
      }
      if (sheetRangeMode) return;
      // タッチ操作：1回のタップで選択して編集に入る（編集中に別セルをタップしたら確定→そのセルを編集）
      if (touchUx) {
        sheetTapOnSelected = null;
        if (!(r === sheet.selR && c === sheet.selC)) { clearSheetRange(); selectSheetCell(r, c, false); }
        else clearSheetRange();
        startSheetCellEdit();
        return;
      }
      // タッチ：1回目のタップで選択、選択中のセルをもう一度タップすると編集（Excelモバイル）
      if (sheetTapOnSelected && r === sheet.selR && c === sheet.selC && !sheetRangeIsMulti()) {
        sheetTapOnSelected = null;
        startSheetCellEdit();
        return;
      }
      if (r === sheet.selR && c === sheet.selC) return; // 編集の確定でこのセルが選ばれた直後
      clearSheetRange();
      selectSheetCell(r, c, false);
      focusSheetGrid();
      return;
    }
    const colHead = e.target.closest('thead th[data-col]');
    if (colHead && sheet) { handleSheetColHead(colHead); return; }
    const rowHead = e.target.closest('th[data-row]');
    if (rowHead && sheet) handleSheetRowHead(rowHead);
  });
  // ダブルクリックで編集（カーソルは末尾＝Excelの編集モード）
  tableView.addEventListener('dblclick', (e) => {
    if (!sheet || sheetLastPointer !== 'mouse') return;
    const td = e.target.closest('td[data-r]');
    if (!td || td.querySelector('.sheet-cell-input') || e.target.closest('.sheet-autofill-handle')) return;
    const fe = formulaEditingInput();
    if (fe && isFormulaEditValue(fe.value)) return;
    e.preventDefault();
    selectSheetCell(Number(td.dataset.r), Number(td.dataset.c), false);
    startSheetCellEdit();
  });
  // 選択中（編集していない）のキー操作：Excel準拠
  sheetScroll.addEventListener('keydown', (e) => {
    if (!sheet) return;
    if (e.target !== sheetKeySink && e.target.closest('input, textarea')) return;
    if (e.isComposing || e.keyCode === 229) return; // 日本語入力の開始は受け口textareaへ
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const done = () => e.preventDefault();
    if (mod && key === 'z') { done(); if (e.shiftKey) performRedo(true); else performUndo(true); return; }
    if (mod && key === 'y') { done(); performRedo(true); return; }
    const arrows = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (arrows[e.key] && !e.altKey) {
      done();
      const [dr, dc] = arrows[e.key];
      if (e.shiftKey) {
        const from = sheetRangeEnd || { r: sheet.selR, c: sheet.selC };
        const to = mod ? sheetJumpTarget(from.r, from.c, dr, dc) : sheetStepTarget(from.r, from.c, dr, dc);
        extendSheetRange(to.r, to.c);
      } else {
        clearSheetRange();
        const to = mod ? sheetJumpTarget(sheet.selR, sheet.selC, dr, dc) : sheetStepTarget(sheet.selR, sheet.selC, dr, dc);
        selectSheetCell(to.r, to.c);
      }
      return;
    }
    if (e.key === 'Home' || (e.key === 'End' && mod)) {
      done();
      const to = e.key === 'End' ? sheetLastUsedCell()
        : { r: mod ? nearestVisibleSheetRow(0) : (sheetRangeEnd || { r: sheet.selR }).r, c: nearestVisibleSheetCol(0) };
      if (e.shiftKey) extendSheetRange(to.r, to.c);
      else { clearSheetRange(); selectSheetCell(to.r, to.c); }
      return;
    }
    if (e.key === 'PageDown' || e.key === 'PageUp') {
      done();
      const zoom = parseFloat(sheetTable.style.zoom) || 1;
      const page = Math.max(1, Math.floor(sheetScroll.clientHeight / (38 * zoom)) - 1);
      const dr = e.key === 'PageDown' ? 1 : -1;
      let at = e.shiftKey ? (sheetRangeEnd || { r: sheet.selR, c: sheet.selC }) : { r: sheet.selR, c: sheet.selC };
      for (let i = 0; i < page; i++) at = sheetStepTarget(at.r, at.c, dr, 0);
      if (e.shiftKey) extendSheetRange(at.r, at.c);
      else { clearSheetRange(); selectSheetCell(at.r, at.c); }
      return;
    }
    if (e.key === 'Enter' && !mod && !e.altKey) { done(); advanceSheetActive(e.shiftKey ? -1 : 1, 0); return; }
    if (e.key === 'Tab') { done(); advanceSheetActive(0, e.shiftKey ? -1 : 1); return; }
    if (e.key === 'F2') { done(); startSheetCellEdit(); return; }
    if (e.key === 'Escape') {
      done();
      if (sheetClip) { clearSheetClip(); renderSheet(); selectSheetCell(sheet.selR, sheet.selC, false); }
      else clearSheetRange();
      return;
    }
    if (e.key === 'Delete') {
      done();
      clearSheetSelection();
      selectSheetCell(sheet.selR, sheet.selC, false);
      return;
    }
    if (e.key === 'Backspace') { done(); startSheetCellEdit(''); return; } // アクティブセルを消して入力開始
    if (key === ' ' && mod && !e.shiftKey) { done(); selectSheetColumns(sheet.selC, sheet.selC); return; }
    if (key === ' ' && e.shiftKey && !mod) { done(); selectSheetRows(sheet.selR, sheet.selR); return; }
    if (mod && key === 'a') { done(); selectAllText(); return; }
    if (mod && key === 'c') { done(); editCopy(false); return; }
    if (mod && key === 'x') { done(); editCopy(true); return; }
    if (mod && key === 'd') { done(); fillSheetDirection('down'); return; }
    if (mod && key === 'r') { done(); fillSheetDirection('right'); return; }
    if (e.key.length === 1 && !mod && !e.altKey) { done(); startSheetCellEdit(e.key); }
  });
  // Excel等からコピーした複数セル（TSV）を選択セル起点に貼り付け
  tableView.addEventListener('paste', (e) => {
    if (!sheet || (e.target !== sheetKeySink && e.target.closest('input, textarea'))) return;
    const text = e.clipboardData && e.clipboardData.getData('text');
    if (!text) return;
    e.preventDefault();
    e.stopPropagation();
    pasteIntoSheet(text);
  });
  // Enter／Escape／✓／✕ で確定・取消した直後の change（blur時）で
  // 移動先セルへ式を書き込んだり途中式を確定したりしないための抑止
  function commitFormulaEdit(moveDown = true, dir = 1) {
    if (!sheet) return;
    suppressSheetFormulaChange = true;
    const target = sheetFormulaEdit || { r: sheet.selR, c: sheet.selC };
    const beforeR = sheet.selR;
    if (setSheetCell(target.r, target.c, sheetFormulaInput.value)) renderSheet();
    endFormulaPick();
    setSheetFormulaEdit(false);
    selectSheetCell(target.r, target.c, false);
    if (moveDown && sheet.selR === beforeR) advanceSheetActive(dir, 0);
    sheetFormulaInput.value = sheet.rows[sheet.selR][sheet.selC] ?? '';
    fitFormulaBar();
    clearFormulaBarMirror();
    focusSheetGrid();
    setTimeout(() => { suppressSheetFormulaChange = false; }, 0);
  }
  function cancelFormulaEdit() {
    if (!sheet) return;
    suppressSheetFormulaChange = true;
    const target = sheetFormulaEdit || { r: sheet.selR, c: sheet.selC };
    endFormulaPick();
    setSheetFormulaEdit(false);
    selectSheetCell(target.r, target.c, false);
    sheetFormulaInput.value = sheet.rows[sheet.selR][sheet.selC] ?? '';
    fitFormulaBar();
    clearFormulaBarMirror();
    focusSheetGrid();
    setTimeout(() => { suppressSheetFormulaChange = false; }, 0);
  }
  sheetFormulaInput.addEventListener('keydown', (e) => {
    if (!sheet) return;
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      const fr = (sheetFormulaEdit || { r: sheet.selR }).r, fc = (sheetFormulaEdit || { c: sheet.selC }).c;
      commitFormulaEdit(false);
      fillSheetRangeWith(sheet.rows[fr][fc] ?? '', fr, fc);
    } else if (e.key === 'Enter' && !e.altKey) {
      e.preventDefault();
      commitFormulaEdit(true, e.shiftKey ? -1 : 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelFormulaEdit();
    }
  });
  sheetNewlineBtn.addEventListener('pointerdown', (e) => e.preventDefault());
  sheetNewlineBtn.addEventListener('click', insertSheetNewline);
  // ピンチ操作で拡大縮小（テキストは文字サイズ、表はズーム倍率）
  let editorFontPx = Math.max(10, Math.min(30, Number(localStorage.getItem('jota_pwa_editor_font')) || 15));
  let sheetZoom = Math.max(0.6, Math.min(2, Number(localStorage.getItem('jota_pwa_sheet_zoom')) || 1));
  function applyEditorFont() {
    editor.style.fontSize = editorFontPx + 'px';
    editorHighlight.style.fontSize = editorFontPx + 'px';
    if (lineGutterInner) lineGutterInner.style.fontSize = Math.max(10, editorFontPx - 3) + 'px';
    gutterCache = { text: null, width: 0, wrap: null };
    if (showLineNumbers && !isVertical) renderLineNumbers();
    syncHighlightScroll();
  }
  function applySheetZoom() {
    sheetTable.style.zoom = sheetZoom;
  }
  function attachPinch(el, getValue, setValue, save) {
    let startDist = 0, startValue = 0;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) { startDist = dist(e.touches); startValue = getValue(); }
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 2 || !startDist) return;
      e.preventDefault();
      setValue(startValue * dist(e.touches) / startDist);
    }, { passive: false });
    el.addEventListener('touchend', () => { if (startDist) { startDist = 0; save(); } });
    el.addEventListener('touchcancel', () => { startDist = 0; });
  }
  attachPinch(editor,
    () => editorFontPx,
    (v) => { editorFontPx = Math.max(10, Math.min(30, v)); applyEditorFont(); },
    () => localStorage.setItem('jota_pwa_editor_font', String(Math.round(editorFontPx * 10) / 10)));
  attachPinch(sheetScroll,
    () => sheetZoom,
    (v) => { sheetZoom = Math.max(0.6, Math.min(2, v)); applySheetZoom(); },
    () => localStorage.setItem('jota_pwa_sheet_zoom', String(Math.round(sheetZoom * 100) / 100)));

  // 縦書き（表示＞縦書き）
  let isVertical = localStorage.getItem('jota_pwa_vertical') === '1';
  let showWhitespace = localStorage.getItem('jota_pwa_whitespace') === '1';
  function applyVertical() {
    document.body.classList.toggle('vertical-writing', isVertical);
    lineGutter.classList.toggle('hidden', !showLineNumbers || isVertical);
    if (!isVertical && showLineNumbers) renderLineNumbers();
    renderHighlight();
    syncHighlightScroll();
    updateFastScrollbar();
  }
  function setVertical(on) {
    isVertical = on;
    localStorage.setItem('jota_pwa_vertical', on ? '1' : '0');
    applyVertical();
    if (isManuscript) {
      msVertical = on;
      localStorage.setItem('jota_pwa_ms_vertical', on ? '1' : '0');
      renderManuscript();
    }
  }
  // 縦書き(vertical-rl)では横スクロールが本軸で、Chrome系は scrollLeft が
  // 右端=0 から左へ進むほど負になる。開始側からの距離(>=0)で扱う。
  let lastVerticalOffset = 0;
  function verticalOffset() { return -editor.scrollLeft; }
  function setVerticalOffset(x) {
    const max = Math.max(0, editor.scrollWidth - editor.clientWidth);
    editor.scrollLeft = -Math.max(0, Math.min(max, x));
    lastVerticalOffset = verticalOffset();
  }
  function editorLineHeightPx() {
    return parseFloat(getComputedStyle(editor).lineHeight) || 23.25;
  }
  sheetFormulaInput.addEventListener('input', () => { fitFormulaBar(); mirrorFormulaBarToCell(); });
  sheetFormulaInput.addEventListener('blur', () => {
    // 確定せずに離れたら（Esc・別セルなど）、セルの表示を元に戻す
    setTimeout(() => { if (document.activeElement !== sheetFormulaInput && !sheetFormulaEdit) clearFormulaBarMirror(); }, 0);
  });
  sheetFormulaInput.addEventListener('change', () => {
    if (suppressSheetFormulaChange) { suppressSheetFormulaChange = false; return; }
    // 関数入力中は blur で確定しない。実機ではセルタップ時に
    // pointerdown を止めても blur/change が来ることがあり、それで確定してしまうと
    // 以後のセル選択がセル入力に吸われる。確定は Enter／✓ のみ。
    if (sheetFormulaEdit) return;
    if (!sheet) return;
    const target = sheetFormulaEdit || { r: sheet.selR, c: sheet.selC };
    if (setSheetCell(target.r, target.c, sheetFormulaInput.value)) {
      renderSheet();
    }
    endFormulaPick();
    setSheetFormulaEdit(false);
    selectSheetCell(target.r, target.c, false);
    sheetFormulaInput.value = sheet.rows[sheet.selR][sheet.selC] ?? '';
  });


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
    if (btnSelectLockBar) btnSelectLockBar.classList.toggle('active', isSelectLocked);
    editor.classList.toggle('select-locked', isSelectLocked);

    lockedSelectionVisual = false;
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
    lockedSelectionVisual = false;
    viewportTransitionUntil = 0;
    viewportTransitionScrollTop = null;
    if (lockedSelectionRestoreTimer) clearTimeout(lockedSelectionRestoreTimer);
    if (btnSelectLockBar) btnSelectLockBar.classList.remove('active');
    selectAnchor = null;
    selectFocus = null;
    scrollDeltaAcc = 0;
    btnSelectLock.classList.remove('active');
    editor.classList.remove('select-locked');
  }

  function getLockedRange() {
    if (!isSelectLocked || selectAnchor === null || selectFocus === null) return null;
    return {
      start: Math.min(selectAnchor, selectFocus),
      end: Math.max(selectAnchor, selectFocus),
      direction: selectFocus < selectAnchor ? 'backward' : 'forward'
    };
  }

  function restoreLockedSelection(scrollTop = null) {
    const range = getLockedRange();
    if (!range) return false;
    const savedScroll = scrollTop === null ? editor.scrollTop : scrollTop;
    try {
      editor.setSelectionRange(range.start, range.end, range.direction);
    } catch (_) {
      return false;
    }
    editor.scrollTop = savedScroll;
    lastScrollTop = editor.scrollTop;
    syncHighlightScroll();
    return true;
  }

  // 仮想キーボードをスワイプで下ろすと、OSがtextareaのネイティブ選択を
  // 解除したりblurしたりすることがある。選択ロックの範囲自体は保持し、
  // 背面レイヤーに選択色を残したうえで、落ち着いた時点で範囲を戻す。
  function preserveLockedSelectionDuringViewportChange() {
    if (!getLockedRange()) return;
    if (viewportTransitionScrollTop === null) viewportTransitionScrollTop = editor.scrollTop;
    viewportTransitionUntil = Date.now() + 900;
    suppressScrollSelection = true;
    lockedSelectionVisual = true;
    scrollDeltaAcc = 0;
    renderHighlight();
    updateStatusBar();

    if (lockedSelectionRestoreTimer) clearTimeout(lockedSelectionRestoreTimer);
    lockedSelectionRestoreTimer = setTimeout(() => {
      const savedScroll = viewportTransitionScrollTop;
      restoreLockedSelection(savedScroll);
      viewportTransitionScrollTop = null;
      suppressScrollSelection = false;
      renderHighlight();
      updateStatusBar();
      updateFastScrollbar();
    }, 260);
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
    let lineIdx = 0, start = 0, i;
    while ((i = text.indexOf('\n', start)) >= 0 && i < clamped) { lineIdx++; start = i + 1; }
    return { lineIdx, col: clamped - start };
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
    if (isVertical) {
      const columns = buildVerticalColumns(text);
      const colIdx = Math.max(0, columns.findIndex((c) => pos >= c.start && pos <= c.end));
      const approxX = colIdx * lineHeight;
      const off = verticalOffset();
      if (approxX < off + lineHeight) {
        setVerticalOffset(approxX - lineHeight);
      } else if (approxX > off + editor.clientWidth - lineHeight * 2) {
        setVerticalOffset(approxX - editor.clientWidth + lineHeight * 2.5);
      }
    } else if (approxY < editor.scrollTop + lineHeight) {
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

  function currentCaretFocus() {
    return isSelectLocked && selectFocus !== null
      ? selectFocus
      : (editor.selectionDirection === 'backward' ? editor.selectionStart : editor.selectionEnd);
  }
  function nextCodePointIndex(text, pos) {
    if (pos >= text.length) return text.length;
    return pos + String.fromCodePoint(text.codePointAt(pos)).length;
  }
  function prevCodePointIndex(text, pos) {
    if (pos <= 0) return 0;
    let p = pos - 1;
    // サロゲートペアの途中なら先頭まで戻す
    if (p > 0) {
      const hi = text.charCodeAt(p - 1);
      const lo = text.charCodeAt(p);
      if (hi >= 0xd800 && hi <= 0xdbff && lo >= 0xdc00 && lo <= 0xdfff) p -= 1;
    }
    return p;
  }
  // 論理方向（left=前の文字、right=次の文字、up/down=前後の論理行）
  function logicalCaretTarget(direction, currentFocus, lineStep = 1) {
    const text = editor.value;
    if (direction === 'left') return prevCodePointIndex(text, currentFocus);
    if (direction === 'right') return nextCodePointIndex(text, currentFocus);
    if (direction === 'up') {
      const { lineIdx, col } = getLineAndCol(text, currentFocus);
      return lineIdx === 0 ? 0 : getOffsetFromLineCol(text, lineIdx - lineStep, col);
    }
    if (direction === 'down') {
      const { lineIdx, col } = getLineAndCol(text, currentFocus);
      const totalLines = text.split('\n').length;
      return lineIdx >= totalLines - 1 ? text.length : getOffsetFromLineCol(text, lineIdx + lineStep, col);
    }
    if (direction === 'home') {
      const { lineIdx } = getLineAndCol(text, currentFocus);
      return getOffsetFromLineCol(text, lineIdx, 0);
    }
    if (direction === 'end') {
      const { lineIdx } = getLineAndCol(text, currentFocus);
      const lines = text.split('\n');
      return getOffsetFromLineCol(text, lineIdx, lines[lineIdx].length);
    }
    return currentFocus;
  }
  // 縦書き通常表示の列移動。折返しで生じた列も含め、同じ段の隣の列へ移る。
  // 列容量は表示高さ÷文字サイズ（全角=1em換算）で見積もる。
  function buildVerticalColumns(text) {
    const style = getComputedStyle(editor);
    const fontSize = parseFloat(style.fontSize) || 15;
    const pad = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
    const capacity = isWordWrap
      ? Math.max(1, (editor.clientHeight - pad) / fontSize)
      : Infinity;
    const charEm = (ch) => {
      const cp = ch.codePointAt(0);
      if (cp < 0x20) return 0;
      if (cp < 0x7f) return 0.55;
      if (cp >= 0xff61 && cp <= 0xff9f) return 0.5;
      return 1;
    };
    // 視覚列の一覧（論理行を容量で折る）
    const columns = [];
    let lineStart = 0;
    const logicalLines = text.split('\n');
    logicalLines.forEach((lineText, li) => {
      let colStart = lineStart;
      let used = 0;
      const positions = [{ index: colStart, offset: 0 }];
      for (let i = 0; i < lineText.length;) {
        const ch = String.fromCodePoint(lineText.codePointAt(i));
        const w = charEm(ch);
        if (used > 0 && used + w > capacity) {
          columns.push({ start: colStart, end: lineStart + i, positions: positions.slice() });
          colStart = lineStart + i;
          used = 0;
          positions.length = 0;
          positions.push({ index: colStart, offset: 0 });
        }
        used += w;
        i += ch.length;
        positions.push({ index: lineStart + i, offset: used });
      }
      columns.push({ start: colStart, end: lineStart + lineText.length, positions: positions.slice() });
      lineStart += lineText.length + 1;
    });
    return columns;
  }
  function verticalColumnTarget(currentFocus, delta) {
    const text = editor.value;
    const columns = buildVerticalColumns(text);
    let colIdx = columns.findIndex((c) => currentFocus >= c.start && currentFocus <= c.end);
    if (colIdx < 0) colIdx = delta > 0 ? columns.length - 1 : 0;
    const targetIdx = colIdx + delta;
    if (targetIdx < 0) return 0;
    if (targetIdx >= columns.length) return text.length;
    const from = columns[colIdx];
    let rowOffset = 0;
    for (const p of from.positions) {
      if (p.index <= currentFocus) rowOffset = p.offset;
    }
    const target = columns[targetIdx];
    let best = target.positions[0].index;
    for (const p of target.positions) {
      if (p.offset <= rowOffset + 0.01) best = p.index;
      else break;
    }
    return best;
  }
  // 見た目の方向（画面上の上下左右）から移動先を決める。
  // 原稿用紙では用紙の向き、通常表示では縦書き設定に従う。
  function visualCaretTarget(visual, currentFocus) {
    if (isManuscript) return manuscriptVisualTarget(currentFocus, visual);
    if (visual === 'home' || visual === 'end') {
      return logicalCaretTarget(visual, currentFocus);
    }
    if (isVertical) {
      // 縦書き：下＝次の文字、上＝前の文字、左＝次の列、右＝前の列
      if (visual === 'down') return logicalCaretTarget('right', currentFocus);
      if (visual === 'up') return logicalCaretTarget('left', currentFocus);
      if (visual === 'left') return verticalColumnTarget(currentFocus, 1);
      if (visual === 'right') return verticalColumnTarget(currentFocus, -1);
    }
    return logicalCaretTarget(visual, currentFocus);
  }
  function applyCaretTarget(newPos, extendSelection = false, preserveScroll = false) {
    const clamped = Math.max(0, Math.min(editor.value.length, newPos));
    if (isSelectLocked && selectAnchor !== null) {
      applyLockRange(clamped, preserveScroll);
    } else if (extendSelection) {
      const anchor = editor.selectionDirection === 'backward'
        ? editor.selectionEnd : editor.selectionStart;
      editor.setSelectionRange(
        Math.min(anchor, clamped), Math.max(anchor, clamped),
        clamped < anchor ? 'backward' : 'forward');
    } else {
      const savedScroll = editor.scrollTop;
      editor.setSelectionRange(clamped, clamped);
      if (preserveScroll) editor.scrollTop = savedScroll;
    }
    if (!preserveScroll && !isManuscript) ensureCaretVisible(clamped);
    renderHighlight();
    updateStatusBar();
  }
  function moveCaret(direction, lineStep = 1, preserveScroll = false) {
    const currentFocus = currentCaretFocus();
    applyCaretTarget(
      logicalCaretTarget(direction, currentFocus, lineStep), false, preserveScroll);
  }
  function moveCaretVisual(visual, extendSelection = false) {
    const currentFocus = currentCaretFocus();
    applyCaretTarget(visualCaretTarget(visual, currentFocus), extendSelection, false);
  }

  function handleScrollSelectionSync() {
    const currentTop = editor.scrollTop;
    // 縦書きでは横スクロール量(開始側からの距離)の変化を行方向の変化として扱う
    const deltaY = isVertical
      ? verticalOffset() - lastVerticalOffset
      : currentTop - lastScrollTop;
    lastScrollTop = currentTop;
    lastVerticalOffset = verticalOffset();

    if (suppressScrollSelection || Date.now() < viewportTransitionUntil || !isSelectLocked || selectAnchor === null) {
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

  // 編集メニュー：切り取り／コピー／貼り付け／削除
  // テキスト表示では選択範囲（選択ロック中はロック範囲）、
  // 表計算表示では選択セル／範囲（TSV形式）を対象にする。
  function currentEditRange() {
    const locked = getLockedRange();
    if (locked) return { start: locked.start, end: locked.end };
    return { start: editor.selectionStart, end: editor.selectionEnd };
  }
  function replaceEditorRange(start, end, text) {
    pushUndoSnapshot(true);
    editor.value = editor.value.slice(0, start) + text + editor.value.slice(end);
    const caret = start + text.length;
    editor.focus();
    editor.setSelectionRange(caret, caret);
    if (isSelectLocked) { selectAnchor = caret; selectFocus = caret; }
    const tab = getActiveTab();
    if (tab) tab.content = editor.value;
    renderHighlight();
    updateStatusBar();
    renderTabs();
    scheduleSave();
    if (isManuscript) renderManuscript();
  }
  async function writeClipboardText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) {}
      ta.remove();
      return ok;
    }
  }
  function sheetSelectionBounds() {
    if (sheetRange) return sheetRange;
    return { r1: sheet.selR, c1: sheet.selC, r2: sheet.selR, c2: sheet.selC };
  }
  function sheetSelectionText() {
    // Excel互換のTSV：タブ・改行・引用符を含むセルは引用符で囲む。
    // 囲まないとセル内改行のあるセルを貼り付けたときに複数行へ割れてしまう。
    const esc = (v) => {
      const s = v == null ? '' : String(v);
      return /[\t\n\r"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const b = sheetSelectionBounds();
    const rows = [];
    for (let r = b.r1; r <= b.r2; r++) {
      const cells = [];
      for (let c = b.c1; c <= b.c2; c++) {
        const raw = sheet.rows[r]?.[c] ?? '';
        cells.push(esc(isSheetFormulaText(raw) ? sheetDisplayValue(r, c) : raw));
      }
      rows.push(cells.join('\t'));
    }
    return rows.join('\n');
  }
  function clearSheetSelection() {
    const b = sheetSelectionBounds();
    pushUndoSnapshot(true);
    for (let r = b.r1; r <= b.r2; r++) {
      for (let c = b.c1; c <= b.c2; c++) {
        if (sheet.rows[r]) sheet.rows[r][c] = '';
      }
    }
    commitSheetToText();
    renderSheet();
    if (macroRec.on) recordSheetWrite(b.r1, b.c1, b.r2, b.c2);
  }
  async function editCopy(cut) {
    if (isTableMode() && sheet) {
      // Excel同様、切り取りは貼り付けた時点で元を消す（それまで点線で囲む）
      const ok = await writeClipboardText(copySheetSelection(cut));
      if (!ok) { clearSheetClip(); renderSheet(); showToast('コピーできませんでした'); return; }
      showToast(cut ? '切り取りました（貼り付け先を選んで貼り付け）' : 'コピーしました');
      return;
    }
    const { start, end } = currentEditRange();
    if (end <= start) { showToast('選択範囲がありません'); return; }
    const ok = await writeClipboardText(editor.value.slice(start, end));
    if (!ok) { showToast('コピーできませんでした'); return; }
    if (cut) replaceEditorRange(start, end, '');
    else { editor.focus(); editor.setSelectionRange(start, end); }
    showToast(cut ? '切り取りました' : 'コピーしました');
  }
  async function editPaste() {
    let text = '';
    try {
      text = await navigator.clipboard.readText();
    } catch (e) {
      showToast('貼り付けできませんでした（長押しメニューから貼り付けてください）');
      return;
    }
    if (!text) { showToast('クリップボードが空です'); return; }
    if (isTableMode() && sheet) {
      // 通常の貼り付け（Ctrl+V）と同じく引用符付きTSV/CSVとして読む
      pasteIntoSheet(text);
      return;
    }
    const { start, end } = currentEditRange();
    replaceEditorRange(start, end, text);
    showToast('貼り付けました');
  }
  function editDelete() {
    if (isTableMode() && sheet) {
      clearSheetSelection();
      showToast('削除しました');
      return;
    }
    const { start, end } = currentEditRange();
    if (end <= start) { showToast('選択範囲がありません'); return; }
    replaceEditorRange(start, end, '');
    showToast('削除しました');
  }

  function selectAllText() {
    if (isTableMode() && sheet) {
      // 表計算では隠れたテキストではなくセル範囲を選ぶ。
      // 最低20×20の空き部分まで選ぶとコピーが空タブだらけになるので、
      // データのある範囲（末尾の空行・空列を除く）を全選択とする。
      const used = trimmedSheetRows(sheet.rows);
      const r2 = Math.max(0, used.length - 1);
      const c2 = Math.max(0, (used[0] ? used[0].length : 1) - 1);
      selectSheetCell(0, 0, false);
      setSheetRange(0, 0, r2, c2);
      sheetRangeEnd = { r: r2, c: c2 };
      focusSheetGrid();
      return;
    }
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
    if (isVertical) setVerticalOffset(0);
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
    if (isVertical) setVerticalOffset(editor.scrollWidth);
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

    restoreLockedSelection();
    const lockedRange = getLockedRange();
    const hasSelection = lockedRange
      ? lockedRange.end > lockedRange.start
      : editor.selectionEnd > editor.selectionStart;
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
      case 'selectAll':
        hideContextMenu();
        selectAllText();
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
      case 'openFile':
        requestOpenFiles();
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
    }, 800);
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
    }, 800);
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
      const flags = searchCaseSensitive ? 'gm' : 'gim';
      return new RegExp(pattern, flags);
    } catch (e) {
      return null;
    }
  }

  function runSearch(jumpToNearest = true, focusEditor = true) {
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
      selectMatch(idx, focusEditor);
    } else {
      searchCount.textContent = `0/${searchMatches.length}`;
      renderHighlight();
    }
  }

  function selectMatch(idx, focusEditor = true) {
    if (searchMatches.length === 0) return;
    currentMatchIdx = (idx + searchMatches.length) % searchMatches.length;
    const m = searchMatches[currentMatchIdx];
    if (isTableMode()) {
      const before = editor.value.slice(0, m.start);
      const r = before.split('\n').length - 1;
      const lineStart = before.lastIndexOf('\n') + 1;
      const c = before.slice(lineStart).split(sheet.delim).length - 1;
      selectSheetCell(r, c);
      searchCount.textContent = `${currentMatchIdx + 1}/${searchMatches.length}`;
      return;
    }
    if (focusEditor) editor.focus();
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
    if (isVertical) {
      setVerticalOffset(ratio * editor.scrollWidth - editor.clientWidth * 0.4);
    } else {
      editor.scrollTop = targetTop;
    }
    if (liteMode && document.activeElement === editor) revealSelectionNatively();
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
    { ext: 'tsv', label: 'TSV' },
    { ext: 'xlsx', label: 'Excel' },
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
      const tabCounts = lines.map((l) => (l.match(/\t/g) || []).length);
      if (tabCounts[0] >= 1 && tabCounts.every((c) => c === tabCounts[0])) {
        addScore('tsv', 60);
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
    // 表らしい内容・タブでは xlsx も推定候補に入れる（保存でそのまま出力できる）
    const sheetLike = detected.ext === 'csv' || detected.ext === 'tsv' ||
      !!sheetDelimiterForTab(tab) || tab.viewMode === 'table';
    if (sheetLike && !detected.candidates.includes('xlsx')) {
      detected.candidates = [detected.candidates[0], 'xlsx',
        ...detected.candidates.slice(1)].slice(0, 8);
    }
    if (tab.fileName) {
      const ext = (tab.fileName.match(/\.([^.]+)$/) || [])[1];
      if (ext && !detected.candidates.includes(ext.toLowerCase())) {
        detected.candidates = [ext.toLowerCase(), ...detected.candidates].slice(0, 8);
      } else if (ext) {
        detected.candidates = [ext.toLowerCase(), ...detected.candidates.filter((e) => e !== ext.toLowerCase())];
      }
      return { filename: tab.fileName, detected };
    }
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
      const rawBytes = file.contentBytes || encoder.encode(file.content);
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
  // xlsx出力（外部依存ゼロ：OOXMLを自前ZIPで生成）
  // 数式・数値・文字列（inlineStr）・列幅・行高・枠固定・折り返しを出す
  // ==========================================
  function xmlEscape(text) {
    return String(text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      // XML 1.0で使えない制御文字を除去（タブ・改行は保持）
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
  }
  function xlsxFormulaText(raw) {
    // +SUM(...) は SUM(...) として出す。; 区切りは文字列外だけ , に寄せる
    let src = raw.slice(1);
    let out = '';
    let inStr = false;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === '"') {
        if (inStr && src[i + 1] === '"') { out += '""'; i++; continue; }
        inStr = !inStr;
        out += ch;
      } else if (ch === ';' && !inStr) {
        out += ',';
      } else {
        out += ch;
      }
    }
    return out
      .replace(/\bFILTER\s*\(/gi, '_xlfn._xlws.FILTER(')
      .replace(/\b(UNIQUE|SORT|TRANSPOSE|XLOOKUP|TEXTJOIN|IFS|MAXIFS|MINIFS)\s*\(/gi,
        '_xlfn.$1(');
  }
  function buildXlsxSheetXml(rows, tab, nameOf, isActive) {
    const excelRef = (name) => {
      const t = resolveTabBySheetName(name);
      return t && nameOf.has(t) ? `'${nameOf.get(t).replace(/'/g, "''")}'!` : null;
    };
    const cols = Math.max(1, ...rows.map((r) => r.length));
    let colsXml = '<cols>';
    for (let c = 0; c < cols; c++) {
      const w = Math.max(4, Math.round((sheetColWidth(c, tab) / 7.5) * 100) / 100);
      colsXml += `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`;
    }
    colsXml += '</cols>';
    const freeze = (tab && tab.sheetFreeze) || { rows: 0, cols: 0 };
    let viewXml = `<sheetViews><sheetView${isActive ? ' tabSelected="1"' : ''} workbookViewId="0">`;
    if (freeze.rows > 0 || freeze.cols > 0) {
      const topLeft = colName(freeze.cols) + (freeze.rows + 1);
      const pane = freeze.rows > 0 && freeze.cols > 0 ? 'bottomRight'
        : freeze.rows > 0 ? 'bottomLeft' : 'topRight';
      viewXml += `<pane${freeze.cols ? ` xSplit="${freeze.cols}"` : ''}` +
        `${freeze.rows ? ` ySplit="${freeze.rows}"` : ''}` +
        ` topLeftCell="${topLeft}" activePane="${pane}" state="frozen"/>` +
        `<selection pane="${pane}" activeCell="${topLeft}" sqref="${topLeft}"/>`;
    }
    viewXml += '</sheetView></sheetViews>';
    const numRe = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?$/;
    let rowsXml = '';
    rows.forEach((row, r) => {
      const rh = sheetRowHeight(r, tab);
      let cells = '';
      row.forEach((raw, c) => {
        const value = raw ?? '';
        if (value === '') return;
        const ref = colName(c) + (r + 1);
        const wrap = value.includes('\n') ? ' s="1"' : '';
        if (isSheetFormulaText(value)) {
          const display = sheet && sheet.tabId === (tab && tab.id)
            ? sheetDisplayValue(r, c) : '';
          const f = `<f>${xmlEscape(mapSheetRefs(xlsxFormulaText(value), excelRef))}</f>`;
          if (display !== '' && numRe.test(String(display).trim())) {
            cells += `<c r="${ref}"${wrap}>${f}<v>${String(display).trim()}</v></c>`;
          } else if (display !== '' && !String(display).startsWith('#')) {
            cells += `<c r="${ref}" t="str"${wrap}>${f}<v>${xmlEscape(display)}</v></c>`;
          } else {
            cells += `<c r="${ref}"${wrap}>${f}</c>`;
          }
        } else if (numRe.test(value.trim())) {
          cells += `<c r="${ref}"${wrap}><v>${value.trim()}</v></c>`;
        } else {
          cells += `<c r="${ref}" t="inlineStr"${wrap}><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
        }
      });
      if (cells || rh) {
        rowsXml += `<row r="${r + 1}"${rh ? ` ht="${Math.round(rh * 0.75 * 100) / 100}" customHeight="1"` : ''}>${cells}</row>`;
      }
    });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      viewXml +
      `<sheetFormatPr defaultRowHeight="15"/>${colsXml}<sheetData>${rowsXml}</sheetData></worksheet>`;
  }
  // 数式の中のシート参照を順に渡す（文字列の中は対象外）。fn が文字列を返したら置き換える
  function mapSheetRefs(formula, fn) {
    return formula.split(/("(?:[^"]|"")*")/).map((part, i) => i % 2 ? part
      : part.replace(/'((?:[^']|'')+)'!|([^\s!(),:+\-*/^&=<>;"']+)!/g, (m, q, plain) =>
        fn((q || plain).replace(/''/g, "'")) ?? m)).join('');
  }
  // そのタブを開いているのと同じ状態で計算・参照の解決をする
  function withSheetOf(tab, rows, fn) {
    if (sheet && sheet.tabId === tab.id) return fn();
    const prev = sheet;
    sheet = { tabId: tab.id, delim: sheetDelimiterForTab(tab) || ',', rows,
      cols: Math.max(1, ...rows.map((r) => r.length)), selR: 0, selC: 0, trailingNewline: false };
    try { return fn(); } finally { sheet = prev; }
  }
  function referencedTabs(tab) {
    const out = new Set();
    const rows = sheetRowsForTab(tab);
    withSheetOf(tab, rows, () => rows.forEach((row) => row.forEach((cell) => {
      if (!cell || !cell.includes('!') || !isSheetFormulaText(cell)) return;
      mapSheetRefs(cell, (name) => {
        const t = resolveTabBySheetName(name);
        if (t && t !== tab) out.add(t);
      });
    })));
    return out;
  }
  // 選んだタブと、そこから参照されているタブ（参照先の参照先も）
  function withReferencedTabs(selected, refsOf = referencedTabs) {
    const all = new Set(selected);
    all.forEach((t) => refsOf(t).forEach((r) => all.add(r))); // 途中で増えた分も順に回る
    return all;
  }
  function assignXlsxSheetNames(sheetTabs) {
    const used = new Set(['history']); // Excelの予約名。大文字小文字は区別されない
    sheetTabs.forEach((entry, idx) => {
      const base = sheetNameOf(entry.tab).replace(/[\[\]:*?/\\]/g, ' ').replace(/^[\s']+|[\s']+$/g, '') || 'Sheet' + (idx + 1);
      let name = base.slice(0, 31);
      let n = 2;
      while (used.has(name.toLowerCase())) {
        const suffix = ' (' + n++ + ')';
        name = base.slice(0, 31 - suffix.length) + suffix;
      }
      used.add(name.toLowerCase());
      entry.sheetName = name;
    });
  }
  // selected: 出力するタブ（1つでも配列でもよい）。参照先は自動で加わり、シートはタブの並び順になる
  async function buildXlsxBlob(selected) {
    const picked = [].concat(selected);
    const included = withReferencedTabs(picked);
    const sheetTabs = tabs.filter((t) => included.has(t))
      .map((t) => ({ tab: t, rows: trimmedSheetRows(sheetRowsForTab(t)) }));
    assignXlsxSheetNames(sheetTabs);
    const nameOf = new Map(sheetTabs.map((e) => [e.tab, e.sheetName]));
    const activeIdx = Math.max(0, sheetTabs.findIndex((e) => e.tab === (picked.find((t) => t.id === activeTabId) || picked[0])));
    exportRowsCache = new Map(sheetTabs.map((e) => [e.tab.id, e.rows]));
    try {
      sheetTabs.forEach((e, idx) => {
        e.xml = withSheetOf(e.tab, e.rows, () => buildXlsxSheetXml(e.rows, e.tab, nameOf, idx === activeIdx));
      });
    } finally { exportRowsCache = null; }
    const overrides = sheetTabs.map((_, idx) =>
      `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    ).join('');
    const sheetsXml = sheetTabs.map((entry, idx) =>
      `<sheet name="${xmlEscape(entry.sheetName)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
    ).join('');
    const relsXml = sheetTabs.map((_, idx) =>
      `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    ).join('') +
      `<Relationship Id="rId${sheetTabs.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;
    const files = [
      { name: '[Content_Types].xml', content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        overrides +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>' },
      { name: '_rels/.rels', content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>' },
      { name: 'xl/workbook.xml', content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        `<bookViews><workbookView activeTab="${activeIdx}"/></bookViews><sheets>${sheetsXml}</sheets>` +
        '<calcPr fullCalcOnLoad="1"/></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        relsXml +
        '</Relationships>' },
      { name: 'xl/styles.xml', content:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill>' +
        '<fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border/></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="2">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1">' +
        '<alignment wrapText="1" vertical="top"/></xf>' +
        '</cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>' },
      ...sheetTabs.map((entry, idx) => ({
        name: `xl/worksheets/sheet${idx + 1}.xml`,
        content: entry.xml
      }))
    ];
    const blob = await createZipBlob(files);
    return new Blob([blob],
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  async function exportSheetXlsx(filenameOverride) {
    const tab = getActiveTab();
    if (!tab) return;
    // 編集中の内容を先に確定してから出す
    if (sheetFormulaEdit) commitFormulaEdit(false);
    const inline = sheetTable.querySelector('.sheet-cell-input');
    if (inline) inline.blur();
    let fname = filenameOverride || ((sheetNameOf(tab) || 'sheet').replace(/[\\/:*?"<>|]/g, '_') + '.xlsx');
    let selected = [tab];
    const list = tabs.filter((t) => t === tab || isSheetTab(t));
    if (list.length > 1) {
      const picked = await pickXlsxTabs(list, tab, fname);
      if (!picked) return false;
      selected = picked.tabs;
      fname = picked.filename;
    }
    triggerDownload(await buildXlsxBlob(selected), fname);
    const count = withReferencedTabs(selected).size;
    showToast(`「${fname}」を出力しました` + (count > 1 ? `（${count}シート）` : ''));
    return true;
  }
  // どの表を1つのxlsxにまとめるか。最初は開いているタブ（と参照先）だけ
  function pickXlsxTabs(list, current, defaultName) {
    const cache = new Map();
    const refsOf = (t) => { if (!cache.has(t)) cache.set(t, referencedTabs(t)); return cache.get(t); };
    const chosen = new Set([current]);
    withReferencedTabs([current], refsOf).forEach((t) => { if (!list.includes(t)) list.push(t); });
    list.sort((a, b) => tabs.indexOf(a) - tabs.indexOf(b));
    return BookKit.checkDialog({
      title: 'xlsx出力：シートにするタブ',
      items: list.map((t) => ({ label: tabPath(t) || getTabDisplayTitle(t), note: t === current ? '開いているタブ' : '' })),
      state: () => {
        const all = withReferencedTabs(chosen, refsOf);
        return list.map((t) => {
          const needed = withReferencedTabs([...chosen].filter((x) => x !== t), refsOf).has(t);
          return { checked: all.has(t), locked: needed, note: needed ? '数式で参照されているため一緒に出力' : '' };
        });
      },
      toggle: (i, on) => { if (on) chosen.add(list[i]); else chosen.delete(list[i]); },
      nameLabel: 'ファイル名', name: defaultName, okText: '出力'
    }).then((name) => {
      if (name === null) return null;
      let filename = name.trim().replace(/[\\/:*?"<>|]/g, '_') || defaultName;
      if (!/\.xlsx$/i.test(filename)) filename += '.xlsx';
      return { tabs: [...chosen], filename };
    });
  }


  // ==========================================
  // 12.4 Python 実行（.py タブ。端末のブラウザ内で動く。実体は py-runner.js）
  // ==========================================
  const PY_FONT_URL = 'https://files.pythonhosted.org/packages/32/d8/7c0487747902ced21faf4cc6f9cfd8467a845261908dbdaf9e256faa9119/matplotlib_fontja-1.1.0-py2.py3-none-any.whl'; // matplotlib の日本語表示用（IPAexゴシック）
  const PY_IDLE_MS = 5 * 60 * 1000;
  const pyBar = document.getElementById('pyBar');
  const pyRunBtn = document.getElementById('pyRun');
  const pyStatus = document.getElementById('pyStatus');
  const pyTools = document.getElementById('pyTools');
  const pyResult = document.getElementById('pyResult');
  const pyOut = document.getElementById('pyOut');
  const pyInputRow = document.getElementById('pyInputRow');
  const pyInput = document.getElementById('pyInput');
  let pyWorker = null;
  let pyRunning = false;
  let pyOpen = false;       // 結果欄を開いているか
  let pyTabId = null;       // 実行した（拡張子が .py でない場合もある）タブ
  let pyPaths = new Map();  // Python に渡したパス -> タブid
  let pyInputId = null;
  let pyTick = null;
  let pyIdle = null;
  let pyOutLen = 0;
  let pyUrls = [];

  function isPyTab(t) {
    return !!t && /\.py$/i.test(tabPath(t) || t.title || '') && !isMacroTab(t);
  }
  function syncPyBar() {
    const tab = getActiveTab();
    const show = !!tab && (isPyTab(tab) || (pyOpen && tab.id === pyTabId)) && !editorWrapper.classList.contains('hidden');
    pyBar.classList.toggle('hidden', !show);
    pyResult.classList.toggle('hidden', !show || !pyOpen);
    pyTools.classList.toggle('hidden', !pyOpen);
  }
  function pyAppend(node) {
    const follow = pyOut.scrollHeight - pyOut.scrollTop - pyOut.clientHeight < 40;
    pyOut.appendChild(node);
    pyOutLen += node.textContent.length;
    while (pyOutLen > 300000 && pyOut.childNodes.length > 1) {
      pyOutLen -= pyOut.firstChild.textContent.length;
      pyOut.firstChild.remove();
    }
    if (follow) pyOut.scrollTop = pyOut.scrollHeight;
  }
  function pyPrint(kind, text) {
    const last = pyOut.lastChild;
    const span = document.createElement('span');
    span.className = kind;
    if (kind === 'err') {
      // エラーの場所（File "…", line N）は押すとその行へ移動
      let at = 0;
      text = text.replace(/\/work\//g, '');
      text.replace(/File "([^"]+)", line (\d+)/g, (m, path, line, idx) => {
        if (!pyPaths.has(path)) return m;
        span.append(text.slice(at, idx));
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = m;
        b.onclick = () => {
          const id = pyPaths.get(path);
          if (!tabs.some((t) => t.id === id)) return;
          if (id !== activeTabId) switchTab(id);
          jumpToLine(Number(line));
        };
        span.append(b);
        at = idx + m.length;
        return m;
      });
      span.append(text.slice(at));
    } else if (last && last.className === kind && last.childNodes.length === 1 && last.textContent.length < 20000) {
      const follow = pyOut.scrollHeight - pyOut.scrollTop - pyOut.clientHeight < 40;
      last.firstChild.appendData(text);
      pyOutLen += text.length;
      if (follow) pyOut.scrollTop = pyOut.scrollHeight;
      return;
    } else {
      span.textContent = text;
    }
    pyAppend(span);
  }
  function pyUrl(bytes, type) {
    const u = URL.createObjectURL(new Blob([bytes], { type: type || 'application/octet-stream' }));
    pyUrls.push(u);
    return u;
  }
  function pyImage(bytes, name, type) {
    const img = document.createElement('img');
    img.alt = name;
    img.onload = () => { pyOut.scrollTop = pyOut.scrollHeight; };
    img.src = pyUrl(bytes, type || 'image/png');
    const a = document.createElement('a');
    a.href = img.src;
    a.download = name;
    a.textContent = `${name} を保存`;
    const box = document.createElement('div');
    box.append(img, a);
    pyAppend(box);
  }
  function pyClearOut() {
    pyOut.textContent = '';
    pyOutLen = 0;
    pyUrls.forEach((u) => URL.revokeObjectURL(u));
    pyUrls = [];
  }
  function pyAskInput(id) {
    pyInputId = id;
    pyInputRow.classList.toggle('hidden', !id);
    if (!id) return;
    pyInput.value = '';
    if (getActiveTab().id === pyTabId) pyInput.focus();
    else showToast('Python が入力を待っています');
  }
  function pyStopWorker() {
    clearTimeout(pyIdle);
    clearInterval(pyTick);
    if (pyWorker) pyWorker.terminate();
    pyWorker = null;
    pyRunning = false;
    pyAskInput(null);
    pyRunBtn.textContent = '▶ 実行';
    pyRunBtn.classList.remove('running');
  }
  function pyFinish(text) {
    pyRunning = false;
    clearInterval(pyTick);
    pyAskInput(null);
    pyRunBtn.textContent = '▶ 実行';
    pyRunBtn.classList.remove('running');
    pyStatus.textContent = text;
    // 続けて実行しやすいよう少し残し、使わなければメモリを空ける
    clearTimeout(pyIdle);
    pyIdle = setTimeout(() => { if (!pyRunning) pyStopWorker(); }, PY_IDLE_MS);
  }
  // タブの名前を Python から見えるパスにする
  function pyPathFor(tab) {
    return (tabPath(tab) || tab.title || 'untitled').split('/').filter((p) => p && p !== '.' && p !== '..').join('/') || 'untitled';
  }
  async function runPython() {
    if (pyRunning) return;
    const tab = getActiveTab();
    if (!tab) return;
    if (editorWrapper.classList.contains('hidden')) { showToast('Python のコードのタブをテキスト表示にして実行してください'); return; }
    if (isMacroTab(tab)) { openMacroModal(); return; }
    if (tab.pyUntrusted) {
      const ok = await BookKit.dialog({
        kind: 'confirmBox', title: 'Python の実行',
        text: `「${getTabDisplayTitle(tab)}」を実行します。\n\n人からもらったコードは、中身を確かめてから実行してください。開いているタブの内容を読み書きでき、通信もできます。`
      });
      if (!ok || getActiveTab() !== tab) return;
      delete tab.pyUntrusted;
    }
    tab.content = editor.value;
    const enc = new TextEncoder();
    const files = [];
    pyPaths = new Map();
    const add = (t, path) => {
      if (pyPaths.has(path)) return;
      pyPaths.set(path, t.id);
      files.push({ path, bytes: enc.encode(tabContent(t)) });
    };
    let entry = pyPathFor(tab);
    if (!/\.py$/i.test(entry)) entry += '.py';
    add(tab, entry);
    tabs.forEach((t) => { if (t !== tab) add(t, pyPathFor(t)); });
    // 画像など。多いときはコードに名前が出てくるものだけ渡す
    let total = 0;
    htmlAssets.forEach((b) => { total += b.length; });
    htmlAssets.forEach((b, p) => {
      if (pyPaths.has(p)) return;
      if (total > 20 * 1024 * 1024 && !editor.value.includes(p.split('/').pop())) return;
      files.push({ path: p, bytes: b.slice() });
    });

    pyClearOut();
    pyOpen = true;
    pyTabId = tab.id;
    pyRunning = true;
    clearTimeout(pyIdle);
    pyRunBtn.textContent = '■ 停止';
    pyRunBtn.classList.add('running');
    pyStatus.textContent = '準備中…';
    syncPyBar();
    if (matchMedia('(pointer: coarse)').matches) editor.blur(); // キーボードを閉じて結果を見せる
    if (!pyWorker) {
      const w = new Worker('./py-runner.js', { type: 'module' });
      pyWorker = w;
      w.onmessage = (ev) => { if (pyWorker === w) onPyMessage(ev.data); };
      w.onerror = (e) => {
        if (pyWorker !== w) return;
        e.preventDefault();
        pyStopWorker();
        pyPrint('err', `\n実行環境が止まりました${e.message ? '：' + e.message : '（メモリ不足の可能性があります）'}\n`);
        pyStatus.textContent = 'エラー';
      };
    }
    pyWorker.postMessage({
      type: 'run', files, entry, fontURL: PY_FONT_URL, pyodideURL: BookKit.PYODIDE_URL,
      packageURL: BookKit.PYODIDE_URL.replace('/npm/pyodide@', '/pyodide/v') + 'full/'
    }, files.map((f) => f.bytes.buffer));
  }
  async function onPyMessage(m) {
    if (m.type === 'out') pyPrint(m.kind, m.text);
    else if (m.type === 'status') { if (m.text) pyStatus.textContent = m.text; }
    else if (m.type === 'image') pyImage(m.bytes, `グラフ${pyOut.querySelectorAll('img').length + 1}.png`);
    else if (m.type === 'input') pyAskInput(m.id);
    else if (m.type === 'inputEnd') pyAskInput(null);
    else if (m.type === 'start') {
      const t0 = Date.now();
      pyStatus.textContent = '実行中…';
      clearInterval(pyTick);
      pyTick = setInterval(() => { pyStatus.textContent = (pyInputId ? '入力待ち…' : '実行中…') + Math.round((Date.now() - t0) / 1000) + '秒'; }, 1000);
    } else if (m.type === 'ask') {
      const w = pyWorker;
      const value = await BookKit.dialog({
        kind: 'confirmBox', title: 'ライブラリの追加',
        text: `次のライブラリを PyPI（Python の公式配布所）から読み込みますか？\n\n${m.packages.join('\n')}\n\n名前の打ち間違いだと、別のものが入ることがあります。`
      });
      if (pyWorker === w && w) w.postMessage({ type: 'answer', value });
    } else if (m.type === 'done') {
      if (m.error) pyPrint('err', '\n' + m.error + '\n');
      if (!m.ok && m.fatal) pyStopWorker();
      pyFinish(m.fatal ? '実行できませんでした' : `${m.ok ? '終了' : 'エラーで終了'}（${m.ms < 1000 ? Math.round(m.ms) + 'ミリ秒' : (m.ms / 1000).toFixed(1) + '秒'}）`);
      await pyTakeFiles(m.files);
      if (!pyOut.childNodes.length) pyPrint('note', '（出力はありません）');
    }
  }
  // Python が書き出したファイルを受け取る：文章はタブへ、画像は結果欄へ、その他は保存用リンク
  async function pyTakeFiles(files) {
    let opened = 0;
    const note = (text, label, onclick) => {
      const div = document.createElement('div');
      div.className = 'note';
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.onclick = onclick;
      div.append('📄 ', b, text);
      pyAppend(div);
    };
    const link = (id) => () => { if (tabs.some((t) => t.id === id)) switchTab(id); };
    for (const f of files) {
      const existing = tabs.find((t) => t.id === pyPaths.get(f.path));
      const image = /\.(png|jpe?g|gif|webp|svg|bmp)$/i.exec(f.path);
      const isText = f.bytes.length <= MAX_FILE_BYTES && !isProbablyBinary(f.bytes) && !/\.(zip|pdf|xlsx?|docx|pptx)$/i.test(f.path);
      if (existing && isText) {
        const text = decodeTextBytes(f.bytes).text;
        if (text === tabContent(existing)) continue;
        pushUndoForTab(existing);
        setTabText(existing, text);
        note(' を更新しました（そのタブの「元に戻す」で戻せます）', f.path, link(existing.id));
      } else if (image && image[1].toLowerCase() !== 'svg') {
        pyImage(f.bytes, f.path.split('/').pop(), 'image/' + image[1].toLowerCase().replace('jpg', 'jpeg'));
      } else if (isText && opened < 20) {
        const t = openTextAsTab(f.path, f.bytes, null);
        t.savedHash = '-'; // まだどこにも保存していない
        if (!await prepareLongLines(t)) { tabs = tabs.filter((x) => x !== t); continue; }
        pyPaths.set(f.path, t.id);
        opened++;
        note(' を新しいタブに開きました', f.path, link(t.id));
      } else {
        const div = document.createElement('div');
        const a = document.createElement('a');
        a.href = pyUrl(f.bytes);
        a.download = f.path.split('/').pop();
        a.textContent = `${f.path} を保存`;
        div.append('💾 ', a);
        pyAppend(div);
      }
    }
    if (files.length) { renderTabs(); updateHistoryButtons(); updateStatusBar(); scheduleSave(); }
  }
  pyRunBtn.addEventListener('click', () => {
    if (!pyRunning) { runPython(); return; }
    pyStopWorker();
    pyPrint('note', '\n（停止しました）\n');
    pyStatus.textContent = '停止しました';
  });
  document.getElementById('pyClear').addEventListener('click', pyClearOut);
  document.getElementById('pySize').addEventListener('click', (e) => {
    e.currentTarget.textContent = pyResult.classList.toggle('big') ? '縮める' : '広げる';
  });
  document.getElementById('pyClose').addEventListener('click', () => {
    pyStopWorker();
    pyClearOut();
    pyOpen = false;
    pyStatus.textContent = '';
    syncPyBar();
  });
  pyInputRow.addEventListener('submit', (e) => {
    e.preventDefault();
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!pyInputId || !sw) return;
    sw.postMessage({ type: 'py-input', id: pyInputId, value: pyInput.value });
    pyPrint('typed', pyInput.value + '\n');
    pyAskInput(null);
  });
  document.addEventListener('keydown', (e) => {
    const run = e.key === 'F5' && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey;
    if (!run || pyBar.classList.contains('hidden') || document.querySelector('.bk-overlay, .modal-backdrop:not(.hidden)')) return;
    e.preventDefault();
    runPython();
  });

  // ==========================================
  // 12.5 ファイル往復（開く／ZIP取込／上書き保存）
  // ==========================================
  const fileHandles = new Map(); // tabId -> FileSystemFileHandle（このセッションのみ）
  const MAX_OPEN_FILES = 200;
  const MAX_FILE_BYTES = 20 * 1024 * 1024;

  function detectLineEnding(text) {
    const crlf = (text.match(/\r\n/g) || []).length;
    const lf = (text.match(/\n/g) || []).length - crlf;
    const cr = (text.match(/\r/g) || []).length - crlf;
    if (crlf >= lf && crlf >= cr && crlf > 0) return '\r\n';
    if (cr > lf && cr > 0) return '\r';
    return '\n';
  }

  function decodeTextBytes(bytes) {
    let encoding = 'UTF-8';
    let text = null;
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
      text = new TextDecoder('utf-8').decode(bytes.subarray(3));
    } else if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
      encoding = 'UTF-16LE';
      text = new TextDecoder('utf-16le').decode(bytes.subarray(2));
    } else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
      encoding = 'UTF-16BE';
      text = new TextDecoder('utf-16be').decode(bytes.subarray(2));
    } else {
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch (_) {
        encoding = 'Shift_JIS';
        text = new TextDecoder('shift_jis').decode(bytes);
      }
    }
    const lineEnding = detectLineEnding(text);
    return { text: text.replace(/\r\n|\r/g, '\n'), encoding, lineEnding };
  }

  function isProbablyBinary(bytes) {
    const n = Math.min(bytes.length, 8192);
    if (n === 0) return false;
    let control = 0;
    for (let i = 0; i < n; i++) {
      const b = bytes[i];
      if (b === 0) return true;
      if (b < 0x09 || (b > 0x0d && b < 0x20)) control++;
    }
    return control / n > 0.05;
  }

  // 保存用バイト列。改行コードは元のファイルに合わせる。
  // Shift_JISはブラウザで再エンコードできないためUTF-8で書き出す。
  function encodeTabBytes(tab, content) {
    const text = tab.lineEnding && tab.lineEnding !== '\n'
      ? content.replace(/\n/g, tab.lineEnding)
      : content;
    if (tab.encoding === 'UTF-16LE' || tab.encoding === 'UTF-16BE') {
      const le = tab.encoding === 'UTF-16LE';
      const out = new Uint8Array(2 + text.length * 2);
      const view = new DataView(out.buffer);
      view.setUint16(0, 0xfeff, le);
      for (let i = 0; i < text.length; i++) view.setUint16(2 + i * 2, text.charCodeAt(i), le);
      return out;
    }
    return new TextEncoder().encode(text);
  }

  function markTabSaved(tab, fileName) {
    if (fileName) {
      tab.fileName = fileName;
      if (!tab.isCustomTitle) { tab.title = fileName; tab.isCustomTitle = true; }
    }
    tab.savedHash = contentHash(tabContent(tab));
    if (tab.encoding === 'Shift_JIS') tab.encoding = 'UTF-8';
    renderTabs();
    updateStatusBar();
    scheduleSave();
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('このブラウザはZIP展開に未対応です');
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }

  // ZIP（store/deflate、UTF-8/Shift_JISファイル名）を展開して {name, bytes}[] を返す
  async function unzipEntries(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= 0 && i >= bytes.length - 22 - 65536; i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd === -1) throw new Error('ZIPとして読めませんでした');
    const count = view.getUint16(eocd + 10, true);
    let offset = view.getUint32(eocd + 16, true);
    const entries = [];
    for (let n = 0; n < count && entries.length < MAX_OPEN_FILES; n++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const flags = view.getUint16(offset + 8, true);
      const method = view.getUint16(offset + 10, true);
      const compSize = view.getUint32(offset + 20, true);
      const nameLen = view.getUint16(offset + 28, true);
      const extraLen = view.getUint16(offset + 30, true);
      const commentLen = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const nameBytes = bytes.subarray(offset + 46, offset + 46 + nameLen);
      let name;
      if (flags & 0x800) {
        name = new TextDecoder('utf-8').decode(nameBytes);
      } else {
        try { name = new TextDecoder('utf-8', { fatal: true }).decode(nameBytes); }
        catch (_) { name = new TextDecoder('shift_jis').decode(nameBytes); }
      }
      offset += 46 + nameLen + extraLen + commentLen;
      if (name.endsWith('/') || name.startsWith('__MACOSX/') || name.endsWith('.DS_Store')) continue;
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const comp = bytes.subarray(dataStart, dataStart + compSize);
      let data;
      if (method === 0) data = comp.slice();
      else if (method === 8) data = await inflateRaw(comp);
      else continue;
      entries.push({ name, bytes: data });
    }
    return entries;
  }

  function openTextAsTab(name, bytes, handle) {
    const { text, encoding, lineEnding } = decodeTextBytes(bytes);
    // ZIP内のパスはfileNameに保持し、タブ表示はファイル名だけにする
    const tab = createTabObject(name.split('/').pop(), text);
    tab.isCustomTitle = true;
    tab.fileName = name;
    tab.encoding = encoding;
    tab.lineEnding = lineEnding;
    tab.savedHash = contentHash(text);
    if (/\.py$/i.test(name) && !isMacroTab(tab)) tab.pyUntrusted = true;
    if (isMacroTab(tab)) tab.macroUntrusted = true; // 他人のマクロを勝手に動かさない（初回実行時に確認）
    tabs.push(tab);
    if (handle) fileHandles.set(tab.id, handle);
    return tab;
  }

  // 全角と半角が混ざった改行のない長い行は、ブラウザの入力欄が行の長さの2乗で遅くなる（100万文字で約10秒）
  function longLineCost(text) {
    let cost = 0, from = 0;
    while (from < text.length) {
      let to = text.indexOf('\n', from);
      if (to < 0) to = text.length;
      if (to - from >= LITE_LINE_CHARS && /[^\x00-\x7f]/.test(text.slice(from, to))) cost += ((to - from) / 1e6) ** 2 * 10;
      from = to + 1;
    }
    return cost;
  }
  const LONG_LINE_LIMIT = 3; // 秒の目安
  function breakLongLines(text, name) {
    let last = 0; // 直前の改行の位置
    let nl = text.indexOf('\n');
    const far = (at) => {
      while (nl >= 0 && nl < at) { last = nl; nl = text.indexOf('\n', nl + 1); }
      return at - last > 2000;
    };
    if (/\.html?$/i.test(name)) {
      // 終了タグの「>」の直前の改行は表示に影響しない。スクリプト・整形済みの中・コメントには触らない
      return text.replace(/<(script|style|textarea|title)\b[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->|<\/[a-z][\w-]*>/gi, (m, block, at) => {
        if (block || m.startsWith('<!--') || !far(at)) return m;
        last = at;
        return m.slice(0, -1) + '\n>';
      });
    }
    if (/\.(txt|md|log)$/i.test(name)) {
      return text.replace(/[。！？][」』）]*(?!\n)/g, (m, at) => {
        if (!far(at)) return m;
        last = at;
        return m + '\n';
      });
    }
    return text;
  }
  // 開いてよければ true。改行を入れた場合は未保存の印（●）が付く
  async function prepareLongLines(tab) {
    if (longLineCost(tab.content) < LONG_LINE_LIMIT) return true;
    const fixed = breakLongLines(tab.content, tab.fileName);
    if (longLineCost(fixed) >= LONG_LINE_LIMIT) return false;
    const html = /\.html?$/i.test(tab.fileName);
    const ok = await BookKit.dialog({
      kind: 'confirmBox', title: '改行のない長い行があります',
      text: `「${tab.title}」は1行がとても長く、このまま開くとブラウザが固まります。\n\n改行を入れて開きますか？\n` +
        (html ? '終了タグの中（</p と > の間）に入れるので、ページの表示は変わりません。' : '「。」などの後に入れるので、本文に改行が増えます。') +
        '\n元のファイルは、上書き保存するまで変わりません。'
    });
    if (ok) tab.content = fixed;
    return !!ok;
  }

  // File[]（ZIP含む）をタブとして開く。handleByFile: File -> handle
  async function openFiles(fileList, handleByFile) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    saveWorkspaceImmediate();

    // 空のメモ1枚だけなら、それを置き換える
    const onlyEmpty = tabs.length === 1 && !tabs[0].fileName && tabContent(tabs[0]).trim() === '';
    const beforeIds = new Set(tabs.map((t) => t.id));

    let opened = 0;
    let assetCount = 0;
    const skipped = [];
    let firstOpenedId = null;

    for (const file of files) {
      if (opened >= MAX_OPEN_FILES) { skipped.push(file.name); continue; }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (/\.zip$/i.test(file.name) || file.type === 'application/zip') {
          const entries = await unzipEntries(bytes);
          // CliPage で書き出したブック（book.json）なら、単体版の index.html は開かない
          const manifestEntry = entries.find((en) => /(^|\/)book\.json$/.test(en.name));
          let bookManifest = null, bookPrefix = '';
          if (manifestEntry) {
            try {
              bookManifest = JSON.parse(new TextDecoder().decode(manifestEntry.bytes));
              if (bookManifest.format !== BookKit.FORMAT) bookManifest = null;
              else bookPrefix = manifestEntry.name.slice(0, manifestEntry.name.length - 'book.json'.length);
            } catch (_) { bookManifest = null; }
          }
          for (const entry of entries) {
            const base = entry.name.split('/').pop();
            if (bookManifest && (entry === manifestEntry || entry.name === bookPrefix + 'index.html')) continue;
            if (entry.bytes.length <= MAX_FILE_BYTES && !/\.zip$/i.test(base) &&
                (isProbablyBinary(entry.bytes) || ASSET_EXT_RE.test(base))) {
              addHtmlAsset(entry.name, entry.bytes, false); // HTMLプレビュー・ZIP保存用に保持
              assetCount++;
              continue;
            }
            if (entry.bytes.length > MAX_FILE_BYTES || isProbablyBinary(entry.bytes) || /\.zip$/i.test(base)) {
              skipped.push(base);
              continue;
            }
            const tab = openTextAsTab(entry.name, entry.bytes, null);
            if (!await prepareLongLines(tab)) {
              tabs = tabs.filter((t) => t !== tab);
              skipped.push(base + '（改行のない行が長すぎます）');
              continue;
            }
            if (!firstOpenedId) firstOpenedId = tab.id;
            opened++;
          }
          if (bookManifest) {
            const act = restoreBookFromManifest(bookPrefix, bookManifest);
            if (act) firstOpenedId = act;
          }
        } else if (bytes.length <= MAX_FILE_BYTES && ASSET_EXT_RE.test(file.name)) {
          addHtmlAsset(file.name, bytes, false); // 画像など：HTMLプレビュー用に保持
          assetCount++;
        } else if (bytes.length > MAX_FILE_BYTES) {
          skipped.push(file.name + '（大きすぎます）');
        } else if (isProbablyBinary(bytes) && !(bytes[0] === 0xff && bytes[1] === 0xfe) && !(bytes[0] === 0xfe && bytes[1] === 0xff)) {
          skipped.push(file.name + '（テキストではありません）');
        } else {
          const handle = handleByFile ? handleByFile.get(file) : null;
          const tab = openTextAsTab(file.name, bytes, handle);
          if (!await prepareLongLines(tab)) {
            tabs = tabs.filter((t) => t !== tab);
            fileHandles.delete(tab.id);
            skipped.push(file.name + '（改行のない行が長すぎます）');
            continue;
          }
          if (!firstOpenedId) firstOpenedId = tab.id;
          opened++;
        }
      } catch (err) {
        skipped.push(file.name + '（' + err.message + '）');
      }
    }

    if (assetCount) saveHtmlAssets();
    if (opened === 0) {
      if (assetCount) {
        showToast(`画像など${assetCount}件をHTMLプレビュー用に保持しました`);
        if (isHtmlMode()) loadHtmlFrame(getActiveTab(), true);
        return;
      }
      showToast('開けるファイルがありませんでした' + (skipped.length ? '：' + skipped.join('、') : ''));
      return;
    }
    if (onlyEmpty) {
      tabs = tabs.filter((t) => !beforeIds.has(t.id));
    }
    switchTab(firstOpenedId);
    scheduleSave();
    showToast(`${opened}件を開きました` + (assetCount ? `（画像など${assetCount}件はHTMLプレビュー用に保持）` : '') +
      (skipped.length ? `／除外：${skipped.join('、')}` : ''));
  }

  async function requestOpenFiles() {
    if (window.showOpenFilePicker) {
      try {
        const handles = await window.showOpenFilePicker({
          multiple: true,
          types: [{
            description: 'テキスト／ZIP',
            accept: {
              'text/plain': ['.txt', '.md', '.log', '.csv', '.tsv'],
              'text/html': ['.html', '.htm'],
              'text/css': ['.css', '.scss'],
              'text/javascript': ['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx'],
              'application/json': ['.json'],
              'application/zip': ['.zip']
            }
          }]
        });
        const handleByFile = new Map();
        const files = [];
        for (const handle of handles) {
          const file = await handle.getFile();
          handleByFile.set(file, handle);
          files.push(file);
        }
        await openFiles(files, handleByFile);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // 対応外環境では通常のファイル選択へ
      }
    }
    fileOpenInput.click();
  }

  async function overwriteSave(tab) {
    flushHtmlFrame();
    const handle = fileHandles.get(tab.id);
    if (!handle) return false;
    try {
      if (handle.queryPermission && await handle.queryPermission({ mode: 'readwrite' }) !== 'granted') {
        if (await handle.requestPermission({ mode: 'readwrite' }) !== 'granted') {
          showToast('上書きの許可が得られませんでした');
          return false;
        }
      }
      const writable = await handle.createWritable();
      await writable.write(encodeTabBytes(tab, tabContent(tab)));
      await writable.close();
      markTabSaved(tab, handle.name || tab.fileName);
      showToast(`「${tab.fileName}」に上書き保存しました`);
      return true;
    } catch (err) {
      showToast('上書き保存に失敗しました：' + err.message);
      return false;
    }
  }

  // 共有ターゲット（他アプリからの共有）でSWが貯めたファイルを取り込む
  async function importShareInbox() {
    if (!db || !db.objectStoreNames.contains('inbox')) return;
    const records = await new Promise((res) => {
      const req = db.transaction('inbox', 'readonly').objectStore('inbox').getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror = () => res([]);
    });
    if (records.length === 0) return;
    await new Promise((res) => {
      const tx = db.transaction('inbox', 'readwrite');
      tx.objectStore('inbox').clear();
      tx.oncomplete = res;
      tx.onerror = res;
    });
    const files = records.map((r) => new File([r.data], r.name || 'shared.txt', { type: r.type || 'text/plain' }));
    await openFiles(files, null);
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
    if (sheetFormulaEdit) commitFormulaEdit(false);
    flushHtmlFrame();
    saveWorkspaceImmediate();
    const activeTab = getActiveTab();
    const { filename, detected } = suggestFilenameForTab(activeTab);

    singleFilename.value = filename.split('/').pop();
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

    const zipAssetsRow = document.getElementById('zipAssetsRow');
    zipAssetsRow.classList.toggle('hidden', htmlAssets.size === 0);
    document.getElementById('zipAssetsLabel').textContent =
      `画像などテキスト以外のファイルも含める（${htmlAssets.size}件）`;

    const canOverwrite = fileHandles.has(activeTab.id);
    btnOverwriteSave.classList.toggle('hidden', !canOverwrite);
    btnDownloadSingle.classList.toggle('primary', !canOverwrite);
    saveNote.textContent = canOverwrite
      ? `元のファイル「${activeTab.fileName}」へ直接上書きできます。`
      : (activeTab.fileName
        ? `「${activeTab.fileName}」（${activeTab.encoding}）としてダウンロード保存します。${activeTab.encoding === 'Shift_JIS' ? '保存時はUTF-8になります。' : ''}`
        : 'ダウンロード保存します。開いたファイルは元のファイル名・改行コードを引き継ぎます。');

    setSaveModalMode(initialMode);
    saveModal.classList.remove('hidden');
  }

  // ==========================================
  // 14. ステータスバー・テーマ更新
  // ==========================================
  function updateStatusBar() {
    syncPyBar();
    const val = editor.value;
    const pos = isSelectLocked && selectFocus !== null ? selectFocus : editor.selectionEnd;
    const { lineIdx, col } = getLineAndCol(val, pos);

    statusCursor.textContent = isTableMode()
      ? `${colName(sheet.selC)}${sheet.selR + 1}（${sheet.rows.length}行×${sheet.cols}列）`
      : `行:${lineIdx + 1} 列:${col + 1}`;
    updateCurrentLineMark();

    const lockedRange = getLockedRange();
    const compRange = currentCompositionRange();
    const selLen = lockedRange
      ? lockedRange.end - lockedRange.start
      : Math.abs(editor.selectionEnd - editor.selectionStart);
    statusSelection.textContent = compRange && compRange.end > compRange.start
      ? `変換中:${compRange.end - compRange.start}`
      : selLen > 0 ? `選択:${selLen}` : '';
    if (isTableMode() && sheet) {
      const stats = sheetRangeStatsText();
      statusSelection.textContent = stats;
      statusSelection.title = stats;
    }
    statusLength.textContent = `${val.length}文字`;

    const detected = detectLanguageAndExt(liteMode ? val.slice(0, 20000) : val);
    const activeTab = getActiveTab();
    const fileExt = activeTab && activeTab.fileName ? (activeTab.fileName.match(/\.([^.]+)$/) || [])[1] : null;
    statusLang.textContent = fileExt ? `.${fileExt}` : `推定 .${detected.ext}`;
    statusLang.title = fileExt ? `拡張子 .${fileExt}` : `推定: ${detected.label} (.${detected.ext})`;
    if (statusFile) {
      statusFile.textContent = (activeTab && activeTab.fileName
        ? `${isTabDirty(activeTab) ? '● ' : ''}${activeTab.fileName} ${activeTab.encoding}`
        : (activeTab && isTabDirty(activeTab) ? '● 未保存' : ''));
    }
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
  editor.addEventListener('compositionstart', (e) => {
    isComposing = true;
    compositionStart = editor.selectionStart;
    compositionText = e.data || '';
    editor.classList.add('composing');
    editorHighlight.classList.add('hidden-during-ime');
    pushUndoSnapshot(true);
  });

  // 変換中文字列の変化を原稿用紙へ即時反映する（確定を待たない）
  editor.addEventListener('compositionupdate', (e) => {
    noteComposition(e.data);
    if (isManuscript) renderManuscript();
    updateStatusBar();
  });

  editor.addEventListener('compositionend', () => {
    isComposing = false;
    compositionStart = null;
    compositionText = '';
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

  editor.addEventListener('input', (e) => {
    if (isComposing || e.isComposing) {
      // 保存・タブ反映は確定時まで待つが、原稿用紙には変換中文字列を出す
      noteComposition(e.data);
      if (isManuscript) renderManuscript();
      updateStatusBar();
      return;
    }
    const tab = getActiveTab();
    if (tab) tab.content = editor.value;
    renderHighlight();
    updateStatusBar();
    updateFastScrollbar();
    renderTabs();
    scheduleSave();
  });

  editor.addEventListener('keydown', (e) => {
    // 矢印キーは見た目の方向で動かす。原稿用紙では用紙の向き、
    // 縦書きでは上下＝前後の文字・左右＝前後の列。変換中はIMEに任せる。
    if (!isComposing && !e.ctrlKey && !e.metaKey && !e.altKey &&
        (isManuscript || isVertical || isSelectLocked)) {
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
        moveCaretVisual(keyMap[e.key], e.shiftKey);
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
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
      e.preventDefault();
      openJumpModal();
    } else if (e.key === 'F3') {
      e.preventDefault();
      ensureSearchPanel();
      if (e.shiftKey) btnFindPrev.click();
      else btnFindNext.click();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      searchPanel.classList.remove('hidden');
      btnSearchToggle.classList.add('active');
      searchInput.focus();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      const tab = getActiveTab();
      if (tab && fileHandles.has(tab.id)) overwriteSave(tab);
      else openSaveModal('single');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
      e.preventDefault();
      requestOpenFiles();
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

  editor.addEventListener('focus', () => {
    editorHasFocus = true;
    if (getLockedRange()) {
      requestAnimationFrame(() => {
        restoreLockedSelection();
        lockedSelectionVisual = false;
        renderHighlight();
        updateStatusBar();
      });
    }
  });
  editor.addEventListener('blur', () => {
    editorHasFocus = false;
    preserveLockedSelectionDuringViewportChange();
    // blur直後にOSが選択を畳む場合があるため、フォーカスは奪わず範囲だけ戻す。
    setTimeout(() => restoreLockedSelection(viewportTransitionScrollTop), 0);
    setTimeout(() => restoreLockedSelection(viewportTransitionScrollTop), 80);
  });

  window.addEventListener('resize', () => {
    preserveLockedSelectionDuringViewportChange();
    gutterCache.width = 0;
    maybeScheduleLineNumbers();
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
      preserveLockedSelectionDuringViewportChange();
      if (!contextMenu.classList.contains('hidden')) {
        repositionMenu(contextMenu, lastContextPoint.x, lastContextPoint.y);
      }
      if (!tabContextMenu.classList.contains('hidden')) {
        repositionMenu(tabContextMenu, lastTabContextPoint.x, lastTabContextPoint.y);
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { flushHtmlFrame(); saveWorkspaceImmediate(); }
  });
  window.addEventListener('pagehide', () => { flushHtmlFrame(); saveWorkspaceImmediate(); });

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
  btnMoveLeft.addEventListener('click', () => moveCaretVisual('left'));
  btnMoveUp.addEventListener('click', () => moveCaretVisual('up'));
  btnMoveDown.addEventListener('click', () => moveCaretVisual('down'));
  btnMoveRight.addEventListener('click', () => moveCaretVisual('right'));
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
      searchInput.focus();
      searchInput.select();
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

  searchInput.addEventListener('input', () => runSearch(true, false));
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

  btnDownloadSingle.addEventListener('click', async () => {
    const fname = singleFilename.value.trim() || 'untitled.txt';
    const tab = getActiveTab();
    if (/\.xlsx$/i.test(fname)) {
      // xlsxは別形式での出力。タブのファイル名や未保存状態は変えない
      if (!await exportSheetXlsx(fname)) return;
      saveModal.classList.add('hidden');
      return;
    }
    const blob = new Blob([encodeTabBytes(tab, editor.value)], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, fname);
    markTabSaved(tab, fname);
    saveModal.classList.add('hidden');
    showToast(`「${fname}」を保存しました`);
  });

  btnOverwriteSave.addEventListener('click', async () => {
    if (await overwriteSave(getActiveTab())) saveModal.classList.add('hidden');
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
            content,
            contentBytes: encodeTabBytes(tab, content),
            tab
          });
        }
      }
    });

    if (files.length === 0) {
      alert('保存するタブを1つ以上選択してください。');
      return;
    }

    if (htmlAssets.size && document.getElementById('zipIncludeAssets').checked) {
      const names = new Set(files.map((f) => f.name));
      htmlAssets.forEach((bytes, p) => {
        if (!names.has(p)) files.push({ name: p, content: '', contentBytes: bytes, tab: null, asset: true });
      });
    }

    let zname = zipFilename.value.trim() || 'workspace.zip';
    if (!zname.toLowerCase().endsWith('.zip')) zname += '.zip';

    for (const f of files) {
      if (f.tab && /\.xlsx$/i.test(f.name)) {
        const blob = await buildXlsxBlob(f.tab);
        f.contentBytes = new Uint8Array(await blob.arrayBuffer());
      }
    }
    const zipBlob = await createZipBlob(files);
    triggerDownload(zipBlob, zname);
    files.forEach((f) => { if (f.tab && !/\.xlsx$/i.test(f.name)) markTabSaved(f.tab, f.name); });
    saveModal.classList.add('hidden');
    showToast(`「${zname}」に${files.length}件を保存しました`);
  });


  function ensureSearchPanel() {
    if (searchPanel.classList.contains('hidden')) btnSearchToggle.click();
  }

  // カーソルキー（常時表示）
  if (cursorBar) {
    cursorBar.querySelectorAll('[data-cursor]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => e.preventDefault());
      btn.addEventListener('click', () => {
        let dir = btn.dataset.cursor;
        if (dir === 'top') jumpToTop();
        else if (dir === 'bottom') jumpToBottom();
        else moveCaretVisual(dir);
      });
    });
    btnSelectLockBar.addEventListener('pointerdown', (e) => e.preventDefault());
    btnSelectLockBar.addEventListener('click', toggleSelectLock);
  }

  document.getElementById('btnJumpGo').addEventListener('click', doJumpFromModal);
  document.getElementById('btnJumpCancel').addEventListener('click', closeJumpModal);
  document.getElementById('btnCloseJumpModal').addEventListener('click', closeJumpModal);
  jumpModal.addEventListener('click', (e) => {
    if (e.target === jumpModal) closeJumpModal();
  });
  jumpLineInput.addEventListener('input', updateJumpPreview);
  jumpLineInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); doJumpFromModal(); }
    if (e.key === 'Escape') closeJumpModal();
  });
  statusCursor.addEventListener('click', openJumpModal);
  if (appVersionLabel) appVersionLabel.textContent = APP_VERSION;
  if (aboutVersion) aboutVersion.textContent = APP_VERSION;
  const closeAboutModal = () => aboutModal && aboutModal.classList.add('hidden');
  document.getElementById('btnCloseAboutModal').addEventListener('click', closeAboutModal);
  document.getElementById('btnAboutOk').addEventListener('click', closeAboutModal);
  document.getElementById('btnReloadApp').addEventListener('click', () => window.location.reload());
  if (aboutModal) {
    aboutModal.addEventListener('click', (e) => {
      if (e.target === aboutModal) closeAboutModal();
    });
  }
  lineGutter.addEventListener('click', (e) => {
    const el = e.target.closest('.line-number');
    if (el) jumpToLine(parseInt(el.dataset.line, 10));
  });

  // ツールバー／メニューバーは固定で常時表示する（旧・非表示設定は無視）
  const isToolbarVisible = true;
  document.getElementById('app').classList.remove('toolbar-hidden');

  // OS標準コンテキストメニューの抑制（入力欄以外）。
  // タブ／エディタの自前メニューは各ハンドラ側で表示する
  document.addEventListener('contextmenu', (e) => {
    if (!(e.target.closest && e.target.closest('input, textarea'))) e.preventDefault();
  });
  document.addEventListener('selectstart', (e) => {
    if (!(e.target.closest && e.target.closest('input, textarea'))) e.preventDefault();
  });

  // メニューバー（Windowsソフト風）
  const menuBar = document.getElementById('menuBar');
  function clampMenuDropdown(dropdown) {
    dropdown.style.left = '0px';
    const vv = window.visualViewport;
    const vpWidth = vv ? vv.width : window.innerWidth;
    const vpHeight = vv ? vv.height : window.innerHeight;
    const rect = dropdown.getBoundingClientRect();
    if (rect.right > vpWidth - 8) {
      dropdown.style.left = (vpWidth - 8 - rect.right) + 'px';
    }
    if (rect.left < 8) {
      dropdown.style.left = (parseFloat(dropdown.style.left || 0) + (8 - rect.left)) + 'px';
    }
    dropdown.style.maxHeight = Math.max(120, vpHeight - rect.top - 8) + 'px';
  }
  function openMenuDropdown(menu) {
    const dropdown = menu.querySelector('.menu-dropdown');
    const title = menu.querySelector('.menu-title');
    refreshMenuState();
    dropdown.classList.remove('hidden');
    title.classList.add('open');
    clampMenuDropdown(dropdown);
  }
  function closeMenus() {
    menuBar.querySelectorAll('.menu-dropdown').forEach((d) => d.classList.add('hidden'));
    menuBar.querySelectorAll('.menu-title').forEach((t) => t.classList.remove('open'));
  }
  function refreshMenuState() {
    const tab = getActiveTab();
    document.getElementById('menuUndo').disabled = !tab || tab.undoStack.length === 0;
    document.getElementById('menuRedo').disabled = !tab || tab.redoStack.length === 0;
    document.getElementById('menuOverwrite').disabled = !tab || !fileHandles.has(tab.id);
    document.getElementById('menuWrap').classList.toggle('checked', isWordWrap);
    document.getElementById('menuSearch').classList.toggle('checked', !searchPanel.classList.contains('hidden'));
    document.getElementById('menuLineNumbers').classList.toggle('checked', showLineNumbers);
    document.getElementById('menuSelectLock').classList.toggle('checked', isSelectLocked);
    document.getElementById('menuTableView').classList.toggle('checked', !!(tab && tab.viewMode === 'table'));
    document.getElementById('menuHtmlView').classList.toggle('checked', !!(tab && tab.viewMode === 'html'));
    document.getElementById('menuVertical').classList.toggle('checked', isVertical);
    document.getElementById('menuWhitespace').classList.toggle('checked', showWhitespace);
    document.getElementById('menuPinLine').classList.toggle('checked', !!(tab && tab.pinnedLine));
    document.getElementById('menuManuscript').classList.toggle('checked', isManuscript);
  }
  menuBar.querySelectorAll('.menu').forEach((menu) => {
    const title = menu.querySelector('.menu-title');
    const dropdown = menu.querySelector('.menu-dropdown');
    title.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasOpen = !dropdown.classList.contains('hidden');
      closeMenus();
      if (!wasOpen) openMenuDropdown(menu);
    });
    title.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      const anyOpen = menuBar.querySelector('.menu-dropdown:not(.hidden)');
      if (anyOpen && dropdown.classList.contains('hidden')) {
        closeMenus();
        openMenuDropdown(menu);
      }
    });
  });
  document.addEventListener('pointerdown', (e) => {
    if (!menuBar.contains(e.target)) closeMenus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenus();
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      const key = e.key.toLowerCase();
      const map = { f: 'file', e: 'edit', s: 'search', v: 'view', h: 'help' };
      if (map[key]) {
        e.preventDefault();
        menuBar.querySelector(`[data-menu="${map[key]}"] .menu-title`).click();
      }
    }
  });
  menuBar.addEventListener('click', (e) => {
    const item = e.target.closest('[data-menu-action]');
    if (!item || item.disabled) return;
    closeMenus();
    restoreLockedSelection();
    const menuLockedRange = getLockedRange();
    const menuHasSelection = menuLockedRange
      ? menuLockedRange.end > menuLockedRange.start
      : editor.selectionEnd > editor.selectionStart;
    if (item.dataset.menuAction.startsWith('transform') && !menuHasSelection) {
      showToast('変換する範囲を選択してください');
      return;
    }
    const tab = getActiveTab();
    switch (item.dataset.menuAction) {
      case 'newTab': addNewTab(); break;
      case 'open': requestOpenFiles(); break;
      case 'overwrite': if (tab) overwriteSave(tab); break;
      case 'saveAs': openSaveModal('single'); break;
      case 'saveZip': openSaveModal('zip'); break;
      case 'saveXlsx': exportSheetXlsx(); break;
      case 'googleSync': openGoogleSyncModal(); break;
      case 'rename': openRenameModal(activeTabId); break;
      case 'closeTab': closeTab(activeTabId); break;
      case 'undo': performUndo(); break;
      case 'redo': performRedo(); break;
      case 'cut': editCopy(true); break;
      case 'copy': editCopy(false); break;
      case 'paste': editPaste(); break;
      case 'deleteSelection': editDelete(); break;
      case 'selectAll': selectAllText(); break;
      case 'selectLock': toggleSelectLock(); break;
      case 'search': btnSearchToggle.click(); break;
      case 'findNext': ensureSearchPanel(); btnFindNext.click(); break;
      case 'findPrev': ensureSearchPanel(); btnFindPrev.click(); break;
      case 'replaceOne': ensureSearchPanel(); replaceOne(); break;
      case 'replaceAll': ensureSearchPanel(); replaceAll(); break;
      case 'format': formatIndentation(true); break;
      case 'jump': openJumpModal(); break;
      case 'transformIme': applyTextTransform('ime'); break;
      case 'transformRomaji': applyTextTransform('romaji2hira'); break;
      case 'transformKatakana': applyTextTransform('katakana'); break;
      case 'transformHiragana': applyTextTransform('hiragana'); break;
      case 'transformHalf': applyTextTransform('halfwidth'); break;
      case 'transformFull': applyTextTransform('fullwidth'); break;
      case 'lineNumbers': setLineNumbersVisible(!showLineNumbers); break;
      case 'wrap': toggleWordWrap(); break;
      case 'tableView': setTableView(!(tab && tab.viewMode === 'table')); break;
      case 'python': runPython(); break;
      case 'macro': openMacroModal(); break;
      case 'htmlView': setHtmlView(!(tab && tab.viewMode === 'html')); break;
      case 'vertical': setVertical(!isVertical); break;
      case 'whitespace':
        showWhitespace = !showWhitespace;
        localStorage.setItem('jota_pwa_whitespace', showWhitespace ? '1' : '0');
        renderHighlight();
        break;
      case 'pinLine': togglePinCurrentLine(); break;
      case 'manuscript': setManuscript(!isManuscript); break;
      case 'theme': toggleTheme(); break;
      case 'about':
        if (aboutVersion) aboutVersion.textContent = APP_VERSION;
        if (aboutModal) aboutModal.classList.remove('hidden');
        break;
    }
  });

  // ファイル往復の入口
  btnOpenFile.addEventListener('click', requestOpenFiles);
  fileOpenInput.addEventListener('change', async () => {
    await openFiles(fileOpenInput.files, null);
    fileOpenInput.value = '';
  });

  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
      dragDepth++;
      dropOverlay.classList.remove('hidden');
    }
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.add('hidden');
  });
  window.addEventListener('drop', async (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.add('hidden');
    if (e.dataTransfer && e.dataTransfer.files.length > 0) {
      await openFiles(e.dataTransfer.files, null);
    }
  });
  document.addEventListener('paste', async (e) => {
    const files = e.clipboardData ? Array.from(e.clipboardData.files || []) : [];
    if (files.length > 0) {
      e.preventDefault();
      await openFiles(files, null);
    }
  });

  // ==========================================
  // 16. 初期化・Service Worker登録
  // ==========================================
  async function init() {
    initTheme();
    isWordWrap = localStorage.getItem('jota_pwa_wrap') !== '0';
    applyWordWrapUI();

    await loadWorkspace();
    await loadHtmlAssets();
    updateMozcBadge();

    const crashed = takeHeavyCrash();
    if (crashed && needsLite(getActiveTab().content || '')) {
      // 同じファイルでまた落ち続けないよう、別のタブから始める
      const other = tabs.find((t) => !needsLite(t.content || ''));
      if (other) activeTabId = other.id;
      else {
        const memo = createTabObject(`メモ ${tabCounter++}`, '');
        tabs.push(memo);
        activeTabId = memo.id;
      }
    }
    const active = getActiveTab();
    if (active && needsLite(active.content || '')) markHeavyOpening(getTabDisplayTitle(active), active.content.length);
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
    syncSheetView();
    applyEditorFont();
    applyVertical();
    lineGutter.classList.toggle('hidden', !showLineNumbers || isVertical);
    if (showLineNumbers) renderLineNumbers();
    if (crashed) {
      BookKit.dialog({
        kind: 'msgBox', title: '前回、途中で終了しました',
        text: `「${crashed.name}」（約${Math.round(crashed.size / 10000).toLocaleString()}万文字）を開いている途中で、ページが落ちました。` +
          'この端末のメモリでは足りない可能性があります。\n\nファイルを分割するか、PCで開いてください。'
      });
    }

    if ('launchQueue' in window && window.launchQueue.setConsumer) {
      window.launchQueue.setConsumer(async (launchParams) => {
        if (!launchParams.files || launchParams.files.length === 0) return;
        const handleByFile = new Map();
        const files = [];
        for (const handle of launchParams.files) {
          const file = await handle.getFile();
          handleByFile.set(file, handle);
          files.push(file);
        }
        await openFiles(files, handleByFile);
      });
    }
    importShareInbox();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) importShareInbox();
    });

    if ('serviceWorker' in navigator) {
      // 旧版がキャッシュから起動し続けて「修正が効いていない」ように見えるのを防ぐ。
      // 復帰時にも更新確認し、新しいSWが有効化されたら知らせる（再読み込みで新版になる）。
      let hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController) showToast('新しい版があります。再読み込みで反映されます');
        hadController = true;
      });
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) reg.update().catch(() => {});
        });
      }).catch((err) => {
        console.warn('ServiceWorker registration failed:', err);
      });
    }
  }

  init();
})();