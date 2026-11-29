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
 * Display text for how a species is reached; a bare number is a level.
 * @param {{label: string, item?: string}|null} how Evolution method from the data.
 * @returns {string} E.g. "Lv. 16", "Fire Stone", or "" for a base species.
 */
export function howLabel(how) {
  if (!how) return "";
  return /^\d+$/.test(how.label) ? `Lv. ${how.label}` : how.label;
}

/**
 * Lines for the "Evolves" row, one per distinct method.
 * @param {Array<{label: string, item?: string}>} evolves Methods by which this Pokémon evolves.
 * @returns {Array<{text: string, item?: string}>} Lines without duplicates; empty when it does not evolve.
 */
export function evolvesLines(evolves) {
  const seen = new Set();
  const lines = [];
  for (const how of evolves ?? []) {
    const text = howLabel(how);
    if (seen.has(text)) continue;
    seen.add(text);
    lines.push(how.item ? { text, item: how.item } : { text });
  }
  return lines;
}

/**
 * Flatten an evolution tree into stages (all species at the same depth).
 * @param {{id: number, how: object|null, children: Array<object>}} tree Evolution tree.
 * @returns {Array<Array<{id: number, how: {label: string, item?: string}|null}>>} Stages from base form to final form.
 */
export function evolutionStages(tree) {
  const stages = [];
  let current = [tree];
  while (current.length > 0) {
    stages.push(current.map(({ id, how }) => ({ id, how: how ?? null })));
    current = current.flatMap((node) => node.children);
  }
  return stages;
}

/**
 * Look up a move as it was in a generation.
 * @param {number} id Move id.
 * @param {number} gen Generation the move set belongs to.
 * @param {Record<string, {name: string, type: string, power: number|null, accuracy: number|null, past?: Record<string, [string, number|null, number|null]>}>} table moves.json.
 * @returns {{id: number, name: string, type: string|null, power: number|null, accuracy: number|null}} The move with that generation's type, power and accuracy.
 */
export function resolveMove(id, gen, table) {
  const move = table?.[id];
  if (!move) return { id, name: `Move #${id}`, type: null, power: null, accuracy: null };
  const [type, power, accuracy] = move.past?.[gen] ?? [move.type, move.power, move.accuracy];
  return { id, name: move.name, type, power, accuracy };
}

/**
 * Merge a form over the base entry: the fields the form changes, the rest from the base.
 * @param {{types: string[], abilities: Array<object>, stats: number[], shiny?: string|null, moves: Array<object>, forms?: Array<object>}} dex Detail entry from dex{n}.json.
 * @param {string} baseSprite Sprite of the default form.
 * @param {string|null} [slug] Form slug, e.g. "raichu-alola"; null or unknown gives the default form.
 * @returns {{slug: string|null, types: string[], abilities: Array<object>, stats: number[], sprite: string, shiny: string|null, moves: Array<object>}} What to show.
 */
export function formView(dex, baseSprite, slug = null) {
  const form = slug ? dex.forms?.find((f) => f.slug === slug) : null;
  const src = form ?? dex;
  return {
    slug: form ? form.slug : null,
    types: src.types,
    abilities: src.abilities,
    stats: src.stats,
    sprite: form?.sprite ?? baseSprite,
    shiny: src.shiny ?? null,
    moves: src.moves ?? dex.moves, // Mega/Gigantamax forms keep the base moves
  };
}

/**
 * Label for a TM/HM/TR number.
 * @param {"TM"|"HM"} kind Machine kind.
 * @param {number|string} value Number from the data; Sword/Shield TRs come as strings like "TR05".
 * @returns {string} E.g. "TM01", "HM05", "TR05".
 */
export function machineLabel(kind, value) {
  return typeof value === "string" ? value : `${kind}${String(value).padStart(2, "0")}`;
}
