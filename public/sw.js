// Network-first for everything; cached shell lets the app open offline.
const CACHE = 'bebapoa-v7';
const SHELL = ['/bundles.js', '/', '/index.html', '/app.js', '/core.js', '/copy.js', '/catalogue.js', '/styles.css', '/icon.svg', '/manifest.json', '/just-saying.html', '/just-saying.css', '/just-saying.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || e.request.headers.has('range') || url.pathname.endsWith('.mp4')) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
