const CACHE_NAME = 'clipage-20270101a';
// Python 本体とライブラリ（大きいので、アプリを更新しても消さずに使い回す）
const PY_CACHE = 'clipage-python-314.0.8';
const isPyFile = (url) => (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/pyodide')) ||
  url.hostname === 'files.pythonhosted.org' || url.hostname === 'pypi.org';

// Python の input()：Worker が同期通信で待ち、本体からの返事をここで渡す
const pyAnswers = new Map();
const pyWaiters = new Map();
self.addEventListener('message', (event) => {
  const d = event.data;
  if (!d || d.type !== 'py-input') return;
  const w = pyWaiters.get(d.id);
  if (w) w(d.value); else pyAnswers.set(d.id, d.value);
});
function waitPyInput(id) {
  const reply = (value) => {
    pyWaiters.delete(id);
    pyAnswers.delete(id);
    return new Response(JSON.stringify(value), { headers: { 'x-clipage-input': '1' } });
  };
  if (pyAnswers.has(id)) return reply(pyAnswers.get(id));
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pyWaiters.delete(id);
      resolve(new Response(null, { status: 204, headers: { 'x-clipage-input': '1' } })); // まだ。もう一度待つ
    }, 10000);
    pyWaiters.set(id, (v) => { clearTimeout(timer); resolve(reply(v)); });
  });
}

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './htmled.html',
  './book-kit.js',
  './macro-runtime.js',
  './py-runner.js',
  './book-app.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS.map((asset) => cache.add(asset)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME && key !== PY_CACHE).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 共有ターゲット：他アプリから共有されたファイル／テキストをIndexedDBのinboxへ貯め、
// アプリ側（importShareInbox）がタブとして取り込む
function openInboxDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('JotaPWAEditorDB', 3);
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
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function handleShareTarget(request) {
  const formData = await request.formData();
  const records = [];
  for (const file of formData.getAll('files')) {
    if (file && typeof file.arrayBuffer === 'function' && file.size > 0) {
      records.push({ name: file.name || 'shared.txt', type: file.type, data: await file.arrayBuffer() });
    }
  }
  const text = [formData.get('title'), formData.get('text'), formData.get('url')]
    .filter((v) => typeof v === 'string' && v.trim())
    .join('\n');
  if (records.length === 0 && text) {
    records.push({
      name: '共有メモ.txt',
      type: 'text/plain',
      data: new TextEncoder().encode(text).buffer
    });
  }
  if (records.length > 0) {
    const db = await openInboxDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction('inbox', 'readwrite');
      const store = tx.objectStore('inbox');
      records.forEach((record) => store.add(record));
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }
  return Response.redirect(new URL('./index.html', self.location.href).href, 303);
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith(handleShareTarget(event.request));
    return;
  }
  if (event.request.method !== 'GET') return;
  if (url.pathname.endsWith('/__py_input__')) {
    event.respondWith(waitPyInput(url.searchParams.get('id')));
    return;
  }
  if (isPyFile(url)) {
    event.respondWith(caches.open(PY_CACHE).then(async (cache) => {
      const hit = await cache.match(event.request);
      if (hit) return hit;
      const res = await fetch(event.request);
      if (res.status === 200) event.waitUntil(cache.put(event.request, res.clone()).catch(() => {}));
      return res;
    }));
    return;
  }

  // 本体ファイルはネットワーク優先（2.5秒でキャッシュへフォールバック）。
  // 以前はキャッシュ優先だったため、差し替え直後の1回目の起動が旧版になり、
  // 「修正が効いていない」ように見えることがあった。オフライン時はキャッシュで起動する。
  const CORE = ['/', '/index.html', '/app.js', '/style.css', '/manifest.json', '/htmled.html', '/book-kit.js', '/macro-runtime.js', '/py-runner.js', '/book-app.html'];
  const isCore = url.origin === self.location.origin &&
    CORE.some((p) => url.pathname === p || url.pathname.endsWith(p));

  const fetchAndCache = fetch(event.request).then((response) => {
    if (response && response.status === 200) {
      const clone = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
    }
    return response;
  });

  if (isCore) {
    event.respondWith(
      // ?v=… 付きでも、オフライン時は同じファイルのキャッシュで起動できるように
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (!cached) return fetchAndCache;
        const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), 2500));
        return Promise.race([fetchAndCache.catch(() => cached), timeout]);
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetchAndCache.catch(() => cached))
  );
});
