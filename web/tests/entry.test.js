import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanName, createEntry } from "../js/core/entry.js";

test("cleanName trims and caps length", () => {
  assert.equal(cleanName("  Ash  ", 12), "Ash");
  assert.equal(cleanName("abcdefghijklmnop", 12), "abcdefghijkl");
  assert.equal(cleanName("   ", 12), "");
  assert.equal(cleanName(undefined, 12), "");
});

test("createEntry has the stored shape", () => {
  const entry = createEntry({
    name: "Ash",
    difficulty: "hard",
    format: "mc",
    stats: { correct: 70, answered: 100, total: 151, diff: 321 },
    timeMs: 754000.4,
    id: "x",
    date: new Date("2026-11-28T12:00:00.000Z"),
  });
  assert.deepEqual(entry, {
    id: "x",
    name: "Ash",
    difficulty: "hard",
    format: "mc",
    target: "name",
    gens: [1],
    correct: 70,
    answered: 100,
    total: 151,
    diff: 321,
    timeMs: 754000,
    date: "2026-11-28T12:00:00.000Z",
  });
  assert.match(createEntry({ name: "a", difficulty: "easy", format: "ft", stats: { correct: 0, answered: 0, total: 1, diff: 0 }, timeMs: 0 }).id, /^[0-9a-f-]{36}$/);
});
