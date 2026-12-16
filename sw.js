const cacheName = "linkvault-pages-J6CA0iOq5DnWAFFuFU6jK";
const assets = ["/LinkVault/","/LinkVault/apple.png","/LinkVault/icon-192.png","/LinkVault/icon-512.png","/LinkVault/manifest.webmanifest","/LinkVault/mark.svg","/LinkVault/wave.svg","/LinkVault/brands/0-0.webp","/LinkVault/brands/0-1.webp","/LinkVault/brands/14-0.webp","/LinkVault/brands/14-1.webp","/LinkVault/brands/15-0.webp","/LinkVault/brands/15-1.webp","/LinkVault/brands/19-0.webp","/LinkVault/brands/19-1.webp","/LinkVault/brands/2-0.webp","/LinkVault/brands/2-1.webp","/LinkVault/brands/20-0.webp","/LinkVault/brands/20-1.webp","/LinkVault/brands/22-0.webp","/LinkVault/brands/22-1.webp","/LinkVault/brands/24-0.webp","/LinkVault/brands/24-1.webp","/LinkVault/brands/26-0.webp","/LinkVault/brands/26-1.webp","/LinkVault/brands/31-0.webp","/LinkVault/brands/31-1.webp","/LinkVault/brands/36-0.webp","/LinkVault/brands/36-1.webp","/LinkVault/brands/37-0.webp","/LinkVault/brands/37-1.webp","/LinkVault/brands/38-0.webp","/LinkVault/brands/38-1.webp","/LinkVault/brands/5-0.webp","/LinkVault/brands/5-1.webp","/LinkVault/brands/6-0.webp","/LinkVault/brands/6-1.webp","/LinkVault/brands/7-0.webp","/LinkVault/brands/7-1.webp","/LinkVault/brands/8-0.webp","/LinkVault/brands/8-1.webp","/LinkVault/brands/9-0.webp","/LinkVault/brands/9-1.webp","/LinkVault/_next/static/chunks/702.81c8558779dc0f0d.js","/LinkVault/_next/static/chunks/850-e3a71686a28ffffd.js","/LinkVault/_next/static/chunks/872-d0e651e33fe11d06.js","/LinkVault/_next/static/chunks/979.492becf4563b3a7c.js","/LinkVault/_next/static/chunks/a6897cce-feda9813b9310d2c.js","/LinkVault/_next/static/chunks/ab2b1128-c23ad7d1195040a8.js","/LinkVault/_next/static/chunks/framework-27fe89bc3ace3b6d.js","/LinkVault/_next/static/chunks/main-3e58fcbf73634200.js","/LinkVault/_next/static/chunks/main-app-a86c34cecc5e3b56.js","/LinkVault/_next/static/chunks/polyfills-42372ed130431b0a.js","/LinkVault/_next/static/chunks/webpack-0e28f46042b7a803.js","/LinkVault/_next/static/css/c06115bab1b092cd.css","/LinkVault/_next/static/J6CA0iOq5DnWAFFuFU6jK/_buildManifest.js","/LinkVault/_next/static/J6CA0iOq5DnWAFFuFU6jK/_ssgManifest.js","/LinkVault/_next/static/media/inter-cyrillic-ext-wght-normal.561053c3.woff2","/LinkVault/_next/static/media/inter-cyrillic-wght-normal.d6a5f9c9.woff2","/LinkVault/_next/static/media/inter-greek-ext-wght-normal.872d8399.woff2","/LinkVault/_next/static/media/inter-greek-wght-normal.fde2fb75.woff2","/LinkVault/_next/static/media/inter-latin-ext-wght-normal.aff90176.woff2","/LinkVault/_next/static/media/inter-latin-wght-normal.f2603c3a.woff2","/LinkVault/_next/static/media/inter-vietnamese-wght-normal.b98f357a.woff2","/LinkVault/_next/static/chunks/app/layout-54223aecbd015dac.js","/LinkVault/_next/static/chunks/app/page-f437a00f5de52f55.js","/LinkVault/_next/static/chunks/app/_global-error/page-0d2ddaf37a699c23.js","/LinkVault/_next/static/chunks/app/_not-found/page-074bbc3a09744468.js","/LinkVault/_next/static/chunks/next/dist/client/components/builtin/app-error-0d2ddaf37a699c23.js","/LinkVault/_next/static/chunks/next/dist/client/components/builtin/forbidden-0d2ddaf37a699c23.js","/LinkVault/_next/static/chunks/next/dist/client/components/builtin/global-error-89435e64652523b0.js","/LinkVault/_next/static/chunks/next/dist/client/components/builtin/not-found-0d2ddaf37a699c23.js","/LinkVault/_next/static/chunks/next/dist/client/components/builtin/unauthorized-0d2ddaf37a699c23.js"];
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
        if (key.startsWith("linkvault-pages-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    u = new URL(req.url);
  if (u.origin !== location.origin || req.method !== "GET") return;
  if (req.mode === "navigate" && u.pathname === "/LinkVault/") {
    event.respondWith(fetch(req).catch(() => caches.match("/LinkVault/")));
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
