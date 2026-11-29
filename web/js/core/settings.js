import { DEFAULT_SETTINGS, DIFFICULTIES, FORMATS, GENERATIONS, LENGTHS, TARGETS } from "../config.js";

/**
 * Pick a known id, or the default.
 * @param {unknown} value Candidate id.
 * @param {Array<{id: string|number}>} options Allowed options.
 * @param {string|number} fallback Default id.
 * @returns {string|number} A valid id.
 */
function pickId(value, options, fallback) {
  return options.some((o) => o.id === value) ? value : fallback;
}

/**
 * Clean remembered start-screen settings; anything missing or unknown falls back to its default.
 * @param {unknown} raw Parsed settings (any shape).
 * @returns {{difficulty: string, format: string, target: string, gens: number[], length: number|"full"}} Valid settings; `gens` sorted, deduped, never empty.
 */
export function sanitizeSettings(raw) {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const gens = Array.isArray(obj.gens) ? [...new Set(obj.gens.filter((g) => GENERATIONS.includes(g)))].sort((a, b) => a - b) : [];
  return {
    difficulty: pickId(obj.difficulty, DIFFICULTIES, DEFAULT_SETTINGS.difficulty),
    format: pickId(obj.format, FORMATS, DEFAULT_SETTINGS.format),
    target: pickId(obj.target, TARGETS, DEFAULT_SETTINGS.target),
    gens: gens.length ? gens : [...DEFAULT_SETTINGS.gens],
    length: pickId(obj.length, LENGTHS, DEFAULT_SETTINGS.length),
  };
}
