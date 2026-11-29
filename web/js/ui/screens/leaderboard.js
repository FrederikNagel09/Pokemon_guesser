import { FORMATS, TARGETS } from "../../config.js";
import { rankEntries } from "../../core/ranking.js";
import { createDifficultyTabs } from "../components/difficultyTabs.js";
import { closeIcon, iconButton } from "../components/iconButton.js";
import { createLeaderboardList } from "../components/leaderboardList.js";
import { createSegmentTabs } from "../components/segmentTabs.js";
import { el } from "../dom.js";

// Quick Round is never saved, so it has no board
const BOARD_FORMATS = FORMATS.filter((f) => f.id !== "quick").map((f) => ({ id: f.id, label: f.tag }));
// Short labels so three targets fit next to MC/FT at 375 px
const BOARD_TARGETS = TARGETS.map((t) => ({ id: t.id, label: t.tag }));

export default {
  /**
   * Render the leaderboard: Name/Number/Silhouette and MC/FT switches, then one tab per difficulty.
   * Opens on the last played settings (Quick Round falls back to MC).
   * @param {HTMLElement} section Section to render into.
   * @param {object} _params Unused.
   * @param {{storage: {getScores: () => object[], getLastSettings: () => {difficulty: string, format: string, target: string}}, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, _params, ctx) {
    const scores = ctx.storage.getScores();
    const last = ctx.storage.getLastSettings();
    const panel = el("div", { class: "page-panel", id: "leaderboard-panel", role: "tabpanel" });
    let target = last.target;
    let format = BOARD_FORMATS.some((f) => f.id === last.format) ? last.format : BOARD_FORMATS[0].id;
    let difficulty = last.difficulty;
    const show = () => {
      panel.setAttribute("aria-labelledby", `tab-${difficulty}`);
      panel.replaceChildren(createLeaderboardList({ ranked: rankEntries(scores, difficulty, target, format) }));
    };
    const tabs = createDifficultyTabs({
      selected: difficulty,
      panelId: panel.id,
      onSelect: (id) => {
        difficulty = id;
        show();
      },
    });
    const targets = createSegmentTabs({
      options: BOARD_TARGETS,
      selected: target,
      label: "What was guessed",
      onSelect: (id) => {
        target = id;
        show();
      },
    });
    const formats = createSegmentTabs({
      options: BOARD_FORMATS,
      selected: format,
      label: "Answer format",
      onSelect: (id) => {
        format = id;
        show();
      },
    });
    const header = el("header", { class: "page-header" }, [
      el("h1", { class: "page-title", text: "Leaderboard" }),
      iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
    ]);
    section.append(header, el("div", { class: "leaderboard-filters" }, [targets.el, formats.el]), tabs.el, panel);
  },

  /**
   * Nothing to release (the router clears the DOM).
   * @returns {void}
   */
  unmount() {},
};
