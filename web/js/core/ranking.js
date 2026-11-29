/**
 * Share of the generation an entry covered, so runs of different generation sizes compare fairly.
 * @param {number} count Correct or answered count.
 * @param {{total?: number}} entry Entry with the generation size as `total`.
 * @returns {number} Fraction in 0..1 (count itself when total is missing).
 */
function share(count, { total }) {
  return total ? count / total : count;
}

/**
 * Name leaderboard order: share correct of the whole generation desc, time asc, date asc.
 * @param {{correct: number, total?: number, timeMs: number, date: string}} a First entry.
 * @param {{correct: number, total?: number, timeMs: number, date: string}} b Second entry.
 * @returns {number} Negative if a ranks first.
 */
export function compareEntries(a, b) {
  return share(b.correct, b) - share(a.correct, a) || a.timeMs - b.timeMs || Date.parse(a.date) - Date.parse(b.date);
}

/**
 * Number leaderboard order: share answered desc (quit games can't win), mean diff per answer asc, time asc, date asc.
 * @param {{answered: number, total?: number, diff: number, timeMs: number, date: string}} a First entry.
 * @param {{answered: number, total?: number, diff: number, timeMs: number, date: string}} b Second entry.
 * @returns {number} Negative if a ranks first.
 */
export function compareNumberEntries(a, b) {
  const meanDiff = (e) => e.diff / (e.answered || 1);
  return (
    share(b.answered, b) - share(a.answered, a) ||
    meanDiff(a) - meanDiff(b) ||
    a.timeMs - b.timeMs ||
    Date.parse(a.date) - Date.parse(b.date)
  );
}

/**
 * Sort a difficulty's entries for one guess target (and optionally one format) and assign unique ranks.
 * @param {Array<object>} entries All leaderboard entries (no `target` means "name").
 * @param {string} difficultyId Difficulty to include.
 * @param {string} [target="name"] "name", "number" or "silhouette" (ranked like name, on its own board).
 * @param {string|null} [format=null] "mc" or "ft" to include only that format; null includes all.
 * @returns {Array<object>} Sorted copies with a 1-based `rank`.
 */
export function rankEntries(entries, difficultyId, target = "name", format = null) {
  const compare = target === "number" ? compareNumberEntries : compareEntries;
  return entries
    .filter((e) => e.difficulty === difficultyId && (e.target ?? "name") === target && (format === null || e.format === format))
    .sort(compare)
    .map((e, i) => ({ ...e, rank: i + 1 }));
}

/**
 * Pick the rows to display.
 * @param {Array<object>} ranked Output of rankEntries.
 * @param {string|null} highlightId Id of the entry to show even outside the top.
 * @param {number} [limit=10] Number of top rows.
 * @returns {{top: Array<object>, extra: object|null}} Top rows and the highlighted entry if it is outside them.
 */
export function leaderboardView(ranked, highlightId, limit = 10) {
  const extra = ranked.slice(limit).find((e) => e.id === highlightId) ?? null;
  return { top: ranked.slice(0, limit), extra };
}
