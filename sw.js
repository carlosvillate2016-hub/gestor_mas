const CACHE_NAME = 'gestor-mas-v1.2.0';

// Forzar actualización inmediata
self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.map(k => caches.delete(k))
    ))
  );
  return self.clients.claim();
});

// Estrategia: Network First (Intentar red siempre, si falla usar cache)
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Ignorar peticiones a la API y PHP (que las maneje el navegador directamente)
  if (url.pathname.includes('.php') || url.search.includes('action=')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Si la respuesta es válida, guardarla en cache
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => {
        // Si no hay red, intentar cargar desde cache
        return caches.match(event.request);
      })
  );
});