const cacheName = "linkvault-BUILD";
const assets = ASSETS;
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(assets))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("linkvault-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    u = new URL(req.url);
  if (u.origin !== location.origin || req.method !== "GET") return;
  if (req.mode === "navigate" && u.pathname === "/") {
    event.respondWith(fetch(req).catch(() => caches.match("/")));
    return;
  }
  const media = u.pathname === "/api/image";
  if (!media && !assets.includes(u.pathname)) return;
  event.respondWith(
    (async () => {
      const store = await caches.open(cacheName);
      const hit = await store.match(req, { ignoreVary: true });
      if (
        hit &&
        (!media || Date.now() - Date.parse(hit.headers.get("date")) < 86400000)
      )
        return hit;
      try {
        const res = await fetch(req);
        if (media && res.ok) {
          const images = (await store.keys()).filter((k) =>
            k.url.includes("/api/image?"),
          );
          if (images.length >= 240) await store.delete(images[0]);
          await store.put(req, res.clone()).catch(() => {});
        }
        return res;
      } catch {
        return hit || Response.error();
      }
    })(),
  );
});
