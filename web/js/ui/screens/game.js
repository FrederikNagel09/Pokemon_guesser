import { FEEDBACK_MS } from "../../config.js";
import { createRng } from "../../core/random.js";
import { GameSession } from "../../core/session.js";
import { createTimer } from "../../services/timer.js";
import { createAnswerChoices } from "../components/answerChoices.js";
import { createAnswerSearch } from "../components/answerSearch.js";
import { createTileImage } from "../components/tileImage.js";
import { createTopbar } from "../components/topbar.js";
import { el } from "../dom.js";

let cleanup = () => {};

export default {
  /**
   * Run a game: one round per Pokémon, same flow for both answer formats.
   * @param {HTMLElement} section Section to render into.
   * @param {{difficulty: string, format: string}} params Game settings.
   * @param {{pokemon: Array<object>, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, { difficulty, format }, ctx) {
    const session = new GameSession(ctx.pokemon, { difficulty, format, rng: createRng() });
    const timer = createTimer();
    const tile = createTileImage();
    const topbar = createTopbar({ timer, total: session.stats.total, onQuit: () => ctx.router.show("start") }); // step 9: quit dialog
    const factory = format === "mc" ? createAnswerChoices : createAnswerSearch;
    const answers = factory({ pokemon: ctx.pokemon, onAnswer: (slug) => onAnswer(slug) });
    let feedbackTimeout = null;

    /** @returns {void} Show the current round. */
    const showRound = () => {
      const round = session.round;
      tile.render(round.pokemon, round.mask);
      tile.preload(session.upcoming);
      answers.reset(round);
    };

    /** @returns {void} Move on after feedback, or end the game. */
    const advance = () => {
      feedbackTimeout = null;
      if (session.next()) return showRound();
      timer.stop();
      ctx.router.show("results", { difficulty, format }); // step 9: name dialog and saving
    };

    /**
     * Score an answer, reveal the image and schedule the next round.
     * @param {string} slug Slug of the guessed Pokémon.
     * @returns {void}
     */
    const onAnswer = (slug) => {
      if (feedbackTimeout !== null) return;
      const target = session.round.pokemon;
      const { correct, answer } = session.answer(slug);
      topbar.update(session.stats);
      tile.reveal();
      answers.showFeedback({ correct, answer, target });
      feedbackTimeout = setTimeout(advance, FEEDBACK_MS[correct ? "correct" : "wrong"]);
    };

    section.dataset.format = format;
    section.append(topbar.el, el("div", { class: "game-image" }, [tile.el]), el("div", { class: "game-answers" }, [answers.el]));
    showRound();
    timer.start();

    cleanup = () => {
      clearTimeout(feedbackTimeout);
      topbar.destroy();
      timer.stop();
      delete section.dataset.format;
    };
  },

  /**
   * Release timers; the router clears the DOM.
   * @returns {void}
   */
  unmount() {
    cleanup();
    cleanup = () => {};
  },
};
