import { test } from "node:test";
import assert from "node:assert/strict";
import { createTimer } from "../js/services/timer.js";

test("pause/resume only counts running time", () => {
  let t = 1000;
  const timer = createTimer(() => t);
  assert.equal(timer.elapsedMs(), 0);
  timer.start();
  t += 500;
  assert.equal(timer.elapsedMs(), 500);
  timer.pause();
  t += 10000;
  assert.equal(timer.elapsedMs(), 500);
  timer.resume();
  t += 250;
  timer.stop();
  t += 999;
  assert.equal(timer.elapsedMs(), 750);
});

test("double pause/resume are harmless; start resets", () => {
  let t = 0;
  const timer = createTimer(() => t);
  timer.start();
  t += 100;
  timer.pause();
  timer.pause();
  timer.resume();
  timer.resume();
  t += 100;
  assert.equal(timer.elapsedMs(), 200);
  timer.start();
  assert.equal(timer.elapsedMs(), 0);
});
