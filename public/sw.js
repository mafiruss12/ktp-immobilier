/* KTP Immobilier SW — réseau d'abord, pas de vieux dashboard en cache */
const CACHE = "ktp-immo-v4-20261019";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("ktp-immo") && k !== CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

function isAppShell(url) {
  const p = url.pathname;
  // Ne jamais servir le dashboard / auth depuis un vieux cache
  if (p.startsWith("/dashboard") || p.startsWith("/auth") || p.startsWith("/api")) {
    return false;
  }
  // HTML pages : network first
  if (p === "/" || p.startsWith("/annonces") || p.startsWith("/invest")) {
    return false;
  }
  return true;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation (documents) : toujours le réseau, sinon hors-ligne fallback
  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      fetch(req)
        .then((res) => res)
        .catch(async () => {
          const cached = await caches.match(req);
          return cached || caches.match("/") || Response.error();
        })
    );
    return;
  }

  // Assets statiques : cache avec mise à jour réseau
  if (!isAppShell(url) && !url.pathname.startsWith("/_next/static")) {
    event.respondWith(fetch(req));
    return;
  }

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      try {
        const res = await fetch(req);
        if (res && res.ok && url.pathname.startsWith("/_next/static")) {
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      } catch {
        const cached = await cache.match(req);
        if (cached) return cached;
        throw new Error("offline");
      }
    })
  );
});
