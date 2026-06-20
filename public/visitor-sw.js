// Phase 4.4: Service Worker برای offline app shell
//
// strategy:
//   - static assets (JS, CSS, images): cache-first
//   - API requests: network-first با fallback به IndexedDB (در client code خودش هندل می‌شود)
//   - HTML pages: network-first با cache fallback
//
// نکته: این فایل دستی نوشته شده (نه next-pwa) برای سادگی + کنترل دقیق

const CACHE_VERSION = 'rekar-visitor-v1';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

// مسیرهای کلیدی PWA که در نصب اول cache می‌شوند
const PRECACHE_URLS = [
  '/v/login',
  '/visitor-manifest.json',
];

// ── install ──────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        // اگر برخی URL ها fail شدند، نگران نباش
      });
    }),
  );
  self.skipWaiting();
});

// ── activate (cleanup old caches) ────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => {
      return Promise.all(
        names
          .filter((name) => !name.startsWith(CACHE_VERSION))
          .map((name) => caches.delete(name)),
      );
    }),
  );
  self.clients.claim();
});

// ── fetch ────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // فقط GET ها را cache کنیم
  if (req.method !== 'GET') return;

  // API requests: نگذار service worker دخالت کند (client خود handle می‌کند)
  if (url.pathname.startsWith('/api/')) return;

  // فقط همان origin
  if (url.origin !== self.location.origin) return;

  // فقط مسیرهای visitor
  const isVisitorRoute =
    url.pathname.startsWith('/v/') ||
    url.pathname.startsWith('/_next/') ||
    url.pathname.startsWith('/visitor-manifest') ||
    url.pathname === '/' ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname.endsWith('.png');

  if (!isVisitorRoute) return;

  // strategy: network-first با cache fallback
  event.respondWith(
    fetch(req)
      .then((response) => {
        // success: update cache
        const responseClone = response.clone();
        caches.open(RUNTIME_CACHE).then((cache) => {
          cache.put(req, responseClone).catch(() => {});
        });
        return response;
      })
      .catch(() => {
        // network failed: try cache
        return caches.match(req).then((cached) => {
          if (cached) return cached;
          // اگر HTML بود و cache هم نداشت، login page را برگردان
          if (req.destination === 'document') {
            return caches.match('/v/login').then((loginCache) => {
              return loginCache ?? new Response('Offline', { status: 503 });
            });
          }
          return new Response('Offline', { status: 503 });
        });
      }),
  );
});
