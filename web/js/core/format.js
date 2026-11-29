/**
 * Format a duration.
 * @param {number} ms Duration in milliseconds.
 * @returns {string} "mm:ss", or "h:mm:ss" from one hour up.
 */
export function formatTime(ms) {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/**
 * Share correct of the whole generation, as shown on the leaderboard.
 * @param {{correct: number, total: number}} entry Saved entry.
 * @returns {string} E.g. "46%".
 */
export function percentCorrect({ correct, total }) {
  return `${Math.round((100 * correct) / (total || 1))}%`;
}

/**
 * Build the results score line.
 * @param {{correct: number, total: number, diff?: number, target?: string, timeMs: number}} entry Saved entry.
 * @param {number} rank 1-based placement.
 * @returns {string} E.g. "Your score: 70/151 (46%) · 12:34 · #4", or "Your score: 123 off · …" for number games.
 */
export function scoreLine({ correct, total, diff, target, timeMs }, rank) {
  const score = target === "number" ? `${diff} off` : `${correct}/${total} (${percentCorrect({ correct, total })})`;
  return `Your score: ${score} · ${formatTime(timeMs)} · #${rank}`;
}
