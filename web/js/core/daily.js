import { DAILY } from "../config.js";
import { formatTime } from "./format.js";

/**
 * The daily challenge's key: the local calendar date, so everyone on the same date gets the same set.
 * @param {Date} date Current time.
 * @returns {string} "YYYY-MM-DD".
 */
export function dailyKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Seed for createRng: 32-bit FNV-1a hash of the key.
 * @param {string} key Daily key.
 * @returns {number} Unsigned 32-bit integer.
 */
export function dailySeed(key) {
  let hash = 0x811c9dc5;
  for (const ch of key) {
    hash ^= ch.codePointAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

/**
 * Pad results with misses up to the full round count (an aborted daily counts the rest as wrong).
 * @param {boolean[]} results Answered rounds.
 * @param {number} [total] Rounds in a daily.
 * @returns {boolean[]} Exactly `total` results.
 */
export function fullResults(results, total = DAILY.count) {
  return [...results.slice(0, total), ...Array(Math.max(0, total - results.length)).fill(false)];
}

/**
 * Text to share: title line with score and time, then the emoji grid in rows of ten.
 * @param {{key: string, results: boolean[], timeMs: number}} record Finished daily.
 * @returns {string} E.g. "Poké Guess Daily 2026-11-29 · 14/20 · 03:12\n🟩🟥…".
 */
export function shareText({ key, results, timeMs }) {
  const all = fullResults(results);
  const correct = all.filter(Boolean).length;
  const rows = [];
  for (let i = 0; i < all.length; i += DAILY.rowLength) {
    rows.push(all.slice(i, i + DAILY.rowLength).map((ok) => (ok ? "🟩" : "🟥")).join(""));
  }
  return [`Poké Guess Daily ${key} · ${correct}/${all.length} · ${formatTime(timeMs)}`, ...rows].join("\n");
}
