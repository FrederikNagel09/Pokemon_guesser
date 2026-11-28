/**
 * Trim a typed name and cap its length.
 * @param {string} text Raw input.
 * @param {number} max Maximum number of characters.
 * @returns {string} Cleaned name (may be empty).
 */
export function cleanName(text, max) {
  return String(text ?? "").trim().slice(0, max);
}

/**
 * Make a unique id; randomUUID only exists on https/localhost, so fall back on plain http.
 * @returns {string} Unique id.
 */
function newId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Build a leaderboard entry from a finished or aborted game.
 * @param {{name: string, difficulty: string, format: string, stats: {correct: number, answered: number, total: number}, timeMs: number, id?: string, date?: Date}} options Game result.
 * @returns {{id: string, name: string, difficulty: string, format: string, correct: number, answered: number, total: number, timeMs: number, date: string}} Entry in the stored shape.
 */
export function createEntry({ name, difficulty, format, stats, timeMs, id = newId(), date = new Date() }) {
  const { correct, answered, total } = stats;
  return { id, name, difficulty, format, correct, answered, total, timeMs: Math.round(timeMs), date: date.toISOString() };
}
