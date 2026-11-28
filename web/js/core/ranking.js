/**
 * Leaderboard order: correct desc, time asc, date asc.
 * @param {{correct: number, timeMs: number, date: string}} a First entry.
 * @param {{correct: number, timeMs: number, date: string}} b Second entry.
 * @returns {number} Negative if a ranks first.
 */
export function compareEntries(a, b) {
  return b.correct - a.correct || a.timeMs - b.timeMs || Date.parse(a.date) - Date.parse(b.date);
}

/**
 * Sort a difficulty's entries and assign unique ranks.
 * @param {Array<object>} entries All leaderboard entries.
 * @param {string} difficultyId Difficulty to include.
 * @returns {Array<object>} Sorted copies with a 1-based `rank`.
 */
export function rankEntries(entries, difficultyId) {
  return entries
    .filter((e) => e.difficulty === difficultyId)
    .sort(compareEntries)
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
