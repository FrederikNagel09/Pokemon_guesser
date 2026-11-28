import { readFileSync } from "node:fs";

/** @returns {Array<{id: number, slug: string, name: string, image: string}>} Real gen 1 data. */
export function loadPokemon() {
  return JSON.parse(readFileSync(new URL("../data/gen1.json", import.meta.url), "utf8")).pokemon;
}
