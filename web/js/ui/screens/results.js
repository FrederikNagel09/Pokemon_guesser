import { DIFFICULTIES } from "../../config.js";
import { scoreLine } from "../../core/format.js";
import { rankEntries } from "../../core/ranking.js";
import { closeIcon, iconButton } from "../components/iconButton.js";
import { createLeaderboardList } from "../components/leaderboardList.js";
import { el } from "../dom.js";

export default {
  /**
   * Render the end screen: score line and the difficulty's leaderboard with the new row highlighted.
   * @param {HTMLElement} section Section to render into.
   * @param {{entryId: string, difficulty: string, entry?: object}} params Saved entry id, its difficulty and the entry itself (fallback if storage failed).
   * @param {{storage: {getScores: () => object[]}, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, { entryId, difficulty, entry }, ctx) {
    const scores = ctx.storage.getScores();
    if (entry && !scores.some((s) => s.id === entryId)) scores.push(entry);
    const ranked = rankEntries(scores, difficulty);
    const own = ranked.find((e) => e.id === entryId);
    const level = DIFFICULTIES.find((d) => d.id === difficulty);
    const header = el("header", { class: "page-header" }, [
      el("h1", { class: "page-title", text: "Game over" }),
      iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
    ]);
    section.append(
      header,
      el("div", { class: "results-summary" }, [
        el("p", { class: "results-level", text: `${level.emoji} ${level.label}` }),
        ...(own ? [el("p", { class: "results-score", text: scoreLine(own, own.rank) })] : []),
      ]),
      el("div", { class: "page-panel" }, [createLeaderboardList({ ranked, highlightId: entryId })]),
    );
  },

  /**
   * Nothing to release (the router clears the DOM).
   * @returns {void}
   */
  unmount() {},
};
