import argparse
from functools import partial
from pathlib import Path

from pokedata.build import build_generation, write_generation_json
from pokedata.dex import DexBuilder, build_dex, write_dex_json, write_moves_json
from pokedata.items import write_items_json
from pokedata.pokeapi import download_file, fetch_json

ROOT = Path(__file__).resolve().parent.parent
ALL_GENS = list(range(1, 10))


def main() -> None:
    """Fetch generations from PokéAPI and write the game and Pokédex data files.

    moves.json and items.json are written last, because they collect data across all fetched generations.

    Returns:
        None.
    """
    parser = argparse.ArgumentParser(description="Fetch Pokémon data from PokéAPI.")
    parser.add_argument("--gen", type=int, nargs="+", default=ALL_GENS, help="Generation numbers (default 1-9)")
    args = parser.parse_args()
    web_dir = ROOT / "web"
    fetch = partial(fetch_json, cache_dir=ROOT / "data" / "cache")
    builder = DexBuilder(fetch, download_file, web_dir)
    for gen in args.gen:
        entries = build_generation(gen, fetch, download_file, web_dir)
        path = write_generation_json(gen, entries, web_dir)
        print(f"Wrote {len(entries)} entries to {path}")
        dex = build_dex(gen, builder)
        print(f"Wrote {len(dex)} entries to {write_dex_json(gen, dex, web_dir)}")
    moves = builder.moves_table()
    print(f"Wrote {len(moves)} moves to {write_moves_json(moves, web_dir)}")
    items = builder.items_table()
    print(f"Wrote {len(items)} items to {write_items_json(items, web_dir)}")


if __name__ == "__main__":
    main()
