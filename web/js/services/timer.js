/**
 * Create a pausable stopwatch.
 * @param {() => number} [now] Clock in ms (injectable for tests).
 * @returns {{start: Function, pause: Function, resume: Function, stop: Function, elapsedMs: () => number}} Timer.
 */
export function createTimer(now = () => Date.now()) {
  let accumulated = 0;
  let startedAt = null;

  const pause = () => {
    if (startedAt === null) return;
    accumulated += now() - startedAt;
    startedAt = null;
  };

  return {
    start() {
      accumulated = 0;
      startedAt = now();
    },
    pause,
    resume() {
      if (startedAt === null) startedAt = now();
    },
    stop: pause,
    elapsedMs: () => accumulated + (startedAt === null ? 0 : now() - startedAt),
  };
}
