import { STAT_LABELS } from "../../config.js";
import { DEFAULT_FILTER, toggleType } from "../../core/dexFilter.js";
import { TYPES } from "../../core/types.js";
import { el } from "../dom.js";
import { infoCard } from "./infoCard.js";

const FLAGS = [
  { id: "all", label: "All" },
  { id: "legendary", label: "Legendary" },
  { id: "mythical", label: "Mythical" },
  { id: "regular", label: "Regular" },
];
const SORTS = [{ id: "id", label: "Number" }, { id: "total", label: "Total" }, ...STAT_LABELS.map((label, i) => ({ id: i, label }))];
const DIRS = [
  { id: "asc", label: "Ascending" },
  { id: "desc", label: "Descending" },
];

/**
 * Build a row of toggle chips.
 * @param {string} label Accessible group name.
 * @param {Array<{id: string|number, label: string}>} options Choices.
 * @param {(id: string|number) => boolean} isOn Whether a choice is selected.
 * @param {(id: string|number) => void} onPick Called when a chip is tapped.
 * @returns {HTMLElement} The group.
 */
function chipGroup(label, options, isOn, onPick) {
  return el(
    "div",
    { class: "filter-chips", role: "group", "aria-label": label },
    options.map((o) => el("button", { class: "form-chip", type: "button", "aria-pressed": String(isOn(o.id)), text: o.label, onClick: () => onPick(o.id) })),
  );
}

/**
 * Show the Pokédex filter panel; every change applies at once.
 * @param {{types: string[], flags: string, gen: number|null, sort: "id"|"total"|number, dir: "asc"|"desc"}} initial Current filter.
 * @param {(filter: object) => void} onChange Called with the new filter after each change.
 * @returns {HTMLDialogElement} The open dialog.
 */
export function showFilterDialog(initial, onChange) {
  let filter = { ...initial };
  const body = el("div", { class: "filter-panel" });
  const set = (patch) => {
    filter = { ...filter, ...patch };
    onChange(filter);
    draw();
  };
  const draw = () => {
    body.replaceChildren(
      el("h3", { text: "Type" }),
      el(
        "div",
        { class: "filter-types", role: "group", "aria-label": "Types (up to two)" },
        TYPES.map((t) =>
          el("button", {
            class: "type-badge filter-type",
            type: "button",
            dataset: { type: t.toLowerCase() },
            "aria-pressed": String(filter.types.includes(t)),
            text: t,
            onClick: () => set({ types: toggleType(filter.types, t) }),
          }),
        ),
      ),
      el("h3", { text: "Show" }),
      chipGroup("Show", FLAGS, (id) => filter.flags === id, (id) => set({ flags: id })),
      el("h3", { text: "Sort by" }),
      // Stats start highest first; back to Number restores id order and drops the generation filter
      chipGroup("Sort by", SORTS, (id) => filter.sort === id, (id) => {
        if (id === filter.sort) return;
        set(id === "id" ? { sort: "id", dir: "asc", gen: null } : { sort: id, dir: filter.sort === "id" ? "desc" : filter.dir });
      }),
      chipGroup("Order", DIRS, (id) => filter.dir === id, (id) => set({ dir: id })),
      el("button", { class: "btn filter-reset", type: "button", text: "Reset", onClick: () => set({ ...DEFAULT_FILTER, types: [] }) }),
    );
  };
  draw();
  return infoCard({ title: "Filter", body, className: "filter-dialog" });
}
