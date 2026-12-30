const prefix = "quickstep:" + self.registration.scope + ":";
const version = prefix + "11";
const assets = [
  "./",
  "./index.html",
  "./app.js","./explain.js",
  "./round.js",
  "./rapid-records.js",
  "./pad.js",
  "./pace.js",
  "./advanced.js",
  "./reasoning.js",
  "./sync.js",
  "./transfer.js",
  "./vendor/qr.js",
  "./style.css",
  "./engine.js",
  "./program.js",
  "./learning.js",
  "./icons.js",
  "./icon.svg",
  "./sprint.svg",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./app.webmanifest",
  "./jakarta.woff2",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(
          assets.map((path) => new Request(path, { cache: "reload" })),
        ),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      caches
        .open(version)
        .then(
          async (cache) =>
            (await cache.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
});
