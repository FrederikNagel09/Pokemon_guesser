import { normalize, searchNames } from "./search.js";

/**
 * Filter the Pokédex list by a search query.
 * @param {string} query Raw text: digits match ids by prefix; otherwise name prefix, then substring (both by id).
 *   Typo-tolerant fuzzy matches are used only when nothing matches directly.
 * @param {Array<{id: number, name: string}>} list All Pokémon sorted by id.
 * @returns {Array<{id: number, name: string}>} Matches; the full list for an empty query.
 */
export function filterPokedex(query, list) {
  const raw = query.trim().replace(/^#/, "");
  if (raw === "") return list;
  if (/^\d+$/.test(raw)) return list.filter((p) => String(p.id).startsWith(String(Number(raw))));
  const q = normalize(raw);
  const names = list.map((p) => normalize(p.name));
  const prefix = list.filter((_, i) => names[i].startsWith(q));
  const substring = q.length < 2 ? [] : list.filter((_, i) => !names[i].startsWith(q) && names[i].includes(q));
  if (prefix.length + substring.length > 0) return [...prefix, ...substring];
  return searchNames(raw, list, Infinity);
}

/**
 * Find which generation a Pokémon belongs to.
 * @param {Record<number, Array<{id: number}>>} pokedex Pokémon per generation.
 * @param {number} id Pokémon id.
 * @returns {number|null} Generation number, or null if unknown.
 */
export function genOf(pokedex, id) {
  for (const [gen, list] of Object.entries(pokedex)) if (list.some((p) => p.id === id)) return Number(gen);
  return null;
}

/**
 * Sum base stats.
 * @param {number[]} stats Six base stats.
 * @returns {number} Total.
 */
export function statTotal(stats) {
  return stats.reduce((sum, value) => sum + value, 0);
}

/**
 * Label for the level a move is learned at; 0 means "on evolution".
 * @param {number} level Level from the data.
 * @returns {string} "Evo" or the level.
 */
export function moveLevelLabel(level) {
  return level === 0 ? "Evo" : String(level);
}

/**
 * Label for a move's power or accuracy; null (status moves, never-miss moves) shows "-".
 * @param {number|null} value Power or accuracy.
 * @returns {string} The value or "-".
 */
export function moveValueLabel(value) {
  return value === null || value === undefined ? "-" : String(value);
}

/**
 * Label for the "Levels up" row.
 * @param {number[]} levels Levels at which the Pokémon evolves by level-up.
 * @returns {string} "-" when none, else the levels joined by " / ".
 */
export function evolveLabel(levels) {
  return levels.length === 0 ? "-" : levels.join(" / ");
}

/**
 * Flatten an evolution tree into stages (all species at the same depth).
 * @param {{id: number, level: number|null, children: Array<object>}} tree Evolution tree.
 * @returns {Array<Array<{id: number, level: number|null}>>} Stages from base form to final form.
 */
export function evolutionStages(tree) {
  const stages = [];
  let current = [tree];
  while (current.length > 0) {
    stages.push(current.map(({ id, level }) => ({ id, level })));
    current = current.flatMap((node) => node.children);
  }
  return stages;
}
