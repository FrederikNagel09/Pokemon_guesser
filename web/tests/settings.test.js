import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS } from "../js/config.js";
import { sanitizeSettings } from "../js/core/settings.js";

test("valid settings pass through", () => {
  const settings = { difficulty: "extreme", format: "quick", target: "number", gens: [2, 9], length: 25 };
  assert.deepEqual(sanitizeSettings(settings), settings);
});

test("non-object input gives defaults", () => {
  for (const raw of [null, undefined, 42, "easy", [1, 2]]) assert.deepEqual(sanitizeSettings(raw), DEFAULT_SETTINGS);
});

test("unknown ids and wrong types fall back per field", () => {
  const out = sanitizeSettings({ difficulty: "insane", format: 1, target: "number", gens: [4] });
  assert.deepEqual(out, { ...DEFAULT_SETTINGS, target: "number", gens: [4] });
});

test("gens are filtered, deduped and sorted; empty falls back", () => {
  assert.deepEqual(sanitizeSettings({ gens: [5, 3, 5, 0, 10, "2", 3] }).gens, [3, 5]);
  assert.deepEqual(sanitizeSettings({ gens: [] }).gens, DEFAULT_SETTINGS.gens);
  assert.deepEqual(sanitizeSettings({ gens: ["x", 99] }).gens, DEFAULT_SETTINGS.gens);
  assert.deepEqual(sanitizeSettings({ gens: "1" }).gens, DEFAULT_SETTINGS.gens);
});

test("default gens are copied, not shared", () => {
  sanitizeSettings({}).gens.push(7);
  assert.deepEqual(DEFAULT_SETTINGS.gens, [1]);
});

test("silhouette is a valid target", () => {
  assert.equal(sanitizeSettings({ target: "silhouette" }).target, "silhouette");
});

test("game length accepts 10/25/50/full; anything else is full", () => {
  for (const length of [10, 25, 50, "full"]) assert.equal(sanitizeSettings({ length }).length, length);
  for (const length of [0, 11, "10", null, undefined]) assert.equal(sanitizeSettings({ length }).length, "full");
});
