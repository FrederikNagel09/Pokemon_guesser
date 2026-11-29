import { STORAGE_KEYS, TEAM_SIZE } from "../config.js";
import { sanitizeSettings } from "../core/settings.js";

/**
 * Create leaderboard/name/settings storage; every access is guarded (private mode, quota, bad data).
 * @param {Storage} [backend] Storage-like object; defaults to localStorage.
 * @returns {{getScores: () => object[], addScore: (entry: object) => void, getLastName: () => string, setLastName: (name: string) => void, getLastSettings: () => {difficulty: string, format: string, target: string, gens: number[], length: number|"full"}, setLastSettings: (settings: object) => void, getDaily: () => {key: string, results: boolean[], timeMs: number}|null, setDaily: (record: object) => void, getDuelBest: () => number, setDuelBest: (streak: number) => void, getTeam: () => {members: Array<{id: number, form?: string, moves?: number[]}>, gen: number|null}, setTeam: (team: object) => void}} Storage API.
 */
export function createStorage(backend) {
  const store = () => backend ?? globalThis.localStorage;

  const getScores = () => {
    try {
      const data = JSON.parse(store().getItem(STORAGE_KEYS.scores));
      return Array.isArray(data) ? data.filter((e) => e && typeof e === "object") : [];
    } catch {
      return [];
    }
  };

  return {
    getScores,
    addScore(entry) {
      try {
        store().setItem(STORAGE_KEYS.scores, JSON.stringify([...getScores(), entry]));
      } catch {
        // Saving is best-effort; the game must not crash.
      }
    },
    getLastName() {
      try {
        return store().getItem(STORAGE_KEYS.lastName) ?? "";
      } catch {
        return "";
      }
    },
    setLastName(name) {
      try {
        store().setItem(STORAGE_KEYS.lastName, name);
      } catch {
        // Best-effort.
      }
    },
    getLastSettings() {
      try {
        return sanitizeSettings(JSON.parse(store().getItem(STORAGE_KEYS.lastSettings)));
      } catch {
        return sanitizeSettings(null);
      }
    },
    setLastSettings(settings) {
      try {
        store().setItem(STORAGE_KEYS.lastSettings, JSON.stringify(settings));
      } catch {
        // Best-effort.
      }
    },
    getDaily() {
      try {
        const data = JSON.parse(store().getItem(STORAGE_KEYS.daily));
        const valid = data && typeof data.key === "string" && Array.isArray(data.results) && Number.isFinite(data.timeMs);
        return valid ? { key: data.key, results: data.results.map(Boolean), timeMs: data.timeMs } : null;
      } catch {
        return null;
      }
    },
    setDaily({ key, results, timeMs }) {
      try {
        store().setItem(STORAGE_KEYS.daily, JSON.stringify({ key, results, timeMs }));
      } catch {
        // Best-effort.
      }
    },
    getDuelBest() {
      try {
        const best = Number(store().getItem(STORAGE_KEYS.duelBest));
        return Number.isInteger(best) && best > 0 ? best : 0;
      } catch {
        return 0;
      }
    },
    setDuelBest(streak) {
      try {
        store().setItem(STORAGE_KEYS.duelBest, String(streak));
      } catch {
        // Best-effort.
      }
    },
    getTeam() {
      try {
        const data = JSON.parse(store().getItem(STORAGE_KEYS.team));
        const members = (Array.isArray(data?.members) ? data.members : [])
          .filter((m) => m && Number.isInteger(m.id))
          .slice(0, TEAM_SIZE)
          .map((m) => ({
            id: m.id,
            ...(typeof m.form === "string" ? { form: m.form } : {}),
            ...(Array.isArray(m.moves) && m.moves.every(Number.isInteger) ? { moves: m.moves.slice(0, 4) } : {}),
          }));
        return { members, gen: Number.isInteger(data?.gen) ? data.gen : null };
      } catch {
        return { members: [], gen: null };
      }
    },
    setTeam({ members, gen }) {
      try {
        store().setItem(STORAGE_KEYS.team, JSON.stringify({ members, gen }));
      } catch {
        // Best-effort.
      }
    },
  };
}

/**
 * Ask the browser not to evict local data.
 * @returns {Promise<boolean>} True if persistence was granted.
 */
export async function requestPersistence() {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
