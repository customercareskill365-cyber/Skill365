const CACHE_NAME = "skill365-pwa-v7";
const OFFLINE_CACHE = "skill365-offline-content-v2";
const PRECACHE_URLS = [
  "/",
  "/offline",
  "/signin",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/images/hero-learning.jpg",
  "/images/course-ai-workflow.jpg",
  "/images/course-design-systems.jpg",
  "/images/course-growth-sql.png",
  "/images/product-notion-os.png",
  "/images/bundle-ai-builder.png",
  "/mascot/walk.png",
  "/mascot/run.png",
  "/mascot/roll.png",
  "/mascot/backflip.png",
  "/mascot/laugh.png",
  "/mascot/walk-fast.png",
  "/mascot/jump.png",
  "/mascot/anim/run.png",
  "/mascot/anim/roll.png",
  "/mascot/anim/backflip.png",
  "/mascot/anim/laugh.png",
  "/mascot/anim/walk-fast.png",
  "/mascot/anim/jump.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== OFFLINE_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CACHE_OFFLINE_URLS" && Array.isArray(event.data.urls)) {
    event.waitUntil(
      caches.open(OFFLINE_CACHE).then(async (cache) => {
        for (const url of event.data.urls) {
          try {
            const res = await fetch(url);
            if (res.ok) {
              await cache.put(url, res.clone());
            }
          } catch {
            // ignore offline error
          }
        }
      })
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache auth or admin API mutations
  if (url.pathname.startsWith("/api/auth") || url.pathname.startsWith("/api/admin")) {
    return;
  }

  // Stale-while-revalidate for explicitly cached learner API data when offline
  if (url.pathname.startsWith("/api/learn") || url.pathname.startsWith("/api/downloads")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(OFFLINE_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Uploaded pictures (logos, photos) never change once uploaded: cache first.
  if (url.pathname.startsWith("/api/media/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return;

  // Navigation requests: network first, fallback to cache then /offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || (await caches.match("/offline"));
        })
    );
    return;
  }

  // Next.js build files (CSS/JS): network first so a rebuilt or dev server never serves stale/broken styles
  if (url.pathname.startsWith("/_next/")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && url.pathname.startsWith("/_next/static") && !url.pathname.includes("/development/")) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Static assets: cache first, network fallback
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (res.ok && (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/images") || url.pathname.startsWith("/icons") || url.pathname.startsWith("/mascot"))) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy));
        }
        return res;
      });
    })
  );
});
