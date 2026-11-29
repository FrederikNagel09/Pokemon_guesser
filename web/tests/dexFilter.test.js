import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFilters, DEFAULT_FILTER, isFiltered, sortValue, toggleType } from "../js/core/dexFilter.js";

const mon = (id, types, stats, extra = {}) => ({ id, types, stats, legendary: false, mythical: false, ...extra });
const pokedex = {
  1: [mon(1, ["Grass", "Poison"], [45, 49, 49, 65, 65, 45]), mon(4, ["Fire"], [39, 52, 43, 60, 50, 65]), mon(150, ["Psychic"], [106, 110, 90, 154, 90, 130], { legendary: true })],
  2: [mon(152, ["Grass"], [45, 49, 65, 49, 65, 45]), mon(251, ["Psychic", "Grass"], [100, 100, 100, 100, 100, 100], { mythical: true })],
};
const ids = (options) => applyFilters(pokedex, options).map((p) => p.id);

test("applyFilters: defaults keep id order across generations", () => {
  assert.deepEqual(ids(), [1, 4, 150, 152, 251]);
  assert.deepEqual(ids(DEFAULT_FILTER), [1, 4, 150, 152, 251]);
});

test("applyFilters: types combine with AND", () => {
  assert.deepEqual(ids({ types: ["Grass"] }), [1, 152, 251]);
  assert.deepEqual(ids({ types: ["Grass", "Psychic"] }), [251]);
});

test("applyFilters: legendary, mythical and regular flags", () => {
  assert.deepEqual(ids({ flags: "legendary" }), [150]);
  assert.deepEqual(ids({ flags: "mythical" }), [251]);
  assert.deepEqual(ids({ flags: "regular" }), [1, 4, 152]);
});

test("applyFilters: sorts by stat or total, ties by id, and limits to one generation", () => {
  assert.deepEqual(ids({ sort: 5, dir: "desc" }), [150, 251, 4, 1, 152]);
  assert.deepEqual(ids({ sort: "total", dir: "asc" }), [4, 1, 152, 251, 150]);
  assert.deepEqual(ids({ sort: "total", gen: 2, dir: "desc" }), [251, 152]);
  assert.deepEqual(ids({ gen: 9 }), []);
});

test("sortValue handles missing stats", () => {
  assert.equal(sortValue({ id: 7 }, "id"), 7);
  assert.equal(sortValue({ id: 7 }, "total"), 0);
  assert.equal(sortValue(pokedex[1][0], 0), 45);
  assert.equal(sortValue(pokedex[1][0], "total"), 318);
});

test("isFiltered and toggleType", () => {
  assert.equal(isFiltered(DEFAULT_FILTER), false);
  assert.equal(isFiltered({ ...DEFAULT_FILTER, sort: 0 }), true);
  assert.equal(isFiltered({ ...DEFAULT_FILTER, types: ["Fire"] }), true);
  assert.deepEqual(toggleType([], "Fire"), ["Fire"]);
  assert.deepEqual(toggleType(["Fire"], "Fire"), []);
  assert.deepEqual(toggleType(["Fire", "Water"], "Grass"), ["Water", "Grass"]);
});
