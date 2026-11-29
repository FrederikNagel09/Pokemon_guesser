import { FORMATS, LEADERBOARD_LIMIT } from "../../config.js";
import { formatTime, percentCorrect } from "../../core/format.js";
import { entryGens } from "../../core/generations.js";
import { leaderboardView } from "../../core/ranking.js";
import { el } from "../dom.js";

/**
 * Build one leaderboard row (names are user input, so text nodes only).
 * @param {{rank: number, name: string, correct: number, total: number, diff?: number, target?: string, gens?: number[], timeMs: number, format: string, id: string}} entry Ranked entry.
 * @param {string|null} highlightId Id of the row to mark as the player's own.
 * @returns {HTMLElement} The row.
 */
function row(entry, highlightId) {
  const tag = FORMATS.find((f) => f.id === entry.format)?.tag ?? "";
  const own = entry.id === highlightId;
  return el("li", { class: `leaderboard-row${own ? " leaderboard-row--own" : ""}`, "aria-current": own ? "true" : null }, [
    el("span", { class: "leaderboard-row__start" }, [
      el("span", { class: `leaderboard-row__rank${entry.rank <= 3 ? ` leaderboard-row__rank--${entry.rank}` : ""}`, text: `#${entry.rank}` }),
      el("span", { class: "leaderboard-row__name", text: entry.name }),
    ]),
    el("span", { class: "leaderboard-row__score", text: entry.target === "number" ? `${entry.diff} off` : percentCorrect(entry) }),
    el("span", { class: "leaderboard-row__end" }, [
      el("span", { text: formatTime(entry.timeMs) }),
      el("span", { class: "leaderboard-row__tag", text: `G${entryGens(entry).join("+")}` }),
      el("span", { class: "leaderboard-row__tag", text: tag }),
    ]),
  ]);
}

/**
 * Build the leaderboard: top rows, plus the highlighted row below a divider if outside the top.
 * @param {{ranked: Array<object>, highlightId?: string|null, limit?: number}} options Output of rankEntries, row to highlight and row limit.
 * @returns {HTMLElement} The list (or an empty-state message).
 */
export function createLeaderboardList({ ranked, highlightId = null, limit = LEADERBOARD_LIMIT }) {
  if (ranked.length === 0) return el("p", { class: "leaderboard-empty", text: "No scores yet" });
  const { top, extra } = leaderboardView(ranked, highlightId, limit);
  const items = top.map((entry) => row(entry, highlightId));
  if (extra) items.push(el("li", { class: "leaderboard-divider", role: "separator" }), row(extra, highlightId));
  return el("ol", { class: "leaderboard" }, items);
}
