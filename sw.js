const CACHE_NAME = 'gestor-mas-v1.2.1';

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

// Estrategia: Network First con exclusiones críticas
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // NO interceptar llamadas a la API, archivos PHP o el hot-reload de Vite
  if (url.pathname.includes('.php') || url.search.includes('action=') || url.pathname.includes('@vite') || url.pathname.includes('node_modules')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Solo cachear si la respuesta es válida y es un recurso estático
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => {
        // Si falla la red, intentar recuperar de caché
        return caches.match(event.request).then(matched => {
          if (matched) return matched;
          // Si no hay nada en caché y es una navegación, devolver el index.html (opcional)
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
          return null;
        });
      })
  );
});