import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "../js/core/random.js";
import { GameSession } from "../js/core/session.js";
import { loadPokemon } from "./helpers.js";

const all = loadPokemon();
const make = (format = "mc", difficulty = "easy") => new GameSession(all, { difficulty, format, rng: createRng(9) });

test("151 rounds, each Pokémon exactly once, stats and finish", () => {
  const s = make();
  const seen = new Set();
  let rounds = 0;
  do {
    const { pokemon, choices } = s.round;
    seen.add(pokemon.slug);
    assert.equal(choices.length, 4);
    // Answer correctly every third round, otherwise wrongly.
    const guess = rounds % 3 === 0 ? pokemon.slug : choices.find((c) => c.slug !== pokemon.slug).slug;
    assert.equal(s.answer(guess).correct, rounds % 3 === 0);
    rounds++;
  } while (s.next());
  assert.equal(rounds, 151);
  assert.equal(seen.size, 151);
  assert.deepEqual(s.stats, { correct: 51, answered: 151, total: 151 });
  assert.ok(s.isFinished);
  assert.equal(s.round, null);
});

test("double answer throws; next before answer throws", () => {
  const s = make();
  assert.throws(() => s.next());
  s.answer(s.round.pokemon.slug);
  assert.throws(() => s.answer(s.round.pokemon.slug));
});

test("free text rounds have no choices; mask follows difficulty", () => {
  const s = make("ft", "extreme");
  assert.equal(s.round.choices, null);
  assert.equal(s.round.mask.size, 1);
});

test("unknown slug throws", () => {
  assert.throws(() => make().answer("missingno"));
});

test("upcoming is the next round's Pokémon, null on the last round", () => {
  const s = make();
  assert.equal(s.upcoming.slug, s.order[1].slug);
  while (s.index < s.order.length - 1) {
    s.answer(s.round.pokemon.slug);
    s.next();
  }
  assert.equal(s.upcoming, null);
});
