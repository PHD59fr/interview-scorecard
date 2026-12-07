/* Offline shell for the static app.

   The version string is part of the cache name: bump it when deploying so
   the new assets replace the old ones. Versioned query strings (?v=...) are
   matched with ignoreSearch, so the precached files cover both forms. */

const CACHE_PREFIX = 'interview-scorecard-';
const CACHE_VERSION = CACHE_PREFIX + '2026-12-08-11';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './workspace-menu.css',
  './history-dialog.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './js/core.js',
  './js/i18n.js',
  './js/storage.js',
  './js/charts.js',
  './js/scorecard.js',
  './js/editor.js',
  './js/history.js',
  './js/examples-data.js',
  './js/boot.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL.map((asset) => new Request(asset, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function cacheResponse(request, response) {
  if (!response || !response.ok) return response;
  const copy = response.clone();
  caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') {
      event.respondWith(
        fetch(request)
          .then((response) => cacheResponse(request, response))
          .catch(() => caches.match('./index.html', { ignoreSearch: true }))
      );
      return;
    }

    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => cacheResponse(request, response));
      })
    );
    return;
  }

  /* Optional Chart.js CDN: stale-while-revalidate keeps charts available
     offline once they have been fetched at least once. */
  if (url.hostname === 'cdn.jsdelivr.net') {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => cacheResponse(request, response))
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});
