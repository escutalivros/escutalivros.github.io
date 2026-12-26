// ZEUS service worker — build 20261218.11
const CACHE = "zeus-20261218.11";
const CORE = ["./", "./index.html", "./manifest.json", "./version.json", "./cordels.js", "./caibalion.js", "./livros.js", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon-32.png", "./zeus-bust.webp", "./og-image.png", "./cover-caibalion.jpg", "./cover-das-dividas-ao-milhao.jpg", "./cover-mais-esperto-que-o-diabo.jpg", "./cover-inteligencia-emocional.jpg", "./cover-adams-obvio.jpg", "./cover-hooked.jpg", "./cover-10-reels-virais.jpg", "./cover-algoritmo-do-instagram.jpg"];
const COVERS = ["boi-misterioso", "cachorro-dos-mortos", "batalha-de-oliveiros", "donzela-teodora", "seca-do-ceara", "princesa-da-pedra-fina", "antonio-silvino-leandro", "cavalo-que-defecava-dinheiro", "a-vida-de-pedro-cem", "peleja-de-leandro-com-uma-velha-de-sergipe", "as-proezas-de-um-namorado-mofino", "o-imposto-de-honra", "a-ave-maria-da-eleicao", "o-homem-que-subiu-em-aeroplano-ate-a-lua", "e-tudo-vem-a-ser-nada", "historia-de-crispim-e-raimundo", "necrologio-de-francisco-romano", "peleja-da-alma"].map((id) => "./cover-" + id + ".png");
// NOTE: MP3 narration files under ./audio/ are NOT precached (they are large);
// the fetch handler below caches each one at runtime after it is played.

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
