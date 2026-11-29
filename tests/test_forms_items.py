import json
from pathlib import Path

from pokedata.forms import form_kind, form_label
from pokedata.items import item_record, merge_existing, write_items_json


def test_form_kind_keeps_regional_mega_gmax() -> None:
    """Regional, Mega and Gigantamax forms are kept; cosmetic and other battle forms are skipped."""
    assert form_kind("raichu-alola", "raichu") == "regional"
    assert form_kind("darmanitan-galar-zen", "darmanitan") == "regional"
    assert form_kind("charizard-mega-x", "charizard") == "mega"
    assert form_kind("toxtricity-amped-gmax", "toxtricity") == "gmax"
    assert form_kind("pikachu-alola-cap", "pikachu") is None
    assert form_kind("raticate-totem-alola", "raticate") is None
    assert form_kind("rotom-wash", "rotom") is None


def test_form_label() -> None:
    """Chip labels name the kind first, then any extra words."""
    assert form_label("raichu-alola", "raichu", "regional") == "Alolan"
    assert form_label("tauros-paldea-combat-breed", "tauros", "regional") == "Paldean Combat Breed"
    assert form_label("charizard-mega-x", "charizard", "mega") == "Mega X"
    assert form_label("venusaur-mega", "venusaur", "mega") == "Mega"
    assert form_label("charizard-gmax", "charizard", "gmax") == "Gigantamax"


def test_item_record_merges_identical_texts() -> None:
    """Games with the same text share one row (in game order); the latest price is the cost."""
    games = {"rs": (5, "Ruby / Sapphire"), "em": (6, "Emerald"), "xy": (15, "X / Y")}
    item = {
        "effect_entries": [{"language": {"name": "en"}, "short_effect": "Evolves\nsome Pokémon."}],
        "prices": [{"price": 2100}, {"price": 3000}],
        "flavor_text_entries": [
            {"language": {"name": "en"}, "version_group": {"name": "xy"}, "text": "New text."},
            {"language": {"name": "en"}, "version_group": {"name": "em"}, "text": "Old\ntext."},
            {"language": {"name": "en"}, "version_group": {"name": "rs"}, "text": "Old text."},
            {"language": {"name": "fr"}, "version_group": {"name": "rs"}, "text": "Français"},
            {"language": {"name": "en"}, "version_group": {"name": "unknown"}, "text": "Skipped"},
        ],
    }
    assert item_record(item, "Leaf Stone", None, games) == {
        "name": "Leaf Stone",
        "sprite": None,
        "cost": 3000,
        "effect": "Evolves some Pokémon.",
        "games": [{"game": "Ruby / Sapphire, Emerald", "text": "Old text."}, {"game": "X / Y", "text": "New text."}],
    }
    assert item_record({}, "X", None, games)["cost"] is None


def test_write_items_merges_with_existing_file(tmp_path: Path) -> None:
    """A partial run keeps rows written earlier; numeric keys sort numerically."""
    record = {"name": "A", "sprite": None, "cost": None, "effect": "", "games": []}
    write_items_json({"b-stone": record}, tmp_path)  # type: ignore[dict-item]
    path = write_items_json({"a-stone": record}, tmp_path)  # type: ignore[dict-item]
    assert list(json.loads(path.read_text(encoding="utf-8"))) == ["a-stone", "b-stone"]
    assert list(merge_existing(tmp_path / "missing.json", {"10": 1, "9": 2, "100": 3})) == ["9", "10", "100"]
