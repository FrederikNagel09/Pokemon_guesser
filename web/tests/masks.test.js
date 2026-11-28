import { test } from "node:test";
import assert from "node:assert/strict";
import { CORNERS, visibleTiles } from "../js/core/masks.js";
import { createRng } from "../js/core/random.js";

const halves = [[0, 1, 2, 3, 4, 5, 6, 7], [8, 9, 10, 11, 12, 13, 14, 15], [0, 1, 4, 5, 8, 9, 12, 13], [2, 3, 6, 7, 10, 11, 14, 15]];

test("easy shows all 16", () => {
  assert.equal(visibleTiles("easy", createRng(1)).size, 16);
});

test("medium shows one of the four halves", () => {
  const seen = new Set();
  const rng = createRng(2);
  for (let i = 0; i < 100; i++) {
    const tiles = [...visibleTiles("medium", rng)].sort((a, b) => a - b);
    assert.ok(halves.some((h) => h.join() === tiles.join()));
    seen.add(tiles.join());
  }
  assert.equal(seen.size, 4);
});

test("hard shows 4 unique non-corner tiles", () => {
  const rng = createRng(3);
  for (let i = 0; i < 100; i++) {
    const tiles = visibleTiles("hard", rng);
    assert.equal(tiles.size, 4);
    assert.ok(CORNERS.every((c) => !tiles.has(c)));
  }
});

test("extreme shows 2 adjacent non-corner tiles", () => {
  const rng = createRng(4);
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const tiles = visibleTiles("extreme", rng);
    assert.equal(tiles.size, 2);
    const [a, b] = [...tiles].sort((x, y) => x - y);
    assert.ok(!CORNERS.includes(a) && !CORNERS.includes(b));
    const sameRow = Math.floor(a / 4) === Math.floor(b / 4) && b - a === 1;
    assert.ok(sameRow || b - a === 4, `${a},${b} not adjacent`);
    seen.add(`${a},${b}`);
  }
  assert.equal(seen.size, 16); // 24 adjacent pairs minus the 8 touching a corner
});

test("unknown difficulty throws", () => {
  assert.throws(() => visibleTiles("nope", createRng(1)));
});
