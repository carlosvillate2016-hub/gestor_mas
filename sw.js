const CACHE_NAME = 'gestor-mas-v1.1.0';

// Solo cacheamos lo mínimo indispensable para que la App abra
const assetsToCache = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(assetsToCache))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
  return self.clients.claim();
});

// ESTRATEGIA: Bypass total para API y PHP
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Si es PHP o API, que el navegador lo maneje directamente (evita 403)
  if (url.pathname.includes('.php') || url.search.includes('action=')) {
    return;
  }

  // Para lo demás, intentar caché y luego red
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    }).catch(() => fetch(event.request))
  );
});