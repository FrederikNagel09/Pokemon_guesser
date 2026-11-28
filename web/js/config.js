/** Single source for difficulties, formats and app constants. */

export const DIFFICULTIES = [
  { id: "easy", label: "Easy", emoji: "🌱" },
  { id: "medium", label: "Medium", emoji: "🔥" },
  { id: "hard", label: "Hard", emoji: "⚡" },
  { id: "extreme", label: "Extreme", emoji: "💀" },
];

export const FORMATS = [
  { id: "mc", label: "Multiple choice", tag: "MC" },
  { id: "ft", label: "Free text", tag: "FT" },
];

export const FEEDBACK_MS = { correct: 2000, wrong: 3000 };
export const LEADERBOARD_LIMIT = 10;
export const NAME_MAX = 12;

export const STORAGE_KEYS = {
  scores: "pgg.v1.scores",
  lastName: "pgg.v1.lastName",
};
