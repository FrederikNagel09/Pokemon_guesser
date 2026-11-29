import json
from pathlib import Path
from typing import Any

from pokedata.build import API
from pokedata.dex import (
    VersionGroup,
    ability_description,
    build_dex,
    evolution_tree,
    evolve_levels,
    level_up_moves,
    move_values,
    title,
    version_groups,
    write_dex_json,
)

GROUPS: dict[str, VersionGroup] = {
    "red-blue": {"gen": 1, "order": 1, "game": "Red / Blue"},
    "yellow": {"gen": 1, "order": 2, "game": "Yellow"},
    "gold-silver": {"gen": 2, "order": 3, "game": "Gold / Silver"},
}


def ref(kind: str, name: str, num: int) -> dict[str, str]:
    """Build a PokéAPI named reference.

    Args:
        kind: Resource type, e.g. "move" (str).
        name: Slug (str).
        num: Resource id (int).

    Returns:
        Reference with "name" and "url" (dict[str, str]).
    """
    return {"name": name, "url": f"{API}/{kind}/{num}/"}


def chain_node(pid: int, children: list[dict[str, Any]], level: int | None = None, trigger: str = "level-up") -> dict[str, Any]:
    """Build an /evolution-chain node.

    Args:
        pid: Species id (int).
        children: Child nodes (list[dict]).
        level: min_level to reach this node (int | None).
        trigger: Evolution trigger name (str).

    Returns:
        Chain node (dict[str, Any]).
    """
    details = [{"trigger": {"name": trigger}, "min_level": level}]
    return {"species": ref("pokemon-species", f"s{pid}", pid), "evolution_details": details, "evolves_to": children}


def level_move(name: str, num: int, details: list[tuple[str, int, str]]) -> dict[str, Any]:
    """Build a /pokemon "moves" item.

    Args:
        name: Move slug (str).
        num: Move id (int).
        details: (version group, level, learn method) triples (list[tuple[str, int, str]]).

    Returns:
        Move item (dict[str, Any]).
    """
    return {
        "move": ref("move", name, num),
        "version_group_details": [
            {"version_group": {"name": vg}, "level_learned_at": lvl, "move_learn_method": {"name": method}} for vg, lvl, method in details
        ],
    }


def test_title() -> None:
    """Slugs become title-cased words."""
    assert title("medium-slow") == "Medium Slow"


def test_evolution_tree_and_levels() -> None:
    """Level-up levels are kept, other triggers give None; evolve_levels reads the children."""
    chain = chain_node(133, [chain_node(134, [], trigger="use-item"), chain_node(197, [])])
    tree = evolution_tree(chain)
    assert tree["id"] == 133 and tree["level"] is None
    assert [c["level"] for c in tree["children"]] == [None, None]
    starter = evolution_tree(chain_node(1, [chain_node(2, [chain_node(3, [], 32)], 16)]))
    assert evolve_levels(starter, 1) == [16]
    assert evolve_levels(starter, 2) == [32]
    assert evolve_levels(starter, 3) == []
    assert evolve_levels(tree, 134) == []


def test_level_up_moves_per_generation() -> None:
    """Only level-up moves count; each generation uses its first version group; moves sort by level."""
    pokemon = {
        "moves": [
            level_move("tackle", 1, [("red-blue", 1, "level-up"), ("yellow", 1, "level-up"), ("gold-silver", 1, "level-up")]),
            level_move("vine-whip", 2, [("red-blue", 13, "level-up"), ("gold-silver", 10, "level-up")]),
            level_move("cut", 3, [("red-blue", 0, "machine")]),
            level_move("growl", 4, [("yellow", 4, "level-up"), ("unknown-vg", 9, "level-up")]),
        ]
    }
    sets = level_up_moves(pokemon, GROUPS, lambda r, g: (title(r["name"]), "Normal", 40 if g == "red-blue" else 50, None))
    assert sets == [
        {"gen": 1, "game": "Red / Blue", "moves": [(1, "Tackle", "Normal", 40, None), (13, "Vine Whip", "Normal", 40, None)]},
        {"gen": 2, "game": "Gold / Silver", "moves": [(1, "Tackle", "Normal", 50, None), (10, "Vine Whip", "Normal", 50, None)]},
    ]


def test_move_values_use_past_values() -> None:
    """past_values hold the values used before their version group; None fields fall through to later entries or the current value."""
    groups: dict[str, VersionGroup] = {
        **GROUPS,
        "black-white": {"gen": 5, "order": 11, "game": "Black / White"},
        "sun-moon": {"gen": 7, "order": 17, "game": "Sun / Moon"},
    }
    tackle = {
        "type": {"name": "normal"},
        "power": 40,
        "accuracy": 100,
        "past_values": [
            {"version_group": {"name": "black-white"}, "type": None, "power": 35, "accuracy": 95},
            {"version_group": {"name": "sun-moon"}, "type": None, "power": 50, "accuracy": None},
        ],
    }
    assert move_values(tackle, "red-blue", groups) == ("Normal", 35, 95)
    assert move_values(tackle, "black-white", groups) == ("Normal", 50, 100)
    assert move_values(tackle, "sun-moon", groups) == ("Normal", 40, 100)
    bite = {
        "type": {"name": "dark"},
        "power": 60,
        "accuracy": 100,
        "past_values": [{"version_group": {"name": "gold-silver"}, "type": {"name": "normal"}, "power": None, "accuracy": None}],
    }
    assert move_values(bite, "yellow", groups) == ("Normal", 60, 100)
    assert move_values(bite, "gold-silver", groups) == ("Dark", 60, 100)
    growl = {"type": {"name": "normal"}, "power": None, "accuracy": 100, "past_values": []}
    assert move_values(growl, "red-blue", groups) == ("Normal", None, 100)


def fake_fetch(url: str) -> dict[str, Any]:
    """Serve minimal PokéAPI fixtures for one generation with Pichu (172) evolving to Pikachu (25).

    Args:
        url: Requested URL (str).

    Returns:
        Fixture JSON (dict[str, Any]).
    """
    en = [{"language": {"name": "en"}, "name": "Thunder Shock"}]
    fixtures: dict[str, dict[str, Any]] = {
        f"{API}/version-group?limit=100": {"results": [ref("version-group", "red-green-japan", 1), ref("version-group", "gold-silver", 3)]},
        f"{API}/version-group/3/": {
            "generation": {"url": f"{API}/generation/2/"},
            "order": 3,
            "versions": [ref("version", "gold", 4), ref("version", "silver", 5)],
        },
        f"{API}/version/4/": {"names": [{"language": {"name": "en"}, "name": "Gold"}]},
        f"{API}/version/5/": {"names": []},  # falls back to the slug
        f"{API}/generation/2": {"pokemon_species": [{"url": f"{API}/pokemon-species/172/"}]},
        f"{API}/pokemon-species/172": {
            "capture_rate": 190,
            "growth_rate": {"name": "medium"},
            "evolution_chain": {"url": f"{API}/evolution-chain/10/"},
        },
        f"{API}/evolution-chain/10/": {"chain": chain_node(172, [chain_node(25, [], trigger="level-up")])},
        f"{API}/pokemon/172": {
            "types": [{"slot": 1, "type": {"name": "electric"}}],
            "abilities": [
                {"slot": 3, "is_hidden": True, "ability": ref("ability", "lightning-rod", 31)},
                {"slot": 1, "is_hidden": False, "ability": ref("ability", "static", 9)},
            ],
            "stats": [
                {"stat": {"name": n}, "base_stat": v}
                for n, v in [("speed", 60), ("hp", 20), ("attack", 40), ("defense", 15), ("special-attack", 35), ("special-defense", 35)]
            ],
            "moves": [level_move("thunder-shock", 84, [("gold-silver", 1, "level-up")])],
        },
        f"{API}/move/84/": {"names": en, "type": {"name": "electric"}, "power": 40, "accuracy": 100, "past_values": []},
        f"{API}/ability/9/": {
            "names": [{"language": {"name": "en"}, "name": "Static"}],
            "effect_entries": [{"language": {"name": "en"}, "short_effect": "Has a 30% chance of\nparalyzing attackers."}],
        },
        f"{API}/ability/31/": {"names": [], "effect_entries": []},  # no English name/description: slug, ""
    }
    return fixtures[url]


def test_ability_description_falls_back_to_flavor_text() -> None:
    """Without an English short effect, the latest English flavor text is used, whitespace collapsed."""
    ability = {
        "effect_entries": [{"language": {"name": "de"}, "short_effect": "Deutsch"}],
        "flavor_text_entries": [
            {"language": {"name": "en"}, "flavor_text": "Old text."},
            {"language": {"name": "en"}, "flavor_text": "Boosts\nthe\fPokémon."},
            {"language": {"name": "ja"}, "flavor_text": "日本語"},
        ],
    }
    assert ability_description(ability) == "Boosts the Pokémon."
    assert ability_description({}) == ""


def test_build_and_write_dex(tmp_path: Path) -> None:
    """Japan-only groups are skipped; a full entry is built from species, pokemon, chain, move and ability data, then written compactly."""
    assert version_groups(fake_fetch) == {"gold-silver": {"gen": 2, "order": 3, "game": "Gold / Silver"}}
    [entry] = build_dex(2, fake_fetch)
    assert entry["types"] == ["Electric"]
    assert entry["abilities"] == [
        {"name": "Static", "hidden": False, "description": "Has a 30% chance of paralyzing attackers."},
        {"name": "Lightning Rod", "hidden": True, "description": ""},
    ]
    assert (entry["catch_rate"], entry["growth_rate"]) == (190, "Medium")
    assert entry["stats"] == [20, 40, 15, 35, 35, 60]
    assert entry["evolve_levels"] == []  # friendship evolution has no level
    assert entry["evolution"]["children"][0]["id"] == 25
    assert entry["moves"] == [{"gen": 2, "game": "Gold / Silver", "moves": [(1, "Thunder Shock", "Electric", 40, 100)]}]
    path = write_dex_json(2, [entry], tmp_path)
    data = json.loads(path.read_text(encoding="utf-8"))
    assert path.name == "dex2.json"
    assert data["pokemon"][0]["moves"][0]["moves"] == [[1, "Thunder Shock", "Electric", 40, 100]]
