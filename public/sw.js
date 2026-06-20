// Service Worker ریکار — نصب‌پذیری PWA + کش سبک دارایی‌های ثابت
// استراتژی محافظه‌کارانه: درخواست‌های ناوبری و API همیشه از شبکه (network-first)
// تا داده‌ی حسابداری هرگز کهنه نمایش داده نشود؛ فقط دارایی‌های ثابت کش می‌شوند.

const CACHE = 'rekar-static-v1';
const STATIC_ASSETS = [
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // فقط GET را مدیریت کن
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // درخواست‌های API و غیرهم‌مبدأ: همیشه شبکه، بدون کش
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api')) {
    return; // اجازه بده مرورگر به‌صورت عادی هندل کند
  }

  // ناوبری صفحه‌ها: network-first با fallback به کش در حالت آفلاین
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match(request).then((r) => r || caches.match('/')))
    );
    return;
  }

  // دارایی‌های ثابت (_next/static، آیکون‌ها، فونت‌ها): cache-first
  if (
    url.pathname.startsWith('/_next/static') ||
    url.pathname.startsWith('/icons') ||
    url.pathname.startsWith('/images') ||
    /\.(?:css|js|woff2?|png|jpg|jpeg|svg|webp|ico)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((resp) => {
          if (resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return resp;
        });
      })
    );
  }
});
