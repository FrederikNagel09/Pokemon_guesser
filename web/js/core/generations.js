/**
 * Merge the chosen generations into one game pool.
 * @param {Record<number, Array<{id: number}>>} pokedex Pokémon per generation number.
 * @param {number[]} gens Chosen generation numbers.
 * @returns {Array<{id: number}>} Pokémon of those generations, sorted by id.
 */
export function poolFor(pokedex, gens) {
  return gens.flatMap((g) => pokedex[g] ?? []).sort((a, b) => a.id - b.id);
}

// Victini (#494) opens gen 5 before its starters
const VICTINI_ID = 494;

/**
 * The generation's three starters: its 1st, 4th and 7th Pokémon (Victini skipped in gen 5).
 * @param {Array<{id: number}>} pokemon One generation, sorted by id.
 * @returns {Array<{id: number}>} Up to three Pokémon.
 */
export function starters(pokemon) {
  const start = pokemon[0]?.id === VICTINI_ID ? 1 : 0;
  return [0, 3, 6].map((i) => pokemon[start + i]).filter(Boolean);
}

/**
 * Generations an entry was played with; entries saved before multi-gen support are gen 1.
 * @param {{gens?: number[]}} entry Leaderboard entry.
 * @returns {number[]} Generation numbers.
 */
export function entryGens(entry) {
  return entry.gens ?? [1];
}
