import { moveIndex, searchNames } from "../../core/search.js";
import { el } from "../dom.js";

/**
 * Build the free-text search box with a suggestion list.
 * @param {{pokemon: Array<{slug: string, name: string}>, onAnswer: (slug: string) => void}} options All Pokémon and the answer handler.
 * @returns {{el: HTMLElement, reset: Function, showFeedback: Function}} Answer component (shared contract with answerChoices).
 */
export function createAnswerSearch({ pokemon, onAnswer }) {
  const input = el("input", {
    class: "search__input",
    type: "text",
    placeholder: "Search Pokémon…",
    autocomplete: "off",
    autocorrect: "off",
    autocapitalize: "off",
    spellcheck: "false",
    enterkeyhint: "go",
    role: "combobox",
    "aria-label": "Pokémon name",
    "aria-autocomplete": "list",
    "aria-expanded": "false",
    "aria-controls": "search-list",
  });
  const list = el("ul", { class: "search__list", id: "search-list", role: "listbox" });
  const note = el("div", { class: "search__note" });
  const root = el("div", { class: "search" }, [input, list, note]);
  let suggestions = [];
  let active = -1;
  let locked = false;

  /** @returns {void} Redraw the list and sync the ARIA state. */
  const render = () => {
    list.replaceChildren(
      ...suggestions.map((p, i) =>
        el("li", {
          class: "search__option",
          id: `search-opt-${i}`,
          role: "option",
          "aria-selected": String(i === active),
          text: p.name,
          // mousedown would blur the input and close the iOS keyboard
          onMousedown: (event) => event.preventDefault(),
          onClick: () => submit(p),
        }),
      ),
    );
    input.setAttribute("aria-expanded", String(suggestions.length > 0));
    if (active >= 0) input.setAttribute("aria-activedescendant", `search-opt-${active}`);
    else input.removeAttribute("aria-activedescendant");
  };

  /**
   * Lock the box on the chosen name and report it.
   * @param {{slug: string, name: string}} p Chosen Pokémon.
   * @returns {void}
   */
  function submit(p) {
    if (locked) return;
    locked = true;
    input.value = p.name;
    input.readOnly = true; // not disabled: keeps the iOS keyboard open
    suggestions = [];
    active = -1;
    render();
    onAnswer(p.slug);
  }

  input.addEventListener("input", () => {
    if (locked) return;
    suggestions = searchNames(input.value, pokemon);
    active = suggestions.length ? 0 : -1;
    render();
  });

  input.addEventListener("keydown", (event) => {
    if (locked) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      active = moveIndex(active, suggestions.length, event.key === "ArrowDown" ? 1 : -1);
      render();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (active >= 0) submit(suggestions[active]);
    }
  });

  return {
    el: root,
    /**
     * Clear the box for a new round and focus it.
     * @returns {void}
     */
    reset() {
      locked = false;
      suggestions = [];
      active = -1;
      input.value = "";
      input.readOnly = false;
      input.classList.remove("search__input--correct", "search__input--wrong");
      note.replaceChildren();
      render();
      input.focus();
    },
    /**
     * Colour the input and, when wrong, show the right name.
     * @param {{correct: boolean, target: {name: string}}} result Outcome of the round.
     * @returns {void}
     */
    showFeedback({ correct, target }) {
      input.classList.add(correct ? "search__input--correct" : "search__input--wrong");
      if (!correct) note.replaceChildren("It was ", el("strong", { text: target.name }));
    },
  };
}
