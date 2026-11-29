import { STORAGE_KEYS } from "../config.js";
import { sanitizeSettings } from "../core/settings.js";

/**
 * Create leaderboard/name/settings storage; every access is guarded (private mode, quota, bad data).
 * @param {Storage} [backend] Storage-like object; defaults to localStorage.
 * @returns {{getScores: () => object[], addScore: (entry: object) => void, getLastName: () => string, setLastName: (name: string) => void, getLastSettings: () => {difficulty: string, format: string, target: string, gens: number[]}, setLastSettings: (settings: object) => void}} Storage API.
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
