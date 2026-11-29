import { test } from "node:test";
import assert from "node:assert/strict";
import { judge, nextDuel, statValue } from "../js/core/duel.js";
import { createRng } from "../js/core/random.js";

const mon = (id, stats) => ({ id, stats });
const fast = mon(1, [50, 100, 50, 50, 50, 120]);
const slow = mon(2, [50, 60, 50, 50, 50, 30]);

test("statValue reads speed, attack and the total", () => {
  assert.equal(statValue(fast, "speed"), 120);
  assert.equal(statValue(fast, "attack"), 100);
  assert.equal(statValue(fast, "total"), 420);
});

test("nextDuel picks two different Pokémon with different values", () => {
  const rng = createRng(3);
  const pool = [fast, slow, mon(3, [1, 2, 3, 4, 5, 6]), { id: 4 }];
  for (let i = 0; i < 50; i++) {
    const { a, b, stat } = nextDuel(pool, rng);
    assert.notEqual(a.id, b.id);
    assert.ok(a.stats && b.stats, "entries without stats are skipped");
    assert.notEqual(statValue(a, stat), statValue(b, stat));
  }
});

test("nextDuel gives null without a valid pair", () => {
  assert.equal(nextDuel([fast], createRng(1)), null);
  assert.equal(nextDuel([mon(1, [1, 1, 1, 1, 1, 1]), mon(2, [1, 1, 1, 1, 1, 1])], createRng(1)), null);
});

test("judge: the higher value wins", () => {
  const duel = { a: fast, b: slow, stat: "speed" };
  assert.deepEqual(judge(duel, 1), { correct: true, values: [120, 30] });
  assert.deepEqual(judge(duel, 2), { correct: false, values: [120, 30] });
});
