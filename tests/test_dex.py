import json
from pathlib import Path
from typing import Any

from pokedata.build import API
from pokedata.dex import (
    DexBuilder,
    VersionGroup,
    ability_description,
    build_dex,
    evolution_tree,
    evolves,
    machine_slot,
    move_effects,
    move_sets,
    move_values,
    title,
    version_groups,
    write_dex_json,
    write_moves_json,
)
from pokedata.evolution import evolution_label, pick_detail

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


def chain_node(
    pid: int, children: list[dict[str, Any]], level: int | None = None, trigger: str = "level-up", **extra: Any
) -> dict[str, Any]:
    """Build an /evolution-chain node with one evolution detail.

    Args:
        pid: Species id (int).
        children: Child nodes (list[dict]).
        level: min_level to reach this node (int | None).
        trigger: Evolution trigger name (str).
        **extra: More detail fields, e.g. item or min_happiness (Any).

    Returns:
        Chain node (dict[str, Any]).
    """
    # Base species have no details, like the real API
    details = [{"trigger": {"name": trigger}, "min_level": level, **extra}] if level or extra or trigger != "level-up" else []
    return {"species": ref("pokemon-species", f"s{pid}", pid), "evolution_details": details, "evolves_to": children}


def name_of(resource: dict[str, str]) -> str:
    """Fake English name lookup: title-cases the slug.

    Args:
        resource: Named reference (dict[str, str]).

    Returns:
        Display name (str).
    """
    return title(resource["name"])


def how_of(details: list[dict[str, Any]]) -> Any:
    """Label details like DexBuilder.how_of, without version group ordering.

    Args:
        details: Evolution details (list[dict]).

    Returns:
        EvolutionHow or None (Any).
    """
    detail = pick_detail(details, lambda _: -1)
    return evolution_label(detail, name_of) if detail else None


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


def test_evolution_tree_and_evolves() -> None:
    """Each node carries how it is reached; evolves() lists the children's methods, deduplicated."""
    eevee = chain_node(
        133,
        [
            chain_node(134, [], trigger="use-item", item=ref("item", "water-stone", 84)),
            chain_node(196, [], min_happiness=160, time_of_day="day"),
            chain_node(700, [], min_affection=2, known_move_type={"name": "fairy"}),
        ],
    )
    tree = evolution_tree(eevee, how_of)
    assert tree["id"] == 133 and tree["how"] is None
    assert evolves(tree, 133) == [
        {"label": "Water Stone", "item": "water-stone"},
        {"label": "Friendship (day)"},
        {"label": "Affection + Fairy move"},
    ]
    assert evolves(tree, 134) == []
    wurmple = evolution_tree(chain_node(265, [chain_node(266, [], 7), chain_node(268, [], 7)]), how_of)
    assert evolves(wurmple, 265) == [{"label": "7"}]
    pichu = evolution_tree(
        chain_node(
            172, [chain_node(25, [chain_node(26, [], trigger="use-item", item=ref("item", "thunder-stone", 83))], min_happiness=220)]
        ),
        how_of,
    )
    assert evolves(pichu, 172) == [{"label": "Friendship"}]
    assert evolves(pichu, 25) == [{"label": "Thunder Stone", "item": "thunder-stone"}]


def test_evolution_label_real_methods() -> None:
    """Trade with item (Onix), held item at night (Gligar), gender and unknown triggers get short labels."""
    onix = {"trigger": {"name": "trade"}, "held_item": ref("item", "metal-coat", 233)}
    assert evolution_label(onix, name_of) == {"label": "Trade holding Metal Coat", "item": "metal-coat"}
    gligar = {"trigger": {"name": "level-up"}, "held_item": ref("item", "razor-fang", 327), "time_of_day": "night"}
    assert evolution_label(gligar, name_of) == {"label": "Hold Razor Fang (night)", "item": "razor-fang"}
    assert evolution_label({"trigger": {"name": "level-up"}, "min_level": 21, "gender": 1}, name_of) == {"label": "21 (female)"}
    assert evolution_label({"trigger": {"name": "trade"}}, name_of) == {"label": "Trade"}
    assert evolution_label({"trigger": {"name": "level-up"}, "known_move": ref("move", "ancient-power", 246)}, name_of) == {
        "label": "Knows Ancient Power"
    }
    assert evolution_label({"trigger": {"name": "three-critical-hits"}}, name_of) == {"label": "Three Critical Hits"}


def test_pick_detail_prefers_current_method() -> None:
    """is_default wins (Leafeon: Leaf Stone today); else the newest version group; else the last entry."""
    old = {"trigger": {"name": "level-up"}, "version_group": {"name": "diamond-pearl"}, "is_default": False}
    stone = {"trigger": {"name": "use-item"}, "version_group": {"name": "sword-shield"}, "is_default": True}
    late = {"trigger": {"name": "level-up"}, "version_group": {"name": "bdsp"}, "is_default": False}
    order = {"diamond-pearl": 8, "sword-shield": 20, "bdsp": 23}.get
    assert pick_detail([old, stone, late], lambda n: order(n, -1)) is stone
    assert pick_detail([old, late], lambda n: order(n, -1)) is late
    assert pick_detail([late, old], lambda n: order(n, -1)) is late
    assert pick_detail([], lambda n: -1) is None


def test_move_sets_per_generation() -> None:
    """Level/TM/HM/egg come from the generation's first group with level-up data; tutors merge across the generation."""
    groups: dict[str, VersionGroup] = {
        **GROUPS,
        "diamond-pearl": {"gen": 4, "order": 8, "game": "Diamond / Pearl"},
        "platinum": {"gen": 4, "order": 9, "game": "Platinum"},
    }
    pokemon = {
        "moves": [
            level_move("tackle", 1, [("red-blue", 1, "level-up"), ("yellow", 1, "level-up"), ("gold-silver", 1, "level-up")]),
            level_move("vine-whip", 2, [("red-blue", 13, "level-up"), ("gold-silver", 10, "level-up")]),
            level_move("cut", 3, [("red-blue", 0, "machine"), ("diamond-pearl", 0, "machine")]),
            level_move("growl", 4, [("yellow", 4, "level-up"), ("unknown-vg", 9, "level-up")]),
            level_move("swords-dance", 5, [("red-blue", 0, "machine"), ("yellow", 0, "tutor")]),
            level_move("petal-dance", 6, [("gold-silver", 0, "egg"), ("diamond-pearl", 1, "level-up")]),
            level_move("seed-bomb", 7, [("platinum", 0, "tutor")]),
        ]
    }
    slots = {("cut", "red-blue"): ("hm", 1), ("swords-dance", "red-blue"): ("tm", 3), ("cut", "diamond-pearl"): ("hm", 1)}
    sets = move_sets(pokemon, groups, lambda r, g: slots.get((r["name"], g)))
    assert sets == [
        {"gen": 1, "game": "Red / Blue", "level": [(1, 1), (13, 2)], "tm": [(3, 5)], "hm": [(1, 3)], "tutor": [5], "egg": []},
        {"gen": 2, "game": "Gold / Silver", "level": [(1, 1), (10, 2)], "tm": [], "hm": [], "tutor": [], "egg": [6]},
        {"gen": 4, "game": "Diamond / Pearl", "level": [(1, 6)], "tm": [], "hm": [(1, 3)], "tutor": [7], "egg": []},
    ]


def test_machine_slot_and_move_effects() -> None:
    """Machine items parse to TM/HM/TR slots; stat stages of status moves score setup moves."""
    assert machine_slot("tm01") == ("tm", 1)
    assert machine_slot("hm05") == ("hm", 5)
    assert machine_slot("tm100") == ("tm", 100)
    assert machine_slot("tr12") == ("tm", "TR12")
    assert machine_slot("berry") is None
    status = {"name": "status"}
    shell_smash = {
        "damage_class": status,
        "target": {"name": "user"},
        "stat_changes": [{"change": c} for c in (2, 2, 2, -1, -1)],
    }
    assert move_effects(shell_smash) == (4, 0)
    growl = {"damage_class": status, "target": {"name": "all-opponents"}, "stat_changes": [{"change": -1}]}
    assert move_effects(growl) == (0, 1)
    psychic = {"damage_class": {"name": "special"}, "target": {"name": "selected-pokemon"}, "stat_changes": [{"change": -1}]}
    assert move_effects(psychic) == (0, 0)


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
    sprites = {"front_default": "https://s/172.png", "front_shiny": "https://s/shiny/172.png"}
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
            "name": "pichu",
            "names": [{"language": {"name": "en"}, "name": "Pichu"}],
            "capture_rate": 190,
            "growth_rate": {"name": "medium"},
            "evolution_chain": {"url": f"{API}/evolution-chain/10/"},
            "varieties": [
                {"is_default": True, "pokemon": ref("pokemon", "pichu", 172)},
                {"is_default": False, "pokemon": ref("pokemon", "pichu-spiky-eared", 10186)},  # cosmetic: skipped
                {"is_default": False, "pokemon": ref("pokemon", "pichu-alola", 10999)},
            ],
        },
        f"{API}/evolution-chain/10/": {
            "chain": chain_node(
                172, [chain_node(25, [], min_happiness=220), chain_node(26, [], trigger="use-item", item=ref("item", "thunder-stone", 83))]
            )
        },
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
            "sprites": sprites,
            "cries": {"latest": None, "legacy": "https://cry/172.ogg"},
            "moves": [level_move("thunder-shock", 84, [("gold-silver", 1, "level-up")])],
        },
        f"{API}/pokemon/10999/": {
            "types": [{"slot": 2, "type": {"name": "psychic"}}, {"slot": 1, "type": {"name": "electric"}}],
            "abilities": [{"slot": 1, "is_hidden": False, "ability": ref("ability", "static", 9)}],
            "stats": [
                {"stat": {"name": n}, "base_stat": 10} for n in ["hp", "attack", "defense", "special-attack", "special-defense", "speed"]
            ],
            "sprites": {"front_default": "https://s/10999.png", "front_shiny": None},
            "forms": [ref("pokemon-form", "pichu-alola", 20999)],
            "moves": [level_move("thunder-shock", 84, [("gold-silver", 5, "level-up")])],
        },
        f"{API}/pokemon-form/20999/": {
            "version_group": {"name": "gold-silver"},
            "names": [{"language": {"name": "en"}, "name": "Alolan Pichu"}],
        },
        f"{API}/move/84/": {
            "name": "thunder-shock",
            "names": en,
            "type": {"name": "electric"},
            "power": 40,
            "accuracy": 100,
            "damage_class": {"name": "special"},
            "generation": {"url": f"{API}/generation/1/"},
            "past_values": [],
        },
        f"{API}/ability/9/": {
            "names": [{"language": {"name": "en"}, "name": "Static"}],
            "effect_entries": [{"language": {"name": "en"}, "short_effect": "Has a 30% chance of\nparalyzing attackers."}],
        },
        f"{API}/ability/31/": {"names": [], "effect_entries": []},  # no English name/description: slug, ""
        f"{API}/item/83/": {"names": [{"language": {"name": "en"}, "name": "Thunder Stone"}]},
        f"{API}/item/thunder-stone": {
            "names": [{"language": {"name": "en"}, "name": "Thunder Stone"}],
            "sprites": {"default": "https://s/items/thunder-stone.png"},
            "prices": [],
            "effect_entries": [{"language": {"name": "en"}, "short_effect": "Evolves a Pikachu."}],
            "flavor_text_entries": [
                {"language": {"name": "en"}, "version_group": {"name": "gold-silver"}, "text": "Makes certain\nPokémon evolve."}
            ],
        },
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
    """Japan-only groups are skipped; a full entry with evolution methods, forms, sprites and move ids is built and written."""
    assert version_groups(fake_fetch) == {"gold-silver": {"gen": 2, "order": 3, "game": "Gold / Silver"}}
    downloads: list[str] = []
    builder = DexBuilder(fake_fetch, lambda url, dest: downloads.append(str(dest.relative_to(tmp_path))), tmp_path)
    [entry] = build_dex(2, builder)
    assert entry["types"] == ["Electric"]
    assert entry["abilities"] == [
        {"name": "Static", "hidden": False, "description": "Has a 30% chance of paralyzing attackers."},
        {"name": "Lightning Rod", "hidden": True, "description": ""},
    ]
    assert (entry["catch_rate"], entry["growth_rate"]) == (190, "Medium")
    assert entry["stats"] == [20, 40, 15, 35, 35, 60]
    assert entry["cry"] == "https://cry/172.ogg"  # latest missing: legacy
    assert entry["shiny"] == "assets/sprites/shiny/172.png"
    assert entry["evolves"] == [{"label": "Friendship"}, {"label": "Thunder Stone", "item": "thunder-stone"}]
    assert entry["evolution"]["children"][0] == {"id": 25, "how": {"label": "Friendship"}, "children": []}
    assert entry["moves"] == [{"gen": 2, "game": "Gold / Silver", "level": [(1, 84)], "tm": [], "hm": [], "tutor": [], "egg": []}]
    [form] = entry["forms"]
    assert form["name"] == "Alolan Pichu" and form["label"] == "Alolan" and form["kind"] == "regional" and form["gen"] == 2
    assert form["types"] == ["Electric", "Psychic"]
    assert (form["sprite"], form["shiny"]) == ("assets/sprites/forms/pichu-alola.png", None)
    assert form["moves"][0]["level"] == [(5, 84)]
    assert "assets/sprites/forms/pichu-alola.png" in downloads
    moves = builder.moves_table()
    assert moves == {
        "84": {
            "name": "Thunder Shock",
            "type": "Electric",
            "class": "special",
            "power": 40,
            "accuracy": 100,
            "self": 0,
            "foe": 0,
            "past": {},
        }
    }
    items = builder.items_table()
    assert items["thunder-stone"]["games"] == [{"game": "Gold / Silver", "text": "Makes certain Pokémon evolve."}]
    assert items["thunder-stone"]["sprite"] == "assets/items/thunder-stone.png"
    path = write_dex_json(2, [entry], tmp_path)
    data = json.loads(path.read_text(encoding="utf-8"))
    assert path.name == "dex2.json"
    assert data["pokemon"][0]["moves"][0]["level"] == [[1, 84]]
    moves_path = write_moves_json(moves, tmp_path)
    assert json.loads(moves_path.read_text(encoding="utf-8"))["84"]["class"] == "special"
