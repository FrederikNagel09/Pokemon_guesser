import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTime, percentCorrect, scoreLine } from "../js/core/format.js";

test("formatTime", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(754000), "12:34");
  assert.equal(formatTime(59999), "00:59");
  assert.equal(formatTime(3600000), "1:00:00");
  assert.equal(formatTime(3725000), "1:02:05");
});

test("scoreLine for a number game shows the distance", () => {
  assert.equal(scoreLine({ correct: 0, total: 151, diff: 321, target: "number", timeMs: 754000 }, 2), "Your score: 321 off · 12:34 · #2");
});

test("percentCorrect rounds the share of the generation", () => {
  assert.equal(percentCorrect({ correct: 70, total: 151 }), "46%");
  assert.equal(percentCorrect({ correct: 0, total: 0 }), "0%");
});

test("scoreLine", () => {
  assert.equal(scoreLine({ correct: 70, total: 151, timeMs: 754000 }, 4), "Your score: 70/151 (46%) · 12:34 · #4");
});
