import { formatTime } from "../../core/format.js";
import { el } from "../dom.js";

const TICK_MS = 250;

/**
 * Build the game topbar: score, timer, progress and quit button.
 * @param {{timer: {elapsedMs: () => number}, total: number, limitMs?: number, onQuit: () => void}} options Timer to display, round count, optional countdown limit (counts down instead of up) and quit handler.
 * @returns {{el: HTMLElement, update: (stats: {correct: number, answered: number}) => void, destroy: () => void}} Topbar API.
 */
export function createTopbar({ timer, total, limitMs, onQuit }) {
  const score = el("span", { text: "0/0" });
  const shown = () => (limitMs === undefined ? timer.elapsedMs() : Math.ceil((limitMs - timer.elapsedMs()) / 1000) * 1000);
  const time = el("span", { text: formatTime(shown()) });
  const progress = el("span", { text: `0/${total}` });
  const quit = el("button", { class: "icon-btn", type: "button", "aria-label": "Quit game", text: "✕", onClick: onQuit });
  const root = el("header", { class: "topbar" }, [score, time, progress, quit]);

  // Poll the timer so pausing/resuming needs no extra wiring here
  const tick = () => {
    time.textContent = formatTime(shown());
  };
  const interval = setInterval(tick, TICK_MS);

  return {
    el: root,
    update({ correct, answered }) {
      score.textContent = `${correct}/${answered}`;
      progress.textContent = `${answered}/${total}`;
      tick();
    },
    destroy() {
      clearInterval(interval);
    },
  };
}
