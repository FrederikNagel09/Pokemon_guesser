import { TARGETS } from "../../config.js";
import { el } from "../dom.js";

/**
 * Build the Name/Number switch for the leaderboard.
 * @param {{selected: string, onSelect: (id: string) => void}} options Initial target and change handler.
 * @returns {{el: HTMLElement}} Switch API.
 */
export function createTargetTabs({ selected, onSelect }) {
  const buttons = TARGETS.map((t) =>
    el("button", { class: "tab", type: "button", role: "tab", dataset: { id: t.id }, text: t.label, onClick: () => select(t.id) }),
  );

  /**
   * Mark one target selected and notify.
   * @param {string} id Target id.
   * @returns {void}
   */
  function select(id) {
    buttons.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.id === id)));
    onSelect(id);
  }

  const root = el("div", { class: "tabs", role: "tablist", "aria-label": "What was guessed" }, buttons);
  select(selected);
  return { el: root };
}
