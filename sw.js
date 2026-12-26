// Collective Coordination Global — service worker (network-first, cache only as offline fallback)
// Cache name is separate from the Greek edition (cc-v12) so they never mix.
const CACHE = "cc-global-v4";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=global4",
  "./i18n.js?v=global4",
  "./app.js?v=global4",
  "./qr.js?v=global4",
  "./ledger.js?v=global4",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("cc-global-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Network-first for everything: never old app.js with new index.html.
  // Cache is used only when there is no network (offline).
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.open(CACHE).then((c) =>
          c.match(e.request, { ignoreSearch: true }).then(
            (hit) => hit || c.match("./index.html", { ignoreSearch: true })
          )
        )
      )
  );
});
