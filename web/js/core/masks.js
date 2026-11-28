import { sample } from "./random.js";

export const GRID = 4;
export const TILE_COUNT = GRID * GRID;
export const CORNERS = [0, 3, 12, 15];

const ALL = Array.from({ length: TILE_COUNT }, (_, i) => i);
const NON_CORNERS = ALL.filter((i) => !CORNERS.includes(i));
// Extreme: every horizontally or vertically adjacent pair of non-corner tiles.
const NON_CORNER_PAIRS = NON_CORNERS.flatMap((i) =>
  [i + 1, i + GRID].filter((j) => j < TILE_COUNT && (j !== i + 1 || j % GRID !== 0) && NON_CORNERS.includes(j)).map((j) => [i, j]),
);
// Medium halves: top, bottom, left columns, right columns.
const HALVES = [
  ALL.filter((i) => Math.floor(i / GRID) < 2),
  ALL.filter((i) => Math.floor(i / GRID) >= 2),
  ALL.filter((i) => i % GRID < 2),
  ALL.filter((i) => i % GRID >= 2),
];

/**
 * Choose which image tiles are visible for a difficulty.
 * @param {string} difficultyId One of "easy", "medium", "hard", "extreme".
 * @param {() => number} rng Random source.
 * @returns {Set<number>} Visible tile indices (index = row * 4 + col).
 */
export function visibleTiles(difficultyId, rng) {
  switch (difficultyId) {
    case "easy":
      return new Set(ALL);
    case "medium":
      return new Set(HALVES[Math.floor(rng() * HALVES.length)]);
    case "hard":
      return new Set(sample(NON_CORNERS, 4, rng));
    case "extreme":
      return new Set(sample(NON_CORNER_PAIRS, 1, rng)[0]);
    default:
      throw new Error(`Unknown difficulty: ${difficultyId}`);
  }
}
