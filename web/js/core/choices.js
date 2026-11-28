import { sample, shuffle } from "./random.js";

/**
 * Build multiple-choice options: the correct Pokémon plus unique wrong ones, shuffled.
 * @param {{slug: string}} correct The right answer.
 * @param {Array<{slug: string}>} allPokemon Full Pokémon list.
 * @param {() => number} rng Random source.
 * @param {number} [count=4] Total number of options.
 * @returns {Array<{slug: string}>} `count` unique Pokémon including `correct`.
 */
export function buildChoices(correct, allPokemon, rng, count = 4) {
  const others = allPokemon.filter((p) => p.slug !== correct.slug);
  return shuffle([correct, ...sample(others, count - 1, rng)], rng);
}
