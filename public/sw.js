// Network-first for code and pages; photos are cache-first (they rarely change). Cached shell lets the app open offline.
const CACHE = 'bebapoa-v8';
const SHELL = ['/bundles.js', '/photos.js', '/', '/index.html', '/app.js', '/core.js', '/copy.js', '/catalogue.js', '/styles.css', '/icon.svg', '/manifest.json', '/just-saying.html', '/just-saying.css', '/just-saying.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || e.request.headers.has('range') || url.pathname.endsWith('.mp4')) return;
  const save = r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; };
  if (url.pathname.startsWith('/img/')) return e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(save)));
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
