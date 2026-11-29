import { DIFFICULTIES, TARGETS } from "../../config.js";
import { rankEntries } from "../../core/ranking.js";
import { createDifficultyTabs } from "../components/difficultyTabs.js";
import { closeIcon, iconButton } from "../components/iconButton.js";
import { createLeaderboardList } from "../components/leaderboardList.js";
import { createTargetTabs } from "../components/targetTabs.js";
import { el } from "../dom.js";

export default {
  /**
   * Render the leaderboard with a Name/Number switch and one tab per difficulty.
   * @param {HTMLElement} section Section to render into.
   * @param {object} _params Unused.
   * @param {{storage: {getScores: () => object[]}, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, _params, ctx) {
    const scores = ctx.storage.getScores();
    const panel = el("div", { class: "page-panel", id: "leaderboard-panel", role: "tabpanel" });
    let target = TARGETS[0].id;
    let difficulty = DIFFICULTIES[0].id;
    const show = () => {
      panel.setAttribute("aria-labelledby", `tab-${difficulty}`);
      panel.replaceChildren(createLeaderboardList({ ranked: rankEntries(scores, difficulty, target) }));
    };
    const tabs = createDifficultyTabs({
      selected: difficulty,
      panelId: panel.id,
      onSelect: (id) => {
        difficulty = id;
        show();
      },
    });
    const targets = createTargetTabs({
      selected: target,
      onSelect: (id) => {
        target = id;
        show();
      },
    });
    const header = el("header", { class: "page-header" }, [
      el("h1", { class: "page-title", text: "Leaderboard" }),
      iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
    ]);
    section.append(header, targets.el, tabs.el, panel);
  },

  /**
   * Nothing to release (the router clears the DOM).
   * @returns {void}
   */
  unmount() {},
};
