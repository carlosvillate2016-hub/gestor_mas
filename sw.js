const CACHE_NAME = 'gestor-mas-v1.0.9'; // Nueva versión para forzar limpieza en Android
const staticAssets = [
  './',
  './index.html',
  './index.css',
  './manifest.json'
];

// Instalación: Guardar solo lo básico
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(staticAssets))
  );
});

// Activación: Borrar basura vieja inmediatamente
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

// Gestión de Peticiones: MODO BYPASS PARA API
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // SI ES LA API O UN ARCHIVO PHP, NO TOCAR NADA. 
  // Dejar que el navegador/Android lo maneje de forma nativa.
  if (url.pathname.endsWith('.php') || url.search.includes('action=')) {
    return; // Bypass total
  }

  // Solo para archivos estáticos intentamos usar caché
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});