import { CLASS_SETUP, MOVE_DENYLIST, OPTIMIZER } from "../config.js";
import { resolveMove } from "./dex.js";
import { effectiveness, TYPES } from "./types.js";

const DENY = new Set(MOVE_DENYLIST);
// Setup moves that are useless for each attack class
const OFF_SETUP = { physical: new Set(CLASS_SETUP.special), special: new Set(CLASS_SETUP.physical) };

/**
 * A move with the values it had in a generation, plus its class and status-effect scores.
 * @param {number} id Move id.
 * @param {number} gen Generation.
 * @param {object} table moves.json.
 * @returns {{id: number, name: string, type: string|null, power: number|null, accuracy: number|null, cls: string, self: number, foe: number}} The move.
 */
function moveInfo(id, gen, table) {
  const base = table[id] ?? {};
  return { ...resolveMove(id, gen, table), cls: base.class ?? "status", self: base.self ?? 0, foe: base.foe ?? 0 };
}

/**
 * Expected power of a move for an attacker; moves of the other class count half.
 * @param {{power: number|null, accuracy: number|null, cls: string}} move Move.
 * @param {"physical"|"special"} cls Attacker's class.
 * @returns {number} power × accuracy/100 × class factor.
 */
function moveScore(move, cls) {
  return (((move.power ?? 0) * (move.accuracy ?? 100)) / 100) * (move.cls === cls ? 1 : OPTIMIZER.offClassFactor);
}

/**
 * Lexicographic team score: types hit super-effectively, types hit at least neutrally, distinct attack types, summed best power.
 * @param {Array<{cls: string, moves: Array<object>}>} team Members with their chosen moves.
 * @returns {number[]} Score tuple.
 */
function teamScore(team) {
  const attacks = team.flatMap((m) => m.moves.filter((mv) => mv.cls !== "status" && mv.type).map((mv) => ({ type: mv.type, power: moveScore(mv, m.cls) })));
  let superHits = 0;
  let neutralHits = 0;
  let power = 0;
  for (const def of TYPES) {
    let best = 0;
    let bestPower = 0;
    for (const a of attacks) {
      const mult = effectiveness(a.type, [def]);
      best = Math.max(best, mult);
      bestPower = Math.max(bestPower, a.power * mult);
    }
    if (best >= 2) superHits++;
    if (best >= 1) neutralHits++;
    power += bestPower;
  }
  return [superHits, neutralHits, new Set(attacks.map((a) => a.type)).size, power];
}

/**
 * Compare score tuples.
 * @param {number[]} a First score.
 * @param {number[]} b Second score.
 * @returns {number} Positive when a is better, negative when b is, 0 when equal.
 */
function compare(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/**
 * Choose four moves per member that cover the most types as a team.
 * Greedy (STAB, then team coverage, then status moves, then leftover attacks) followed by swap rounds; deterministic for the same input.
 * @param {Array<{types: string[], stats: number[], movepool: number[]}>} members Team members; an empty movepool gives no moves.
 * @param {object} table moves.json (moves by id, with `class`, `self`, `foe` and `past`).
 * @param {number} gen Generation whose type, power and accuracy apply.
 * @returns {number[][]} Up to four move ids per member, in member order (STAB first, then coverage, then status).
 */
export function optimizeMoves(members, table, gen) {
  const team = members.map((m) => {
    const cls = (m.stats?.[1] ?? 0) >= (m.stats?.[3] ?? 0) ? "physical" : "special";
    const pool = m.movepool.map((id) => moveInfo(id, gen, table)).filter((mv) => !DENY.has(mv.name));
    const byScore = (a, b) => moveScore(b, cls) - moveScore(a, cls) || a.id - b.id;
    const candidates = pool
      .filter((mv) => mv.cls !== "status" && mv.type && (mv.power ?? 0) >= OPTIMIZER.minPower && (mv.accuracy === null || mv.accuracy >= OPTIMIZER.minAccuracy))
      .sort(byScore);
    return { cls, types: m.types, pool, candidates, moves: [], coverage: new Set() };
  });
  const has = (m, mv) => m.moves.some((x) => x.id === mv.id);

  // 1. STAB: best candidate of each own type
  for (const m of team) {
    for (const type of m.types) {
      const stab = m.candidates.find((mv) => mv.type === type && !has(m, mv));
      if (stab && m.moves.length < 4) m.moves.push(stab);
    }
  }

  // 2. Coverage: add the (member, move) that improves the team score most, one at a time
  for (;;) {
    const current = teamScore(team);
    let best = null;
    for (const m of team) {
      if (m.moves.length >= 4) continue;
      for (const mv of m.candidates) {
        if (mv.cls !== m.cls || has(m, mv)) continue;
        m.moves.push(mv);
        const score = teamScore(team);
        m.moves.pop();
        if (compare(score, current) > 0 && (!best || compare(score, best.score) > 0)) best = { m, mv, score };
      }
    }
    if (!best) break;
    best.m.moves.push(best.mv);
    best.m.coverage.add(best.mv.id);
  }

  // 3. Status moves (own boosts count double the foe's drops), then the best remaining attacks
  for (const m of team) {
    const status = m.pool
      .filter((mv) => mv.cls === "status" && !OFF_SETUP[m.cls].has(mv.name) && mv.self + OPTIMIZER.foeWeight * mv.foe > 0)
      .sort((a, b) => b.self + OPTIMIZER.foeWeight * b.foe - (a.self + OPTIMIZER.foeWeight * a.foe) || a.id - b.id);
    // Last resort: weaker attacks, so a small movepool still fills its slots
    const weaker = m.pool.filter((mv) => mv.cls !== "status" && mv.type && mv.power).sort((a, b) => moveScore(b, m.cls) - moveScore(a, m.cls) || a.id - b.id);
    for (const mv of [...status, ...m.candidates, ...weaker]) {
      if (m.moves.length >= 4) break;
      if (has(m, mv)) continue;
      m.moves.push(mv);
      if (mv.cls !== "status") m.coverage.add(mv.id);
    }
  }

  // 4. Swap rounds: replace a coverage move with another candidate when the team score rises
  for (let round = 0; round < OPTIMIZER.maxRounds; round++) {
    let changed = false;
    for (const m of team) {
      for (let i = 0; i < m.moves.length; i++) {
        if (!m.coverage.has(m.moves[i].id)) continue;
        for (const mv of m.candidates) {
          if (has(m, mv)) continue;
          const before = teamScore(team);
          const old = m.moves[i];
          m.moves[i] = mv;
          if (compare(teamScore(team), before) > 0) {
            m.coverage.delete(old.id);
            m.coverage.add(mv.id);
            changed = true;
          } else {
            m.moves[i] = old;
          }
        }
      }
    }
    if (!changed) break;
  }
  return team.map((m) => m.moves.map((mv) => mv.id));
}
