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
 * Build the results score line.
 * @param {{correct: number, total: number, timeMs: number}} entry Saved entry.
 * @param {number} rank 1-based placement.
 * @returns {string} E.g. "Your score: 70/151 · 12:34 · #4".
 */
export function scoreLine({ correct, total, timeMs }, rank) {
  return `Your score: ${correct}/${total} · ${formatTime(timeMs)} · #${rank}`;
}
