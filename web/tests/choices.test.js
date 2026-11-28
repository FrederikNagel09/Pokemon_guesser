import { test } from "node:test";
import assert from "node:assert/strict";
import { buildChoices } from "../js/core/choices.js";
import { createRng } from "../js/core/random.js";
import { loadPokemon } from "./helpers.js";

test("4 unique choices including the correct one", () => {
  const all = loadPokemon();
  const rng = createRng(5);
  for (const correct of all.slice(0, 40)) {
    const choices = buildChoices(correct, all, rng);
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices.map((c) => c.slug)).size, 4);
    assert.equal(choices.filter((c) => c.slug === correct.slug).length, 1);
  }
});
