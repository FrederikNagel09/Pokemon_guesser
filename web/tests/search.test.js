import { test } from "node:test";
import assert from "node:assert/strict";
import { damerauLevenshtein, moveIndex, normalize, searchNames } from "../js/core/search.js";
import { loadPokemon } from "./helpers.js";

const all = loadPokemon();
const names = (q, limit) => searchNames(q, all, limit).map((p) => p.name);

test("normalize", () => {
  assert.equal(normalize("Farfetch’d"), "farfetchd");
  assert.equal(normalize("Mr. Mime"), "mrmime");
  assert.equal(normalize("Nidoran♀"), "nidoranf");
  assert.equal(normalize("Nidoran♂"), "nidoranm");
  assert.equal(normalize("Pokémon"), "pokemon");
});

test("damerauLevenshtein counts transpositions as one", () => {
  assert.equal(damerauLevenshtein("pikahcu", "pikachu"), 1);
  assert.equal(damerauLevenshtein("", "abc"), 3);
  assert.equal(damerauLevenshtein("kitten", "sitting"), 3);
});

test("under 2 normalized chars gives []", () => {
  assert.deepEqual(names("p"), []);
  assert.deepEqual(names(" . "), []);
});

test("prefix before substring before fuzzy", () => {
  const out = names("char", 20);
  assert.deepEqual(out.slice(0, 3), ["Charizard", "Charmander", "Charmeleon"]);
  const sub = out.indexOf("Scyther"); // fuzzy/unrelated must not precede substring matches
  assert.ok(sub === -1 || sub > 2);
  const mix = names("saur", 20);
  assert.ok(mix.indexOf("Bulbasaur") !== -1);
  const fuzzyList = names("pikac", 20);
  assert.equal(fuzzyList[0], "Pikachu");
});

test("typos and punctuation variants", () => {
  assert.equal(names("pikahcu")[0], "Pikachu");
  assert.equal(names("mr mime")[0], "Mr. Mime");
  assert.equal(names("farfetchd")[0], "Farfetch’d");
});

test("limit respected", () => {
  assert.ok(names("a", 5).length === 0);
  assert.ok(names("ch").length <= 5);
});

test("moveIndex wraps and handles empty lists", () => {
  assert.equal(moveIndex(0, 3, 1), 1);
  assert.equal(moveIndex(2, 3, 1), 0);
  assert.equal(moveIndex(0, 3, -1), 2);
  assert.equal(moveIndex(-1, 3, 1), 0);
  assert.equal(moveIndex(0, 0, 1), -1);
});
