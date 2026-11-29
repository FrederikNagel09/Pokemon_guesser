/** Single source for difficulties, formats and app constants. */

export const DIFFICULTIES = [
  { id: "easy", label: "Easy", emoji: "🌱" },
  { id: "medium", label: "Medium", emoji: "🔥" },
  { id: "hard", label: "Hard", emoji: "⚡" },
  { id: "extreme", label: "Extreme", emoji: "💀" },
];

export const FORMATS = [
  { id: "mc", label: "Multiple\nchoice", tag: "MC" },
  { id: "ft", label: "Free\ntext", tag: "FT" },
  { id: "quick", label: "Quick\nRound", tag: "QR" },
];

// What the player guesses. Number games score the summed distance (lower is better).
export const TARGETS = [
  { id: "name", label: "Name" },
  { id: "number", label: "Number" },
];

// Generations 1-9; only single-generation runs are saved to the leaderboard.
export const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const DEFAULT_GENS = [1];

// Start-screen settings used when nothing valid is remembered.
export const DEFAULT_SETTINGS = { difficulty: "easy", format: "mc", target: "name", gens: DEFAULT_GENS };

// Pokédex: base stat labels (same order as dex{n}.json) and the bar scale maximum.
export const STAT_LABELS = ["HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"];
export const STAT_MAX = 255;

// Quick Round: free text, a random subset, a countdown, never saved to the leaderboard.
export const QUICK_ROUND = { count: 50, limitMs: 10 * 60 * 1000 };

export const FEEDBACK_MS = { correct: 500, wrong: 1500 };
export const LEADERBOARD_LIMIT = 10;
export const NAME_MAX = 12;

export const STORAGE_KEYS = {
  scores: "pgg.v1.scores",
  lastName: "pgg.v1.lastName",
  lastSettings: "pgg.v1.lastSettings",
};
