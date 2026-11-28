import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng, sample, shuffle } from "../js/core/random.js";

test("seeded rng is deterministic and in [0,1)", () => {
  const a = createRng(1);
  const b = createRng(1);
  for (let i = 0; i < 100; i++) {
    const x = a();
    assert.equal(x, b());
    assert.ok(x >= 0 && x < 1);
  }
});

test("shuffle is a permutation and does not mutate input", () => {
  const input = Array.from({ length: 50 }, (_, i) => i);
  const copy = [...input];
  const out = shuffle(input, createRng(7));
  assert.deepEqual(input, copy);
  assert.deepEqual([...out].sort((x, y) => x - y), copy);
  assert.notDeepEqual(out, copy);
});

test("sample returns k unique items", () => {
  const out = sample([1, 2, 3, 4, 5, 6], 3, createRng(3));
  assert.equal(out.length, 3);
  assert.equal(new Set(out).size, 3);
});
