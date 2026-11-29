import { test } from "node:test";
import assert from "node:assert/strict";
import { DAILY } from "../js/config.js";
import { dailyKey, dailySeed, fullResults, shareText } from "../js/core/daily.js";
import { createRng } from "../js/core/random.js";
import { GameSession } from "../js/core/session.js";
import { loadPokemon } from "./helpers.js";

const all = loadPokemon();
const ids = (key) => new GameSession(all, { ...DAILY, rng: createRng(dailySeed(key)) }).order.map((p) => p.id);

test("dailyKey uses the local calendar date", () => {
  assert.equal(dailyKey(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(dailyKey(new Date(2026, 10, 29, 0, 1)), "2026-11-29");
});

test("same key gives the same 20 Pokémon; another date gives another set", () => {
  assert.equal(ids("2026-11-29").length, 20);
  assert.deepEqual(ids("2026-11-29"), ids("2026-11-29"));
  assert.notDeepEqual(ids("2026-11-29"), ids("2026-11-30"));
});

test("dailySeed is a stable unsigned 32-bit FNV-1a hash", () => {
  assert.equal(dailySeed(""), 0x811c9dc5);
  assert.equal(dailySeed("a"), 0xe40c292c);
  assert.ok(dailySeed("2026-11-29") >= 0);
});

test("aborted dailies count missing rounds as wrong", () => {
  assert.deepEqual(fullResults([true], 3), [true, false, false]);
  assert.equal(fullResults(Array(25).fill(true)).length, 20);
});

test("share text: score, time and two rows of ten", () => {
  const results = [true, false, ...Array(16).fill(true)];
  const text = shareText({ key: "2026-11-29", results, timeMs: 192000 });
  const [title, row1, row2] = text.split("\n");
  assert.equal(title, "Poké Guess Daily 2026-11-29 · 17/20 · 03:12");
  assert.equal(row1, "🟩🟥🟩🟩🟩🟩🟩🟩🟩🟩");
  assert.equal(row2, "🟩🟩🟩🟩🟩🟩🟩🟩🟥🟥");
});
