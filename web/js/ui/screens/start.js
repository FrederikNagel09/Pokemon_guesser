import { DIFFICULTIES, FORMATS } from "../../config.js";
import { el } from "../dom.js";
import { iconButton, trophyIcon } from "../components/iconButton.js";
import { pokeball } from "../components/pokeball.js";

/**
 * Build a fieldset of radio cards.
 * @param {string} legend Visible group title.
 * @param {string} name Radio group name.
 * @param {Array<{id: string, label: string, emoji?: string}>} options Options (first is checked).
 * @returns {HTMLFieldSetElement} The fieldset.
 */
function radioGroup(legend, name, options) {
  const cards = options.map((opt, i) =>
    el("label", { class: "choice-card" }, [
      el("input", { type: "radio", name, value: opt.id, checked: i === 0 }),
      opt.emoji ? el("span", { class: "choice-card__emoji", "aria-hidden": "true", text: opt.emoji }) : "",
      el("span", { text: opt.label }),
    ]),
  );
  return el("fieldset", { class: "start-group" }, [el("legend", { text: legend }), el("div", { class: `start-cards start-cards--${options.length}` }, cards)]);
}

export default {
  /**
   * Render the start screen.
   * @param {HTMLElement} section Section to render into.
   * @param {object} _params Unused.
   * @param {{router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, _params, ctx) {
    const form = el("form", { class: "start-body" });
    const selected = (name) => form.elements[name].value;
    form.append(
      radioGroup("Difficulty", "difficulty", DIFFICULTIES),
      radioGroup("Answer format", "format", FORMATS),
      el("button", { class: "btn btn--primary start-go", type: "submit", text: "Start Game" }),
    );
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      ctx.router.show("game", { difficulty: selected("difficulty"), format: selected("format") });
    });
    const header = el("header", { class: "start-header" }, [
      el("div", { class: "start-header__action" }, [iconButton({ label: "Leaderboard", icon: trophyIcon(), onClick: () => ctx.router.show("leaderboard") })]),
      pokeball(80),
      el("h1", { class: "start-title" }, [el("span", { text: "Pokemon" }), el("span", { text: "Guessing" }), el("span", { text: "Game" })]),
    ]);
    section.append(header, form);
  },

  /**
   * Nothing to release (the router clears the DOM).
   * @returns {void}
   */
  unmount() {},
};
