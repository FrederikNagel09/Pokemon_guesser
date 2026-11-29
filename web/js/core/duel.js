import { DUEL_STATS } from "../config.js";

/**
 * A Pokémon's value for a duel stat.
 * @param {{stats: number[]}} pokemon Pokémon with base stats (HP, Atk, Def, SpA, SpD, Spe).
 * @param {string} stat Id from DUEL_STATS.
 * @returns {number} The stat, or the base stat total for "total".
 */
export function statValue(pokemon, stat) {
  const { index } = DUEL_STATS.find((s) => s.id === stat);
  return index === null ? pokemon.stats.reduce((sum, v) => sum + v, 0) : pokemon.stats[index];
}

/**
 * Draw the next duel: two different Pokémon and a stat where they differ (ties are redrawn).
 * @param {Array<{id: number, stats?: number[]}>} pool Candidates; entries without stats are ignored.
 * @param {() => number} rng Random source.
 * @returns {{a: object, b: object, stat: string}|null} The duel, or null when no valid pair exists.
 */
export function nextDuel(pool, rng) {
  const usable = pool.filter((p) => Array.isArray(p.stats) && p.stats.length === 6);
  if (usable.length < 2) return null;
  const pick = (n) => Math.floor(rng() * n);
  for (let tries = 0; tries < 100; tries++) {
    const i = pick(usable.length);
    const j = (i + 1 + pick(usable.length - 1)) % usable.length; // never i
    const stat = DUEL_STATS[pick(DUEL_STATS.length)].id;
    const [a, b] = [usable[i], usable[j]];
    if (statValue(a, stat) !== statValue(b, stat)) return { a, b, stat };
  }
  return null;
}

/**
 * Score a pick.
 * @param {{a: object, b: object, stat: string}} duel Current duel.
 * @param {number} pickedId Id of the chosen Pokémon.
 * @returns {{correct: boolean, values: [number, number]}} Whether the pick has the higher value, and both values (a, b).
 */
export function judge(duel, pickedId) {
  const values = [statValue(duel.a, duel.stat), statValue(duel.b, duel.stat)];
  const winner = values[0] > values[1] ? duel.a : duel.b;
  return { correct: winner.id === pickedId, values };
}
