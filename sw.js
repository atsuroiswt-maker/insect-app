// ファイルを変更・追加したら VERSION を上げ、追加分を SHELL に書き足す。
const VERSION = '1.0.0';
const PREFIX = 'insect-notebook-';
const CACHE = PREFIX + VERSION;

const SHELL = [
  './',
  'index.html',
  'manifest.json',
  'css/style.css',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'js/app.js',
  'js/pwa.js',
  'js/core/db.js',
  'js/core/dom.js',
  'js/core/router.js',
  'js/core/ui.js',
  'js/features/home/view.js',
  'js/features/calendar/view.js',
  'js/features/data/backup.js',
  'js/features/data/view.js',
  'js/features/insects/index.js',
  'js/features/insects/constants.js',
  'js/features/insects/model.js',
  'js/features/insects/seed.js',
  'js/features/insects/repository.js',
  'js/features/insects/query.js',
  'js/features/insects/components.js',
  'js/features/insects/references.js',
  'js/features/insects/list-view.js',
  'js/features/insects/detail-view.js',
  'js/features/insects/form-view.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(SHELL.map((path) => new Request(path, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (!request.url.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = request.mode === 'navigate'
      ? await cache.match('index.html')
      : await cache.match(request, { ignoreSearch: true });
    return hit || fetch(request);
  })());
});
