import { el } from "../dom.js";

/**
 * Build a segmented switch (e.g. Name/Number or MC/FT) as a tablist.
 * @param {{options: Array<{id: string, label: string}>, selected: string, label: string, onSelect: (id: string) => void}} config Options, initial id, accessible name and change handler.
 * @returns {{el: HTMLElement}} Switch API.
 */
export function createSegmentTabs({ options, selected, label, onSelect }) {
  const buttons = options.map((o) =>
    el("button", { class: "tab", type: "button", role: "tab", dataset: { id: o.id }, text: o.label, onClick: () => select(o.id) }),
  );

  /**
   * Mark one option selected and notify.
   * @param {string} id Option id.
   * @returns {void}
   */
  function select(id) {
    buttons.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.id === id)));
    onSelect(id);
  }

  const root = el("div", { class: "tabs", role: "tablist", "aria-label": label }, buttons);
  select(selected);
  return { el: root };
}
