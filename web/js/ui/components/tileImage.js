import { el } from "../dom.js";

const TILES = 16;

/**
 * Build the square image with a 4x4 mask on top.
 * @returns {{el: HTMLElement, render: Function, reveal: () => void, preload: Function}} Tile image API.
 */
export function createTileImage() {
  const img = el("img", { alt: "", draggable: "false" });
  const tiles = Array.from({ length: TILES }, () => el("div", { class: "tile-image__tile" }));
  const mask = el("div", { class: "tile-image__mask" }, tiles);
  const root = el("div", { class: "tile-image", role: "img", "aria-label": "Mystery Pokémon" }, [img, mask]);

  return {
    el: root,
    /**
     * Show a Pokémon with only the masked-in tiles visible.
     * @param {{image: string}} pokemon Pokémon to show.
     * @param {Set<number>} visible Tile indices that stay visible.
     * @returns {void}
     */
    render(pokemon, visible) {
      img.src = `./${pokemon.image}`;
      tiles.forEach((tile, i) => tile.classList.toggle("tile-image__tile--hidden", !visible.has(i)));
    },
    /** @returns {void} Remove the mask so the whole image shows. */
    reveal() {
      tiles.forEach((tile) => tile.classList.remove("tile-image__tile--hidden"));
    },
    /**
     * Warm the browser cache so the next round swaps without a flash.
     * @param {{image: string}|null} pokemon Upcoming Pokémon, if any.
     * @returns {void}
     */
    preload(pokemon) {
      if (pokemon) new Image().src = `./${pokemon.image}`;
    },
  };
}
