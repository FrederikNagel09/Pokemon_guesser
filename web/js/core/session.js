import { buildChoices, buildRandomChoices } from "./choices.js";
import { visibleTiles } from "./masks.js";
import { shuffle } from "./random.js";

/** Pure game state: one round per Pokémon in shuffled order (timer lives elsewhere). */
export class GameSession {
  /**
   * @param {Array<{slug: string}>} pokemon All Pokémon to play.
   * @param {{difficulty: string, format: string, rng: () => number, target?: string, count?: number}} options Game settings; `target` is "name" (default), "number" or "silhouette" (guesses the name), `count` caps the number of rounds.
   */
  constructor(pokemon, { difficulty, format, rng, target = "name", count = pokemon.length }) {
    this.pokemon = pokemon;
    this.difficulty = difficulty;
    this.format = format;
    this.target = target;
    this.rng = rng;
    this.order = shuffle(pokemon, rng).slice(0, count);
    this.index = 0;
    this.correct = 0;
    this.diff = 0;
    this.answeredCount = 0;
    this.answered = false;
    this.history = []; // correct/wrong per answered round, for the daily share grid
    this.current = this.#buildRound();
  }

  /**
   * Build the round for the current index.
   * @returns {{pokemon: object, mask: Set<number>, choices: Array<object>|null}|null} Round, or null when finished.
   */
  #buildRound() {
    if (this.index >= this.order.length) return null;
    const target = this.order[this.index];
    return {
      pokemon: target,
      mask: visibleTiles(this.difficulty, this.rng),
      choices: this.format === "mc" ? this.#choicesFor(target) : null,
    };
  }

  /**
   * MC options: random numbers when guessing numbers (neighbours would give it away), neighbours for names.
   * @param {object} target The round's Pokémon.
   * @returns {Array<object>} Four shuffled options including `target`.
   */
  #choicesFor(target) {
    const build = this.target === "number" ? buildRandomChoices : buildChoices;
    return build(target, this.pokemon, this.rng);
  }

  /** @returns {{pokemon: object, mask: Set<number>, choices: Array<object>|null}|null} Current round, null when finished. */
  get round() {
    return this.current;
  }

  /**
   * Submit an answer for the current round.
   * @param {string} slug Slug of the guessed Pokémon.
   * @returns {{correct: boolean, answer: object, diff: number}} Result, the guessed Pokémon and its distance in Pokédex numbers.
   */
  answer(slug) {
    if (!this.current) throw new Error("Game is finished");
    if (this.answered) throw new Error("Round already answered");
    const answer = this.pokemon.find((p) => p.slug === slug);
    if (!answer) throw new Error(`Unknown Pokémon: ${slug}`);
    this.answered = true;
    this.answeredCount++;
    const correct = slug === this.current.pokemon.slug;
    if (correct) this.correct++;
    this.history.push(correct);
    const diff = Math.abs(answer.id - this.current.pokemon.id);
    this.diff += diff;
    return { correct, answer, diff };
  }

  /**
   * Advance to the next round.
   * @returns {boolean} False when the game is over.
   */
  next() {
    if (!this.current) return false;
    if (!this.answered) throw new Error("Answer the current round first");
    this.index++;
    this.answered = false;
    this.current = this.#buildRound();
    return this.current !== null;
  }

  /** @returns {object|null} The Pokémon of the next round (for image preloading), null on the last round. */
  get upcoming() {
    return this.order[this.index + 1] ?? null;
  }

  /** @returns {{correct: number, answered: number, total: number, diff: number}} Current counts and summed number distance. */
  get stats() {
    return { correct: this.correct, answered: this.answeredCount, total: this.order.length, diff: this.diff };
  }

  /** @returns {boolean} True once the last round has been advanced past. */
  get isFinished() {
    return this.current === null;
  }
}
