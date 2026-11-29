import json
from collections.abc import Callable
from pathlib import Path
from typing import Any, TypedDict

API = "https://pokeapi.co/api/v2"

Fetch = Callable[[str], dict[str, Any]]
Download = Callable[[str, Path], None]


class PokemonEntry(TypedDict):
    """One Pokémon as stored in web/data/gen{n}.json."""

    id: int
    slug: str
    name: str
    image: str
    sprite: str


def species_ids(generation_json: dict[str, Any]) -> list[int]:
    """Extract sorted species ids from a /generation response.

    Args:
        generation_json: Parsed /generation/{n} response (dict).

    Returns:
        Ascending species ids (list[int]).
    """
    return sorted(int(s["url"].rstrip("/").rsplit("/", 1)[1]) for s in generation_json["pokemon_species"])


def english_name(species_json: dict[str, Any]) -> str:
    """Get the English display name from a /pokemon-species response.

    Args:
        species_json: Parsed /pokemon-species/{id} response (dict).

    Returns:
        English name, e.g. "Nidoran♀" (str).
    """
    for entry in species_json["names"]:
        if entry["language"]["name"] == "en":
            return str(entry["name"])
    raise ValueError(f"No English name for species {species_json.get('name')}")


def artwork_url(pokemon_json: dict[str, Any]) -> str:
    """Get the official artwork URL from a /pokemon response.

    Args:
        pokemon_json: Parsed /pokemon/{id} response (dict).

    Returns:
        Artwork image URL (str).
    """
    url = pokemon_json["sprites"]["other"]["official-artwork"]["front_default"]
    if not url:
        raise ValueError(f"No official artwork for {pokemon_json.get('name')}")
    return str(url)


def sprite_url(pokemon_json: dict[str, Any]) -> str | None:
    """Get the small (96 px) front sprite URL from a /pokemon response.

    Args:
        pokemon_json: Parsed /pokemon/{id} response (dict).

    Returns:
        Sprite URL, or None if PokéAPI has none (str | None).
    """
    url = pokemon_json["sprites"].get("front_default")
    return str(url) if url else None


def build_generation(gen: int, fetch: Fetch, download: Download, web_dir: Path) -> list[PokemonEntry]:
    """Fetch a generation, download its artwork and sprites and return the entries.

    Args:
        gen: Generation number (int).
        fetch: Returns parsed JSON for a URL (Callable[[str], dict]).
        download: Saves a URL to a path (Callable[[str, Path], None]).
        web_dir: Root of the web app; images go in assets/pokemon/, sprites in assets/sprites/ (Path).

    Returns:
        Entries sorted by id (list[PokemonEntry]).
    """
    entries: list[PokemonEntry] = []
    for pid in species_ids(fetch(f"{API}/generation/{gen}")):
        species = fetch(f"{API}/pokemon-species/{pid}")
        pokemon = fetch(f"{API}/pokemon/{pid}")
        image = f"assets/pokemon/{pid}.png"
        download(artwork_url(pokemon), web_dir / image)
        # Pokédex grid uses the small sprite; fall back to the artwork if there is none
        small = sprite_url(pokemon)
        sprite = f"assets/sprites/{pid}.png" if small else image
        if small:
            download(small, web_dir / sprite)
        entries.append({"id": pid, "slug": str(species["name"]), "name": english_name(species), "image": image, "sprite": sprite})
    return entries


def write_generation_json(gen: int, entries: list[PokemonEntry], web_dir: Path) -> Path:
    """Write entries to web/data/gen{gen}.json.

    Args:
        gen: Generation number (int).
        entries: Pokémon entries (list[PokemonEntry]).
        web_dir: Root of the web app (Path).

    Returns:
        Path of the written file (Path).
    """
    path = web_dir / "data" / f"gen{gen}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {"generation": gen, "pokemon": sorted(entries, key=lambda e: e["id"])}
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return path
