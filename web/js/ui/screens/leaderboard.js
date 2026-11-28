import { DIFFICULTIES } from "../../config.js";
import { rankEntries } from "../../core/ranking.js";
import { createDifficultyTabs } from "../components/difficultyTabs.js";
import { closeIcon, iconButton } from "../components/iconButton.js";
import { createLeaderboardList } from "../components/leaderboardList.js";
import { el } from "../dom.js";

export default {
  /**
   * Render the leaderboard with one tab per difficulty.
   * @param {HTMLElement} section Section to render into.
   * @param {object} _params Unused.
   * @param {{storage: {getScores: () => object[]}, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, _params, ctx) {
    const scores = ctx.storage.getScores();
    const panel = el("div", { class: "page-panel", id: "leaderboard-panel", role: "tabpanel" });
    const show = (id) => {
      panel.setAttribute("aria-labelledby", `tab-${id}`);
      panel.replaceChildren(createLeaderboardList({ ranked: rankEntries(scores, id) }));
    };
    const tabs = createDifficultyTabs({ selected: DIFFICULTIES[0].id, panelId: panel.id, onSelect: show });
    const header = el("header", { class: "page-header" }, [
      el("h1", { class: "page-title", text: "Leaderboard" }),
      iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
    ]);
    section.append(header, tabs.el, panel);
  },

  /**
   * Nothing to release (the router clears the DOM).
   * @returns {void}
   */
  unmount() {},
};
