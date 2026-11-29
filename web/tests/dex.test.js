import { test } from "node:test";
import assert from "node:assert/strict";
import { evolutionStages, evolvesLines, filterPokedex, formView, genOf, howLabel, machineLabel, moveLevelLabel, moveValueLabel, resolveMove, statTotal } from "../js/core/dex.js";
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

test("statTotal and moveLevelLabel", () => {
  assert.equal(statTotal([45, 49, 49, 65, 65, 45]), 318);
  assert.equal(moveLevelLabel(0), "Evo");
  assert.equal(moveLevelLabel(16), "16");
});

test("howLabel prefixes levels and keeps other methods", () => {
  assert.equal(howLabel(null), "");
  assert.equal(howLabel({ label: "16" }), "Lv. 16");
  assert.equal(howLabel({ label: "Fire Stone", item: "fire-stone" }), "Fire Stone");
});

test("evolvesLines: one line per distinct method, items kept", () => {
  assert.deepEqual(evolvesLines([]), []);
  assert.deepEqual(evolvesLines(undefined), []);
  assert.deepEqual(evolvesLines([{ label: "16" }]), [{ text: "Lv. 16" }]);
  assert.deepEqual(evolvesLines([{ label: "Water Stone", item: "water-stone" }, { label: "Friendship" }, { label: "Friendship" }]), [
    { text: "Water Stone", item: "water-stone" },
    { text: "Friendship" },
  ]);
});

test("evolutionStages flattens branches by depth", () => {
  const leaf = (id, how) => ({ id, how, children: [] });
  const lv = (n) => ({ label: String(n) });
  const tree = { id: 265, how: null, children: [{ id: 266, how: lv(7), children: [leaf(267, lv(10))] }, { id: 268, how: lv(7), children: [leaf(269, lv(10))] }] };
  assert.deepEqual(evolutionStages(tree), [
    [{ id: 265, how: null }],
    [
      { id: 266, how: lv(7) },
      { id: 268, how: lv(7) },
    ],
    [
      { id: 267, how: lv(10) },
      { id: 269, how: lv(10) },
    ],
  ]);
  assert.deepEqual(evolutionStages(leaf(128, null)), [[{ id: 128, how: null }]]);
});

test("resolveMove uses the generation's past values when present", () => {
  const table = { 2: { name: "Karate Chop", type: "Fighting", power: 50, accuracy: 100, past: { 1: ["Normal", 50, 100] } } };
  assert.deepEqual(resolveMove(2, 1, table), { id: 2, name: "Karate Chop", type: "Normal", power: 50, accuracy: 100 });
  assert.deepEqual(resolveMove(2, 3, table), { id: 2, name: "Karate Chop", type: "Fighting", power: 50, accuracy: 100 });
  assert.deepEqual(resolveMove(99, 1, table), { id: 99, name: "Move #99", type: null, power: null, accuracy: null });
});

test("moveValueLabel shows - for missing power or accuracy", () => {
  assert.equal(moveValueLabel(null), "-");
  assert.equal(moveValueLabel(90), "90");
});

test("formView merges a form over the base entry", () => {
  const dex = {
    types: ["Electric"],
    abilities: [{ name: "Static" }],
    stats: [60, 90, 55, 90, 80, 110],
    shiny: "s/26.png",
    moves: [{ gen: 1 }],
    forms: [
      { slug: "raichu-alola", types: ["Electric", "Psychic"], abilities: [{ name: "Surge Surfer" }], stats: [60, 85, 50, 95, 85, 110], sprite: "f/a.png", shiny: null, moves: [{ gen: 7 }] },
      { slug: "raichu-mega", types: ["Electric"], abilities: [], stats: [1, 1, 1, 1, 1, 1], sprite: "f/m.png", shiny: "f/ms.png" },
    ],
  };
  assert.deepEqual(formView(dex, "b.png"), { slug: null, types: ["Electric"], abilities: [{ name: "Static" }], stats: dex.stats, sprite: "b.png", shiny: "s/26.png", moves: [{ gen: 1 }] });
  const alola = formView(dex, "b.png", "raichu-alola");
  assert.deepEqual([alola.slug, alola.types, alola.sprite, alola.shiny, alola.moves], ["raichu-alola", ["Electric", "Psychic"], "f/a.png", null, [{ gen: 7 }]]);
  assert.deepEqual(formView(dex, "b.png", "raichu-mega").moves, [{ gen: 1 }]);
  assert.equal(formView(dex, "b.png", "nope").slug, null);
});

test("machineLabel pads numbers and keeps TR strings", () => {
  assert.equal(machineLabel("TM", 1), "TM01");
  assert.equal(machineLabel("HM", 5), "HM05");
  assert.equal(machineLabel("TM", 100), "TM100");
  assert.equal(machineLabel("TM", "TR65"), "TR65");
});
