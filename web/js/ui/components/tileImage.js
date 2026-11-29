import { el } from "../dom.js";

const TILES = 16;

/**
 * Build the square image with a 4x4 mask on top and a text overlay along its top edge.
 * @returns {{el: HTMLElement, render: Function, reveal: () => void, preload: Function, setHint: Function, showAnswer: Function}} Tile image API.
 */
export function createTileImage() {
  const img = el("img", { alt: "", draggable: "false" });
  const tiles = Array.from({ length: TILES }, () => el("div", { class: "tile-image__tile" }));
  const mask = el("div", { class: "tile-image__mask" }, tiles);
  const hint = el("div", { class: "tile-image__hint" });
  const answer = el("div", { class: "tile-image__answer", "aria-live": "polite" });
  const overlay = el("div", { class: "tile-image__overlay" }, [hint, answer]);
  const root = el("div", { class: "tile-image", role: "img", "aria-label": "Mystery Pokémon" }, [img, mask, overlay]);

  return {
    el: root,
    /**
     * Show a Pokémon with only the masked-in tiles visible.
     * @param {{image: string}} pokemon Pokémon to show.
     * @param {Set<number>} visible Tile indices that stay visible.
     * @param {{silhouette?: boolean}} [options] `silhouette` shows the image as a black shape until reveal().
     * @returns {void}
     */
    render(pokemon, visible, { silhouette = false } = {}) {
      // Set before the new src so the colours never flash
      root.classList.toggle("tile-image--silhouette", silhouette);
      img.src = `./${pokemon.image}`;
      tiles.forEach((tile, i) => tile.classList.toggle("tile-image__tile--hidden", !visible.has(i)));
      answer.replaceChildren();
    },
    /**
     * Show the clue (number or name) centred at the top of the image.
     * @param {string} text Clue text.
     * @returns {void}
     */
    setHint(text) {
      hint.textContent = text;
    },
    /**
     * Show the correct answer below the clue after a wrong guess: small label, then the big answer.
     * @param {string} text The correct name or number.
     * @returns {void}
     */
    showAnswer(text) {
      answer.replaceChildren(el("span", { class: "tile-image__answer-label", text: "It was" }), el("span", { class: "tile-image__answer-value", text }));
    },
    /** @returns {void} Remove the mask (and fade the silhouette into colour) so the whole image shows. */
    reveal() {
      tiles.forEach((tile) => tile.classList.remove("tile-image__tile--hidden"));
      root.classList.remove("tile-image--silhouette");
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
