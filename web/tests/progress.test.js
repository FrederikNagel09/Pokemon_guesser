import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProgress, playStats, progressPercent, sumProgress } from "../js/core/progress.js";

const sizes = { 1: 10, 2: 10, 3: 10, 4: 10, 5: 10, 6: 10, 7: 10, 8: 10, 9: 10 };
const e = (over) => ({ difficulty: "extreme", format: "mc", target: "name", gens: [1], correct: 5, total: 10, timeMs: 1000, ...over });
const board = (p, target, format, difficulty) => p.boards.find((b) => b.target === target && b.format === format && b.difficulty === difficulty);

test("one board per target, format and difficulty", () => {
  const p = buildProgress([], sizes);
  assert.equal(p.boards.length, 3 * 2 * 4);
  assert.deepEqual(p.overall, { done: 0, total: 24 * 90 });
});

test("best run per generation counts, capped at the generation size", () => {
  const p = buildProgress([e({ correct: 3 }), e({ correct: 7 }), e({ gens: [2], correct: 99 })], sizes);
  const b = board(p, "name", "mc", "extreme");
  assert.equal(b.gens[0].done, 7);
  assert.equal(b.gens[1].done, 10);
  assert.equal(b.done, 17);
  assert.equal(b.played, 3);
  assert.equal(p.overall.done, 17);
});

test("entries only count on their own board; missing target and gens mean name / gen 1", () => {
  const p = buildProgress([e({ target: undefined, gens: undefined }), e({ format: "ft" }), e({ difficulty: "easy" }), e({ target: "number" })], sizes);
  assert.equal(board(p, "name", "mc", "extreme").done, 5);
  assert.equal(board(p, "name", "ft", "extreme").done, 5);
  assert.equal(board(p, "name", "mc", "easy").done, 5);
  assert.equal(board(p, "number", "mc", "extreme").done, 5);
  assert.equal(board(p, "silhouette", "mc", "extreme").done, 0);
});

test("all generations perfect gives a full board", () => {
  const runs = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => e({ gens: [g], correct: 10 }));
  const b = board(buildProgress(runs, sizes), "name", "mc", "extreme");
  assert.equal(progressPercent(b), 100);
});

test("percent floors so 100 only shows when complete", () => {
  assert.equal(progressPercent({ done: 999, total: 1000 }), 99);
  assert.equal(progressPercent({ done: 0, total: 0 }), 0);
  assert.deepEqual(sumProgress([{ done: 1, total: 2 }, { done: 3, total: 4 }]), { done: 4, total: 6 });
});

test("playStats sums games, time and perfect runs", () => {
  assert.deepEqual(playStats([e({}), e({ correct: 10, timeMs: 500 })]), { games: 2, timeMs: 1500, perfect: 1 });
});
