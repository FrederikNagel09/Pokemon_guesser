import { DIFFICULTIES, FORMATS, GENERATIONS, TARGETS } from "../config.js";
import { entryGens } from "./generations.js";

// Every leaderboard board: target × format (Quick Round is never saved) × difficulty
export const PROGRESS_FORMATS = FORMATS.filter((f) => f.id !== "quick");

/**
 * Add up done/total counts.
 * @param {Array<{done: number, total: number}>} parts Counts to add.
 * @returns {{done: number, total: number}} Summed counts.
 */
export function sumProgress(parts) {
  return parts.reduce((acc, p) => ({ done: acc.done + p.done, total: acc.total + p.total }), { done: 0, total: 0 });
}

/**
 * Whole percent, floored so 100% only shows when everything is done.
 * @param {{done: number, total: number}} progress Counts.
 * @returns {number} 0..100.
 */
export function progressPercent({ done, total }) {
  return total ? Math.floor((100 * done) / total) : 0;
}

/**
 * Best correct count among one board's saved runs of one generation.
 * @param {Array<object>} entries Leaderboard entries already filtered to the board.
 * @param {number} gen Generation number.
 * @param {number} size Pokémon in that generation (caps the count).
 * @returns {number} Best correct count, 0 when never played.
 */
function bestCorrect(entries, gen, size) {
  const runs = entries.filter((e) => {
    const gens = entryGens(e);
    return gens.length === 1 && gens[0] === gen;
  });
  return Math.min(size, Math.max(0, ...runs.map((e) => Number(e.correct) || 0)));
}

/**
 * Progression per leaderboard board: the best run of each generation counts towards it.
 * Number games count exact guesses (`correct`), like name and silhouette.
 * @param {Array<object>} entries All leaderboard entries (no `target` means "name").
 * @param {Record<number, number>} sizes Pokémon per generation number.
 * @returns {{overall: {done: number, total: number}, boards: Array<{target: string, format: string, difficulty: string, done: number, total: number, played: number, gens: Array<{gen: number, done: number, total: number}>}>}} Overall and per-board counts.
 */
export function buildProgress(entries, sizes) {
  const boards = TARGETS.flatMap((t) =>
    PROGRESS_FORMATS.flatMap((f) =>
      DIFFICULTIES.map((d) => {
        const own = entries.filter((e) => (e.target ?? "name") === t.id && e.format === f.id && e.difficulty === d.id);
        const gens = GENERATIONS.map((gen) => {
          const total = sizes[gen] ?? 0;
          return { gen, done: bestCorrect(own, gen, total), total };
        });
        return { target: t.id, format: f.id, difficulty: d.id, ...sumProgress(gens), played: own.length, gens };
      }),
    ),
  );
  return { overall: sumProgress(boards), boards };
}

/**
 * Lifetime numbers over all saved runs.
 * @param {Array<object>} entries All leaderboard entries.
 * @returns {{games: number, timeMs: number, perfect: number}} Saved games, summed play time and runs with every Pokémon correct.
 */
export function playStats(entries) {
  return {
    games: entries.length,
    timeMs: entries.reduce((sum, e) => sum + (Number(e.timeMs) || 0), 0),
    perfect: entries.filter((e) => e.total > 0 && e.correct === e.total).length,
  };
}
