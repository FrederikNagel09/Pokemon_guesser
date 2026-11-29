import { GENERATIONS } from "../config.js";
import { effectiveness, TYPES } from "./types.js";

/**
 * Count, per attacking type, how many team members are weak to, resist or are immune to it.
 * @param {Array<{types: string[]}>} members Team members.
 * @returns {Array<{type: string, weak: number, resist: number, immune: number, shared: boolean}>} One row per type in chart order;
 *   `shared` = two or more are weak and none resists or is immune.
 */
export function teamDefense(members) {
  return TYPES.map((type) => {
    const mults = members.map((m) => effectiveness(type, m.types));
    const weak = mults.filter((x) => x > 1).length;
    const resist = mults.filter((x) => x > 0 && x < 1).length;
    const immune = mults.filter((x) => x === 0).length;
    return { type, weak, resist, immune, shared: weak >= 2 && resist + immune === 0 };
  });
}

/**
 * Best multiplier the team's attacking types reach against each single defending type.
 * @param {string[]} attackTypes Types the team attacks with (its own types, or its moves' types).
 * @returns {Array<{type: string, best: number, gap: boolean}>} One row per type; `gap` = nothing hits it super-effectively.
 */
export function teamCoverage(attackTypes) {
  const unique = [...new Set(attackTypes)];
  return TYPES.map((type) => {
    const best = unique.length === 0 ? 0 : Math.max(...unique.map((a) => effectiveness(a, [type])));
    return { type, best, gap: best < 2 };
  });
}

/**
 * Generations the optimizer can use: from the newest introduction generation on the team up to the last.
 * @param {Array<{gen: number}>} members Team members with their introduction generation (a form's own gen for regional/Mega forms).
 * @returns {number[]} Possible generations; empty for an empty team.
 */
export function optimizableGens(members) {
  if (members.length === 0) return [];
  const newest = Math.max(...members.map((m) => m.gen));
  return GENERATIONS.filter((g) => g >= newest);
}

/**
 * Members without a move set in a generation (e.g. many Pokémon are missing from Sword/Shield).
 * @param {Array<{id: number, moves?: Array<{gen: number}>}>} members Team members with their move sets.
 * @param {number} gen Generation.
 * @returns {number[]} Ids of the members without data.
 */
export function missingIn(members, gen) {
  return members.filter((m) => !(m.moves ?? []).some((set) => set.gen === gen)).map((m) => m.id);
}

/**
 * Pick a valid optimizer generation, keeping the current one when still possible.
 * @param {number[]} gens Possible generations (ascending).
 * @param {number|null} current Current choice.
 * @returns {number|null} `current` if possible, else the lowest possible; null without options.
 */
export function pickGen(gens, current) {
  if (gens.length === 0) return null;
  return gens.includes(current) ? current : gens[0];
}

/**
 * All move ids a member can learn in one move set (level-up, TM, HM, tutor and egg).
 * @param {{level: Array<[number, number]>, tm: Array<[number|string, number]>, hm: Array<[number, number]>, tutor: number[], egg: number[]}|undefined} set Move set.
 * @returns {number[]} Unique ids, ascending.
 */
export function movepoolOf(set) {
  if (!set) return [];
  const ids = [...set.level, ...set.tm, ...set.hm].map(([, id]) => id).concat(set.tutor, set.egg);
  return [...new Set(ids)].sort((a, b) => a - b);
}
