
const CACHE_NAME = "carreteras-estella-v2";

// Instalación
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

// Activación y limpieza de cachés antiguas
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames
          .filter(name =>
            name.startsWith("carreteras-estella-") &&
            name !== CACHE_NAME
          )
          .map(name => caches.delete(name))
      );

      await self.clients.claim();
    })()
  );
});

// Gestión de peticiones
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Solo peticiones del mismo dominio
  if (url.origin !== self.location.origin) return;

  // NO interceptar vídeos ni peticiones parciales
  const isVideo = /\.(mp4|webm|ogg)$/i.test(url.pathname);
  const isRangeRequest = request.headers.has("range");

  if (isVideo || isRangeRequest) {
    event.respondWith(fetch(request));
    return;
  }

  // Resto de recursos: red primero, caché como respaldo
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (response.status === 200) {
          await cache.put(request, response.clone());
        }

        return response;

      } catch (error) {
        const cachedResponse = await cache.match(request);

        if (cachedResponse) return cachedResponse;

        if (request.mode === "navigate") {
          return new Response(
            "No hay conexión a Internet.",
            {
              headers: {
                "Content-Type": "text/plain; charset=utf-8"
              }
            }
          );
        }

        throw error;
      }
    })()
  );
});
