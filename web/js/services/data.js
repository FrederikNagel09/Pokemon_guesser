/**
 * Load the Pokémon list for a generation.
 * @param {number} [gen=1] Generation number.
 * @returns {Promise<Array<{id: number, slug: string, name: string, image: string}>>} Pokémon sorted by id.
 */
export async function loadGeneration(gen = 1) {
  const response = await fetch(`./data/gen${gen}.json`);
  if (!response.ok) throw new Error(`Failed to load generation ${gen}: ${response.status}`);
  const data = await response.json();
  return data.pokemon;
}

/**
 * Load several generations in parallel.
 * @param {number[]} gens Generation numbers.
 * @returns {Promise<Record<number, Array<{id: number, slug: string, name: string, image: string}>>>} Pokémon per generation.
 */
export async function loadGenerations(gens) {
  const lists = await Promise.all(gens.map((g) => loadGeneration(g)));
  return Object.fromEntries(gens.map((g, i) => [g, lists[i]]));
}

const dexCache = new Map();

/**
 * Load Pokédex details for a generation (once; later calls reuse the promise).
 * @param {number} gen Generation number.
 * @returns {Promise<Map<number, object>>} Detail entries by id (see dex{n}.json).
 */
export function loadDex(gen) {
  if (!dexCache.has(gen)) {
    const promise = fetch(`./data/dex${gen}.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load Pokédex ${gen}: ${response.status}`);
        return response.json();
      })
      .then((data) => new Map(data.pokemon.map((p) => [p.id, p])));
    promise.catch(() => dexCache.delete(gen)); // allow a retry after a failure
    dexCache.set(gen, promise);
  }
  return dexCache.get(gen);
}
