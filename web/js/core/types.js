/** Type effectiveness (Gen 6+ chart, with Fairy). */

export const TYPES = ["Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"];

// Attacking type -> defending type -> multiplier; missing pairs are 1x.
const CHART = {
  Normal: { Rock: 0.5, Ghost: 0, Steel: 0.5 },
  Fire: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 2, Bug: 2, Rock: 0.5, Dragon: 0.5, Steel: 2 },
  Water: { Fire: 2, Water: 0.5, Grass: 0.5, Ground: 2, Rock: 2, Dragon: 0.5 },
  Electric: { Water: 2, Electric: 0.5, Grass: 0.5, Ground: 0, Flying: 2, Dragon: 0.5 },
  Grass: { Fire: 0.5, Water: 2, Grass: 0.5, Poison: 0.5, Ground: 2, Flying: 0.5, Bug: 0.5, Rock: 2, Dragon: 0.5, Steel: 0.5 },
  Ice: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 0.5, Ground: 2, Flying: 2, Dragon: 2, Steel: 0.5 },
  Fighting: { Normal: 2, Ice: 2, Poison: 0.5, Flying: 0.5, Psychic: 0.5, Bug: 0.5, Rock: 2, Ghost: 0, Dark: 2, Steel: 2, Fairy: 0.5 },
  Poison: { Grass: 2, Poison: 0.5, Ground: 0.5, Rock: 0.5, Ghost: 0.5, Steel: 0, Fairy: 2 },
  Ground: { Fire: 2, Electric: 2, Grass: 0.5, Poison: 2, Flying: 0, Bug: 0.5, Rock: 2, Steel: 2 },
  Flying: { Electric: 0.5, Grass: 2, Fighting: 2, Bug: 2, Rock: 0.5, Steel: 0.5 },
  Psychic: { Fighting: 2, Poison: 2, Psychic: 0.5, Dark: 0, Steel: 0.5 },
  Bug: { Fire: 0.5, Grass: 2, Fighting: 0.5, Poison: 0.5, Flying: 0.5, Psychic: 2, Ghost: 0.5, Dark: 2, Steel: 0.5, Fairy: 0.5 },
  Rock: { Fire: 2, Ice: 2, Fighting: 0.5, Ground: 0.5, Flying: 2, Bug: 2, Steel: 0.5 },
  Ghost: { Normal: 0, Psychic: 2, Ghost: 2, Dark: 0.5 },
  Dragon: { Dragon: 2, Steel: 0.5, Fairy: 0 },
  Dark: { Fighting: 0.5, Psychic: 2, Ghost: 2, Dark: 0.5, Fairy: 0.5 },
  Steel: { Fire: 0.5, Water: 0.5, Electric: 0.5, Ice: 2, Rock: 2, Steel: 0.5, Fairy: 2 },
  Fairy: { Fire: 0.5, Fighting: 2, Poison: 0.5, Dragon: 2, Dark: 2, Steel: 0.5 },
};

/**
 * Damage multiplier of an attacking type against a (dual-)typed defender.
 * @param {string} attack Attacking type, e.g. "Fire".
 * @param {string[]} defense Defender's types.
 * @returns {number} Product of the per-type multipliers (0, 0.25, 0.5, 1, 2 or 4).
 */
export function effectiveness(attack, defense) {
  return defense.reduce((m, t) => m * (CHART[attack]?.[t] ?? 1), 1);
}

/**
 * Group attacking types by how they hit a defender (abilities are ignored).
 * @param {string[]} defense Defender's types.
 * @returns {{weak: Array<{type: string, mult: number}>, resist: Array<{type: string, mult: number}>, immune: string[]}}
 *   weak = 2x/4x (strongest first), resist = ½x/¼x (strongest resist first), immune = 0x; each in chart order otherwise.
 */
export function typeMatchups(defense) {
  const all = TYPES.map((type) => ({ type, mult: effectiveness(type, defense) }));
  return {
    weak: all.filter((m) => m.mult > 1).sort((a, b) => b.mult - a.mult),
    resist: all.filter((m) => m.mult > 0 && m.mult < 1).sort((a, b) => a.mult - b.mult),
    immune: all.filter((m) => m.mult === 0).map((m) => m.type),
  };
}

/**
 * Short label for a multiplier.
 * @param {number} mult 4, 2, 0.5 or 0.25.
 * @returns {string} "4×", "2×", "½×" or "¼×".
 */
export function multiplierLabel(mult) {
  return { 0.25: "¼×", 0.5: "½×" }[mult] ?? `${mult}×`;
}
