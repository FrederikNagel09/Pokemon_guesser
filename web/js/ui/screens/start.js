import { DEFAULT_GENS, DIFFICULTIES, FORMATS, GENERATIONS, TARGETS } from "../../config.js";
import { starters } from "../../core/generations.js";
import { el } from "../dom.js";
import { dexIcon, iconButton, trophyIcon } from "../components/iconButton.js";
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

/**
 * Build the generation picker: independent toggles, each showing the generation's three starters.
 * @param {Record<number, Array<{id: number, image: string}>>} pokedex Pokémon per generation.
 * @param {() => void} onChange Called when a toggle changes.
 * @returns {HTMLFieldSetElement} The fieldset.
 */
function generationGroup(pokedex, onChange) {
  const cards = GENERATIONS.map((gen) =>
    el("label", { class: "gen-card" }, [
      el("input", { type: "checkbox", name: "gens", value: String(gen), checked: DEFAULT_GENS.includes(gen), onChange }),
      ...starters(pokedex[gen] ?? []).map((p) => el("img", { class: "gen-card__img", src: p.image, alt: "", loading: "lazy", decoding: "async" })),
      el("span", { class: "gen-card__label", text: `Gen ${gen}` }),
    ]),
  );
  return el("fieldset", { class: "start-group" }, [el("legend", { text: "Generation" }), el("div", { class: "gen-cards" }, cards)]);
}

export default {
  /**
   * Render the start screen.
   * @param {HTMLElement} section Section to render into.
   * @param {object} _params Unused.
   * @param {{pokedex: Record<number, Array<object>>, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, _params, ctx) {
    const form = el("form", { class: "start-body" });
    const selected = (name) => form.elements[name].value;
    const selectedGens = () => [...form.querySelectorAll('input[name="gens"]:checked')].map((i) => Number(i.value));
    const go = el("button", { class: "btn btn--primary start-go", type: "submit", text: "Start Game" });
    // At least one generation must be chosen
    const syncGo = () => (go.disabled = selectedGens().length === 0);
    form.append(
      go,
      generationGroup(ctx.pokedex, syncGo),
      radioGroup("Difficulty", "difficulty", DIFFICULTIES),
      radioGroup("Answer format", "format", FORMATS),
      radioGroup("What to guess?", "target", TARGETS),
    );
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const gens = selectedGens();
      if (gens.length === 0) return;
      ctx.router.show("game", { difficulty: selected("difficulty"), format: selected("format"), target: selected("target"), gens });
    });
    const header = el("header", { class: "start-header" }, [
      el("div", { class: "start-header__action start-header__action--left" }, [iconButton({ label: "Pokédex", icon: dexIcon(), onClick: () => ctx.router.show("pokedex") })]),
      el("div", { class: "start-header__action" }, [iconButton({ label: "Leaderboard", icon: trophyIcon(), onClick: () => ctx.router.show("leaderboard") })]),
      pokeball(64),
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
