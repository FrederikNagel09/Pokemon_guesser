import { formatTime } from "../../core/format.js";
import { el } from "../dom.js";

const TICK_MS = 250;

/**
 * Build the game topbar: score, timer, progress and quit button.
 * @param {{timer: {elapsedMs: () => number}, total: number, onQuit: () => void}} options Timer to display, round count and quit handler.
 * @returns {{el: HTMLElement, update: (stats: {correct: number, answered: number}) => void, destroy: () => void}} Topbar API.
 */
export function createTopbar({ timer, total, onQuit }) {
  const score = el("span", { text: "0/0" });
  const time = el("span", { text: formatTime(0) });
  const progress = el("span", { text: `0/${total}` });
  const quit = el("button", { class: "icon-btn", type: "button", "aria-label": "Quit game", text: "✕", onClick: onQuit });
  const root = el("header", { class: "topbar" }, [score, time, progress, quit]);

  // Poll the timer so pausing/resuming needs no extra wiring here
  const tick = () => {
    time.textContent = formatTime(timer.elapsedMs());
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
