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
  const { diff, ...counts } = s.stats;
  assert.deepEqual(counts, { correct: 51, answered: 151, total: 151 });
  assert.ok(diff >= 100 && diff <= 200, "wrong MC guesses are 1-2 numbers away"); // 100 wrong rounds x 1-2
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
  assert.equal(s.round.mask.size, 2);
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

test("count caps the rounds; diff sums the distance in numbers", () => {
  const s = new GameSession(all, { difficulty: "easy", format: "quick", rng: createRng(2), count: 5 });
  assert.equal(s.stats.total, 5);
  assert.equal(s.round.choices, null);
  let expected = 0;
  do {
    const target = s.round.pokemon;
    const guess = all.find((p) => p.id === (target.id === 151 ? 150 : target.id + 1));
    expected += 1;
    assert.equal(s.answer(guess.slug).diff, 1);
  } while (s.next());
  assert.equal(s.stats.diff, expected);
  assert.equal(s.stats.correct, 0);
});

test("number target uses random MC choices, name target uses neighbours", () => {
  const far = (target) => {
    const s = new GameSession(all, { difficulty: "easy", format: "mc", target, rng: createRng(4) });
    const { pokemon, choices } = s.round;
    return choices.some((c) => Math.abs(c.id - pokemon.id) > 3);
  };
  assert.equal(far("name"), false);
  assert.equal(far("number"), true);
});

test("history records each answer in order", () => {
  const s = new GameSession(all, { difficulty: "easy", format: "ft", rng: createRng(1), count: 3 });
  s.answer(s.round.pokemon.slug);
  s.next();
  s.answer(all.find((p) => p.slug !== s.round.pokemon.slug).slug);
  assert.deepEqual(s.history, [true, false]);
});

test("silhouette uses name neighbours as choices, like name", () => {
  const s = new GameSession(all, { difficulty: "easy", format: "mc", target: "silhouette", rng: createRng(4) });
  const { pokemon, choices } = s.round;
  assert.ok(choices.some((c) => c.slug === pokemon.slug));
  // Name choices are Pokédex neighbours; random number choices would usually be far apart
  assert.ok(choices.every((c) => Math.abs(c.id - pokemon.id) <= 6));
});
