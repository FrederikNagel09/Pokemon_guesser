import { test } from "node:test";
import assert from "node:assert/strict";
import { STORAGE_KEYS } from "../js/config.js";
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

test("requestPersistence without navigator.storage resolves false", async () => {
  assert.equal(await requestPersistence(), false);
});
