// L'app s'ouvre sans réseau. Réseau d'abord pour avoir la dernière version, cache en secours.
const C = 'allure-11', F = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/parse.js', 'js/coach.js', 'js/lieu.js', 'js/plan.js', 'js/reprise.js', 'js/store.js', 'js/app.js', 'lib/leaflet.js', 'lib/leaflet.css', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('allure-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/data/')) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const q = r.clone(); caches.open(C).then(c => c.put(e.request, q)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
