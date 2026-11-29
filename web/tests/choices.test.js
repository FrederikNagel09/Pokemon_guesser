import { test } from "node:test";
import assert from "node:assert/strict";
import { buildChoices, buildRandomChoices } from "../js/core/choices.js";
import { createRng } from "../js/core/random.js";
import { loadPokemon } from "./helpers.js";

test("4 unique choices including the correct one", () => {
  const all = loadPokemon();
  const rng = createRng(5);
  for (const correct of all.slice(0, 40)) {
    const choices = buildChoices(correct, all, rng);
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices.map((c) => c.slug)).size, 4);
    assert.equal(choices.filter((c) => c.slug === correct.slug).length, 1);
  }
});

test("wrong choices are the neighbouring numbers: 1 down + 2 up or 2 down + 1 up", () => {
  const all = loadPokemon();
  const rng = createRng(3);
  const seen = new Set();
  for (const correct of all.slice(5, 145)) {
    const offsets = buildChoices(correct, all, rng).map((c) => c.id - correct.id).sort((a, b) => a - b);
    seen.add(offsets.join());
    assert.ok(["-1,0,1,2", "-2,-1,0,1"].includes(offsets.join()), offsets.join());
  }
  assert.equal(seen.size, 2);
});

test("neighbours shift at both ends of the list", () => {
  const all = loadPokemon();
  const ids = (p) => buildChoices(p, all, createRng(1)).map((c) => c.id).sort((a, b) => a - b);
  assert.deepEqual(ids(all[0]), [1, 2, 3, 4]);
  assert.deepEqual(ids(all[1]), [1, 2, 3, 4]);
  assert.deepEqual(ids(all[all.length - 1]), [148, 149, 150, 151]);
});

test("random choices: 4 unique including the correct one, not just neighbours", () => {
  const all = loadPokemon();
  const rng = createRng(7);
  let spread = 0;
  for (const correct of all) {
    const choices = buildRandomChoices(correct, all, rng);
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices.map((c) => c.slug)).size, 4);
    assert.equal(choices.filter((c) => c.slug === correct.slug).length, 1);
    if (choices.some((c) => Math.abs(c.id - correct.id) > 2)) spread++;
  }
  assert.ok(spread > all.length / 2);
});
