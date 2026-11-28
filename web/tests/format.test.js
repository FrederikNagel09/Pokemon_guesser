import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTime } from "../js/core/format.js";

test("formatTime", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(754000), "12:34");
  assert.equal(formatTime(59999), "00:59");
  assert.equal(formatTime(3600000), "1:00:00");
  assert.equal(formatTime(3725000), "1:02:05");
});
