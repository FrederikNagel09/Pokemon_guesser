import { test } from "node:test";
import assert from "node:assert/strict";
import { compareEntries, leaderboardView, rankEntries } from "../js/core/ranking.js";

const e = (id, correct, timeMs, date = "2026-01-01T00:00:00.000Z", difficulty = "easy") => ({ id, correct, timeMs, date, difficulty });

test("sorts by correct desc, time asc, date asc", () => {
  const ranked = rankEntries(
    [e("a", 10, 500), e("b", 20, 900), e("c", 20, 100), e("d", 20, 100, "2025-01-01T00:00:00.000Z"), e("x", 99, 1, undefined, "hard")],
    "easy",
  );
  assert.deepEqual(ranked.map((r) => r.id), ["d", "c", "b", "a"]);
  assert.deepEqual(ranked.map((r) => r.rank), [1, 2, 3, 4]);
});

test("ties get no shared rank", () => {
  const ranked = rankEntries([e("a", 5, 5), e("b", 5, 5)], "easy");
  assert.deepEqual(ranked.map((r) => r.rank), [1, 2]);
  assert.equal(compareEntries(e("a", 5, 5), e("b", 5, 5)), 0);
});

test("leaderboardView shows highlight outside top", () => {
  const ranked = rankEntries(Array.from({ length: 15 }, (_, i) => e(`id${i}`, 100 - i, 1)), "easy");
  const inTop = leaderboardView(ranked, "id2");
  assert.equal(inTop.top.length, 10);
  assert.equal(inTop.extra, null);
  const outside = leaderboardView(ranked, "id12");
  assert.equal(outside.extra.rank, 13);
  assert.equal(leaderboardView(ranked, null).extra, null);
});
