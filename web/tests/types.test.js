import { test } from "node:test";
import assert from "node:assert/strict";
import { effectiveness, multiplierLabel, typeMatchups } from "../js/core/types.js";

const types = (list) => list.map((m) => `${m.type} ${m.mult}`);

test("effectiveness multiplies across both defending types", () => {
  assert.equal(effectiveness("Ice", ["Grass", "Flying"]), 4);
  assert.equal(effectiveness("Fire", ["Water", "Rock"]), 0.25);
  assert.equal(effectiveness("Electric", ["Water", "Ground"]), 0);
  assert.equal(effectiveness("Normal", ["Fire"]), 1);
});

test("typeMatchups: Charizard (Fire / Flying)", () => {
  const { weak, resist, immune } = typeMatchups(["Fire", "Flying"]);
  assert.deepEqual(types(weak), ["Rock 4", "Water 2", "Electric 2"]);
  assert.deepEqual(types(resist), ["Grass 0.25", "Bug 0.25", "Fire 0.5", "Fighting 0.5", "Steel 0.5", "Fairy 0.5"]);
  assert.deepEqual(immune, ["Ground"]);
});

test("typeMatchups: Gengar (Ghost / Poison) is immune to Normal and Fighting", () => {
  const { weak, immune } = typeMatchups(["Ghost", "Poison"]);
  assert.deepEqual(immune, ["Normal", "Fighting"]);
  assert.deepEqual(types(weak), ["Ground 2", "Psychic 2", "Ghost 2", "Dark 2"]);
});

test("multiplierLabel uses fractions for resists", () => {
  assert.deepEqual([4, 2, 0.5, 0.25].map(multiplierLabel), ["4×", "2×", "½×", "¼×"]);
});
