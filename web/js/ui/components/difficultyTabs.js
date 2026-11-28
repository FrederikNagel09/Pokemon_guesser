import { DIFFICULTIES } from "../../config.js";
import { el } from "../dom.js";

/**
 * Build the difficulty tablist (roving tabindex, arrow/Home/End keys).
 * @param {{selected: string, panelId: string, onSelect: (id: string) => void}} options Initial difficulty, id of the controlled panel and change handler.
 * @returns {{el: HTMLElement}} Tabs API.
 */
export function createDifficultyTabs({ selected, panelId, onSelect }) {
  const tabs = DIFFICULTIES.map((d) =>
    el("button", { class: "tab", type: "button", role: "tab", id: `tab-${d.id}`, "aria-controls": panelId, dataset: { id: d.id } }, [
      el("span", { "aria-hidden": "true", text: d.emoji }),
      el("span", { class: "tab__label", text: d.label }),
    ]),
  );

  /**
   * Mark one tab selected and notify.
   * @param {number} index Index in DIFFICULTIES.
   * @param {boolean} focus Move focus to the tab.
   * @returns {void}
   */
  const select = (index, focus) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    if (focus) tabs[index].focus();
    onSelect(DIFFICULTIES[index].id);
  };

  const root = el("div", { class: "tabs", role: "tablist", "aria-label": "Difficulty" }, tabs);
  root.addEventListener("click", (event) => {
    const index = tabs.indexOf(event.target.closest(".tab"));
    if (index >= 0) select(index, false);
  });
  root.addEventListener("keydown", (event) => {
    const current = tabs.indexOf(document.activeElement);
    const next = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (current < 0 || next === undefined) return;
    event.preventDefault();
    select((next + tabs.length) % tabs.length, true);
  });

  select(Math.max(0, DIFFICULTIES.findIndex((d) => d.id === selected)), false);
  return { el: root };
}
