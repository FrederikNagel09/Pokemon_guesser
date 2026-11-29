import { DIFFICULTIES, TARGETS } from "../../config.js";
import { formatTime } from "../../core/format.js";
import { PROGRESS_FORMATS, buildProgress, playStats, progressPercent, sumProgress } from "../../core/progress.js";
import { closeIcon, iconButton } from "../components/iconButton.js";
import { el } from "../dom.js";

/**
 * Build a progress bar with its percent.
 * @param {{done: number, total: number}} progress Counts.
 * @param {string} label Accessible name.
 * @param {string} [size=""] Modifier: "lg" or "sm".
 * @returns {HTMLElement} The bar.
 */
function bar(progress, label, size = "") {
  const pct = progressPercent(progress);
  return el("div", { class: `progress${size ? ` progress--${size}` : ""}${pct === 100 ? " progress--done" : ""}` }, [
    el("div", { class: "progress__track", role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pct }, [
      el("div", { class: "progress__fill", style: `width: ${pct}%` }),
    ]),
    el("span", { class: "progress__pct", text: `${pct}%` }),
  ]);
}

/**
 * One difficulty row: total bar, expands to a bar per generation.
 * @param {{difficulty: string, done: number, total: number, played: number, gens: Array<{gen: number, done: number, total: number}>}} board Board progress.
 * @param {string} context Target and format, for accessible names.
 * @returns {HTMLDetailsElement} The row.
 */
function boardRow(board, context) {
  const diff = DIFFICULTIES.find((d) => d.id === board.difficulty);
  const name = `${context} ${diff.label}`;
  const gens = board.gens.map((g) =>
    el("li", { class: "progress-gen" }, [
      el("span", { class: "progress-gen__label", text: `Gen ${g.gen}` }),
      el("span", { class: "progress-gen__count", text: `${g.done}/${g.total}` }),
      bar(g, `${name} Gen ${g.gen}`, "sm"),
    ]),
  );
  return el("details", { class: "progress-board" }, [
    el("summary", { class: "progress-board__head" }, [
      el("span", { class: "progress-board__label" }, [el("span", { "aria-hidden": "true", text: diff.emoji }), el("span", { text: diff.label })]),
      bar(board, name),
    ]),
    el("p", { class: "progress-board__meta", text: `${board.done}/${board.total} Pokémon · ${board.played} saved ${board.played === 1 ? "game" : "games"}` }),
    el("ul", { class: "progress-gens" }, gens),
  ]);
}

/**
 * A stat tile for the overview.
 * @param {string} value Big value.
 * @param {string} label Caption.
 * @returns {HTMLElement} The tile.
 */
function statTile(value, label) {
  return el("div", { class: "progress-stat" }, [el("span", { class: "progress-stat__value", text: value }), el("span", { class: "progress-stat__label", text: label })]);
}

export default {
  /**
   * Render progression: an overall bar and stats, then per target and format one row per difficulty.
   * @param {HTMLElement} section Section to render into.
   * @param {object} _params Unused.
   * @param {{pokedex: Record<number, Array<object>>, storage: {getScores: () => object[]}, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, _params, ctx) {
    const scores = ctx.storage.getScores();
    const sizes = Object.fromEntries(Object.entries(ctx.pokedex).map(([gen, list]) => [gen, list.length]));
    const { overall, boards } = buildProgress(scores, sizes);
    const stats = playStats(scores);
    const header = el("header", { class: "page-header" }, [
      el("h1", { class: "page-title", text: "Progression" }),
      iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
    ]);
    const summary = el("div", { class: "progress-overall" }, [
      el("div", { class: "progress-overall__head" }, [el("span", { text: "Total progression" }), el("span", { class: "progress-overall__count", text: `${overall.done}/${overall.total}` })]),
      bar(overall, "Total progression", "lg"),
      el("div", { class: "progress-stats" }, [
        statTile(String(stats.games), "Saved games"),
        statTile(formatTime(stats.timeMs), "Time played"),
        statTile(String(stats.perfect), "Perfect runs"),
      ]),
    ]);
    const groups = TARGETS.map((t) => {
      const own = boards.filter((b) => b.target === t.id);
      const formats = PROGRESS_FORMATS.map((f) => {
        const list = own.filter((b) => b.format === f.id);
        const context = `${t.label} ${f.tag}`;
        return el("div", { class: "progress-format" }, [
          el("div", { class: "progress-format__head" }, [el("h3", { text: f.label.replace("\n", " ") }), bar(sumProgress(list), context, "sm")]),
          ...list.map((b) => boardRow(b, context)),
        ]);
      });
      return el("section", { class: "progress-group" }, [
        el("div", { class: "progress-group__head" }, [el("h2", { text: t.label }), bar(sumProgress(own), t.label)]),
        ...formats,
      ]);
    });
    section.append(header, summary, ...groups);
  },

  /**
   * Nothing to release (the router clears the DOM).
   * @returns {void}
   */
  unmount() {},
};
