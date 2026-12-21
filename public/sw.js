const CACHE_NAME = 'food-shell-v26';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest?v=5',
  '/css/style.css?v=18',
  '/js/i18n.js?v=1',
  '/js/i18n-en.js?v=2',
  '/js/prefs.js?v=7',
  '/js/idb.js',
  '/js/ui.js',
  '/js/api.js',
  '/js/vendor/gsap.min.js',
  '/js/vendor/Flip.min.js',
  '/js/vendor/CustomEase.min.js',
  '/js/vendor/SplitText.min.js',
  '/js/catalog.js?v=9',
  '/js/anim.js?v=9',
  '/js/app.js?v=21',
  '/icons/icon.svg?v=4',
  '/icons/icon-192.png?v=4',
  '/icons/icon-512.png?v=4',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/mcp') ||
    url.pathname.startsWith('/socket.io/') ||
    url.pathname === '/health'
  ) {
    return;
  }

  // Network-first pour HTML, CSS et JS : toujours à jour en ligne, fallback cache hors ligne
  event.respondWith(
    fetch(new Request(request, { cache: 'no-cache' }))
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, clone);
            if (request.mode === 'navigate') {
              cache.put('/index.html', res.clone());
            }
          });
        }
        return res;
      })
      .catch(() => caches.match(request).then((hit) => hit || (request.mode === 'navigate' ? caches.match('/index.html') : undefined)))
  );
});
