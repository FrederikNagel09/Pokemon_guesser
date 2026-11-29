// Bump CACHE on every deploy so clients drop the old shell.
const CACHE = "pgg-v15";
const SHELL = [
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./data/gen1.json",
    "./data/gen2.json",
    "./data/gen3.json",
    "./data/gen4.json",
    "./data/gen5.json",
    "./data/gen6.json",
    "./data/gen7.json",
    "./data/gen8.json",
    "./data/gen9.json",
    "./assets/icons/icon-180.png",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",
    "./css/base.css",
    "./css/components.css",
    "./css/screens.css",
    "./css/tokens.css",
    "./js/config.js",
    "./js/core/choices.js",
    "./js/core/daily.js",
    "./js/core/dex.js",
    "./js/core/dexFilter.js",
    "./js/core/moveOptimizer.js",
    "./js/core/team.js",
    "./js/core/duel.js",
    "./js/core/entry.js",
    "./js/core/format.js",
    "./js/core/generations.js",
    "./js/core/masks.js",
    "./js/core/progress.js",
    "./js/core/random.js",
    "./js/core/ranking.js",
    "./js/core/search.js",
    "./js/core/settings.js",
    "./js/core/session.js",
    "./js/core/types.js",
    "./js/main.js",
    "./js/services/data.js",
    "./js/services/storage.js",
    "./js/services/timer.js",
    "./js/ui/components/abilityCard.js",
    "./js/ui/components/answerChoices.js",
    "./js/ui/components/answerNumber.js",
    "./js/ui/components/answerSearch.js",
    "./js/ui/components/difficultyTabs.js",
    "./js/ui/components/filterDialog.js",
    "./js/ui/components/iconButton.js",
    "./js/ui/components/infoCard.js",
    "./js/ui/components/itemCard.js",
    "./js/ui/components/leaderboardList.js",
    "./js/ui/components/nameDialog.js",
    "./js/ui/components/pokeball.js",
    "./js/ui/components/segmentTabs.js",
    "./js/ui/components/tileImage.js",
    "./js/ui/components/topbar.js",
    "./js/ui/dom.js",
    "./js/ui/router.js",
    "./js/ui/screens/duel.js",
    "./js/ui/screens/game.js",
    "./js/ui/screens/leaderboard.js",
    "./js/ui/screens/pokedex.js",
    "./js/ui/screens/team.js",
    "./js/ui/screens/pokemon.js",
    "./js/ui/screens/progress.js",
    "./js/ui/screens/results.js",
    "./js/ui/screens/start.js",
    "./js/ui/viewport.js",
];

// Precache the app shell; skipWaiting so a new version takes over quickly.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

// Drop old caches and claim open pages.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache-first for everything same-origin; pokémon images, sprites and dex{n}.json fill the cache at runtime.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
