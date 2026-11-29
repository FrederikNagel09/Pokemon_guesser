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

test("number leaderboard: separate from names, answered desc then diff asc", () => {
  const n = (id, answered, diff, timeMs = 1) => ({ ...e(id, 0, timeMs), target: "number", answered, diff });
  const entries = [n("a", 151, 900), n("b", 151, 400), n("quit", 3, 1), n("c", 151, 400, 0), e("name", 99, 1)];
  const ranked = rankEntries(entries, "easy", "number");
  assert.deepEqual(ranked.map((r) => r.id), ["c", "b", "a", "quit"]);
  assert.deepEqual(rankEntries(entries, "easy").map((r) => r.id), ["name"]);
});

test("name leaderboard compares share of the whole generation across gens", () => {
  const g = (id, correct, total, gens) => ({ ...e(id, correct, 1), total, gens });
  // 60/96 (62.5%) beats 90/151 (59.6%) although fewer correct
  const ranked = rankEntries([g("gen1", 90, 151, [1]), g("gen8", 60, 96, [8]), g("gen2", 100, 100, [2])], "easy");
  assert.deepEqual(ranked.map((r) => r.id), ["gen2", "gen8", "gen1"]);
});

test("number leaderboard compares share answered, then mean distance", () => {
  const n = (id, answered, total, diff) => ({ ...e(id, 0, 1), target: "number", answered, total, diff });
  // Full runs: mean diff 2 (gen 8) beats mean diff ~2.6 (gen 1); a quit run is last
  const ranked = rankEntries([n("gen1", 151, 151, 400), n("gen8", 96, 96, 192), n("quit", 50, 100, 0)], "easy", "number");
  assert.deepEqual(ranked.map((r) => r.id), ["gen8", "gen1", "quit"]);
});

test("format filter keeps one format; null keeps all", () => {
  const f = (id, format, extra = {}) => ({ ...e(id, 10, 1), format, ...extra });
  const entries = [f("mc", "mc"), f("ft", "ft"), f("mcNum", "mc", { target: "number", answered: 1, diff: 0 })];
  assert.deepEqual(rankEntries(entries, "easy", "name", "mc").map((r) => r.id), ["mc"]);
  assert.deepEqual(rankEntries(entries, "easy", "name", "ft").map((r) => r.id), ["ft"]);
  assert.deepEqual(rankEntries(entries, "easy", "name", null).map((r) => r.id).sort(), ["ft", "mc"]);
  assert.deepEqual(rankEntries(entries, "easy", "number", "mc").map((r) => r.id), ["mcNum"]);
});

test("entries without target count as name under a format filter", () => {
  const legacy = { ...e("old", 5, 1), format: "ft" };
  assert.deepEqual(rankEntries([legacy], "easy", "name", "ft").map((r) => r.id), ["old"]);
  assert.deepEqual(rankEntries([legacy], "easy", "number", "ft"), []);
});

test("silhouette entries get their own board, ranked like names", () => {
  const entries = [{ ...e("shadow", 5, 1), target: "silhouette" }, { ...e("shadow2", 9, 1), target: "silhouette" }, e("name", 10, 1)];
  assert.deepEqual(rankEntries(entries, "easy", "silhouette").map((r) => r.id), ["shadow2", "shadow"]);
  assert.deepEqual(rankEntries(entries, "easy").map((r) => r.id), ["name"]);
});
