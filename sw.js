/* Nashr — local preview server (serves uploaded sites from IndexedDB) */
const DB_NAME = 'nashr', STORE = 'files';
const MIME = {
  html: 'text/html;charset=utf-8', htm: 'text/html;charset=utf-8', css: 'text/css;charset=utf-8',
  js: 'text/javascript;charset=utf-8', mjs: 'text/javascript;charset=utf-8', json: 'application/json',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2',
  ttf: 'font/ttf', otf: 'font/otf', txt: 'text/plain;charset=utf-8', xml: 'application/xml',
  pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wasm: 'application/wasm',
  map: 'application/json', webmanifest: 'application/manifest+json'
};
const mime = (p) => MIME[(p.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function lookup(projectId, path) {
  const db = await openDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(projectId + '::' + path);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => resolve(null);
  });
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const marker = '/pv/';
  const idx = url.pathname.indexOf(marker);
  if (idx === -1) return;
  event.respondWith((async () => {
    const rest = url.pathname.slice(idx + marker.length);
    const slash = rest.indexOf('/');
    const projectId = slash === -1 ? rest : rest.slice(0, slash);
    let path = slash === -1 ? '' : rest.slice(slash + 1);
    path = decodeURIComponent(path || '');
    const candidates = [];
    if (!path || path.endsWith('/')) candidates.push((path || '') + 'index.html');
    else candidates.push(path);
    candidates.push(path + '/index.html', 'index.html');

    for (const c of candidates) {
      const rec = await lookup(projectId, c);
      if (rec && rec.blob) {
        return new Response(rec.blob, {
          headers: { 'Content-Type': mime(c), 'Cache-Control': 'no-store' }
        });
      }
    }
    return new Response('<!doctype html><meta charset="utf-8"><body style="font-family:system-ui;background:#0b0b0f;color:#eee;padding:40px"><h2>404</h2><p>الملف مش موجود في المعاينة: ' + path + '</p></body>',
      { status: 404, headers: { 'Content-Type': 'text/html;charset=utf-8' } });
  })());
});
