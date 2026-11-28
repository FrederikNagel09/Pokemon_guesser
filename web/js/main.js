import { loadGeneration } from "./services/data.js";
import { createStorage, requestPersistence } from "./services/storage.js";
import { el } from "./ui/dom.js";
import start from "./ui/screens/start.js";
import { createRouter } from "./ui/router.js";
import { trackViewport } from "./ui/viewport.js";

const SCREEN_NAMES = ["start", "game", "results", "leaderboard"];

/**
 * Temporary empty screen that links to the next one (replaced in steps 6–10).
 * @param {string} name Screen name.
 * @param {string} next Name of the screen the button leads to.
 * @returns {{mount: Function, unmount: Function}} Screen module.
 */
function placeholderScreen(name, next) {
  return {
    mount(section, _params, ctx) {
      section.append(el("div", { class: "state-message" }, [el("button", { class: "btn", text: `${name} → ${next}`, onClick: () => ctx.router.show(next) })]));
    },
    unmount() {},
  };
}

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
    const screens = Object.fromEntries(SCREEN_NAMES.map((name, i) => [name, placeholderScreen(name, SCREEN_NAMES[(i + 1) % SCREEN_NAMES.length])]));
    screens.start = start;
    createRouter(app, screens, { pokemon, storage: createStorage() }).show("start");
  } catch {
    app.replaceChildren(el("div", { class: "state-message", text: "Could not load Pokémon data" }));
  }
}

boot();
