import { el } from "../dom.js";
import { infoCard } from "./infoCard.js";

/**
 * Show a card for an evolution item: sprite, effect and the description from each game.
 * @param {{name: string, sprite: string|null, effect: string, games: Array<{game: string, text: string}>}|undefined} item Item from items.json.
 * @param {string} fallbackName Name to show when the item is missing from the data.
 * @returns {HTMLDialogElement} The open dialog.
 */
export function showItemCard(item, fallbackName) {
  if (!item) return infoCard({ title: fallbackName, body: "No description available." });
  const icon = item.sprite ? el("img", { class: "item-card__sprite", src: item.sprite, alt: "", width: 30, height: 30 }) : undefined;
  const body = el("div", { class: "item-card" }, [
    item.effect ? el("p", { class: "item-card__effect", text: item.effect }) : "",
    ...(item.games.length > 0
      ? [
          el(
            "dl",
            { class: "item-card__games" },
            item.games.flatMap((g) => [el("dt", { text: g.game }), el("dd", { text: g.text })]),
          ),
        ]
      : []),
  ]);
  return infoCard({ title: item.name, icon, body, className: "item-card-dialog" });
}
