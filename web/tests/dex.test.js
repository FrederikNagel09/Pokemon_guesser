import { test } from "node:test";
import assert from "node:assert/strict";
import { evolutionStages, evolveLabel, filterPokedex, genOf, moveLevelLabel, moveValueLabel, statTotal } from "../js/core/dex.js";
import { loadPokemon } from "./helpers.js";

const all = loadPokemon();
const ids = (q) => filterPokedex(q, all).map((p) => p.id);

test("filterPokedex: empty query returns the full list", () => {
  assert.equal(filterPokedex("  ", all), all);
});

test("filterPokedex: digits match ids by prefix, with or without #", () => {
  assert.deepEqual(ids("15"), [15, 150, 151]);
  assert.deepEqual(ids("#025"), [25]);
});

test("filterPokedex: one letter matches name prefixes, longer text searches names", () => {
  assert.ok(ids("z").every((id) => all.find((p) => p.id === id).name.startsWith("Z")));
  assert.equal(filterPokedex("pikachu", all)[0].name, "Pikachu");
  assert.deepEqual(ids("char"), [4, 5, 6]);
  assert.deepEqual(ids("saur"), [1, 2, 3]); // substring matches, by id
  assert.equal(filterPokedex("pikahcu", all)[0].name, "Pikachu");
  assert.deepEqual(ids("qqqq"), []);
});

test("genOf finds the generation or null", () => {
  const pokedex = { 1: [{ id: 1 }, { id: 2 }], 2: [{ id: 152 }] };
  assert.equal(genOf(pokedex, 152), 2);
  assert.equal(genOf(pokedex, 999), null);
});

test("statTotal, moveLevelLabel and evolveLabel", () => {
  assert.equal(statTotal([45, 49, 49, 65, 65, 45]), 318);
  assert.equal(moveLevelLabel(0), "Evo");
  assert.equal(moveLevelLabel(16), "16");
  assert.equal(evolveLabel([]), "-");
  assert.equal(evolveLabel([16]), "16");
  assert.equal(evolveLabel([20, 30]), "20 / 30");
});

test("evolutionStages flattens branches by depth", () => {
  const leaf = (id, level) => ({ id, level, children: [] });
  const tree = { id: 265, level: null, children: [{ id: 266, level: 7, children: [leaf(267, 10)] }, { id: 268, level: 7, children: [leaf(269, 10)] }] };
  assert.deepEqual(evolutionStages(tree), [
    [{ id: 265, level: null }],
    [{ id: 266, level: 7 }, { id: 268, level: 7 }],
    [{ id: 267, level: 10 }, { id: 269, level: 10 }],
  ]);
  assert.deepEqual(evolutionStages(leaf(128, null)), [[{ id: 128, level: null }]]);
});

test("moveValueLabel shows - for missing power or accuracy", () => {
  assert.equal(moveValueLabel(null), "-");
  assert.equal(moveValueLabel(90), "90");
});
