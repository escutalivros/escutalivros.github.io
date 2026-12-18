// Audiobooks service worker — build 20261218.2
const CACHE = "audiobooks-20261218.2";
const CORE = ["./", "./index.html", "./manifest.json", "./version.json", "./cordels.js", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon-32.png", "./og-image.png"];
const COVERS = ["boi-misterioso", "cachorro-dos-mortos", "juvenal-e-o-dragao", "batalha-de-oliveiros", "mulher-roubada", "donzela-teodora", "seca-do-ceara", "princesa-da-pedra-fina", "sofrimentos-de-alzira", "viagem-ao-ceu", "antonio-silvino-leandro", "cavalo-que-defecava-dinheiro", "pavao-misterioso", "ze-garcia", "quatro-orfas-de-portugal", "antonio-silvino-chagas-batista", "zezinho-e-mariquinha"].map((id) => "./cover-" + id + ".png");

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE).then(() => cache.addAll(COVERS).catch(() => {})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // cross-origin (audio files etc.): go straight to network

  // version.json is the update signal: never serve it from cache.
  if (url.pathname.endsWith("version.json")) {
    event.respondWith(fetch(req, { cache: "no-store" }).catch(() => caches.match(req)));
    return;
  }

  // Cache-first for same-origin, with a background network refresh so new
  // builds land in cache and take over on the next load / update check.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
