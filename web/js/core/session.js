import { buildChoices } from "./choices.js";
import { visibleTiles } from "./masks.js";
import { shuffle } from "./random.js";

/** Pure game state: one round per Pokémon in shuffled order (timer lives elsewhere). */
export class GameSession {
  /**
   * @param {Array<{slug: string}>} pokemon All Pokémon to play.
   * @param {{difficulty: string, format: string, rng: () => number}} options Game settings.
   */
  constructor(pokemon, { difficulty, format, rng }) {
    this.pokemon = pokemon;
    this.difficulty = difficulty;
    this.format = format;
    this.rng = rng;
    this.order = shuffle(pokemon, rng);
    this.index = 0;
    this.correct = 0;
    this.answeredCount = 0;
    this.answered = false;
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
      choices: this.format === "mc" ? buildChoices(target, this.pokemon, this.rng) : null,
    };
  }

  /** @returns {{pokemon: object, mask: Set<number>, choices: Array<object>|null}|null} Current round, null when finished. */
  get round() {
    return this.current;
  }

  /**
   * Submit an answer for the current round.
   * @param {string} slug Slug of the guessed Pokémon.
   * @returns {{correct: boolean, answer: object}} Result and the guessed Pokémon.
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
    return { correct, answer };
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

  /** @returns {{correct: number, answered: number, total: number}} Current counts. */
  get stats() {
    return { correct: this.correct, answered: this.answeredCount, total: this.order.length };
  }

  /** @returns {boolean} True once the last round has been advanced past. */
  get isFinished() {
    return this.current === null;
  }
}
