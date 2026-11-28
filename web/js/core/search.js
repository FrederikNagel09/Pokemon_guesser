/**
 * Normalize text for matching: strip diacritics, map ♀/♂, lowercase, keep [a-z0-9].
 * @param {string} text Raw text.
 * @returns {string} Normalized text.
 */
export function normalize(text) {
  return text
    .replace(/♀/g, "f")
    .replace(/♂/g, "m")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Damerau–Levenshtein distance (optimal string alignment).
 * @param {string} a First string.
 * @param {string} b Second string.
 * @returns {number} Edit distance (insert, delete, substitute, transpose).
 */
export function damerauLevenshtein(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/**
 * Suggest Pokémon names: prefix matches, then substring matches, then fuzzy matches.
 * @param {string} query Raw search text.
 * @param {Array<{name: string}>} allPokemon Full Pokémon list.
 * @param {number} [limit=5] Max suggestions.
 * @returns {Array<{name: string}>} Ordered suggestions; empty for < 2 normalized characters.
 */
export function searchNames(query, allPokemon, limit = 5) {
  const q = normalize(query);
  if (q.length < 2) return [];
  const prefix = [];
  const substring = [];
  const fuzzy = [];
  for (const p of allPokemon) {
    const n = normalize(p.name);
    if (n.startsWith(q)) prefix.push({ p, n });
    else if (n.includes(q)) substring.push({ p, n });
    else {
      const dist = Math.min(damerauLevenshtein(q, n), damerauLevenshtein(q, n.slice(0, q.length)));
      if (dist <= 2) fuzzy.push({ p, n, dist });
    }
  }
  const byName = (x, y) => x.n.localeCompare(y.n);
  fuzzy.sort((x, y) => x.dist - y.dist || byName(x, y));
  return [...prefix.sort(byName), ...substring.sort(byName), ...fuzzy].slice(0, limit).map((x) => x.p);
}

/**
 * Move a list selection by one step, wrapping around.
 * @param {number} current Current index (-1 for none).
 * @param {number} count Number of items.
 * @param {number} delta +1 for down, -1 for up.
 * @returns {number} New index, or -1 when the list is empty.
 */
export function moveIndex(current, count, delta) {
  if (count === 0) return -1;
  return (current + delta + count) % count;
}
