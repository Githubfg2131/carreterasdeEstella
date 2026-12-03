const CACHE_NAME = "carreteras-estella-v1";

// Instalación del service worker
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

// Activación y limpieza de cachés antiguos
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith("carreteras-estella-") && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );

      await self.clients.claim();
    })()
  );
});

// Red primero; si no hay conexión, intenta servir una copia guardada
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Solo interceptar peticiones del mismo dominio
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (response.ok) {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        const cachedResponse = await cache.match(request);

        if (cachedResponse) return cachedResponse;

        // Si no hay copia de la página, mostrar un error sencillo
        if (request.mode === "navigate") {
          return new Response(
            "No hay conexión a Internet. Comprueba tu conexión e inténtalo de nuevo.",
            { headers: { "Content-Type": "text/plain; charset=utf-8" } }
          );
        }

        throw error;
      }
    })()
  );
});