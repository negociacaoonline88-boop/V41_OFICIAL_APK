// Service Worker do Visão V41 (com.visaov41.oficial)

const CACHE_NAME = 'visao-v41-oficial-v1';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './sw.js',
  './src/index.js',
  './src/app.js',
  './src/pairs.js',
  './src/state.js',
  './src/core/candles.js',
  './src/core/indicators.js',
  './src/core/timing.js',
  './src/core/simulator.js',
  './src/core/candleSet.js',
  './src/core/backtest.js',
  './src/core/vision.js',
  './src/core/priceAction.js',
  './src/core/scenario.js',
  './src/core/regime.js',
  './src/core/strategies.js',
  './src/core/decision.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          if (
            response &&
            response.status === 200 &&
            response.type === 'basic' &&
            event.request.url.startsWith(self.location.origin)
          ) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
