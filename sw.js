// Service worker: keeps the entry page and icons cached so the page also opens offline
// (Android's installer expects a working offline page).
const CACHE = 'finanzas-ka-v6';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'icon-maskable-192.png', 'icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// The entry page comes from the cache at once, so the start screen shows without waiting for the
// network, and is refreshed in the background for the next time. Everything else: network first.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    const fresh = fetch(e.request).then(async (r) => {
      if (r.ok) await (await caches.open(CACHE)).put('./', r.clone());
      return r;
    });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.match('./').then((r) => r || fresh));
    return;
  }
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
