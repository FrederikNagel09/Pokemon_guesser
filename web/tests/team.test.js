import { test } from "node:test";
import assert from "node:assert/strict";
import { missingIn, movepoolOf, optimizableGens, pickGen, teamCoverage, teamDefense } from "../js/core/team.js";

const row = (rows, type) => rows.find((r) => r.type === type);

test("teamDefense counts weak, resist and immune and flags shared weaknesses", () => {
  const rows = teamDefense([{ types: ["Fire", "Flying"] }, { types: ["Fire"] }, { types: ["Ghost", "Poison"] }]);
  assert.deepEqual(row(rows, "Water"), { type: "Water", weak: 2, resist: 0, immune: 0, shared: true });
  assert.deepEqual(row(rows, "Rock"), { type: "Rock", weak: 2, resist: 0, immune: 0, shared: true });
  assert.equal(row(rows, "Ground").weak, 2);
  assert.equal(row(rows, "Ground").immune, 1);
  assert.equal(row(rows, "Ground").shared, false);
  assert.equal(row(rows, "Normal").immune, 1);
  assert.equal(teamDefense([]).every((r) => r.weak === 0 && !r.shared), true);
});

test("teamCoverage finds the best multiplier and gaps", () => {
  const rows = teamCoverage(["Fire", "Water", "Fire"]);
  assert.equal(row(rows, "Grass").best, 2);
  assert.equal(row(rows, "Fire").best, 2);
  assert.equal(row(rows, "Dragon").best, 0.5);
  assert.equal(row(rows, "Dragon").gap, true);
  assert.equal(row(rows, "Normal").gap, true);
  assert.equal(teamCoverage([]).every((r) => r.best === 0 && r.gap), true);
});

test("optimizableGens runs from the newest introduction generation to 9", () => {
  assert.deepEqual(optimizableGens([]), []);
  assert.deepEqual(optimizableGens([{ gen: 1 }, { gen: 1 }, { gen: 7 }]), [7, 8, 9]);
  assert.deepEqual(optimizableGens([{ gen: 3 }]), [3, 4, 5, 6, 7, 8, 9]);
});

test("missingIn lists members without a move set", () => {
  const members = [
    { id: 1, moves: [{ gen: 7 }, { gen: 8 }] },
    { id: 25, moves: [{ gen: 7 }] },
    { id: 99 },
  ];
  assert.deepEqual(missingIn(members, 8), [25, 99]);
  assert.deepEqual(missingIn(members, 7), [99]);
});

test("pickGen keeps a valid choice, else the lowest", () => {
  assert.equal(pickGen([7, 8, 9], 9), 9);
  assert.equal(pickGen([7, 8, 9], 3), 7);
  assert.equal(pickGen([7, 8, 9], null), 7);
  assert.equal(pickGen([], 9), null);
});

test("movepoolOf merges every learn method without duplicates", () => {
  assert.deepEqual(movepoolOf({ level: [[1, 33], [7, 22]], tm: [["TR05", 22], [6, 92]], hm: [[1, 15]], tutor: [33, 200], egg: [5] }), [5, 15, 22, 33, 92, 200]);
  assert.deepEqual(movepoolOf(undefined), []);
});
