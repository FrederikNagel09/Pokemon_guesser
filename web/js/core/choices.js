import { sample, shuffle } from "./random.js";

/**
 * Build multiple-choice options: the correct Pokémon plus its numeric neighbours, shuffled.
 * Wrong options are 1 down + 2 up or 2 down + 1 up (shifted at the ends of the list).
 * @param {{id: number, slug: string}} correct The right answer.
 * @param {Array<{id: number, slug: string}>} allPokemon Full Pokémon list.
 * @param {() => number} rng Random source.
 * @param {number} [count=4] Total number of options.
 * @returns {Array<{id: number, slug: string}>} `count` unique Pokémon including `correct`.
 */
export function buildChoices(correct, allPokemon, rng, count = 4) {
  const sorted = [...allPokemon].sort((a, b) => a.id - b.id);
  const idx = sorted.findIndex((p) => p.slug === correct.slug);
  const others = count - 1;
  let down = others > 1 ? 1 + Math.floor(rng() * (others - 1)) : 0;
  let up = others - down;
  // Near the ends there is no room on one side, so move the surplus to the other
  if (idx - down < 0) [down, up] = [idx, others - idx];
  if (idx + up > sorted.length - 1) [down, up] = [others - (sorted.length - 1 - idx), sorted.length - 1 - idx];
  return shuffle(sorted.slice(idx - down, idx + up + 1), rng);
}

/**
 * Build multiple-choice options: the correct Pokémon plus random others from the list, shuffled.
 * @param {{id: number, slug: string}} correct The right answer.
 * @param {Array<{id: number, slug: string}>} allPokemon Full Pokémon list.
 * @param {() => number} rng Random source.
 * @param {number} [count=4] Total number of options.
 * @returns {Array<{id: number, slug: string}>} Up to `count` unique Pokémon including `correct`.
 */
export function buildRandomChoices(correct, allPokemon, rng, count = 4) {
  const others = sample(
    allPokemon.filter((p) => p.slug !== correct.slug),
    count - 1,
    rng,
  );
  return shuffle([correct, ...others], rng);
}
