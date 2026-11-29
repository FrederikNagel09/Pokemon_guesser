import { test } from "node:test";
import assert from "node:assert/strict";
import { loadDex, loadGeneration } from "../js/services/data.js";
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

test("loadDex fetches ./data/dex{n}.json once and maps entries by id", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => ({ pokemon: [{ id: 152 }, { id: 153 }] }) }));
  const dex = await loadDex(2);
  assert.equal(dex.get(153).id, 153);
  await loadDex(2);
  assert.equal(fetchMock.mock.calls.length, 1);
  assert.equal(fetchMock.mock.calls[0].arguments[0], "./data/dex2.json");
});

test("loadDex rejects on HTTP error and retries on the next call", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 500 }));
  await assert.rejects(loadDex(3));
  await assert.rejects(loadDex(3));
  assert.equal(fetchMock.mock.calls.length, 2);
});

test("loadMoves and loadItems fetch their files once", async (t) => {
  const { loadItems, loadMoves } = await import("../js/services/data.js");
  const fetchMock = t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => ({ 1: { name: "Pound" } }) }));
  assert.equal((await loadMoves())[1].name, "Pound");
  await loadMoves();
  await loadItems();
  assert.deepEqual(
    fetchMock.mock.calls.map((c) => c.arguments[0]),
    ["./data/moves.json", "./data/items.json"],
  );
});
