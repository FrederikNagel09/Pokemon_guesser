import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, STORAGE_KEYS } from "../js/config.js";
import { createStorage, requestPersistence } from "../js/services/storage.js";

/** @returns {Storage} In-memory fake backend. */
function fakeBackend() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
}
const throwing = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };

test("scores round trip and accumulate", () => {
  const s = createStorage(fakeBackend());
  assert.deepEqual(s.getScores(), []);
  s.addScore({ id: "1" });
  s.addScore({ id: "2" });
  assert.deepEqual(s.getScores().map((x) => x.id), ["1", "2"]);
});

test("corrupt or wrong-shaped data gives []", () => {
  const b = fakeBackend();
  const s = createStorage(b);
  b.setItem(STORAGE_KEYS.scores, "{not json");
  assert.deepEqual(s.getScores(), []);
  b.setItem(STORAGE_KEYS.scores, '{"a":1}');
  assert.deepEqual(s.getScores(), []);
  b.setItem(STORAGE_KEYS.scores, '[1,null,{"id":"ok"}]');
  assert.deepEqual(s.getScores(), [{ id: "ok" }]);
});

test("last name round trip", () => {
  const s = createStorage(fakeBackend());
  assert.equal(s.getLastName(), "");
  s.setLastName("Ash");
  assert.equal(s.getLastName(), "Ash");
});

test("throwing backend never crashes", () => {
  const s = createStorage(throwing);
  assert.deepEqual(s.getScores(), []);
  assert.doesNotThrow(() => s.addScore({ id: "1" }));
  assert.equal(s.getLastName(), "");
  assert.doesNotThrow(() => s.setLastName("x"));
});

test("last settings round trip", () => {
  const s = createStorage(fakeBackend());
  assert.deepEqual(s.getLastSettings(), DEFAULT_SETTINGS);
  const settings = { difficulty: "hard", format: "ft", target: "number", gens: [3, 5], length: 10 };
  s.setLastSettings(settings);
  assert.deepEqual(s.getLastSettings(), settings);
});

test("corrupt settings give defaults", () => {
  const b = fakeBackend();
  b.setItem(STORAGE_KEYS.lastSettings, "{not json");
  assert.deepEqual(createStorage(b).getLastSettings(), DEFAULT_SETTINGS);
});

test("throwing backend gives default settings and never crashes", () => {
  const s = createStorage(throwing);
  assert.deepEqual(s.getLastSettings(), DEFAULT_SETTINGS);
  assert.doesNotThrow(() => s.setLastSettings(DEFAULT_SETTINGS));
});

test("requestPersistence without navigator.storage resolves false", async () => {
  assert.equal(await requestPersistence(), false);
});

test("daily record round trips; bad data gives null", () => {
  const b = fakeBackend();
  const s = createStorage(b);
  assert.equal(s.getDaily(), null);
  s.setDaily({ key: "2026-11-29", results: [true, false], timeMs: 5000 });
  assert.deepEqual(s.getDaily(), { key: "2026-11-29", results: [true, false], timeMs: 5000 });
  b.setItem(STORAGE_KEYS.daily, '{"key":1}');
  assert.equal(s.getDaily(), null);
  assert.equal(createStorage(throwing).getDaily(), null);
});

test("best duel streak defaults to 0", () => {
  const s = createStorage(fakeBackend());
  assert.equal(s.getDuelBest(), 0);
  s.setDuelBest(7);
  assert.equal(s.getDuelBest(), 7);
  assert.equal(createStorage(throwing).getDuelBest(), 0);
});

test("team round trips and drops invalid members", () => {
  const b = fakeBackend();
  const s = createStorage(b);
  assert.deepEqual(s.getTeam(), { members: [], gen: null });
  s.setTeam({ members: [{ id: 6, moves: [53, 403, 14, 349] }, { id: 26, form: "raichu-alola" }], gen: 9 });
  assert.deepEqual(s.getTeam(), { members: [{ id: 6, moves: [53, 403, 14, 349] }, { id: 26, form: "raichu-alola" }], gen: 9 });
  b.setItem(STORAGE_KEYS.team, JSON.stringify({ members: [{ id: "x" }, null, { id: 1, moves: ["a"] }, 2, 3, 4, 5, 6, 7], gen: "9" }));
  assert.deepEqual(s.getTeam(), { members: [{ id: 1 }], gen: null });
  assert.deepEqual(createStorage(throwing).getTeam(), { members: [], gen: null });
});
