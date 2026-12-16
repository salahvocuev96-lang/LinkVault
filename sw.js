const cacheName = "linkvault-pages-RB4aLaSWGfW_4IExCU44t";
const assets = ["/LinkVault/","/LinkVault/wave.svg","/LinkVault/mark.svg","/LinkVault/icon-192.png","/LinkVault/icon-512.png","/LinkVault/apple.png","/LinkVault/manifest.webmanifest","/LinkVault/brands/0-0.webp","/LinkVault/brands/0-1.webp","/LinkVault/brands/14-0.webp","/LinkVault/brands/14-1.webp","/LinkVault/brands/15-0.webp","/LinkVault/brands/15-1.webp","/LinkVault/brands/19-0.webp","/LinkVault/brands/19-1.webp","/LinkVault/brands/2-0.webp","/LinkVault/brands/2-1.webp","/LinkVault/brands/20-0.webp","/LinkVault/brands/20-1.webp","/LinkVault/brands/22-0.webp","/LinkVault/brands/22-1.webp","/LinkVault/brands/24-0.webp","/LinkVault/brands/24-1.webp","/LinkVault/brands/26-0.webp","/LinkVault/brands/26-1.webp","/LinkVault/brands/31-0.webp","/LinkVault/brands/31-1.webp","/LinkVault/brands/36-0.webp","/LinkVault/brands/36-1.webp","/LinkVault/brands/37-0.webp","/LinkVault/brands/37-1.webp","/LinkVault/brands/38-0.webp","/LinkVault/brands/38-1.webp","/LinkVault/brands/5-0.webp","/LinkVault/brands/5-1.webp","/LinkVault/brands/6-0.webp","/LinkVault/brands/6-1.webp","/LinkVault/brands/7-0.webp","/LinkVault/brands/7-1.webp","/LinkVault/brands/8-0.webp","/LinkVault/brands/8-1.webp","/LinkVault/brands/9-0.webp","/LinkVault/brands/9-1.webp","/LinkVault/_next/static/chunks/LinkVault/702.81c8558779dc0f0d.js","/LinkVault/_next/static/chunks/LinkVault/850-e3a71686a28ffffd.js","/LinkVault/_next/static/chunks/LinkVault/872-d0e651e33fe11d06.js","/LinkVault/_next/static/chunks/LinkVault/979.492becf4563b3a7c.js","/LinkVault/_next/static/chunks/LinkVault/a6897cce-feda9813b9310d2c.js","/LinkVault/_next/static/chunks/LinkVault/ab2b1128-c23ad7d1195040a8.js","/LinkVault/_next/static/chunks/LinkVault/framework-27fe89bc3ace3b6d.js","/LinkVault/_next/static/chunks/LinkVault/main-3e58fcbf73634200.js","/LinkVault/_next/static/chunks/LinkVault/main-app-a86c34cecc5e3b56.js","/LinkVault/_next/static/chunks/LinkVault/polyfills-42372ed130431b0a.js","/LinkVault/_next/static/chunks/LinkVault/webpack-0e28f46042b7a803.js","/LinkVault/_next/static/css/LinkVault/c06115bab1b092cd.css","/LinkVault/_next/static/media/LinkVault/inter-cyrillic-ext-wght-normal.561053c3.woff2","/LinkVault/_next/static/media/LinkVault/inter-cyrillic-wght-normal.d6a5f9c9.woff2","/LinkVault/_next/static/media/LinkVault/inter-greek-ext-wght-normal.872d8399.woff2","/LinkVault/_next/static/media/LinkVault/inter-greek-wght-normal.fde2fb75.woff2","/LinkVault/_next/static/media/LinkVault/inter-latin-ext-wght-normal.aff90176.woff2","/LinkVault/_next/static/media/LinkVault/inter-latin-wght-normal.f2603c3a.woff2","/LinkVault/_next/static/media/LinkVault/inter-vietnamese-wght-normal.b98f357a.woff2","/LinkVault/_next/static/RB4aLaSWGfW_4IExCU44t/LinkVault/_buildManifest.js","/LinkVault/_next/static/RB4aLaSWGfW_4IExCU44t/LinkVault/_ssgManifest.js","/LinkVault/_next/static/chunks/LinkVault/app/LinkVault/layout-54223aecbd015dac.js","/LinkVault/_next/static/chunks/LinkVault/app/LinkVault/page-fb929788b33a9006.js","/LinkVault/_next/static/chunks/LinkVault/app/LinkVault/_global-error/LinkVault/page-0d2ddaf37a699c23.js","/LinkVault/_next/static/chunks/LinkVault/app/LinkVault/_not-found/LinkVault/page-074bbc3a09744468.js","/LinkVault/_next/static/chunks/LinkVault/next/LinkVault/dist/LinkVault/client/LinkVault/components/LinkVault/builtin/LinkVault/app-error-0d2ddaf37a699c23.js","/LinkVault/_next/static/chunks/LinkVault/next/LinkVault/dist/LinkVault/client/LinkVault/components/LinkVault/builtin/LinkVault/forbidden-0d2ddaf37a699c23.js","/LinkVault/_next/static/chunks/LinkVault/next/LinkVault/dist/LinkVault/client/LinkVault/components/LinkVault/builtin/LinkVault/global-error-89435e64652523b0.js","/LinkVault/_next/static/chunks/LinkVault/next/LinkVault/dist/LinkVault/client/LinkVault/components/LinkVault/builtin/LinkVault/not-found-0d2ddaf37a699c23.js","/LinkVault/_next/static/chunks/LinkVault/next/LinkVault/dist/LinkVault/client/LinkVault/components/LinkVault/builtin/LinkVault/unauthorized-0d2ddaf37a699c23.js"];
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
