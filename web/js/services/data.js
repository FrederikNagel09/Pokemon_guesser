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
