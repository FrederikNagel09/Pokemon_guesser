import { DIFFICULTIES } from "../../config.js";
import { fullResults, shareText } from "../../core/daily.js";
import { formatTime, scoreLine } from "../../core/format.js";
import { entryGens } from "../../core/generations.js";
import { rankEntries } from "../../core/ranking.js";
import { closeIcon, iconButton } from "../components/iconButton.js";
import { createLeaderboardList } from "../components/leaderboardList.js";
import { el } from "../dom.js";

/**
 * Build the "Play again" button.
 * @param {{difficulty: string, format: string, target: string, gens: number[]}|undefined} settings Settings of the finished game.
 * @param {{router: {show: Function}}} ctx Shared context.
 * @returns {HTMLElement|string} The button, or "" if settings are missing.
 */
function playAgain(settings, ctx) {
  if (!settings) return "";
  return el("button", { class: "btn btn--primary results-again", type: "button", text: "Play again", onClick: () => ctx.router.show("game", settings) });
}

/**
 * Render an unsaved run's outcome (Quick Round or several generations): score and time, no leaderboard.
 * @param {HTMLElement} section Section to render into.
 * @param {{passed: boolean, quick: boolean, difficulty: string, gens: number[], stats: {correct: number, total: number, diff: number}, target: string, timeMs: number}} outcome Outcome.
 * @param {object} [settings] Settings of the finished game, for "Play again".
 * @param {{router: {show: Function}}} ctx Shared context.
 * @returns {void}
 */
function mountUnranked(section, { passed, quick, difficulty, gens, stats, target, timeMs }, settings, ctx) {
  const level = DIFFICULTIES.find((d) => d.id === difficulty);
  const score = target === "number" ? `${stats.diff} off` : `${stats.correct}/${stats.total}`;
  const mode = quick ? "Quick Round" : `Gen ${gens.join(", ")}`;
  const title = quick ? (passed ? "Quick Round done" : "Time's up!") : "Game over";
  const note = quick ? "Quick Round scores are not saved" : "Only full single-generation runs are saved";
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
    playAgain(settings, ctx),
  );
}

/**
 * Share text via the share sheet (iPhone), else copy it; the button confirms a copy.
 * @param {string} text Text to share.
 * @param {HTMLButtonElement} button The Share button.
 * @returns {Promise<void>}
 */
async function share(text, button) {
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied!";
  } catch (err) {
    if (err?.name !== "AbortError") button.textContent = "Could not share";
  }
}

/**
 * Render a daily challenge result: score, time, the emoji grid and Share. No leaderboard or "Play again".
 * @param {HTMLElement} section Section to render into.
 * @param {{key: string, results: boolean[], timeMs: number}} record Stored daily.
 * @param {{router: {show: Function}}} ctx Shared context.
 * @returns {void}
 */
function mountDaily(section, record, ctx) {
  const results = fullResults(record.results);
  const correct = results.filter(Boolean).length;
  const rows = [];
  for (let i = 0; i < results.length; i += 10) rows.push(el("p", { class: "daily-grid__row", text: results.slice(i, i + 10).map((ok) => (ok ? "🟩" : "🟥")).join("") }));
  const shareButton = el("button", { class: "btn btn--primary results-again", type: "button", text: "Share" });
  shareButton.addEventListener("click", () => share(shareText(record), shareButton));
  section.append(
    el("header", { class: "page-header" }, [
      el("h1", { class: "page-title", text: "Daily challenge" }),
      iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
    ]),
    el("div", { class: "results-summary" }, [
      el("p", { class: "results-level", text: record.key }),
      el("p", { class: "results-score", text: `${correct}/${results.length} · ${formatTime(record.timeMs)}` }),
      el("div", { class: "daily-grid", "aria-label": `${correct} of ${results.length} correct` }, rows),
      el("p", { class: "results-score", text: "Come back tomorrow for a new set" }),
    ]),
    shareButton,
  );
}

export default {
  /**
   * Render the end screen: score line, "Play again" and the leaderboard for the entry's difficulty, target and format with the new row highlighted.
   * Unsaved runs (`unranked` param: Quick Round, shorter or several generations) show only the outcome and "Play again"; `daily` shows the daily challenge result.
   * @param {HTMLElement} section Section to render into.
   * @param {{entryId?: string, difficulty?: string, entry?: object, unranked?: object, daily?: {key: string, results: boolean[], timeMs: number}, settings?: {difficulty: string, format: string, target: string, gens: number[], length: number|"full"}}} params Saved entry id, its difficulty and the entry itself (fallback if storage failed), or an unsaved outcome (see mountUnranked); `settings` are the finished game's settings for "Play again" (both paths).
   * @param {{storage: {getScores: () => object[]}, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, { entryId, difficulty, entry, unranked, daily, settings }, ctx) {
    if (daily) return mountDaily(section, daily, ctx);
    if (unranked) return mountUnranked(section, unranked, settings, ctx);
    const scores = ctx.storage.getScores();
    if (entry && !scores.some((s) => s.id === entryId)) scores.push(entry);
    const ranked = rankEntries(scores, difficulty, entry?.target ?? "name", entry?.format ?? null);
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
      playAgain(settings, ctx),
      el("div", { class: "page-panel" }, [createLeaderboardList({ ranked, highlightId: entryId })]),
    );
  },

  /**
   * Nothing to release (the router clears the DOM).
   * @returns {void}
   */
  unmount() {},
};
