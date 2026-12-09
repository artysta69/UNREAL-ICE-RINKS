const CACHE_NAME = 'rinksys-v124';
const ASSETS = ['./', './index.html', './logo.png', './rinksys-icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((c) =>
      Promise.all(ASSETS.map((u) => fetch(u, { cache: 'no-cache' }).then((r) => c.put(u, r))))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const isNav = e.request.mode === 'navigate' || e.request.destination === 'document';
  const sameOrigin = e.request.url.startsWith(self.location.origin);
  const req = (isNav && sameOrigin && e.request.method === 'GET')
    ? new Request(e.request.url, { cache: 'no-cache' })
    : e.request;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
