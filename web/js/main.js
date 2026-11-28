import { loadGeneration } from "./services/data.js";
import { createStorage, requestPersistence } from "./services/storage.js";
import { el } from "./ui/dom.js";
import game from "./ui/screens/game.js";
import leaderboard from "./ui/screens/leaderboard.js";
import results from "./ui/screens/results.js";
import start from "./ui/screens/start.js";
import { createRouter } from "./ui/router.js";
import { trackViewport } from "./ui/viewport.js";

/**
 * Load data, then start the router; show an error message if loading fails.
 * @returns {Promise<void>}
 */
async function boot() {
  const app = document.getElementById("app");
  trackViewport();
  requestPersistence();
  try {
    const pokemon = await loadGeneration(1);
    createRouter(app, { start, game, results, leaderboard }, { pokemon, storage: createStorage() }).show("start");
  } catch {
    app.replaceChildren(el("div", { class: "state-message", text: "Could not load Pokémon data" }));
  }
}

// Register the service worker for offline use (needs https or localhost).
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});

boot();
