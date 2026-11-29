import { test } from "node:test";
import assert from "node:assert/strict";
import { entryGens, poolFor, starters } from "../js/core/generations.js";

const gen = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ id: from + i }));

test("poolFor merges chosen generations sorted by id", () => {
  const pokedex = { 1: gen(1, 3), 2: gen(4, 5), 3: gen(6, 7) };
  assert.deepEqual(poolFor(pokedex, [3, 1]).map((p) => p.id), [1, 2, 3, 6, 7]);
  assert.deepEqual(poolFor(pokedex, [9]), []);
});

test("starters are the 1st, 4th and 7th of a generation", () => {
  assert.deepEqual(starters(gen(152, 251)).map((p) => p.id), [152, 155, 158]);
  assert.deepEqual(starters(gen(1, 4)).map((p) => p.id), [1, 4]);
});

test("gen 5 starters skip Victini", () => {
  assert.deepEqual(starters(gen(494, 649)).map((p) => p.id), [495, 498, 501]);
});

test("entries without gens count as gen 1", () => {
  assert.deepEqual(entryGens({}), [1]);
  assert.deepEqual(entryGens({ gens: [3] }), [3]);
});
