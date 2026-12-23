const scope = self.registration.scope;
const cachePrefix = `kevins-games-shell:${scope}:`;
const cacheName = cachePrefix + "66";
const shellURLs = new Set([
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./game-audio.js",
  "./checkers.css",
  "./checkers-rules.js",
  "./checkers.js",
  "./chess.css",
  "./chess-rules.js",
  "./chess-computer.js",
  "./connect-four.css",
  "./connect-four-rules.js",
  "./connect-four-board.js",
  "./solitaire.css",
  "./solitaire-rules.js",
  "./solitaire.js",
  "./playing-cards.js",
  "./gin-rummy.css",
  "./gin-rummy-board.js",
  "./gin-rummy-rules.js",
  "./backgammon.css",
  "./backgammon-rules.js",
  "./backgammon-board.js",
  "./rummy-500-board.js",
  "./rummy-500.css",
  "./rummy-500-rules.js",
  "./icons/rummy500-shelf.svg",
  "./midnight-board.js",
  "./midnight-rules.js",
  "./midnight.css",
  "./midnight-shelf.svg",
  "./spades-board.js",
  "./spades-rules.js",
  "./spades.css",
  "./spades-shelf.svg",
  "./farkle-board.js",
  "./farkle-rules.js",
  "./farkle.css",
  "./farkle-shelf.svg",
  "./high-five-board.js",
  "./high-five-rules.js",
  "./high-five.css",
  "./high-five-shelf.svg",
  "./wild-ladder.css",
  "./wild-ladder-board.js",
  "./wild-ladder-rules.js",
  "./wild-ladder-shelf.svg",
  "./word-weave-board.js",
  "./word-weave-rules.js",
  "./word-weave.css",
  "./word-weave-shelf.svg",
  "./fleet-hunt-board.js",
  "./fleet-hunt-rules.js",
  "./fleet-hunt.css",
  "./fleet-hunt-shelf.svg",
  "./color-switch.css",
  "./color-switch-board.js",
  "./color-switch-rules.js",
  "./color-switch-shelf.svg",
  "./icons/gin-shelf.svg",
  "./board-layout.js",
  "./table-rules.js",
  "./club.js",
  "./club-config.js",
  "./vendor/qr.js",
  "./online-config.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
].map((path) => new URL(path, scope).href));

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...shellURLs].map((url) => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const obsolete = keys.filter((key) => key === "kevins-games-dominoes-v1"
      || (key.startsWith(cachePrefix) && key !== cacheName));
    await Promise.all(obsolete.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  if (!shellURLs.has(url.href)) return;

  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(event.request, { cache: "no-cache" });
    } catch (error) {
      const saved = await caches.match(url.href, { cacheName });
      if (saved) return saved;
      throw error;
    }
    if (response.ok && !response.redirected) {
      const copy = response.clone();
      // A full device cache should never prevent the online game from opening.
      event.waitUntil(caches.open(cacheName).then((cache) => cache.put(url.href, copy)).catch(() => {}));
    }
    return response;
  })());
});
