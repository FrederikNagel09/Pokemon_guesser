import { GENERATIONS } from "../config.js";
import { statTotal } from "./dex.js";

/** Filter state of the Pokédex grid; `gen` is only used while sorting by a stat. */
export const DEFAULT_FILTER = Object.freeze({ types: [], flags: "all", gen: null, sort: "id", dir: "asc" });

/**
 * Value a Pokémon is sorted by.
 * @param {{id: number, stats?: number[]}} p Pokémon from gen{n}.json.
 * @param {"id"|"total"|number} sort Sort key; a number is a stat index (0 = HP … 5 = Speed).
 * @returns {number} The id, the stat total or one stat (0 when stats are missing).
 */
export function sortValue(p, sort) {
  if (sort === "id") return p.id;
  if (!Array.isArray(p.stats) || p.stats.length !== 6) return 0;
  return sort === "total" ? statTotal(p.stats) : (p.stats[sort] ?? 0);
}

/**
 * Filter and sort the Pokédex.
 * @param {Record<number, Array<{id: number, types?: string[], stats?: number[], legendary?: boolean, mythical?: boolean}>>} pokedex Pokémon per generation.
 * @param {{types?: string[], flags?: "all"|"legendary"|"mythical"|"regular", gen?: number|null, sort?: "id"|"total"|number, dir?: "asc"|"desc"}} options
 *   Types must all match (AND); `gen` limits to one generation.
 * @returns {Array<object>} Matching Pokémon, sorted (ties by id).
 */
export function applyFilters(pokedex, options = {}) {
  const { types = [], flags = "all", gen = null, sort = "id", dir = "asc" } = options;
  const gens = gen === null ? GENERATIONS : [gen];
  const list = gens.flatMap((g) => pokedex[g] ?? []).filter((p) => {
    if (!types.every((t) => p.types?.includes(t))) return false;
    if (flags === "legendary") return Boolean(p.legendary);
    if (flags === "mythical") return Boolean(p.mythical);
    if (flags === "regular") return !p.legendary && !p.mythical;
    return true;
  });
  const sign = dir === "desc" ? -1 : 1;
  return list.sort((a, b) => sign * (sortValue(a, sort) - sortValue(b, sort)) || a.id - b.id);
}

/**
 * Whether the filter panel changes anything (shown as a dot on its button).
 * @param {{types: string[], flags: string, sort: "id"|"total"|number, dir: string}} filter Current filter.
 * @returns {boolean} True when types, flags or sorting differ from the defaults.
 */
export function isFiltered(filter) {
  return filter.types.length > 0 || filter.flags !== "all" || filter.sort !== "id" || filter.dir !== "asc";
}

/**
 * Toggle a type; at most two can be selected, a third replaces the oldest.
 * @param {string[]} types Selected types.
 * @param {string} type Type tapped.
 * @returns {string[]} New selection.
 */
export function toggleType(types, type) {
  if (types.includes(type)) return types.filter((t) => t !== type);
  return [...types, type].slice(-2);
}
