import { DIFFICULTIES } from "../../config.js";
import { formatTime, scoreLine } from "../../core/format.js";
import { entryGens } from "../../core/generations.js";
import { rankEntries } from "../../core/ranking.js";
import { closeIcon, iconButton } from "../components/iconButton.js";
import { createLeaderboardList } from "../components/leaderboardList.js";
import { el } from "../dom.js";

/**
 * Render an unsaved run's outcome (Quick Round or several generations): score and time, no leaderboard.
 * @param {HTMLElement} section Section to render into.
 * @param {{passed: boolean, quick: boolean, difficulty: string, gens: number[], stats: {correct: number, total: number, diff: number}, target: string, timeMs: number}} outcome Outcome.
 * @param {{router: {show: Function}}} ctx Shared context.
 * @returns {void}
 */
function mountUnranked(section, { passed, quick, difficulty, gens, stats, target, timeMs }, ctx) {
  const level = DIFFICULTIES.find((d) => d.id === difficulty);
  const score = target === "number" ? `${stats.diff} off` : `${stats.correct}/${stats.total}`;
  const mode = quick ? "Quick Round" : `Gen ${gens.join(", ")}`;
  const title = quick ? (passed ? "Quick Round done" : "Time's up!") : "Game over";
  const note = quick ? "Quick Round scores are not saved" : "Only single-generation runs are saved";
  section.append(
    el("header", { class: "page-header" }, [
      el("h1", { class: "page-title", text: title }),
      iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
    ]),
    el("div", { class: "results-summary" }, [
      el("p", { class: "results-level", text: `${level.emoji} ${level.label} · ${mode}` }),
      el("p", { class: "results-score", text: `${quick ? `${passed ? "Finished" : "Failed"} · ` : ""}${score} · ${formatTime(timeMs)}` }),
      el("p", { class: "results-score", text: note }),
    ]),
  );
}

export default {
  /**
   * Render the end screen: score line and the difficulty's leaderboard with the new row highlighted.
   * @param {HTMLElement} section Section to render into.
   * Unsaved runs (`unranked` param: Quick Round or several generations) show only the outcome.
   * @param {{entryId?: string, difficulty?: string, entry?: object, unranked?: object}} params Saved entry id, its difficulty and the entry itself (fallback if storage failed), or an unsaved outcome (see mountUnranked).
   * @param {{storage: {getScores: () => object[]}, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, { entryId, difficulty, entry, unranked }, ctx) {
    if (unranked) return mountUnranked(section, unranked, ctx);
    const scores = ctx.storage.getScores();
    if (entry && !scores.some((s) => s.id === entryId)) scores.push(entry);
    const ranked = rankEntries(scores, difficulty, entry?.target ?? "name");
    const own = ranked.find((e) => e.id === entryId);
    const level = DIFFICULTIES.find((d) => d.id === difficulty);
    const header = el("header", { class: "page-header" }, [
      el("h1", { class: "page-title", text: "Game over" }),
      iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
    ]);
    section.append(
      header,
      el("div", { class: "results-summary" }, [
        el("p", { class: "results-level", text: `${level.emoji} ${level.label} · Gen ${entryGens(entry ?? own ?? {}).join(", ")}` }),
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
