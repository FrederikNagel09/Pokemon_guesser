import { DAILY, DEFAULT_GENS, FEEDBACK_MS, GENERATIONS, QUICK_ROUND } from "../../config.js";
import { dailyKey, dailySeed } from "../../core/daily.js";
import { createEntry } from "../../core/entry.js";
import { poolFor } from "../../core/generations.js";
import { createRng } from "../../core/random.js";
import { GameSession } from "../../core/session.js";
import { createTimer } from "../../services/timer.js";
import { createAnswerChoices } from "../components/answerChoices.js";
import { createAnswerNumber } from "../components/answerNumber.js";
import { createAnswerSearch } from "../components/answerSearch.js";
import { createTileImage } from "../components/tileImage.js";
import { showNameDialog } from "../components/nameDialog.js";
import { createTopbar } from "../components/topbar.js";
import { el } from "../dom.js";

let cleanup = () => {};

export default {
  /**
   * Run a game: one round per Pokémon, same flow for all answer formats.
   * Quick Round is free text on a random subset against a countdown and is never saved.
   * Only full single-generation runs are saved; shorter or multi-generation runs end on an unranked result.
   * The daily challenge plays today's fixed 20 Pokémon; progress is stored after every answer, so leaving counts the rest as wrong.
   * The timer and pending feedback pause while the app is in the background.
   * @param {HTMLElement} section Section to render into.
   * @param {{difficulty?: string, format?: string, target?: string, gens?: number[], length?: number|"full", daily?: boolean}} params Game settings; `target` is "name" (default), "number" or "silhouette", `gens` the chosen generations, `length` the round count; `daily` overrides all of them.
   * @param {{pokedex: Record<number, Array<object>>, storage: object, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, params, ctx) {
    const daily = params.daily === true;
    const key = daily ? dailyKey(new Date()) : null;
    const { difficulty, format, target = "name", gens = DEFAULT_GENS, length = "full" } = daily ? { ...DAILY, gens: GENERATIONS } : params;
    const settings = daily ? null : { difficulty, format, target, gens, length }; // passed on so results can offer "Play again"
    const quick = format === "quick";
    const ranked = !daily && !quick && gens.length === 1 && length === "full";
    const silhouette = target === "silhouette";
    const pokemon = poolFor(ctx.pokedex, gens);
    const count = daily ? DAILY.count : quick ? QUICK_ROUND.count : length === "full" ? undefined : length;
    const session = new GameSession(pokemon, { difficulty, format, target, count, rng: createRng(daily ? dailySeed(key) : undefined) });
    const timer = createTimer();
    const tile = createTileImage();
    const topbar = createTopbar({ timer, total: session.stats.total, limitMs: quick ? QUICK_ROUND.limitMs : undefined, onQuit: () => quit() });
    const factory = format === "mc" ? createAnswerChoices : target === "number" ? createAnswerNumber : createAnswerSearch;
    const answers = factory({ pokemon, target, onAnswer: (slug) => onAnswer(slug) });
    let feedbackTimeout = null;
    let feedbackDueAt = 0;
    let pendingMs = null;
    let paused = false;
    let dialogOpen = false;
    let ended = false;
    let limitInterval = null;

    /**
     * Text identifying a Pokémon for the current guess target.
     * @param {{id: number, name: string}} p Pokémon.
     * @param {boolean} asAnswer True for the thing being guessed, false for the clue.
     * @returns {string} "#id" or the name.
     */
    const textFor = (p, asAnswer) => ((target === "number") === asAnswer ? `#${p.id}` : p.name);

    /**
     * Save the game as a leaderboard entry and remember the name.
     * @param {string} name Cleaned player name.
     * @returns {object} The saved entry.
     */
    const save = (name) => {
      const entry = createEntry({ name, difficulty, format, target, gens, stats: session.stats, timeMs: timer.elapsedMs() });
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

    /** @returns {void} Pause the timer and any pending feedback; idempotent. */
    const pauseGame = () => {
      if (paused) return;
      paused = true;
      pendingMs = feedbackTimeout === null ? null : Math.max(0, feedbackDueAt - Date.now());
      clearTimeout(feedbackTimeout);
      timer.pause();
    };

    /** @returns {void} Undo pauseGame: resume the timer and re-arm the feedback with its remaining time; idempotent. */
    const resumeGame = () => {
      if (!paused) return;
      paused = false;
      timer.resume();
      if (pendingMs !== null) scheduleAdvance(pendingMs);
      pendingMs = null;
    };

    /** @returns {void} Pause when hidden; resume when visible unless a dialog owns the pause. */
    const onVisibility = () => {
      if (ended) return;
      if (document.hidden) pauseGame();
      else if (!dialogOpen) resumeGame(); // an open quit dialog resumes on "Resume"
    };

    /** @returns {void} Store the daily's progress (also before the first answer, so a restart can't reveal the set). */
    const saveDaily = () => ctx.storage.setDaily({ key, results: session.history, timeMs: timer.elapsedMs() });

    /** @returns {void} End the daily (finished or quit) and show its result; unanswered rounds count as wrong. */
    const finishDaily = () => {
      ended = true;
      clearTimeout(feedbackTimeout);
      feedbackTimeout = null;
      timer.stop();
      saveDaily();
      ctx.router.show("results", { daily: ctx.storage.getDaily() ?? { key, results: session.history, timeMs: timer.elapsedMs() } });
    };

    /** @returns {Promise<void>} Pause everything, ask to quit, then save and leave or resume. */
    const quit = async () => {
      if (dialogOpen) return;
      dialogOpen = true;
      pauseGame();
      const saving = ranked && session.stats.answered > 0;
      const name = await showNameDialog({
        title: daily ? "Quit daily?" : "Quit game?",
        message: daily ? "The rest counts as wrong" : undefined,
        confirmLabel: saving ? "Save & quit" : "Quit",
        cancelLabel: "Resume",
        askName: saving,
        initialName: ctx.storage.getLastName(),
      });
      dialogOpen = false;
      if (ended) return;
      if (name === null) return resumeGame();
      if (daily) return finishDaily();
      if (saving) save(name);
      ctx.router.show("start");
    };

    /**
     * End an unsaved run (Quick Round or several generations) and show its result.
     * @param {boolean} passed True if all rounds were answered (before the time ran out).
     * @returns {void}
     */
    const finishUnranked = (passed) => {
      ended = true;
      clearTimeout(feedbackTimeout);
      feedbackTimeout = null;
      timer.stop();
      ctx.router.show("results", { unranked: { passed, quick, target, difficulty, gens, stats: session.stats, timeMs: timer.elapsedMs() }, settings });
    };

    /** @returns {Promise<void>} Ask for a name (required), save and show the results. */
    const finish = async () => {
      if (daily) return finishDaily();
      if (!ranked) return finishUnranked(true);
      dialogOpen = true;
      const name = await showNameDialog({ title: "Game over", confirmLabel: "Save", initialName: ctx.storage.getLastName() });
      const entry = save(name);
      ctx.router.show("results", { entryId: entry.id, difficulty, entry, settings });
    };

    /** @returns {void} Show the current round. */
    const showRound = () => {
      const round = session.round;
      tile.render(round.pokemon, round.mask, { silhouette });
      tile.setHint(silhouette ? "" : textFor(round.pokemon, false)); // a number clue would make silhouettes too easy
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
      if (feedbackTimeout !== null || ended) return;
      const actual = session.round.pokemon;
      const { correct, answer } = session.answer(slug);
      if (daily) saveDaily();
      topbar.update(session.stats);
      tile.reveal();
      if (!correct) tile.showAnswer(textFor(actual, true));
      answers.showFeedback({ correct, answer, target: actual });
      scheduleAdvance(FEEDBACK_MS[correct ? "correct" : "wrong"]);
    };

    section.dataset.format = format === "mc" ? "mc" : "ft"; // layout: Quick Round shares the free-text layout
    section.append(topbar.el, el("div", { class: "game-image" }, [tile.el]), el("div", { class: "game-answers" }, [answers.el]));
    showRound();
    timer.start();
    if (daily) saveDaily();
    document.addEventListener("visibilitychange", onVisibility);
    if (quick) {
      // The timer is paused while the quit dialog is open, so it cannot expire behind it
      limitInterval = setInterval(() => !ended && timer.elapsedMs() >= QUICK_ROUND.limitMs && finishUnranked(false), 250);
    }

    cleanup = () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(limitInterval);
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
