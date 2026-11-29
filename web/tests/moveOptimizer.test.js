import { test } from "node:test";
import assert from "node:assert/strict";
import { optimizeMoves } from "../js/core/moveOptimizer.js";

const mv = (name, type, cls, power, accuracy = 100, extra = {}) => ({ name, type, class: cls, power, accuracy, self: 0, foe: 0, past: {}, ...extra });
const table = {
  1: mv("Flamethrower", "Fire", "special", 90),
  2: mv("Ember", "Fire", "special", 40),
  3: mv("Fire Punch", "Fire", "physical", 75),
  4: mv("Air Slash", "Flying", "special", 75, 95),
  5: mv("Dragon Pulse", "Dragon", "special", 85),
  6: mv("Focus Blast", "Fighting", "special", 120, 70),
  7: mv("Solar Beam", "Grass", "special", 120),
  8: mv("Nasty Plot", "Normal", "status", null, null, { self: 2 }),
  9: mv("Growl", "Normal", "status", null, 100, { foe: 1 }),
  10: mv("Hyper Beam", "Normal", "special", 150, 90),
  11: mv("Earth Power", "Ground", "special", 90),
  12: mv("Surf", "Water", "special", 90),
  13: mv("Ice Beam", "Ice", "special", 90),
  14: mv("Karate Chop", "Fighting", "physical", 50, 100, { past: { 1: ["Normal", 50, 100] } }),
  15: mv("Thunderbolt", "Electric", "special", 90),
  16: mv("Swords Dance", "Normal", "status", null, null, { self: 2 }),
};
const special = [78, 84, 78, 109, 85, 100];
const physical = [80, 120, 80, 60, 70, 80];

test("STAB picks the strongest move of each own type", () => {
  const [moves] = optimizeMoves([{ types: ["Fire", "Flying"], stats: special, movepool: [1, 2, 4, 8] }], table, 9);
  assert.deepEqual(moves.slice(0, 2), [1, 4]);
});

test("attack class decides which coverage moves are used", () => {
  const [moves] = optimizeMoves([{ types: ["Normal"], stats: physical, movepool: [1, 3] }], table, 9);
  assert.deepEqual(moves, [3, 1]); // physical Fire Punch is coverage; Flamethrower only fills a leftover slot
});

test("coverage prefers a move that hits new types over a stronger repeat", () => {
  const [moves] = optimizeMoves([{ types: ["Fire"], stats: special, movepool: [1, 5, 11, 12] }], table, 9);
  assert.equal(moves[0], 1);
  assert.ok(moves.includes(11)); // Ground covers Rock/Fire/Electric/Steel/Poison
});

test("denylisted and weak/inaccurate moves are skipped; setup moves fill a saturated set", () => {
  const [moves] = optimizeMoves([{ types: ["Fire"], stats: special, movepool: [1, 2, 8, 9, 10, 11] }], table, 9);
  assert.ok(!moves.includes(10));
  assert.ok(moves.includes(8)); // Nasty Plot (self +2) before Growl
  assert.deepEqual(moves.slice(0, 2), [1, 11]);
});

test("past[gen] values decide type and STAB", () => {
  const moves = {
    14: mv("Karate Chop", "Fighting", "physical", 80, 100, { past: { 1: ["Normal", 80, 100] } }),
    17: mv("Headbutt", "Normal", "physical", 70),
  };
  const member = { types: ["Normal"], stats: physical, movepool: [14, 17] };
  assert.deepEqual(optimizeMoves([member], moves, 1), [[14, 17]]); // Normal in gen 1: the stronger STAB
  assert.deepEqual(optimizeMoves([member], moves, 9), [[17, 14]]); // Fighting today: coverage after the STAB
});

test("weak attacks only fill leftover slots", () => {
  assert.deepEqual(optimizeMoves([{ types: ["Fire"], stats: special, movepool: [2, 1] }], table, 9), [[1, 2]]);
});

test("empty movepools give no moves and the output is deterministic", () => {
  const members = [
    { types: ["Fire"], stats: special, movepool: [1, 4, 5, 6, 11, 12, 13, 15] },
    { types: ["Water"], stats: special, movepool: [12, 13, 15, 7, 5] },
    { types: ["Grass"], stats: special, movepool: [] },
  ];
  const first = optimizeMoves(members, table, 9);
  assert.deepEqual(first[2], []);
  assert.ok(first[0].length === 4 && first[1].length === 4);
  assert.deepEqual(optimizeMoves(members, table, 9), first);
});

test("setup moves for the other attack class are skipped", () => {
  const [moves] = optimizeMoves([{ types: ["Fire"], stats: special, movepool: [1, 16, 9] }], table, 9);
  assert.deepEqual(moves, [1, 9]);
});
