import { DUEL_REVEAL_MS, DUEL_STATS } from "../../config.js";
import { judge, nextDuel } from "../../core/duel.js";
import { poolFor } from "../../core/generations.js";
import { createRng } from "../../core/random.js";
import { closeIcon, iconButton } from "../components/iconButton.js";
import { el } from "../dom.js";

let cleanup = () => {};

/**
 * Build one tappable Pokémon card.
 * @param {(id: number) => void} onPick Called with the card's Pokémon id.
 * @returns {{el: HTMLButtonElement, show: (pokemon: object) => void, reveal: (value: number, state: "win"|"lose") => void}} Card API.
 */
function duelCard(onPick) {
  const img = el("img", { class: "duel-card__img", alt: "", draggable: "false" });
  const name = el("span", { class: "duel-card__name" });
  const value = el("span", { class: "duel-card__value", "aria-live": "polite" });
  let id = null;
  const root = el("button", { class: "duel-card", type: "button", onClick: () => onPick(id) }, [img, name, value]);
  return {
    el: root,
    show(pokemon) {
      id = pokemon.id;
      img.src = `./${pokemon.image}`;
      name.textContent = pokemon.name;
      value.textContent = "";
      delete root.dataset.state;
    },
    reveal(stat, state) {
      value.textContent = String(stat);
      root.dataset.state = state;
    },
  };
}

export default {
  /**
   * Stat duel: pick which of two Pokémon has the higher stat; a streak runs until the first miss.
   * The pool is the generations last chosen on the start screen; the best streak is stored.
   * @param {HTMLElement} section Section to render into.
   * @param {object} _params Unused.
   * @param {{pokedex: Record<number, Array<object>>, storage: {getLastSettings: Function, getDuelBest: Function, setDuelBest: Function}, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, _params, ctx) {
    const rng = createRng();
    const pool = poolFor(ctx.pokedex, ctx.storage.getLastSettings().gens);
    let best = ctx.storage.getDuelBest();
    let streak = 0;
    let duel = null;
    let locked = false;
    let timeout = null;
    const question = el("h2", { class: "duel-question" });
    const score = el("p", { class: "duel-score" });
    const cards = [duelCard((id) => pick(id)), duelCard((id) => pick(id))];
    const over = el("div", { class: "duel-over", hidden: true });
    const updateScore = () => (score.textContent = `Streak ${streak} · Best ${best}`);

    /** @returns {void} Draw and show the next pair. */
    const nextRound = () => {
      duel = nextDuel(pool, rng);
      locked = false;
      if (!duel) {
        question.textContent = "No stats for these generations";
        return;
      }
      question.textContent = `Which has the higher ${DUEL_STATS.find((s) => s.id === duel.stat).label}?`;
      cards[0].show(duel.a);
      cards[1].show(duel.b);
    };

    /** @returns {void} Show the end panel with the final streak. */
    const gameOver = () => {
      over.replaceChildren(
        el("p", { class: "duel-over__title", text: streak > 0 && streak === best ? `New best: ${streak}!` : `Streak: ${streak}` }),
        el("button", { class: "btn btn--primary", type: "button", text: "Play again", onClick: restart }),
      );
      over.hidden = false;
    };

    /**
     * Score a pick, reveal both values, then continue or end.
     * @param {number} id Picked Pokémon id.
     * @returns {void}
     */
    const pick = (id) => {
      if (locked || !duel) return;
      locked = true;
      const { correct, values } = judge(duel, id);
      const winnerIndex = values[0] > values[1] ? 0 : 1;
      cards.forEach((card, i) => card.reveal(values[i], i === winnerIndex ? "win" : "lose"));
      if (correct) {
        streak++;
        if (streak > best) {
          best = streak;
          ctx.storage.setDuelBest(best);
        }
      }
      updateScore();
      timeout = setTimeout(correct ? nextRound : gameOver, correct ? DUEL_REVEAL_MS : 0);
    };

    /** @returns {void} Start a new streak. */
    function restart() {
      over.hidden = true;
      streak = 0;
      updateScore();
      nextRound();
    }

    section.append(
      el("header", { class: "page-header" }, [
        el("h1", { class: "page-title", text: "Stat duel" }),
        iconButton({ label: "Back to start", icon: closeIcon(), onClick: () => ctx.router.show("start") }),
      ]),
      question,
      el("div", { class: "duel-cards" }, cards.map((c) => c.el)),
      score,
      over,
    );
    restart();
    cleanup = () => clearTimeout(timeout);
  },

  /**
   * Cancel the pending round; the router clears the DOM.
   * @returns {void}
   */
  unmount() {
    cleanup();
    cleanup = () => {};
  },
};
