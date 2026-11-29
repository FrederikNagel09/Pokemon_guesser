import { GENERATIONS } from "./config.js";
import { loadGenerations } from "./services/data.js";
import { createStorage, requestPersistence } from "./services/storage.js";
import { el } from "./ui/dom.js";
import duel from "./ui/screens/duel.js";
import team from "./ui/screens/team.js";
import game from "./ui/screens/game.js";
import leaderboard from "./ui/screens/leaderboard.js";
import pokedexScreen from "./ui/screens/pokedex.js";
import pokemonScreen from "./ui/screens/pokemon.js";
import progress from "./ui/screens/progress.js";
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
    const pokedex = await loadGenerations(GENERATIONS);
    createRouter(app, { start, game, results, leaderboard, duel, pokedex: pokedexScreen, pokemon: pokemonScreen, team, progress }, { pokedex, storage: createStorage() }).show("start");
  } catch (err) {
    console.error(err); // surface the real cause; the message below is generic
    app.replaceChildren(el("div", { class: "state-message", text: "Could not load Pokémon data" }));
  }
}

// Register the service worker for offline use (needs https or localhost).
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});

boot();
