import json
from pathlib import Path
from typing import Any

import pytest

from pokedata.build import API, artwork_url, build_generation, english_name, species_ids, sprite_url, write_generation_json

SPECIES = {
    3: ("venusaur", "Venusaur"),
    29: ("nidoran-f", "Nidoran♀"),
    1: ("bulbasaur", "Bulbasaur"),
}


def fake_fetch(url: str) -> dict[str, Any]:
    """Serve minimal PokéAPI fixtures.

    Args:
        url: Requested URL (str).

    Returns:
        Fixture JSON (dict[str, Any]).
    """
    if url == f"{API}/generation/1":
        return {"pokemon_species": [{"url": f"{API}/pokemon-species/{i}/"} for i in (3, 29, 1)]}
    pid = int(url.rstrip("/").rsplit("/", 1)[1])
    slug, name = SPECIES[pid]
    if "/pokemon-species/" in url:
        names = [{"language": {"name": "ja"}, "name": "x"}, {"language": {"name": "en"}, "name": name}]
        return {"name": slug, "names": names, "is_legendary": pid == 3, "is_mythical": False}
    sprite = None if pid == 29 else f"https://sprite/{pid}.png"  # 29 has no sprite: falls back to artwork
    return {
        "name": slug,
        "sprites": {"front_default": sprite, "other": {"official-artwork": {"front_default": f"https://img/{pid}.png"}}},
        "types": [{"slot": 2, "type": {"name": "poison"}}, {"slot": 1, "type": {"name": "grass"}}],
        "stats": [
            {"stat": {"name": n}, "base_stat": i}
            for i, n in enumerate(["speed", "hp", "attack", "defense", "special-attack", "special-defense"])
        ],
    }


def test_species_ids_sorted() -> None:
    """Ids are parsed from URLs and sorted."""
    assert species_ids(fake_fetch(f"{API}/generation/1")) == [1, 3, 29]


def test_english_name_keeps_symbols() -> None:
    """The English entry is picked, including special characters."""
    assert english_name(fake_fetch(f"{API}/pokemon-species/29")) == "Nidoran♀"


def test_english_name_missing_raises() -> None:
    """A species without an English name is an error."""
    with pytest.raises(ValueError):
        english_name({"name": "x", "names": []})


def test_artwork_url_missing_raises() -> None:
    """Missing artwork is an error."""
    with pytest.raises(ValueError):
        artwork_url({"name": "x", "sprites": {"other": {"official-artwork": {"front_default": None}}}})


def test_build_and_write(tmp_path: Path) -> None:
    """Entries are sorted, images requested at the right paths, JSON matches the contract."""
    downloads: list[tuple[str, Path]] = []
    entries = build_generation(1, fake_fetch, lambda url, dest: downloads.append((url, dest)), tmp_path)
    assert [e["id"] for e in entries] == [1, 3, 29]
    assert entries[2] == {
        "id": 29,
        "slug": "nidoran-f",
        "name": "Nidoran♀",
        "image": "assets/pokemon/29.png",
        "sprite": "assets/pokemon/29.png",
        "types": ["Grass", "Poison"],
        "stats": [1, 2, 3, 4, 5, 0],
        "legendary": False,
        "mythical": False,
    }
    assert entries[1]["legendary"] is True
    assert entries[0]["sprite"] == "assets/sprites/1.png"
    assert downloads[:2] == [
        ("https://img/1.png", tmp_path / "assets/pokemon/1.png"),
        ("https://sprite/1.png", tmp_path / "assets/sprites/1.png"),
    ]
    assert len(downloads) == 5
    path = write_generation_json(1, entries, tmp_path)
    data = json.loads(path.read_text(encoding="utf-8"))
    assert data["generation"] == 1
    assert data["pokemon"][2]["name"] == "Nidoran♀"
    assert path.read_text(encoding="utf-8").count("\n") == 5  # header, one line per entry, closing line


def test_sprite_url_missing_is_none() -> None:
    """A Pokémon without a front sprite gives None."""
    assert sprite_url({"sprites": {"front_default": None}}) is None
