import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGeneration } from "../js/services/data.js";
import { loadPokemon } from "./helpers.js";

test("loadGeneration fetches ./data/gen1.json and returns the list", async (t) => {
  const pokemon = loadPokemon();
  const fetchMock = t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => ({ pokemon }) }));
  assert.equal((await loadGeneration()).length, 151);
  assert.equal(fetchMock.mock.calls[0].arguments[0], "./data/gen1.json");
});

test("loadGeneration throws on HTTP error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 404 }));
  await assert.rejects(loadGeneration(1));
});
