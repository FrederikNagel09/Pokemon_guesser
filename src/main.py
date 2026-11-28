import argparse
from functools import partial
from pathlib import Path

from pokedata.build import build_generation, write_generation_json
from pokedata.pokeapi import download_file, fetch_json

ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    """Fetch a generation from PokéAPI and write the web app data files.

    Returns:
        None.
    """
    parser = argparse.ArgumentParser(description="Fetch Pokémon data from PokéAPI.")
    parser.add_argument("--gen", type=int, default=1, help="Generation number (default 1)")
    args = parser.parse_args()
    web_dir = ROOT / "web"
    fetch = partial(fetch_json, cache_dir=ROOT / "data" / "cache")
    entries = build_generation(args.gen, fetch, download_file, web_dir)
    path = write_generation_json(args.gen, entries, web_dir)
    print(f"Wrote {len(entries)} entries to {path}")


if __name__ == "__main__":
    main()
