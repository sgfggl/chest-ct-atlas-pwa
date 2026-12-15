const CACHE_NAME = 'chest-ct-atlas-pwa-v3.1.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './css/styles.css',
  './js/app.js',
  './js/data/anatomy-data.js',
  './js/data/bronchoscopy-data.js',
  './js/data/iaslc-nodes.js',
  './js/data/regions-data.js',
  './js/engine/ct-volume.js',
  './js/engine/real-ct-loader.js',
  './js/views/ct-axial-view.js',
  './js/views/thorax-3d-view.js',
  './js/views/bronchoscopy-view.js',
  './js/views/virtual-bronch-view.js',
  './js/views/quiz-manager.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return networkRes;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
