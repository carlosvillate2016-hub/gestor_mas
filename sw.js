const CACHE_NAME = 'gestor-mas-v1.0.5'; // Incrementado para forzar actualización
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './index.css'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(urlsToCache);
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))
      );
    })
  );
});

self.addEventListener('fetch', event => {
  const url = event.request.url;
  
  // REGLA DE ORO: No cachear ni interceptar NADA que termine en .php o sea una llamada a la API
  if (url.includes('.php') || url.includes('action=')) {
    return; // Dejar que el navegador lo maneje normalmente contra el servidor
  }

  // Para el resto de archivos estáticos (iconos, css, etc)
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});