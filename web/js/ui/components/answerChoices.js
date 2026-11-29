import { el } from "../dom.js";

/**
 * Build the 2x2 multiple-choice grid.
 * @param {{target?: string, onAnswer: (slug: string) => void}} options Guess target ("name" or "number", decides the button text) and handler called with the chosen slug.
 * @returns {{el: HTMLElement, reset: Function, showFeedback: Function}} Answer component (shared contract with answerSearch).
 */
export function createAnswerChoices({ target = "name", onAnswer }) {
  const root = el("div", { class: "choices" });
  let buttons = new Map();

  return {
    el: root,
    /**
     * Render the choices of a new round.
     * @param {{choices: Array<{slug: string, name: string, id: number}>}} round Round with its choices.
     * @returns {void}
     */
    reset(round) {
      buttons = new Map(
        round.choices.map((p) => [p.slug, el("button", { class: "choice-card choice-btn", type: "button", text: target === "number" ? `#${p.id}` : p.name, onClick: () => onAnswer(p.slug) })]),
      );
      root.replaceChildren(...buttons.values());
    },
    /**
     * Lock the buttons and colour the chosen and correct ones.
     * @param {{correct: boolean, answer: {slug: string}, target: {slug: string}}} result Outcome of the round.
     * @returns {void}
     */
    showFeedback({ correct, answer, target }) {
      buttons.forEach((b) => (b.disabled = true));
      buttons.get(target.slug).classList.add("choice-card--correct");
      if (!correct) buttons.get(answer.slug).classList.add("choice-card--wrong");
    },
  };
}
