import { el } from "../dom.js";

/**
 * Build the free-text number input with a "Guess" button beside it.
 * @param {{pokemon: Array<{id: number, slug: string}>, onAnswer: (slug: string) => void}} options Pokémon in play and the answer handler.
 * @returns {{el: HTMLElement, reset: Function, showFeedback: Function}} Answer component (shared contract with answerChoices).
 */
export function createAnswerNumber({ pokemon, onAnswer }) {
  const byId = new Map(pokemon.map((p) => [p.id, p]));
  const input = el("input", {
    class: "search__input number__input",
    type: "text",
    placeholder: "Pokédex number…",
    inputmode: "numeric",
    autocomplete: "off",
    enterkeyhint: "go",
    "aria-label": "Pokédex number",
  });
  const button = el("button", {
    class: "btn btn--primary number__guess",
    type: "button",
    text: "Guess",
    disabled: true,
    // mousedown would blur the input and close the iOS keyboard
    onMousedown: (event) => event.preventDefault(),
    onClick: () => submit(),
  });
  const root = el("div", { class: "number" }, [input, button]);
  let locked = false;

  /** @returns {{slug: string}|undefined} Pokémon matching the typed number, if it is in play. */
  const match = () => byId.get(Number(input.value));

  /** @returns {void} Report the typed number if it matches a Pokémon in play. */
  function submit() {
    const p = match();
    if (locked || !p) return;
    locked = true;
    input.readOnly = true; // not disabled: keeps the iOS keyboard open
    button.disabled = true;
    onAnswer(p.slug);
  }

  input.addEventListener("input", () => {
    if (locked) return;
    input.value = input.value.replace(/\D/g, "");
    button.disabled = !match();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    submit();
  });

  return {
    el: root,
    /**
     * Clear the input for a new round and focus it.
     * @returns {void}
     */
    reset() {
      locked = false;
      input.value = "";
      input.readOnly = false;
      button.disabled = true;
      input.classList.remove("search__input--correct", "search__input--wrong");
      input.focus();
    },
    /**
     * Colour the input (the right answer is shown on the image).
     * @param {{correct: boolean}} result Outcome of the round.
     * @returns {void}
     */
    showFeedback({ correct }) {
      input.classList.add(correct ? "search__input--correct" : "search__input--wrong");
    },
  };
}
