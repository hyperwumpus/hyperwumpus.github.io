// Keeps the app opening without internet. Always tries the network first, so updates show up right away.
const CACHE = 'first-yes-4';
const FILES = ['./', 'icons.js', 'lessons.js', 'extras.js', 'more.js', 'store.js', 'sync.js', 'voice.js', 'feedback.js', 'app.js', 'icon.svg', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('first-yes') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.host);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font) || u.pathname.includes('/api/') || u.pathname === '/enter') return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !r.redirected) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' ? caches.match('./') : null) || Response.error()));
});
