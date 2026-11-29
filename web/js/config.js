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
// Silhouette guesses the name from a black shape; `tag` is the short leaderboard label.
export const TARGETS = [
  { id: "name", label: "Name", tag: "Name" },
  { id: "number", label: "Number", tag: "No." },
  { id: "silhouette", label: "Silhouette", tag: "Shadow" },
];

// Rounds per game; only "full" single-generation runs are saved to the leaderboard.
export const LENGTHS = [
  { id: 10, label: "10" },
  { id: 25, label: "25" },
  { id: 50, label: "50" },
  { id: "full", label: "Full" },
];

// Generations 1-9; only single-generation runs are saved to the leaderboard.
export const GENERATIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const DEFAULT_GENS = [1];

// Start-screen settings used when nothing valid is remembered.
export const DEFAULT_SETTINGS = { difficulty: "easy", format: "mc", target: "name", gens: DEFAULT_GENS, length: "full" };

// Daily challenge: the same 20 Pokémon from all generations for everyone on a calendar date.
export const DAILY = { count: 20, difficulty: "easy", format: "ft", target: "name", rowLength: 10 };

// Stat duel: stats compared (index into `stats`, or "total") and how long both values show after a pick.
export const DUEL_STATS = [
  { id: "speed", label: "Speed", index: 5 },
  { id: "attack", label: "Attack", index: 1 },
  { id: "total", label: "Base Stat Total", index: null },
];
export const DUEL_REVEAL_MS = 1200;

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
  daily: "pgg.v1.daily",
  duelBest: "pgg.v1.duelBest",
  team: "pgg.v1.team",
};

export const TEAM_SIZE = 6;

// Move optimizer: candidates need this much power and accuracy (null accuracy = never misses)
export const OPTIMIZER = { minPower: 60, minAccuracy: 70, offClassFactor: 0.5, foeWeight: 0.5, maxRounds: 10 };

// Moves the optimizer never picks: recharge/charge turns, self-KO or situational.
export const MOVE_DENYLIST = [
  "Hyper Beam",
  "Giga Impact",
  "Blast Burn",
  "Frenzy Plant",
  "Hydro Cannon",
  "Rock Wrecker",
  "Roar of Time",
  "Prismatic Laser",
  "Eternabeam",
  "Meteor Assault",
  "Explosion",
  "Self-Destruct",
  "Misty Explosion",
  "Mind Blown",
  "Steel Beam",
  "Focus Punch",
  "Last Resort",
  "Dream Eater",
  "Belch",
  "Synchronoise",
  "Shell Trap",
  "Solar Beam",
  "Solar Blade",
  "Sky Attack",
  "Skull Bash",
  "Razor Wind",
  "Future Sight",
  "Doom Desire",
  "Dig",
  "Fly",
  "Bounce",
  "Dive",
  "Phantom Force",
  "Shadow Force",
  "Freeze Shock",
  "Ice Burn",
  "Geomancy",
  "Snore",
  "Memento",
  "Final Gambit",
  "Healing Wish",
  "Lunar Dance",
];

// Setup moves that only help one attack class (moves.json stores stage counts, not which stat)
export const CLASS_SETUP = {
  physical: ["Swords Dance", "Dragon Dance", "Bulk Up", "Howl", "Hone Claws", "Coil", "Shift Gear", "Meditate", "Sharpen", "Victory Dance", "Belly Drum", "Tidy Up", "Curse"],
  special: ["Nasty Plot", "Calm Mind", "Quiver Dance", "Tail Glow", "Take Heart"],
};
