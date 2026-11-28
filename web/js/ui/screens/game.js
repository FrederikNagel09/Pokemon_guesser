import { FEEDBACK_MS } from "../../config.js";
import { createEntry } from "../../core/entry.js";
import { createRng } from "../../core/random.js";
import { GameSession } from "../../core/session.js";
import { createTimer } from "../../services/timer.js";
import { createAnswerChoices } from "../components/answerChoices.js";
import { createAnswerSearch } from "../components/answerSearch.js";
import { createTileImage } from "../components/tileImage.js";
import { showNameDialog } from "../components/nameDialog.js";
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
    const topbar = createTopbar({ timer, total: session.stats.total, onQuit: () => quit() });
    const factory = format === "mc" ? createAnswerChoices : createAnswerSearch;
    const answers = factory({ pokemon: ctx.pokemon, onAnswer: (slug) => onAnswer(slug) });
    let feedbackTimeout = null;
    let feedbackDueAt = 0;
    let dialogOpen = false;

    /**
     * Save the game as a leaderboard entry and remember the name.
     * @param {string} name Cleaned player name.
     * @returns {object} The saved entry.
     */
    const save = (name) => {
      const entry = createEntry({ name, difficulty, format, stats: session.stats, timeMs: timer.elapsedMs() });
      ctx.storage.addScore(entry);
      ctx.storage.setLastName(name);
      return entry;
    };

    /**
     * Arm the feedback timer.
     * @param {number} ms Delay before moving on.
     * @returns {void}
     */
    const scheduleAdvance = (ms) => {
      feedbackDueAt = Date.now() + ms;
      feedbackTimeout = setTimeout(advance, ms);
    };

    /** @returns {Promise<void>} Pause everything, ask to quit, then save and leave or resume. */
    const quit = async () => {
      if (dialogOpen) return;
      dialogOpen = true;
      const pendingMs = feedbackTimeout === null ? null : Math.max(0, feedbackDueAt - Date.now());
      clearTimeout(feedbackTimeout);
      timer.pause();
      const saving = session.stats.answered > 0;
      const name = await showNameDialog({
        title: "Quit game?",
        confirmLabel: saving ? "Save & quit" : "Quit",
        cancelLabel: "Resume",
        askName: saving,
        initialName: ctx.storage.getLastName(),
      });
      dialogOpen = false;
      if (name === null) {
        timer.resume();
        if (pendingMs !== null) scheduleAdvance(pendingMs);
        return;
      }
      if (saving) save(name);
      ctx.router.show("start");
    };

    /** @returns {Promise<void>} Ask for a name (required), save and show the results. */
    const finish = async () => {
      dialogOpen = true;
      const name = await showNameDialog({ title: "Game over", confirmLabel: "Save", initialName: ctx.storage.getLastName() });
      const entry = save(name);
      ctx.router.show("results", { entryId: entry.id, difficulty, entry });
    };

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
      finish();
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
      scheduleAdvance(FEEDBACK_MS[correct ? "correct" : "wrong"]);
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
